#[path = "../src/hotkey_controller.rs"]
#[allow(dead_code)]
mod hotkey_controller;
#[path = "../src/input_configuration.rs"]
#[allow(dead_code)]
mod input_configuration;
#[path = "../src/input_session.rs"]
#[allow(dead_code)]
mod input_session;
#[path = "../src/shortcut_lease.rs"]
#[allow(dead_code)]
mod shortcut_lease;

use hotkey_controller::{BindingRegistration, HotkeySupervisor};
use input_configuration::InputConfiguration;
use input_session::{InputAction, InputBinding, InputMode, VoiceRole};

#[test]
fn repeated_shortcut_edits_restore_both_registration_and_recording_state() {
    let supervisor = HotkeySupervisor::default();
    let initial_generation = supervisor.begin_registration_attempt();
    assert!(supervisor.record_binding_results(
        initial_generation,
        vec![BindingRegistration {
            role: "dictation".into(),
            index: 0,
            error: None,
        }],
    ));
    supervisor.record_registration_success(initial_generation);
    let mut input = InputConfiguration::<String, String>::default();
    input.stage_installation(
        initial_generation,
        "Fn".into(),
        vec![InputBinding {
            role: VoiceRole::Dictation,
            binding_id: "Fn".into(),
            mode: InputMode::Toggle,
            revision: 0,
        }],
        vec!["Fn".into()],
    );
    assert!(input.publish_saved(initial_generation, &"Fn".into(), "initial".into()));

    for iteration in 0..40 {
        let capture_id = format!("capture-{iteration}");
        supervisor.acquire_capture("main", &capture_id).unwrap();
        input.suspend();
        assert!(!supervisor.role_actions_allowed("dictation"));
        let (lease, generation) = supervisor.begin_capture_resume(Some(&capture_id)).unwrap();
        assert!(supervisor.confirm_capture_released(lease.unwrap(), Some(false)));
        input.observe_physical_keys(Some(vec![]));
        let reservation = input.reserve_installation().unwrap();
        let shortcut = if iteration % 2 == 0 {
            "Ctrl+Shift+D"
        } else {
            "Fn"
        }
        .to_string();
        assert!(supervisor
            .run_if_current_generation(generation, || {
                input.stage_installation(
                    generation,
                    shortcut.clone(),
                    vec![InputBinding {
                        role: VoiceRole::Dictation,
                        binding_id: shortcut.clone(),
                        mode: InputMode::Toggle,
                        revision: 0,
                    }],
                    vec![shortcut.clone()],
                );
                assert!(supervisor.record_binding_results(
                    generation,
                    vec![BindingRegistration {
                        role: "dictation".into(),
                        index: 0,
                        error: None,
                    }],
                ));
            })
            .is_some());
        assert!(
            supervisor.finish_capture_registration(generation, lease, None, || {
                input.observe_physical_keys(Some(vec![]));
                input.resume();
                assert!(input.publish_saved(generation, &shortcut, shortcut.clone()));
            })
        );
        assert!(input.release_installation(reservation));
        assert!(supervisor.role_actions_allowed("dictation"));
        let actions = input.press_committed(&shortcut, VoiceRole::Dictation, 100);
        let [InputAction::Start { session_id, .. }] = actions.as_slice() else {
            panic!("Changed shortcut did not start recording");
        };
        input.release(&shortcut, 120);
        assert!(input.finish(*session_id));
    }
}
