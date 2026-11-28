use super::{
    activate_pending_base, dispatch_native_base_edge, dispatch_native_combo_edge,
    dispatch_native_state_update, monitored_bindings_for_base, InputMode, NativeComboKey,
    NativeComboState, NativeHotkeyBinding, NativeHotkeyHandler, NativeHotkeyTrigger,
};
use crate::linux_keyboard::{Key, X11Keyboard};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::time::{Duration, Instant};

pub struct PlatformNativeMonitor {
    cancelled: Arc<AtomicBool>,
    worker: Option<std::thread::JoinHandle<()>>,
    observation: Arc<Mutex<Result<Vec<Key>, String>>>,
    state: Arc<Mutex<NativeComboState>>,
}

impl PlatformNativeMonitor {
    pub fn start(
        bindings: Vec<NativeHotkeyBinding>,
        _mode: InputMode,
        handler: NativeHotkeyHandler,
        dispatch_gate: Arc<crate::native_dispatch_gate::NativeDispatchGate>,
    ) -> Result<Self, String> {
        if std::env::var("OPENTYPELESS_EXPERIMENTAL_X11_HOTKEYS").as_deref() != Ok("1") {
            return Err("X11 RightAlt shortcuts are awaiting event-consumption validation".into());
        }
        let session = crate::platform::current_session_type();
        let bindings = monitored_bindings_for_base(bindings, NativeHotkeyTrigger::RightAlt);
        if bindings.is_empty() {
            return Err("Linux native shortcuts require right Alt bindings".into());
        }
        let cancelled = Arc::new(AtomicBool::new(false));
        let cancellation = cancelled.clone();
        let observation = Arc::new(Mutex::new(Err("X11 observation is starting".into())));
        let observed = observation.clone();
        let state = Arc::new(Mutex::new(NativeComboState {
            #[cfg(test)]
            mode: _mode,
            ..Default::default()
        }));
        let worker_state = state.clone();
        let (ready, startup) = mpsc::channel();
        let worker = std::thread::Builder::new()
            .name("opentypeless-x11-keyboard".into())
            .spawn(move || {
                let mut keyboard = match X11Keyboard::connect(&session) {
                    Ok(keyboard) => keyboard,
                    Err(error) => {
                        let _ = ready.send(Err(error));
                        return;
                    }
                };
                let initial = match keyboard.pressed_keys() {
                    Ok(keys) => keys,
                    Err(error) => {
                        let _ = ready.send(Err(error));
                        return;
                    }
                };
                let state = worker_state;
                let held = keyboard.held_keys(&initial);
                let combos = held
                    .iter()
                    .filter_map(|key| match key {
                        Key::LeftShift => Some(NativeComboKey::LeftShift),
                        Key::RightShift => Some(NativeComboKey::RightShift),
                        Key::Space => Some(NativeComboKey::Space),
                        _ => None,
                    })
                    .collect();
                state
                    .lock()
                    .unwrap()
                    .initialize_pressed(held.contains(&Key::RightAlt), combos);
                if !initial.is_empty() {
                    state.lock().unwrap().awaiting_release = true;
                }
                *observed.lock().unwrap() = Ok(held);
                if ready.send(Ok(())).is_err() {
                    return;
                }
                let mut pending_since = None;
                let mut last_health_check = Instant::now();
                while !cancellation.load(Ordering::SeqCst) {
                    match keyboard.poll() {
                        Ok(Some(edge)) => {
                            if let Ok(keys) = &mut *observed.lock().unwrap() {
                                keys.retain(|key| *key != edge.key);
                                if edge.pressed {
                                    keys.push(edge.key);
                                }
                            }
                            dispatch_native_state_update(&state, &handler, |state, collector| {
                                if dispatch_gate.is_paused() {
                                    state.suspend_actions();
                                }
                                match edge.key {
                                    Key::RightAlt => {
                                        let accepted = dispatch_native_base_edge(
                                            state,
                                            &bindings,
                                            NativeHotkeyTrigger::RightAlt,
                                            edge.pressed,
                                            collector,
                                        );
                                        pending_since =
                                            state.pending_base_press.then_some(Instant::now());
                                        accepted
                                    }
                                    key => dispatch_native_combo_edge(
                                        state,
                                        &bindings,
                                        NativeHotkeyTrigger::RightAlt,
                                        match key {
                                            Key::Space => NativeComboKey::Space,
                                            Key::LeftShift => NativeComboKey::LeftShift,
                                            Key::RightShift => NativeComboKey::RightShift,
                                            Key::RightAlt => unreachable!(),
                                        },
                                        edge.pressed,
                                        collector,
                                    ),
                                }
                            });
                        }
                        Ok(None) => std::thread::sleep(Duration::from_millis(2)),
                        Err(error) => {
                            *observed.lock().unwrap() = Err(error.clone());
                            tracing::warn!("X11 keyboard observation ended: {error}");
                            break;
                        }
                    }
                    if pending_since
                        .is_some_and(|started| started.elapsed() >= Duration::from_millis(200))
                    {
                        pending_since = None;
                        dispatch_native_state_update(&state, &handler, |state, collector| {
                            if dispatch_gate.is_paused() {
                                state.suspend_actions();
                                return false;
                            }
                            let generation = state.edge_generation;
                            activate_pending_base(
                                state,
                                &bindings,
                                NativeHotkeyTrigger::RightAlt,
                                generation,
                                collector,
                            )
                        });
                    }
                    if last_health_check.elapsed() >= Duration::from_millis(100) {
                        last_health_check = Instant::now();
                        match keyboard.pressed_keys() {
                            Ok(keys) => {
                                *observed.lock().unwrap() = Ok(keyboard.held_keys(&keys));
                            }
                            Err(error) => {
                                *observed.lock().unwrap() = Err(error);
                                break;
                            }
                        }
                    }
                    if state.lock().unwrap().awaiting_release {
                        match keyboard.pressed_keys() {
                            Ok(keys) if keys.is_empty() => {
                                let mut current = state.lock().unwrap();
                                current.base_pressed = false;
                                current.held_combos.clear();
                                current.awaiting_release = false;
                                current.pending_base_press = false;
                                for binding in &bindings {
                                    binding.held.held.store(false, Ordering::SeqCst);
                                }
                            }
                            Err(error) => {
                                *observed.lock().unwrap() = Err(error);
                                break;
                            }
                            _ => {}
                        }
                    }
                }
                *observed.lock().unwrap() = Err("X11 keyboard observation stopped".into());
            })
            .map_err(|error| error.to_string())?;
        let monitor = Self {
            cancelled,
            worker: Some(worker),
            observation,
            state,
        };
        match startup.recv_timeout(Duration::from_secs(3)) {
            Ok(Ok(())) => Ok(monitor),
            Ok(Err(error)) => {
                monitor.cancelled.store(true, Ordering::SeqCst);
                Err(error)
            }
            Err(_) => {
                monitor.cancelled.store(true, Ordering::SeqCst);
                Err("X11 keyboard observation startup timed out".into())
            }
        }
    }

