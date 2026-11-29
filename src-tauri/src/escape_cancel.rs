//! Temporary Escape cancellation for unfinished dictation before output starts.

use crate::hotkey::HotkeyRegistrationPlan;
use crate::pipeline::{PipelineHandle, PipelineState};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{mpsc, Mutex};
use tauri::{Emitter, Manager};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Shortcut, ShortcutState};

pub struct EscapeCancel {
    recording: AtomicBool,
    dictation_pending: AtomicBool,
    answer_visible: AtomicBool,
    answer_generation: AtomicU64,
    paused: AtomicBool,
    wake: Mutex<mpsc::Sender<()>>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum CancelTarget {
    Dictation,
    Ask,
}

fn escape_shortcut() -> Shortcut {
    Shortcut::new(None, Code::Escape)
}

fn is_plain_escape(shortcut: &Shortcut) -> bool {
    let escape = escape_shortcut();
    shortcut.mods == escape.mods && shortcut.key == escape.key
}

/// A user who bound plain Escape to a role keeps it; the temporary cancel key steps aside.
fn user_owns_escape(plan: &HotkeyRegistrationPlan) -> bool {
    crate::hotkey::role_for_global_shortcut(plan, &escape_shortcut()).is_some()
}

fn cancel_target(pipeline: PipelineState, ask_recording: bool) -> Option<CancelTarget> {
    if dictation_is_cancellable(pipeline) {
        Some(CancelTarget::Dictation)
    } else if ask_recording {
        Some(CancelTarget::Ask)
    } else {
        None
    }
}

fn dictation_is_cancellable(state: PipelineState) -> bool {
    matches!(
        state,
        PipelineState::Preparing
            | PipelineState::Recording
            | PipelineState::Transcribing
            | PipelineState::Polishing
    )
}

/// The hotkey recorder pauses global shortcuts and needs Escape for itself.
fn wants_escape(recording: bool, paused: bool) -> bool {
    recording && !paused
}

fn current_plan(app: &tauri::AppHandle) -> HotkeyRegistrationPlan {
    app.try_state::<crate::HotkeyRoleCache>()
        .map(|cache| cache.0.lock().unwrap_or_else(|e| e.into_inner()).clone())
        .unwrap_or_default()
}

/// Registration blocks on the main thread and the shortcut handler runs under the plugin lock,
/// so the temporary key is (un)registered from this worker, never from those contexts.
pub fn install(app: &tauri::AppHandle) {
    let (tx, rx) = mpsc::channel::<()>();
    app.manage(EscapeCancel {
        recording: AtomicBool::new(false),
        dictation_pending: AtomicBool::new(false),
        answer_visible: AtomicBool::new(false),
        answer_generation: AtomicU64::new(0),
        paused: AtomicBool::new(false),
        wake: Mutex::new(tx),
    });
    let app = app.clone();
    let spawned = std::thread::Builder::new()
        .name("opentypeless-escape-cancel".to_string())
        .spawn(move || {
            while rx.recv().is_ok() {
                while rx.try_recv().is_ok() {}
                sync_registration(&app);
            }
        });
    if let Err(error) = spawned {
        tracing::warn!("Failed to start the Escape cancel worker: {error}");
    }
}

fn sync_registration(app: &tauri::AppHandle) {
    let Some(state) = app.try_state::<EscapeCancel>() else {
        return;
    };
    let want = wants_escape(
        state.recording.load(Ordering::SeqCst)
            || state.dictation_pending.load(Ordering::SeqCst)
            || state.answer_visible.load(Ordering::SeqCst),
        state.paused.load(Ordering::SeqCst),
    );
    if user_owns_escape(&current_plan(app)) {
        return;
    }
    let shortcuts = app.global_shortcut();
    let escape = escape_shortcut();
    if want == shortcuts.is_registered(escape) {
        return;
    }
    let result = if want {
        shortcuts.register(escape)
    } else {
        shortcuts.unregister(escape)
    };
    if let Err(error) = result {
        tracing::warn!(want, "Failed to update the Escape cancel shortcut: {error}");
    }
}

fn wake<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    if let Some(state) = app.try_state::<EscapeCancel>() {
        let _ = state
            .wake
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .send(());
    }
}

