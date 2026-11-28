use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::{json, Value};
use tauri_plugin_updater::{Error, Update, UpdaterExt};

const PUBLIC_KEY: &str = "untrusted comment: minisign public key: A49EF4746FA6E6D7\nRWTX5qZvdPSepDGWg2bz8n6ArQnBMwgQK1geVosorcbLzcunD+KJ+cYe";
const SIGNATURE: &str = "untrusted comment: signature from tauri secret key\nRUTX5qZvdPSepPF2zsjvP/L/TQtBLRnWRvaq+4omK1UEugtQp/USrGiI1v762sDy3id3aor7bRC9ETyeot6lMHHrWoZ5hjUM1Qc=\ntrusted comment: timestamp:1791649051\tfile:payload\tversion:2.0.0\nDDq2CLOEl5cQmC2eJRHlnZPVViOZsu1CjpPKQoei4A/XBfkDqGO0B+QMrcrHgEQ5qV3mne75tdFWhJpqUXh9AA==";

fn manifest(version: &str) -> Value {
    json!({
        "version": version,
        "platforms": {
            "test-target": {
                "url": "https://example.invalid/package",
                "signature": STANDARD.encode(SIGNATURE)
            }
        }
    })
}

fn restored_update(metadata: Value) -> Update {
    restored_update_with_key(metadata, PUBLIC_KEY)
}

fn restored_update_with_key(metadata: Value, public_key: &str) -> Update {
    let mut context = tauri::test::mock_context(tauri::test::noop_assets());
    context.config_mut().plugins.0.insert(
        "updater".into(),
        json!({ "pubkey": STANDARD.encode(public_key) }),
    );
    let app = tauri::test::mock_builder()
        .plugin(
            tauri_plugin_updater::Builder::new()
                .pubkey(STANDARD.encode(public_key))
                .build(),
        )
        .build(context)
        .unwrap();
    app.updater_builder()
        .target("test-target")
        .executable_path("runtime-path/app")
        .no_proxy()
        .configure_client(|_| panic!("unexpected network request"))
        .endpoints(vec!["https://example.invalid/update".parse().unwrap()])
        .unwrap()
        .build()
        .unwrap()
        .restore_update(metadata)
        .unwrap()
        .unwrap()
}

#[test]
fn cached_update_accepts_the_public_signed_payload_and_rejects_tampering() {
    let update = restored_update(manifest("2.0.0"));
    update.verify(b"test").unwrap();
    assert!(matches!(
        update.verify(b"tampered"),
        Err(Error::Minisign(_))
    ));
}

#[test]
fn installation_rejects_tampered_bytes_before_platform_installation() {
    let update = restored_update(manifest("2.0.0"));
    assert!(matches!(
        update.install(b"tampered"),
        Err(Error::Minisign(_))
    ));
}

#[test]
fn cached_metadata_cannot_inflate_the_version_of_a_signed_artifact() {
    let update = restored_update(manifest("9.9.9"));
    assert!(matches!(
        update.verify(b"test"),
        Err(Error::SignedVersionMismatch { .. })
    ));
}

#[test]
fn cached_metadata_cannot_override_the_runtime_trust_key() {
    let mut metadata = manifest("2.0.0");
    metadata["config"] = json!({ "pubkey": "untrusted-key" });
    metadata["extract_path"] = json!("untrusted-path");
    let update = restored_update(metadata);
    update.verify(b"test").unwrap();
}

#[test]
fn legacy_unversioned_signature_is_rejected_even_when_metadata_requests_compatibility() {
    let public_key = "untrusted comment: minisign public key E7620F1842B4E81F\nRWQf6LRCGA9i53mlYecO4IzT51TGPpvWucNSCh1CBM0QTaLn73Y7GFO3";
    let signature = "untrusted comment: signature from minisign secret key\nRUQf6LRCGA9i559r3g7V1qNyJDApGip8MfqcadIgT9CuhV3EMhHoN1mGTkUidF/z7SrlQgXdy8ofjb7bNJJylDOocrCo8KLzZwo=\ntrusted comment: timestamp:1633700835\tfile:test\tprehashed\nwLMDjy9FLAuxZ3q4NlEvkgtyhrr0gtTu6KC4KBJdITbbOeAi1zBIYo0v4iTgt8jJpIidRJnp94ABQkJAgAooBQ==";
    let mut metadata = manifest("2.0.0");
    metadata["platforms"]["test-target"]["signature"] = json!(STANDARD.encode(signature));
    metadata["config"] = json!({ "requireSignedVersion": false });
    let update = restored_update_with_key(metadata, public_key);
    assert!(matches!(
        update.verify(b"test"),
        Err(Error::MissingSignedVersion)
    ));
    assert!(matches!(
        update.install(b"test"),
        Err(Error::MissingSignedVersion)
    ));
}

#[test]
fn version_bound_signature_is_accepted_when_base_configuration_allows_legacy_signatures() {
    let mut context = tauri::test::mock_context(tauri::test::noop_assets());
    context.config_mut().plugins.0.insert(
        "updater".into(),
        json!({
            "pubkey": STANDARD.encode(PUBLIC_KEY),
            "requireSignedVersion": false,
            "endpoints": ["https://example.invalid/update"]
        }),
    );
    let app = tauri::test::mock_builder()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .build(context)
        .unwrap();
    let update = app
        .updater_builder()
        .target("test-target")
        .build()
        .unwrap()
        .restore_update(manifest("2.0.0"))
        .unwrap()
        .unwrap();
    update.verify(b"test").unwrap();
}