    pub fn base_pressed(&self) -> Result<bool, String> {
        if self.cancelled.load(Ordering::SeqCst)
            || self
                .worker
                .as_ref()
                .is_none_or(|worker| worker.is_finished())
        {
            return Err("X11 keyboard observation is unavailable".into());
        }
        self.observation
            .lock()
            .unwrap_or_else(|error| error.into_inner())
            .as_ref()
            .map(|keys| keys.contains(&Key::RightAlt))
            .map_err(Clone::clone)
    }

    pub fn chord_pressed(&self) -> Result<bool, String> {
        self.base_pressed()?;
        self.observation
            .lock()
            .unwrap_or_else(|error| error.into_inner())
            .as_ref()
            .map(|keys| !keys.is_empty())
            .map_err(Clone::clone)
    }

    pub fn suspend_actions(&self) {
        self.state
            .lock()
            .unwrap_or_else(|error| error.into_inner())
            .suspend_actions();
    }
}

impl Drop for PlatformNativeMonitor {
    fn drop(&mut self) {
        self.cancelled.store(true, Ordering::SeqCst);
        if self
            .worker
            .as_ref()
            .is_some_and(|worker| worker.is_finished())
        {
            if let Some(worker) = self.worker.take() {
                let _ = worker.join();
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn paused_or_unknown_observation_is_not_reported_as_released() {
        let monitor = PlatformNativeMonitor {
            cancelled: Arc::new(AtomicBool::new(true)),
            worker: None,
            observation: Arc::new(Mutex::new(Ok(Vec::new()))),
            state: Arc::default(),
        };
        assert!(monitor.base_pressed().is_err());
        assert!(monitor.chord_pressed().is_err());
    }
}
