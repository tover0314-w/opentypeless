use serde::Serialize;
use tauri::Manager;
use tauri_plugin_updater::UpdaterExt;

const MAX_UPDATE_METADATA_BYTES: usize = 1024 * 1024;
const MAX_UPDATE_DOWNLOAD_BYTES: usize = 256 * 1024 * 1024;
static UPDATE_DOWNLOAD_SLOT: std::sync::LazyLock<std::sync::Arc<tokio::sync::Semaphore>> =
    std::sync::LazyLock::new(|| std::sync::Arc::new(tokio::sync::Semaphore::new(1)));

#[derive(Clone, Serialize)]
#[serde(tag = "event", content = "data")]
pub(crate) enum DownloadEvent {
    #[serde(rename_all = "camelCase")]
    Started {
        content_length: Option<u64>,
    },
    #[serde(rename_all = "camelCase")]
    Progress {
        chunk_length: usize,
    },
    Finished,
}

struct DownloadedUpdate {
    update_rid: tauri::ResourceId,
    bytes: Vec<u8>,
    _permit: tokio::sync::OwnedSemaphorePermit,
}

impl tauri::Resource for DownloadedUpdate {}

async fn read_update_download(
    response: reqwest::Response,
    limit: usize,
    mut progress: impl FnMut(usize),
) -> Result<Vec<u8>, String> {
    use futures_util::StreamExt;
    if !response.status().is_success() {
        return Err("Update download request failed".into());
    }
    if response
        .content_length()
        .is_some_and(|length| length > limit as u64)
    {
        return Err("Update download exceeds its size limit".into());
    }
    let mut bytes = Vec::new();
    let mut stream = response.bytes_stream();
    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|_| "Update network download failed")?;
        if chunk.len() > limit.saturating_sub(bytes.len()) {
            return Err("Update download exceeds its size limit".into());
        }
        bytes
            .try_reserve(chunk.len())
            .map_err(|_| "Update download memory unavailable")?;
        bytes.extend_from_slice(&chunk);
        progress(chunk.len());
    }
    if bytes.is_empty() {
        return Err("Update download is empty".into());
    }
    Ok(bytes)
}

fn ensure_update_window<R: tauri::Runtime>(window: &tauri::WebviewWindow<R>) -> Result<(), String> {
    if window.label() != "main" {
        return Err("Update operation requires the main window".into());
    }
    crate::update_install_request::ensure_local_window(window)
}

async fn download_verified_bytes(
    update: &tauri_plugin_updater::Update,
    client: reqwest::Client,
    limit: usize,
    mut on_event: impl FnMut(DownloadEvent),
) -> Result<Vec<u8>, String> {
    if update.download_url.scheme() != "https" {
        return Err("Update download requires HTTPS".into());
    }
    let response = client
        .get(update.download_url.clone())
        .headers(update.headers.clone())
        .header("Accept", "application/octet-stream")
        .send()
        .await
        .map_err(|_| "Update network download failed")?;
    on_event(DownloadEvent::Started {
        content_length: response.content_length(),
    });
    let bytes = read_update_download(response, limit, |chunk_length| {
        on_event(DownloadEvent::Progress { chunk_length });
    })
    .await?;
    update
        .verify(&bytes)
        .map_err(|_| "Update signature verification failed")?;
    Ok(bytes)
}