/// Called whenever the dictation or Ask pipeline changes state.
pub fn on_ask_changed(app: &tauri::AppHandle, pipeline: PipelineState) {
    if let Some(state) = app.try_state::<EscapeCancel>() {
        state.recording.store(
            matches!(
                pipeline,
                PipelineState::AskRecording | PipelineState::AskThinking
            ),
            Ordering::SeqCst,
        );
        wake(app);
    }
}

pub fn on_pipeline_changed(app: &tauri::AppHandle, pipeline: PipelineState) {
    if let Some(state) = app.try_state::<EscapeCancel>() {
        state
            .dictation_pending
            .store(dictation_is_cancellable(pipeline), Ordering::SeqCst);
        wake(app);
    }
}

/// Re-registering the configured hotkeys drops every global shortcut, including this one,
/// and ends any hotkey-recorder pause.
pub fn resync(app: &tauri::AppHandle) {
    set_paused(app, false);
}

pub fn set_paused<R: tauri::Runtime>(app: &tauri::AppHandle<R>, paused: bool) {
    if let Some(state) = app.try_state::<EscapeCancel>() {
        state.paused.store(paused, Ordering::SeqCst);
        wake(app);
    }
}

pub(crate) fn on_answer_visibility_changed<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
    visible: bool,
) {
    if let Some(state) = app.try_state::<EscapeCancel>() {
        state.answer_generation.fetch_add(1, Ordering::SeqCst);
        state.answer_visible.store(visible, Ordering::SeqCst);
        wake(app);
    }
}

fn close_visible_ask_result(app: &tauri::AppHandle) -> bool {
    let Some(window) = app.get_webview_window("ask") else {
        return false;
    };
    if !window.is_visible().unwrap_or(false) {
        return false;
    }
    let Some(state) = app.try_state::<EscapeCancel>() else {
        return false;
    };
    let generation = state.answer_generation.load(Ordering::SeqCst);
    let handle = app.clone();
    app.run_on_main_thread(move || {
        let state = handle.state::<EscapeCancel>();
        if state.paused.load(Ordering::SeqCst)
            || state.answer_generation.load(Ordering::SeqCst) != generation
        {
            return;
        }
        let Some(window) = handle.get_webview_window("ask") else {
            return;
        };
        if window.is_visible().unwrap_or(false) {
            if let Err(error) = crate::dismiss_ask_result_window(&window) {
                tracing::warn!("Could not close Ask result: {error}");
            }
        }
    })
    .is_ok()
}

