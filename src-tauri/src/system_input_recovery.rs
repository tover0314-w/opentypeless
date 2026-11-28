#[cfg(any(target_os = "macos", test))]
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;
use tokio::sync::Notify;

#[cfg(any(target_os = "macos", test))]
static TARGET_EPOCH: AtomicU64 = AtomicU64::new(0);

#[cfg(target_os = "macos")]
pub(crate) fn target_epoch() -> u64 {
    TARGET_EPOCH.load(Ordering::SeqCst)
}

#[derive(Default)]
pub(crate) struct SystemInputRecovery {
    wake: Notify,
}

impl SystemInputRecovery {
    #[cfg(any(target_os = "macos", test))]
    pub(crate) fn request(&self) {
        TARGET_EPOCH.fetch_add(1, Ordering::SeqCst);
        self.wake.notify_one();
    }

    pub(crate) async fn wait(&self, delay: Duration) {
        tokio::select! {
            _ = self.wake.notified() => {},
            _ = tokio::time::sleep(delay) => {},
        }
    }
}

#[cfg(target_os = "macos")]
thread_local! {
    static OBSERVERS: std::cell::RefCell<Vec<std::ptr::NonNull<objc2::runtime::AnyObject>>> =
        const { std::cell::RefCell::new(Vec::new()) };
}

#[cfg(target_os = "macos")]
pub(crate) fn install(app: &tauri::AppHandle) {
    use block2::RcBlock;
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject};
    use tauri::Manager;

    stop();
    let Some(workspace_class) = AnyClass::get("NSWorkspace") else {
        return;
    };
    let Some(string_class) = AnyClass::get("NSString") else {
        return;
    };
    let workspace: *mut AnyObject = unsafe { msg_send![workspace_class, sharedWorkspace] };
    if workspace.is_null() {
        return;
    }
    let center: *mut AnyObject = unsafe { msg_send![workspace, notificationCenter] };
    if center.is_null() {
        return;
    }
    for name in [
        "NSWorkspaceWillSleepNotification",
        "NSWorkspaceSessionDidResignActiveNotification",
        "NSWorkspaceDidWakeNotification",
        "NSWorkspaceSessionDidBecomeActiveNotification",
    ] {
        let Ok(name) = std::ffi::CString::new(name) else {
            continue;
        };
        let notification_name: *mut AnyObject =
            unsafe { msg_send![string_class, stringWithUTF8String: name.as_ptr()] };
        if notification_name.is_null() {
            continue;
        }
        let handle = app.clone();
        let callback = RcBlock::new(move |_notification: *mut AnyObject| {
            crate::output_target_interaction::invalidate();
            if let Some(recovery) = handle.try_state::<SystemInputRecovery>() {
                recovery.request();
            }
        });
        let observer: *mut AnyObject = unsafe {
            msg_send![center, addObserverForName: notification_name, object: std::ptr::null::<AnyObject>(), queue: std::ptr::null::<AnyObject>(), usingBlock: &*callback]
        };
        if let Some(observer) = std::ptr::NonNull::new(observer) {
            unsafe {
                let _: *mut AnyObject = msg_send![observer.as_ptr(), retain];
            }
            OBSERVERS.with(|observers| observers.borrow_mut().push(observer));
        }
    }
}

#[cfg(target_os = "macos")]
pub(crate) fn stop() {
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject};

    let Some(workspace_class) = AnyClass::get("NSWorkspace") else {
        return;
    };
    let workspace: *mut AnyObject = unsafe { msg_send![workspace_class, sharedWorkspace] };
    if workspace.is_null() {
        return;
    }
    let center: *mut AnyObject = unsafe { msg_send![workspace, notificationCenter] };
    if center.is_null() {
        return;
    }
    OBSERVERS.with(|observers| {
        for observer in observers.borrow_mut().drain(..) {
            unsafe {
                let _: () = msg_send![center, removeObserver: observer.as_ptr()];
                let _: () = msg_send![observer.as_ptr(), release];
            }
        }
    });
}

#[cfg(test)]
mod tests {
    #[tokio::test(start_paused = true)]
    async fn wake_before_wait_triggers_immediate_health_check() {
        let recovery = super::SystemInputRecovery::default();
        recovery.request();
        let started = tokio::time::Instant::now();
        recovery.wait(std::time::Duration::from_secs(3)).await;
        assert_eq!(started.elapsed(), std::time::Duration::ZERO);
    }

    #[tokio::test(start_paused = true)]
    async fn periodic_check_remains_available_without_system_notifications() {
        let recovery = super::SystemInputRecovery::default();
        let started = tokio::time::Instant::now();
        recovery.wait(std::time::Duration::from_secs(3)).await;
        assert_eq!(started.elapsed(), std::time::Duration::from_secs(3));
    }

    #[test]
    fn production_supervisor_uses_the_wake_signal() {
        let source = include_str!("lib.rs");
        let supervisor = source
            .split("fn spawn_hotkey_supervisor(")
            .nth(1)
            .unwrap()
            .split("\n#[derive(")
            .next()
            .unwrap();
        assert!(supervisor.contains("SystemInputRecovery"));
        assert!(!supervisor.contains("tokio::time::sleep(delay).await"));
    }

    #[test]
    fn wake_notifications_only_request_existing_health_checks() {
        let source = include_str!("system_input_recovery.rs");
        let install = source
            .split("pub(crate) fn install(")
            .nth(1)
            .unwrap()
            .split("pub(crate) fn stop(")
            .next()
            .unwrap();
        assert!(install.contains("NSWorkspaceDidWakeNotification"));
        assert!(install.contains("NSWorkspaceSessionDidBecomeActiveNotification"));
        assert!(install.contains("recovery.request()"));
        assert!(!install.contains("start_recording"));
        assert!(!install.contains("abort_ask"));
        assert!(!install.contains("set_paused"));
    }

    #[test]
    fn system_transition_invalidates_old_targets_before_requesting_recovery() {
        let source = include_str!("system_input_recovery.rs");
        let callback = source
            .split("let callback = RcBlock::new(")
            .nth(1)
            .unwrap()
            .split("let observer:")
            .next()
            .unwrap();
        assert!(
            callback
                .find("output_target_interaction::invalidate()")
                .unwrap()
                < callback.find("recovery.request()").unwrap()
        );
        assert!(source.contains("NSWorkspaceWillSleepNotification"));
        assert!(source.contains("NSWorkspaceSessionDidResignActiveNotification"));
    }
}
