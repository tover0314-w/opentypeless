#![cfg(target_os = "windows")]

use std::sync::{Arc, Barrier};
use std::thread;

use tauri_runtime::{Runtime, RuntimeHandle};
use tauri_runtime_wry::Wry;

#[test]
fn concurrent_handle_clones_do_not_release_the_owner_thread_event_loop() {
    // No WebView, microphone, or unsafe application code is needed to exercise
    // tauri#15408. Keep the runtime alive until every worker has dropped its clones.
    let runtime = Wry::<()>::new_any_thread(Default::default()).unwrap();
    let handle = runtime.handle();
    const WORKERS: usize = 8;
    const ROUNDS: usize = 100_000;
    let start = Arc::new(Barrier::new(WORKERS + 1));

    thread::scope(|scope| {
        for _ in 0..WORKERS {
            let handle = handle.clone();
            let start = start.clone();
            scope.spawn(move || {
                start.wait();
                for _ in 0..ROUNDS {
                    drop(std::hint::black_box(handle.clone()));
                }
            });
        }
        start.wait();
        for _ in 0..ROUNDS {
            drop(std::hint::black_box(handle.clone()));
        }
    });

    // A surviving handle must not keep the main-thread-only target alive after
    // its owner is gone, or try to use it during a late callback.
    drop(runtime);
    assert!(handle.run_on_main_thread(|| {}).is_err());
    drop(handle.clone());
}
