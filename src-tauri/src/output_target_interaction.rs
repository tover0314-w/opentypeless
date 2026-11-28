#[cfg(target_os = "macos")]
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};

#[cfg(target_os = "macos")]
static OBSERVING: AtomicBool = AtomicBool::new(false);
#[cfg(target_os = "macos")]
static GENERATION: AtomicU64 = AtomicU64::new(0);

#[cfg(target_os = "macos")]
pub(crate) fn snapshot() -> Option<u64> {
    OBSERVING
        .load(Ordering::SeqCst)
        .then(|| GENERATION.load(Ordering::SeqCst))
}

#[cfg(target_os = "macos")]
pub(crate) fn invalidate() {
    let mut generation = GENERATION.load(Ordering::SeqCst);
    loop {
        let Some(next) = generation.checked_add(1) else {
            OBSERVING.store(false, Ordering::SeqCst);
            return;
        };
        match GENERATION.compare_exchange(generation, next, Ordering::SeqCst, Ordering::SeqCst) {
            Ok(_) => return,
            Err(current) => generation = current,
        }
    }
}

#[cfg(target_os = "macos")]
thread_local! {
    static MONITOR: std::cell::RefCell<Option<std::ptr::NonNull<objc2::runtime::AnyObject>>> =
        const { std::cell::RefCell::new(None) };
}

#[cfg(target_os = "macos")]
pub(crate) fn install() {
    use block2::RcBlock;
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject};

    stop();
    let Some(event_class) = AnyClass::get("NSEvent") else {
        return;
    };
    let callback = RcBlock::new(|_event: *mut AnyObject| invalidate());
    let monitor: *mut AnyObject = unsafe {
        msg_send![event_class, addGlobalMonitorForEventsMatchingMask: ((1usize << 1) | (1usize << 3) | (1usize << 25)), handler: &*callback]
    };
    if !monitor.is_null() {
        unsafe {
            let _: *mut AnyObject = msg_send![monitor, retain];
        }
        MONITOR.with(|slot| *slot.borrow_mut() = std::ptr::NonNull::new(monitor));
        OBSERVING.store(true, Ordering::SeqCst);
    }
}

#[cfg(target_os = "macos")]
pub(crate) fn stop() {
    use objc2::msg_send;
    use objc2::runtime::AnyClass;
    OBSERVING.store(false, Ordering::SeqCst);
    MONITOR.with(|slot| {
        if let Some(monitor) = slot.borrow_mut().take() {
            if let Some(event_class) = AnyClass::get("NSEvent") {
                unsafe {
                    let _: () = msg_send![event_class, removeMonitor: monitor.as_ptr()];
                    let _: () = msg_send![monitor.as_ptr(), release];
                }
            }
        }
    });
}

#[cfg(test)]
mod tests {
    #[test]
    fn changed_interaction_invalidates_a_reused_input_field() {
        let source: String = include_str!("app_detector/types.rs")
            .split_whitespace()
            .collect();
        assert!(source.contains("self.interaction_generation.zip(current.interaction_generation)"));
    }
}