/// Returns true when the event was the temporary Escape key, so it never falls back to a role.
pub fn handle_shortcut(app: &tauri::AppHandle, shortcut: &Shortcut, state: ShortcutState) -> bool {
    if !is_plain_escape(shortcut) || user_owns_escape(&current_plan(app)) {
        return false;
    }
    if state != ShortcutState::Pressed {
        return true;
    }
    if app
        .try_state::<EscapeCancel>()
        .is_some_and(|cancel| cancel.paused.load(Ordering::SeqCst))
    {
        return true;
    }
    if close_visible_ask_result(app) {
        return true;
    }
    if let Some(practice) = app.try_state::<crate::practice::PracticeState>() {
        if practice.capsule_snapshot().is_some() {
            practice.cancel_current();
            return true;
        }
    }
    let pipeline = app.state::<PipelineHandle>();
    let ask = app.state::<crate::commands::ask::AskDictationState>();
    let Some(target) = cancel_target(pipeline.current_state(), ask.is_busy()) else {
        return true;
    };
    // Shown first so the stored take's Undo can attach to this alert.
    let _ = app.emit(
        "capsule:alert",
        serde_json::json!({ "kind": "transcript_cancelled" }),
    );
    match target {
        CancelTarget::Dictation => pipeline.dismiss(),
        CancelTarget::Ask => {
            let _ = crate::commands::ask::abort_ask_dictation(app.clone(), ask);
        }
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;
    use tauri_plugin_global_shortcut::Modifiers;

    #[test]
    fn every_ask_popup_entry_updates_escape_visibility_at_the_shared_show_boundary() {
        let source = include_str!("lib.rs");
        let show = source
            .split("pub fn show_ask_popup_window")
            .nth(1)
            .unwrap()
            .split("fn take_ask_return_target")
            .next()
            .unwrap();
        assert!(show.contains("escape_cancel::on_answer_visibility_changed(handle, true)"));
    }

    #[test]
    fn a_visible_answer_receives_escape_without_requiring_webview_focus() {
        let source = include_str!("escape_cancel.rs");
        let handler = source
            .split("pub fn handle_shortcut(")
            .nth(1)
            .unwrap()
            .split("#[cfg(test)]")
            .next()
            .unwrap();
        assert!(handler.contains("close_visible_ask_result(app)"));
        let close = source
            .split("fn close_visible_ask_result(")
            .nth(1)
            .unwrap()
            .split("/// Returns true")
            .next()
            .unwrap();
        assert!(close.contains("window.is_visible()"));
        assert!(!close.contains("window.is_focused()"));
        assert!(close.contains("dismiss_ask_result_window"));
        assert!(close.contains("!= generation"));
    }

    #[test]
    fn unfinished_dictation_is_cancelled_before_output_begins() {
        assert_eq!(
            cancel_target(PipelineState::Recording, false),
            Some(CancelTarget::Dictation)
        );
        assert_eq!(
            cancel_target(PipelineState::Idle, true),
            Some(CancelTarget::Ask)
        );
        for state in [
            PipelineState::Preparing,
            PipelineState::Transcribing,
            PipelineState::Polishing,
        ] {
            assert_eq!(
                cancel_target(state, false),
                Some(CancelTarget::Dictation),
                "{state:?}"
            );
        }
        for state in [PipelineState::Idle, PipelineState::Outputting] {
            assert_eq!(cancel_target(state, false), None, "{state:?}");
        }
    }

    #[test]
    fn the_hotkey_recorder_pause_keeps_escape_free() {
        assert!(wants_escape(true, false));
        assert!(!wants_escape(true, true));
        assert!(!wants_escape(false, false));
        assert!(!wants_escape(false, true));
    }

    #[test]
    fn ask_thinking_keeps_its_cancel_entry_without_extending_audio_mute() {
        let source = include_str!("commands/ask.rs");
        let publish = source
            .split("pub(crate) fn emit_capsule_state(")
            .nth(1)
            .unwrap()
            .split("\n}\n")
            .next()
            .unwrap();
        assert!(publish.contains("escape_cancel::on_ask_changed(app, state)"));
        assert!(publish.contains("state == PipelineState::AskRecording"));
        assert_eq!(
            cancel_target(PipelineState::Idle, true),
            Some(CancelTarget::Ask)
        );
    }

    #[test]
    fn processing_states_keep_escape_registered_without_extending_background_mute() {
        let source = include_str!("pipeline.rs");
        let publish = source
            .split("fn publish_state(&self, new_state: PipelineState)")
            .nth(1)
            .unwrap()
            .split("if new_state == PipelineState::Idle")
            .next()
            .unwrap();
        assert!(publish.contains("escape_cancel::on_pipeline_changed(&self.app_handle, new_state)"));
        assert!(publish.contains("new_state == PipelineState::Recording"));
        for state in [
            PipelineState::Preparing,
            PipelineState::Recording,
            PipelineState::Transcribing,
            PipelineState::Polishing,
        ] {
            assert!(wants_escape(dictation_is_cancellable(state), false));
            assert!(!wants_escape(dictation_is_cancellable(state), true));
        }
        assert!(!dictation_is_cancellable(PipelineState::Outputting));
        assert!(!dictation_is_cancellable(PipelineState::Idle));
    }

    #[test]
    fn modified_escape_is_not_the_cancel_key() {
        assert!(is_plain_escape(&Shortcut::new(None, Code::Escape)));
        assert!(!is_plain_escape(&Shortcut::new(
            Some(Modifiers::SHIFT),
            Code::Escape
        )));
        assert!(!is_plain_escape(&Shortcut::new(None, Code::Space)));
    }

    #[test]
    fn a_user_escape_binding_keeps_priority_over_cancel() {
        let plan = |dictation: &str| {
            crate::hotkey::hotkey_registration_plan_from_config_for_platform(
                &crate::storage::HotkeyConfig::from_legacy(dictation, "", "toggle"),
                "linux",
            )
            .unwrap()
        };
        assert!(!user_owns_escape(&plan("Alt+Space")));
        assert!(user_owns_escape(&plan("Escape")));
    }
}