#[tauri::command]
pub(crate) async fn download_secure_update<R: tauri::Runtime>(
    window: tauri::WebviewWindow<R>,
    rid: tauri::ResourceId,
    on_event: tauri::ipc::Channel<DownloadEvent>,
    timeout: Option<u64>,
) -> Result<tauri::ResourceId, String> {
    ensure_update_window(&window)?;
    let permit = UPDATE_DOWNLOAD_SLOT
        .clone()
        .try_acquire_owned()
        .map_err(|_| "An update download is already retained or in progress")?;
    let update = window
        .resources_table()
        .get::<tauri_plugin_updater::Update>(rid)
        .map_err(|_| "Update resource unavailable")?;
    let client =
        reqwest::Client::builder()
            .https_only(true)
            .timeout(std::time::Duration::from_millis(
                timeout.unwrap_or(300_000).clamp(1, 300_000),
            ));
    let client = if update.no_proxy {
        client.no_proxy()
    } else if let Some(proxy) = update.proxy.as_ref() {
        client.proxy(reqwest::Proxy::all(proxy.as_str()).map_err(|_| "Invalid update proxy")?)
    } else {
        client
    };
    let client = client
        .build()
        .map_err(|_| "Update network configuration unavailable")?;
    let bytes = download_verified_bytes(&update, client, MAX_UPDATE_DOWNLOAD_BYTES, |event| {
        let _ = on_event.send(event);
    })
    .await?;
    let bytes = tauri::async_runtime::spawn_blocking(move || {
        crate::update_archive::validate_update_archive(&bytes, crate::platform::current_os())?;
        Ok::<_, String>(bytes)
    })
    .await
    .map_err(|_| "Update archive validation task failed")??;
    ensure_update_window(&window)?;
    let retained = window
        .resources_table()
        .get::<tauri_plugin_updater::Update>(rid)
        .map_err(|_| "Update resource closed during download")?;
    if !std::sync::Arc::ptr_eq(&update, &retained) {
        return Err("Update resource changed during download".into());
    }
    let bytes_rid = window.resources_table().add(DownloadedUpdate {
        update_rid: rid,
        bytes,
        _permit: permit,
    });
    let _ = on_event.send(DownloadEvent::Finished);
    Ok(bytes_rid)
}

#[tauri::command]
pub(crate) fn install_secure_update<R: tauri::Runtime>(
    window: tauri::WebviewWindow<R>,
    update_rid: tauri::ResourceId,
    bytes_rid: tauri::ResourceId,
) -> Result<(), String> {
    ensure_update_window(&window)?;
    let update = window
        .resources_table()
        .get::<tauri_plugin_updater::Update>(update_rid)
        .map_err(|_| "Update resource unavailable")?;
    let payload = window
        .resources_table()
        .get::<DownloadedUpdate>(bytes_rid)
        .map_err(|_| "Downloaded update unavailable")?;
    if payload.update_rid != update_rid {
        return Err("Downloaded bytes belong to a different update".into());
    }
    update
        .install(&payload.bytes)
        .map_err(|error| error.to_string())?;
    window
        .resources_table()
        .close(bytes_rid)
        .map_err(|error| error.to_string())?;
    Ok(())
}

