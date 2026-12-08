//! A single COM worker serializes recording, configuration and recovery operations.
use super::output_mute_state::{MuteController, MuteStatus, WINDOWS_MARKER};
use super::output_mute_windows_endpoint::CoreAudioEndpoint;
use std::sync::{mpsc, Mutex};
use std::time::Duration;
use tauri::{Emitter, Manager};
use windows::Win32::System::Com::{CoInitializeEx, CoUninitialize, COINIT_MULTITHREADED};

const RESPONSE_TIMEOUT: Duration = Duration::from_secs(3);

enum Command {
    Recording(bool),
    Enabled(bool),
    Status(mpsc::Sender<MuteStatus>),
    Resolve(bool, mpsc::Sender<Result<MuteStatus, String>>),
    Shutdown(mpsc::Sender<()>),
}

#[derive(Default)]
pub struct WindowsMuteWorker(Mutex<Option<mpsc::Sender<Command>>>);

pub fn initialize(app: &tauri::AppHandle, enabled: bool) {
    app.manage(WindowsMuteWorker::default());
    let Ok(directory) = app.path().app_data_dir() else {
        return;
    };
    let marker = directory.join(WINDOWS_MARKER);
    let (sender, receiver) = mpsc::channel();
    let handle = app.clone();
    let started = std::thread::Builder::new()
        .name("background-audio-mute".into())
        .spawn(move || {
            // S_OK and S_FALSE both require exactly one CoUninitialize on the initializing thread.
            let initialized = unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) }.is_ok();
            {
                let adapter = CoreAudioEndpoint::new(initialized);
                let available = adapter.available();
                let mut controller = MuteController::new(adapter, marker, enabled);
                if !available {
                    controller.report_error("com");
                }
                let mut published = None;
                loop {
                    let status = controller.status();
                    if published.as_ref() != Some(&status) {
                        let _ = handle.emit_to("main", "background-audio-mute:status", &status);
                        published = Some(status);
                    }
                    let first = match receiver.recv_timeout(controller.wait_duration()) {
                        Ok(command) => Some(command),
                        Err(mpsc::RecvTimeoutError::Timeout) => None,
                        Err(mpsc::RecvTimeoutError::Disconnected) => {
                            controller.shutdown();
                            break;
                        }
                    };
                    let mut stopping = false;
                    if let Some(command) = first {
                        stopping = handle_command(&mut controller, command);
                    }
                    // Process queued stop/disable commands before a due delayed mute. This also
                    // avoids briefly muting after a short recording whose stop is already queued.
                    while !stopping {
                        match receiver.try_recv() {
                            Ok(command) => stopping = handle_command(&mut controller, command),
                            Err(mpsc::TryRecvError::Empty) => break,
                            Err(mpsc::TryRecvError::Disconnected) => {
                                controller.shutdown();
                                stopping = true;
                            }
                        }
                    }
                    if stopping {
                        break;
                    }
                    controller.tick();
                }
            } // controller, callback, endpoints and enumerator drop BEFORE apartment teardown.
            if initialized {
                unsafe {
                    CoUninitialize();
                }
            }
        });
    if started.is_ok() {
        *app.state::<WindowsMuteWorker>()
            .0
            .lock()
            .unwrap_or_else(|e| e.into_inner()) = Some(sender);
    } else {
        tracing::warn!(
            platform = "windows",
            stage = "worker",
            "Background mute unavailable"
        );
    }
}

fn handle_command(controller: &mut MuteController<CoreAudioEndpoint>, command: Command) -> bool {
    match command {
        Command::Recording(value) => controller.recording_changed(value),
        Command::Enabled(value) => controller.enabled_changed(value),
        Command::Status(reply) => {
            let _ = reply.send(controller.status());
        }
        Command::Resolve(restore, reply) => {
            let result = controller
                .resolve_recovery(restore)
                .map(|_| controller.status());
            let _ = reply.send(result);
        }
        Command::Shutdown(reply) => {
            controller.shutdown();
            let _ = reply.send(());
            return true;
        }
    }
    false
}

fn send(app: &tauri::AppHandle, command: Command) -> Result<(), String> {
    let state = app.try_state::<WindowsMuteWorker>().ok_or("worker")?;
    let sender = state.0.lock().map_err(|_| "worker")?;
    sender
        .as_ref()
        .ok_or("worker")?
        .send(command)
        .map_err(|_| "worker".into())
}

pub fn recording_changed(app: &tauri::AppHandle, recording: bool) {
    let _ = send(app, Command::Recording(recording));
}

pub fn enabled_changed(app: &tauri::AppHandle, enabled: bool) {
    let _ = send(app, Command::Enabled(enabled));
}

pub fn status(app: &tauri::AppHandle) -> Result<MuteStatus, String> {
    let (sender, receiver) = mpsc::channel();
    send(app, Command::Status(sender))?;
    receiver
        .recv_timeout(RESPONSE_TIMEOUT)
        .map_err(|_| "worker timeout".into())
}

pub fn resolve(app: &tauri::AppHandle, restore: bool) -> Result<MuteStatus, String> {
    let (sender, receiver) = mpsc::channel();
    send(app, Command::Resolve(restore, sender))?;
    receiver
        .recv_timeout(RESPONSE_TIMEOUT)
        .map_err(|_| "worker timeout")?
}

pub fn shutdown(app: &tauri::AppHandle) {
    let (sender, receiver) = mpsc::channel();
    if send(app, Command::Shutdown(sender)).is_ok() {
        let _ = receiver.recv_timeout(RESPONSE_TIMEOUT);
    }
}
