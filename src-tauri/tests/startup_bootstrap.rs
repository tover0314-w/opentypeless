use opentypeless_lib::{storage, HotkeyRegistrationError};
use std::borrow::Cow;
use std::path::Path;
use tauri::utils::assets::{AssetKey, AssetsIter, CspHash};
use tauri::Manager;

#[path = "../src/startup.rs"]
mod startup;

const PAGE: &[u8] =
    b"<!doctype html><html><head></head><body><script src='/probe.js'></script></body></html>";
const PROBE: &[u8] = br#"
let nativeBlocked = 0, remoteBlocked = 0;
document.addEventListener('securitypolicyviolation', event => {
  if (event.effectiveDirective !== 'connect-src') return;
  if (event.blockedURI.startsWith('ipc:') || event.blockedURI.startsWith('http://ipc.localhost')) nativeBlocked++;
  if (event.blockedURI.startsWith('https://untrusted.example.test')) remoteBlocked++;
});
(async () => {
  const invoke = window.__TAURI_INTERNALS__.invoke;
  const errors = [];
  for (const [command, args] of [
    ['load_onboarding_completed', {}], ['get_config_commit', {}],
    ['get_history', {limit: 200, offset: 0}], ['get_dictionary', {}],
    ['get_correction_rules', {}], ['get_hotkey_registration_error', {}]
  ]) {
    try { await invoke(command, args); }
    catch (error) { errors.push(command + ': ' + String(error)); }
  }
  await fetch('https://untrusted.example.test/csp-probe').catch(() => {});
  await new Promise(resolve => setTimeout(resolve, 20));
  await invoke('startup_probe_result', {errors, nativeBlocked, remoteBlocked});
})().catch(error => console.error('startup probe failed', error));
"#;

struct ProbeAssets;
impl tauri::Assets<tauri::Wry> for ProbeAssets {
    fn get(&self, key: &AssetKey) -> Option<Cow<'_, [u8]>> {
        match key.as_ref().trim_start_matches('/') {
            "index.html" => Some(Cow::Borrowed(PAGE)),
            "probe.js" => Some(Cow::Borrowed(PROBE)),
            _ => None,
        }
    }
    fn iter(&self) -> Box<AssetsIter<'_>> {
        Box::new(
            [("index.html", PAGE), ("probe.js", PROBE)]
                .into_iter()
                .map(|(path, bytes)| (Cow::Borrowed(path), Cow::Borrowed(bytes))),
        )
    }
    fn csp_hashes(&self, _: &AssetKey) -> Box<dyn Iterator<Item = CspHash<'_>> + '_> {
        Box::new(std::iter::empty())
    }
}

#[tauri::command]
fn startup_probe_result(
    app: tauri::AppHandle,
    errors: Vec<String>,
    native_blocked: u32,
    remote_blocked: u32,
) {
    println!("first-page reads: {errors:?}; native CSP violations: {native_blocked}; blocked remote connections: {remote_blocked}");
    app.exit(
        if errors.is_empty() && native_blocked == 0 && remote_blocked > 0 {
            0
        } else {
            1
        },
    );
}

fn run_case(case: &str, directory: &Path) {
    std::fs::create_dir_all(directory).unwrap();
    let settings = directory.join("settings.json");
    let bytes = if case == "invalid-settings" {
        br#"{"onboarding_completed":"invalid"}"#.as_slice()
    } else {
        br#"{"onboarding_completed":true}"#.as_slice()
    };
    std::fs::write(&settings, bytes).unwrap();
    let mut context = tauri::test::mock_context(ProbeAssets);
    context.config_mut().identifier =
        format!("com.opentypeless.startup.{}", uuid::Uuid::new_v4().simple());
    context.config_mut().app.app_directories_override =
        Some(tauri::utils::config::AppDirectoriesOverride::Root(
            directory.to_string_lossy().into_owned().into(),
        ));
    context
        .config_mut()
        .app
        .windows
        .push(tauri::utils::config::WindowConfig {
            label: "main".into(),
            visible: false,
            ..Default::default()
        });
    let production: tauri::utils::config::Config =
        serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
    context.config_mut().app.security.csp = production.app.security.csp.clone();
    context.config_mut().app.security.dev_csp = production.app.security.csp;
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::default().build())
        .setup(|_| {
            std::thread::sleep(std::time::Duration::from_millis(500));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            opentypeless_lib::commands::config::load_onboarding_completed,
            opentypeless_lib::commands::config::get_config_commit,
            opentypeless_lib::commands::history::get_history,
            opentypeless_lib::commands::dictionary::get_dictionary,
            opentypeless_lib::commands::dictionary::get_correction_rules,
            opentypeless_lib::commands::misc::get_hotkey_registration_error,
            startup_probe_result
        ]);
    let result = startup::build(builder, context);
    if case == "invalid-settings" {
        assert!(
            result.is_err(),
            "invalid settings must fail before renderer/database startup"
        );
        assert!(!directory.join("opentypeless.db").exists());
        assert_eq!(std::fs::read(settings).unwrap(), bytes);
        println!("invalid settings rejected before database creation");
        return;
    }
    let app = result.unwrap();
    assert!(
        app.webview_windows().is_empty(),
        "configured renderers must not exist yet"
    );
    let config = app.state::<storage::ConfigManager>();
    assert!(app.try_state::<HotkeyRegistrationError>().is_some());
    tauri::async_runtime::block_on(async {
        let commit = opentypeless_lib::commands::config::get_config_commit(config)
            .await
            .unwrap();
        assert_eq!(commit.revision, 0);
        assert!(app
            .state::<storage::HistoryStore>()
            .list(200, 0)
            .await
            .unwrap()
            .is_empty());
        let dictionary = app.state::<storage::DictionaryStore>();
        assert!(dictionary.list().await.unwrap().is_empty());
        assert!(dictionary.correction_rules().await.unwrap().is_empty());
    });
    assert_eq!(
        opentypeless_lib::commands::misc::get_hotkey_registration_error(app.state()),
        None
    );
    println!("first startup reads succeeded before configured WebViews exist");
    if case == "first-page-csp" {
        std::thread::spawn(|| {
            std::thread::sleep(std::time::Duration::from_secs(15));
            eprintln!("first-page startup/CSP probe timed out");
            std::process::exit(1);
        });
        app.run(|_, _| {});
    }
}

fn main() {
    #[cfg(target_os = "linux")]
    if std::env::var_os("DISPLAY").is_none() && std::env::var_os("WAYLAND_DISPLAY").is_none() {
        println!("startup bootstrap native test requires a display on Linux; macOS/Windows run on the process main thread");
        return;
    }
    let args = std::env::args().collect::<Vec<_>>();
    if args.get(1).is_some_and(|arg| arg == "--startup-case") {
        run_case(&args[2], Path::new(&args[3]));
        return;
    }
    // Each case gets a fresh native event loop on the process main thread.
    // Fixtures are isolated from the installed app, including its credential store.
    for case in ["first-read", "invalid-settings", "first-page-csp"] {
        let directory =
            std::env::temp_dir().join(format!("opentypeless-startup-{}", uuid::Uuid::new_v4()));
        let status = std::process::Command::new(std::env::current_exe().unwrap())
            .arg("--startup-case")
            .arg(case)
            .arg(&directory)
            .status()
            .unwrap();
        assert!(status.success(), "startup bootstrap case failed: {case}");
    }
}