fn update_endpoint(
    endpoint: &url::Url,
    version: &str,
    target: &str,
    arch: &str,
    bundle: &str,
) -> Result<url::Url, String> {
    let version = version.replace('+', "%2B");
    endpoint
        .to_string()
        .replace("%7B%7Bcurrent_version%7D%7D", &version)
        .replace("{{current_version}}", &version)
        .replace("%7B%7Btarget%7D%7D", target)
        .replace("{{target}}", target)
        .replace("%7B%7Barch%7D%7D", arch)
        .replace("{{arch}}", arch)
        .replace("%7B%7Bbundle_type%7D%7D", bundle)
        .replace("{{bundle_type}}", bundle)
        .parse()
        .map_err(|_| "Invalid update endpoint".to_string())
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct UpdateMetadata {
    rid: tauri::ResourceId,
    current_version: String,
    version: String,
    date: Option<String>,
    body: Option<String>,
    raw_json: serde_json::Value,
}

fn build_secure_updater<R: tauri::Runtime>(
    window: &tauri::WebviewWindow<R>,
) -> Result<tauri_plugin_updater::Updater, String> {
    window
        .updater_builder()
        .version_comparator(|current, release| release.version > current)
        .timeout(std::time::Duration::from_secs(30))
        .configure_client(|client| client.https_only(true))
        .build()
        .map_err(|_| "Update check configuration unavailable".to_string())
}

#[tauri::command]
pub(crate) async fn check_secure_update<R: tauri::Runtime>(
    window: tauri::WebviewWindow<R>,
) -> Result<Option<UpdateMetadata>, String> {
    if window.label() != "main" {
        return Err("Update check requires the main window".into());
    }
    crate::update_install_request::ensure_local_window(&window)?;
    let updater = build_secure_updater(&window)?;
    let config: tauri_plugin_updater::Config = serde_json::from_value(
        window
            .app_handle()
            .config()
            .plugins
            .0
            .get("updater")
            .cloned()
            .ok_or("Update configuration unavailable")?,
    )
    .map_err(|_| "Update configuration unavailable")?;
    let client = reqwest::Client::builder()
        .https_only(true)
        .timeout(std::time::Duration::from_secs(30))
        .build()
        .map_err(|_| "Update network configuration unavailable")?;
    let version = window.app_handle().package_info().version.to_string();
    let target = if cfg!(target_os = "macos") {
        "darwin"
    } else {
        crate::platform::current_os()
    };
    let arch = match std::env::consts::ARCH {
        "x86" => "i686",
        "arm" => "armv7",
        other => other,
    };
    let bundle = tauri::utils::platform::bundle_type()
        .map(|bundle| bundle.to_string())
        .unwrap_or_else(|| "unknown".into());
    let bundle = if bundle == "dmg" { "app" } else { &bundle };
    for endpoint in config.endpoints {
        let endpoint = update_endpoint(&endpoint, &version, target, arch, bundle)?;
        let response = match client
            .get(endpoint)
            .header("User-Agent", "OpenTypeless-Updater")
            .header("Accept", "application/json")
            .send()
            .await
        {
            Ok(response) => response,
            Err(_) => continue,
        };
        if response.status() == reqwest::StatusCode::NO_CONTENT {
            return Ok(None);
        }
        if !response.status().is_success() {
            continue;
        }
        let metadata = crate::cloud_request::read_json_response_with_limit(
            response,
            MAX_UPDATE_METADATA_BYTES,
        )
        .await
        .map_err(|_| "Update metadata is invalid or exceeds its size limit")?;
        let update = updater
            .restore_update(metadata)
            .map_err(|_| "Invalid update metadata")?;
        return update
            .map(|update| register_update(&window, update))
            .transpose();
    }
    Err("Update network check failed".into())
}

fn register_update<R: tauri::Runtime>(
    window: &tauri::WebviewWindow<R>,
    update: tauri_plugin_updater::Update,
) -> Result<UpdateMetadata, String> {
    let release = serde_json::from_value(update.raw_json.clone())
        .map_err(|_| "Invalid update metadata".to_string())?;
    if !crate::updater_release_urls_secure(&release)
        || update.download_url.scheme() != "https"
        || update.download_url.host_str().is_none()
        || !update.download_url.username().is_empty()
        || update.download_url.password().is_some()
        || update.download_url.fragment().is_some()
    {
        return Err("Update signature policy rejected an insecure download URL".into());
    }
    crate::update_install_request::ensure_local_window(window)?;
    let metadata = UpdateMetadata {
        rid: 0,
        current_version: update.current_version.clone(),
        version: update.version.clone(),
        date: update.raw_json["pub_date"].as_str().map(str::to_owned),
        body: update.body.clone(),
        raw_json: update.raw_json.clone(),
    };
    let rid = window.resources_table().add(update);
    Ok(UpdateMetadata { rid, ..metadata })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn signed_archive_is_checked_before_installable_resource_registration() {
        let source = include_str!("secure_update.rs");
        let download = source
            .split("pub(crate) async fn download_secure_update")
            .nth(1)
            .unwrap()
            .split("pub(crate) fn install_secure_update")
            .next()
            .unwrap();
        let signature = download.find("download_verified_bytes(").unwrap();
        let validation = download
            .find("validate_update_archive")
            .expect("missing archive preflight");
        let registration = download.find(".add(DownloadedUpdate").unwrap();
        assert!(signature < validation && validation < registration);
    }

    #[tokio::test]
    async fn download_reader_bounds_declared_and_streamed_payload_before_progress() {
        use std::io::{Read, Write};
        for (declared, body, limit, succeeds) in [
            (true, "123456789", 8, false),
            (false, "123456789", 8, false),
            (true, "12345678", 8, true),
            (false, "", 8, false),
        ] {
            let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
            let address = listener.local_addr().unwrap();
            let server = std::thread::spawn(move || {
                let (mut socket, _) = listener.accept().unwrap();
                socket
                    .set_read_timeout(Some(std::time::Duration::from_secs(5)))
                    .unwrap();
                let mut request = [0_u8; 4096];
                assert!(socket.read(&mut request).unwrap() > 0);
                let length = if declared {
                    format!("Content-Length: {}\r\n", body.len())
                } else {
                    String::new()
                };
                let response =
                    format!("HTTP/1.1 200 OK\r\n{length}Connection: close\r\n\r\n{body}");
                let _ = socket.write_all(response.as_bytes());
            });
            let response = reqwest::Client::builder()
                .no_proxy()
                .timeout(std::time::Duration::from_secs(5))
                .build()
                .unwrap()
                .get(format!("http://{address}"))
                .send()
                .await
                .unwrap();
            let reported = std::cell::Cell::new(0);
            let result = read_update_download(response, limit, |length| {
                reported.set(reported.get() + length);
            })
            .await;
            assert_eq!(result.is_ok(), succeeds);
            assert!(reported.get() <= limit);
            if succeeds {
                assert_eq!(result.unwrap(), body.as_bytes());
            }
            server.join().unwrap();
        }
    }

    #[test]
    fn secure_download_verifies_before_registering_installable_bytes() {
        let source = include_str!("secure_update.rs");
        let implementation = source
            .split("pub(crate) async fn download_secure_update")
            .nth(1)
            .unwrap()
            .split("pub(crate) fn install_secure_update")
            .next()
            .unwrap();
        assert!(implementation
            .contains("download_verified_bytes(&update, client, MAX_UPDATE_DOWNLOAD_BYTES"));
        assert!(!implementation.contains(".download("));
        assert!(
            implementation.find("download_verified_bytes(").unwrap()
                < implementation.find(".add(DownloadedUpdate").unwrap()
        );
        assert!(implementation.contains("Arc::ptr_eq"));
    }

    #[test]
    fn secure_update_operations_reject_auxiliary_and_remote_content() {
        let app = tauri::test::mock_builder()
            .build(tauri::test::mock_context(tauri::test::noop_assets()))
            .unwrap();
        for label in ["ask", "capsule"] {
            let window = tauri::WebviewWindowBuilder::new(&app, label, Default::default())
                .build()
                .unwrap();
            assert!(ensure_update_window(&window).is_err());
        }
        let remote = tauri::WebviewWindowBuilder::new(
            &app,
            "main",
            tauri::WebviewUrl::External("https://example.invalid/".parse().unwrap()),
        )
        .build()
        .unwrap();
        assert!(ensure_update_window(&remote).is_err());
        assert!(install_secure_update(remote, 1, 2).is_err());
    }

    #[test]
    fn retained_payload_releases_its_memory_slot_when_closed() {
        let slots = std::sync::Arc::new(tokio::sync::Semaphore::new(1));
        let payload = DownloadedUpdate {
            update_rid: 1,
            bytes: vec![1, 2, 3],
            _permit: slots.clone().try_acquire_owned().unwrap(),
        };
        assert!(slots.clone().try_acquire_owned().is_err());
        drop(payload);
        assert!(slots.try_acquire_owned().is_ok());
    }

    #[tokio::test]
    async fn actual_secure_download_failure_releases_slot_for_retry() {
        let mut context = tauri::test::mock_context(tauri::test::noop_assets());
        context.config_mut().plugins.0.insert(
            "updater".into(),
            serde_json::json!({
                "pubkey": "synthetic-unused-key",
                "endpoints": ["https://example.invalid/latest.json"]
            }),
        );
        let app = tauri::test::mock_builder()
            .plugin(crate::secure_updater_plugin())
            .build(context)
            .unwrap();
        let window = tauri::WebviewWindowBuilder::new(&app, "main", Default::default())
            .build()
            .unwrap();
        let update = build_secure_updater(&window)
            .unwrap()
            .restore_update(serde_json::json!({
                "version": "99.0.0",
                "url": "https://example.invalid/update",
                "signature": "synthetic-unused-signature"
            }))
            .unwrap()
            .unwrap();
        let mut update = update;
        update.download_url = "http://127.0.0.1:1/update".parse().unwrap();
        let rid = window.resources_table().add(update);
        for _attempt in 0..2 {
            let result = download_secure_update(
                window.clone(),
                rid,
                tauri::ipc::Channel::new(|_| Ok(())),
                Some(100),
            )
            .await;
            assert!(result.unwrap_err().contains("HTTPS"));
        }
        assert!(window.resources_table().has(rid));
        window.resources_table().close(rid).unwrap();
    }

    #[test]
    fn install_rejects_bytes_owned_by_another_update_without_installing() {
        let mut context = tauri::test::mock_context(tauri::test::noop_assets());
        context.config_mut().plugins.0.insert(
            "updater".into(),
            serde_json::json!({
                "pubkey": "synthetic-unused-key",
                "endpoints": ["https://example.invalid/latest.json"]
            }),
        );
        let app = tauri::test::mock_builder()
            .plugin(crate::secure_updater_plugin())
            .build(context)
            .unwrap();
        let window = tauri::WebviewWindowBuilder::new(&app, "main", Default::default())
            .build()
            .unwrap();
        let update = build_secure_updater(&window)
            .unwrap()
            .restore_update(serde_json::json!({
                "version": "99.0.0",
                "url": "https://example.invalid/update",
                "signature": "synthetic-unused-signature"
            }))
            .unwrap()
            .unwrap();
        let update_rid = window.resources_table().add(update);
        let slots = std::sync::Arc::new(tokio::sync::Semaphore::new(1));
        let bytes_rid = window.resources_table().add(DownloadedUpdate {
            update_rid: update_rid + 100,
            bytes: vec![1],
            _permit: slots.clone().try_acquire_owned().unwrap(),
        });
        assert!(install_secure_update(window.clone(), update_rid, bytes_rid)
            .unwrap_err()
            .contains("different update"));
        assert!(window.resources_table().has(bytes_rid));
        window.resources_table().close(bytes_rid).unwrap();
        assert!(slots.try_acquire_owned().is_ok());
    }

    #[test]
    fn endpoint_templates_preserve_build_metadata_and_platform_identity() {
        let endpoint: url::Url =
            "https://example.invalid/{{target}}/{{arch}}/{{bundle_type}}/{{current_version}}?v={{current_version}}"
                .parse().unwrap();
        let result = update_endpoint(&endpoint, "1.2.3+test", "windows", "x86_64", "nsis").unwrap();
        assert_eq!(result.path(), "/windows/x86_64/nsis/1.2.3%2Btest");
        assert_eq!(result.query(), Some("v=1.2.3%2Btest"));
    }

    #[tokio::test]
    async fn metadata_reader_rejects_declared_and_streamed_overflow() {
        use std::io::{Read, Write};
        for declared in [true, false] {
            let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
            let address = listener.local_addr().unwrap();
            let server = std::thread::spawn(move || {
                let (mut socket, _) = listener.accept().unwrap();
                socket
                    .set_read_timeout(Some(std::time::Duration::from_secs(5)))
                    .unwrap();
                let mut request = [0; 4096];
                assert!(socket.read(&mut request).unwrap() > 0);
                let length = if declared {
                    "Content-Length: 17\r\n"
                } else {
                    ""
                };
                let response = format!(
                    "HTTP/1.1 200 OK\r\n{length}Connection: close\r\n\r\n{{\"ok\":\"1234567\"}} "
                );
                let _ = socket.write_all(response.as_bytes());
            });
            let response = reqwest::Client::builder()
                .no_proxy()
                .timeout(std::time::Duration::from_secs(5))
                .build()
                .unwrap()
                .get(format!("http://{address}"))
                .send()
                .await
                .unwrap();
            assert!(
                crate::cloud_request::read_json_response_with_limit(response, 8)
                    .await
                    .is_err()
            );
            server.join().unwrap();
        }
    }

    #[test]
    fn update_metadata_is_bounded_before_json_parsing_or_resource_registration() {
        let source = include_str!("secure_update.rs");
        let check = source
            .split("pub(crate) async fn check_secure_update")
            .nth(1)
            .unwrap()
            .split("fn register_update")
            .next()
            .unwrap();
        assert!(check.contains("read_json_response_with_limit("));
        assert!(check.contains("MAX_UPDATE_METADATA_BYTES"));
        assert!(!check.contains(".check()"));
        assert!(
            check.find("read_json_response_with_limit(").unwrap()
                < check.find("restore_update(").unwrap()
        );
    }

    #[cfg(unix)]
    #[tokio::test]
    async fn tls_download_reaches_payload_but_never_follows_http_downgrade() {
        use base64::Engine;
        use std::io::{Read, Write};
        use std::sync::Arc;
        use std::time::{Duration, Instant};

        let directory =
            std::env::temp_dir().join(format!("opentypeless-update-tls-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir(&directory).unwrap();
        {
            use std::os::unix::fs::PermissionsExt;
            std::fs::set_permissions(&directory, std::fs::Permissions::from_mode(0o700)).unwrap();
        }
        struct FixtureDirectory(std::path::PathBuf);
        impl Drop for FixtureDirectory {
            fn drop(&mut self) {
                let _ = std::fs::remove_dir_all(&self.0);
            }
        }
        let _cleanup = FixtureDirectory(directory.clone());
        std::fs::write(
            directory.join("certificate.cnf"),
            "[req]\ndistinguished_name=dn\nx509_extensions=ext\nprompt=no\n[dn]\nCN=localhost\n[ext]\nsubjectAltName=DNS:localhost,IP:127.0.0.1\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n",
        )
        .unwrap();
        for arguments in [
            vec![
                "req",
                "-x509",
                "-newkey",
                "rsa:2048",
                "-nodes",
                "-keyout",
                "key.pem",
                "-out",
                "certificate.pem",
                "-days",
                "1",
                "-config",
                "certificate.cnf",
            ],
            vec![
                "x509",
                "-in",
                "certificate.pem",
                "-outform",
                "DER",
                "-out",
                "certificate.der",
            ],
            vec![
                "pkcs8", "-topk8", "-nocrypt", "-in", "key.pem", "-outform", "DER", "-out",
                "key.der",
            ],
        ] {
            let output = std::process::Command::new("openssl")
                .args(arguments)
                .current_dir(&directory)
                .output()
                .unwrap();
            assert!(
                output.status.success(),
                "Temporary TLS fixture generation failed"
            );
        }
        let provider = Arc::new(rustls::crypto::ring::default_provider());
        let certificate = rustls::pki_types::CertificateDer::from(
            std::fs::read(directory.join("certificate.der")).unwrap(),
        );
        let key =
            rustls::pki_types::PrivateKeyDer::Pkcs8(rustls::pki_types::PrivatePkcs8KeyDer::from(
                std::fs::read(directory.join("key.der")).unwrap(),
            ));
        let server_config = Arc::new(
            rustls::ServerConfig::builder_with_provider(provider.clone())
                .with_safe_default_protocol_versions()
                .unwrap()
                .with_no_client_auth()
                .with_single_cert(vec![certificate.clone()], key)
                .unwrap(),
        );
        let mut roots = rustls::RootCertStore::empty();
        roots.add(certificate).unwrap();
        let client_config = rustls::ClientConfig::builder_with_provider(provider)
            .with_safe_default_protocol_versions()
            .unwrap()
            .with_root_certificates(roots)
            .with_no_client_auth();

        let encode = |value: &str| base64::engine::general_purpose::STANDARD.encode(value);
        let public_key = "untrusted comment: minisign public key: A49EF4746FA6E6D7\nRWTX5qZvdPSepDGWg2bz8n6ArQnBMwgQK1geVosorcbLzcunD+KJ+cYe";
        let signature = "untrusted comment: signature from tauri secret key\nRUTX5qZvdPSepPF2zsjvP/L/TQtBLRnWRvaq+4omK1UEugtQp/USrGiI1v762sDy3id3aor7bRC9ETyeot6lMHHrWoZ5hjUM1Qc=\ntrusted comment: timestamp:1791649051\tfile:payload\tversion:2.0.0\nDDq2CLOEl5cQmC2eJRHlnZPVViOZsu1CjpPKQoei4A/XBfkDqGO0B+QMrcrHgEQ5qV3mne75tdFWhJpqUXh9AA==";
        let mut context = tauri::test::mock_context(tauri::test::noop_assets());
        context.config_mut().plugins.0.insert(
            "updater".into(),
            serde_json::json!({
                "pubkey": encode(public_key),
                "endpoints": ["https://example.invalid/latest.json"]
            }),
        );
        let app = tauri::test::mock_builder()
            .plugin(crate::secure_updater_plugin())
            .build(context)
            .unwrap();

        for scenario in ["valid", "tampered", "redirect", "overflow"] {
            let http = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
            http.set_nonblocking(true).unwrap();
            let tls = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
            tls.set_nonblocking(true).unwrap();
            let tls_address = tls.local_addr().unwrap();
            let http_address = http.local_addr().unwrap();
            let config = server_config.clone();
            let server = std::thread::spawn(move || {
                let deadline = Instant::now() + Duration::from_secs(5);
                let socket = loop {
                    match tls.accept() {
                        Ok((socket, _)) => break socket,
                        Err(error) if error.kind() == std::io::ErrorKind::WouldBlock => {
                            assert!(Instant::now() < deadline, "TLS client did not connect");
                            std::thread::sleep(Duration::from_millis(10));
                        }
                        Err(error) => panic!("{error}"),
                    }
                };
                socket.set_nonblocking(false).unwrap();
                socket
                    .set_read_timeout(Some(Duration::from_secs(5)))
                    .unwrap();
                socket
                    .set_write_timeout(Some(Duration::from_secs(5)))
                    .unwrap();
                let connection = rustls::ServerConnection::new(config).unwrap();
                let mut stream = rustls::StreamOwned::new(connection, socket);
                let mut request = Vec::new();
                while !request.ends_with(b"\r\n\r\n") {
                    let mut byte = [0_u8; 1];
                    stream.read_exact(&mut byte).unwrap();
                    request.push(byte[0]);
                    assert!(request.len() <= 8192);
                }
                assert!(request.starts_with(b"GET /update "));
                let response = if scenario == "redirect" {
                    format!("HTTP/1.1 302 Found\r\nLocation: http://{http_address}/downgrade\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")
                } else {
                    let payload = if scenario == "valid" { "test" } else { "fake" };
                    format!("HTTP/1.1 200 OK\r\nContent-Length: 4\r\nConnection: close\r\n\r\n{payload}")
                };
                stream.write_all(response.as_bytes()).unwrap();
                stream.flush().unwrap();
            });
            let client_tls = client_config.clone();
            let updater = app
                .updater_builder()
                .target("synthetic-target")
                .timeout(Duration::from_secs(5))
                .configure_client(move |client| {
                    client
                        .https_only(true)
                        .no_proxy()
                        .use_preconfigured_tls(client_tls.clone())
                })
                .build()
                .unwrap();
            let update = updater
                .restore_update(serde_json::json!({
                    "version": "2.0.0",
                    "url": format!("https://{tls_address}/update"),
                    "signature": encode(signature)
                }))
                .unwrap()
                .unwrap();
            let client = reqwest::Client::builder()
                .https_only(true)
                .no_proxy()
                .timeout(Duration::from_secs(5))
                .add_root_certificate(
                    reqwest::Certificate::from_pem(
                        &std::fs::read(directory.join("certificate.pem")).unwrap(),
                    )
                    .unwrap(),
                )
                .build()
                .unwrap();
            let chunks = std::cell::Cell::new(0);
            let result = tokio::time::timeout(
                Duration::from_secs(8),
                download_verified_bytes(
                    &update,
                    client,
                    if scenario == "overflow" { 3 } else { 8 },
                    |event| {
                        if matches!(event, DownloadEvent::Progress { .. }) {
                            chunks.set(chunks.get() + 1);
                        }
                    },
                ),
            )
            .await;
            server.join().unwrap();
            let result = result.unwrap();
            if scenario == "redirect" {
                assert!(result.unwrap_err().contains("network"));
                assert_eq!(chunks.get(), 0);
            } else if scenario == "overflow" {
                assert!(result.unwrap_err().contains("size limit"));
                assert_eq!(chunks.get(), 0);
            } else {
                if scenario == "valid" {
                    assert_eq!(result.unwrap(), b"test");
                } else {
                    assert!(result.unwrap_err().contains("signature"));
                }
                assert!(chunks.get() > 0);
            }
            assert_eq!(
                http.accept().unwrap_err().kind(),
                std::io::ErrorKind::WouldBlock
            );
        }
    }

    #[test]
    fn update_resource_handoff_preserves_metadata_and_rejects_actual_insecure_url() {
        let mut context = tauri::test::mock_context(tauri::test::noop_assets());
        context.config_mut().plugins.0.insert(
            "updater".into(),
            serde_json::json!({
                "pubkey": "synthetic-unused-key",
                "endpoints": ["https://example.invalid/latest.json"]
            }),
        );
        let app = tauri::test::mock_builder()
            .plugin(crate::secure_updater_plugin())
            .build(context)
            .unwrap();
        let window = tauri::WebviewWindowBuilder::new(&app, "main", Default::default())
            .build()
            .unwrap();
        let updater = build_secure_updater(&window).unwrap();
        let manifest = serde_json::json!({
            "version": "99.0.0", "url": "https://example.invalid/update",
            "signature": "synthetic", "notes": "Synthetic release notes"
        });
        let update = updater.restore_update(manifest.clone()).unwrap().unwrap();
        let metadata = register_update(&window, update).unwrap();
        let retained = window
            .resources_table()
            .get::<tauri_plugin_updater::Update>(metadata.rid)
            .unwrap();
        assert_eq!(retained.version, metadata.version);
        assert_eq!(metadata.raw_json, manifest);
        assert_eq!(metadata.body.as_deref(), Some("Synthetic release notes"));
        window.resources_table().close(metadata.rid).unwrap();
        assert!(!window.resources_table().has(metadata.rid));
        let mut unsafe_update = updater.restore_update(manifest).unwrap().unwrap();
        unsafe_update.download_url = "http://example.invalid/update".parse().unwrap();
        assert!(register_update(&window, unsafe_update).is_err());
    }

    #[tokio::test]
    async fn actual_download_refuses_http_before_connecting_or_reporting_progress() {
        if rustls::crypto::CryptoProvider::get_default().is_none() {
            let _ = rustls::crypto::ring::default_provider().install_default();
        }
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        listener.set_nonblocking(true).unwrap();
        let mut context = tauri::test::mock_context(tauri::test::noop_assets());
        context.config_mut().plugins.0.insert(
            "updater".into(),
            serde_json::json!({
                "pubkey": "synthetic-unused-key",
                "endpoints": ["https://example.invalid/latest.json"]
            }),
        );
        let app = tauri::test::mock_builder()
            .plugin(crate::secure_updater_plugin())
            .build(context)
            .unwrap();
        let window = tauri::WebviewWindowBuilder::new(&app, "main", Default::default())
            .build()
            .unwrap();
        let updater = build_secure_updater(&window).unwrap();
        let mut update = updater
            .restore_update(serde_json::json!({
                "version": "99.0.0", "url": "https://example.invalid/update",
                "signature": "synthetic-unused-signature"
            }))
            .unwrap()
            .unwrap();
        update.download_url = format!("http://{}/update", listener.local_addr().unwrap())
            .parse()
            .unwrap();
        update.timeout = Some(std::time::Duration::from_secs(2));
        let chunks = std::cell::Cell::new(0);
        let finished = std::cell::Cell::new(false);
        let outcome = tokio::time::timeout(
            std::time::Duration::from_secs(5),
            update.download(|_, _| chunks.set(chunks.get() + 1), || finished.set(true)),
        )
        .await
        .unwrap();
        assert!(
            matches!(outcome, Err(tauri_plugin_updater::Error::Reqwest(error)) if error.is_builder())
        );
        assert_eq!(chunks.get(), 0);
        assert!(!finished.get());
        assert_eq!(
            listener.accept().unwrap_err().kind(),
            std::io::ErrorKind::WouldBlock
        );
    }

    #[tokio::test]
    async fn secure_check_refuses_auxiliary_and_remote_windows_before_updater_access() {
        let app = tauri::test::mock_builder()
            .build(tauri::test::mock_context(tauri::test::noop_assets()))
            .unwrap();
        let auxiliary = tauri::WebviewWindowBuilder::new(&app, "ask", Default::default())
            .build()
            .unwrap();
        assert!(check_secure_update(auxiliary)
            .await
            .unwrap_err()
            .contains("main window"));
        let remote = tauri::WebviewWindowBuilder::new(
            &app,
            "main",
            tauri::WebviewUrl::External("https://example.invalid/".parse().unwrap()),
        )
        .build()
        .unwrap();
        assert!(check_secure_update(remote)
            .await
            .unwrap_err()
            .contains("local application content"));
    }
}
