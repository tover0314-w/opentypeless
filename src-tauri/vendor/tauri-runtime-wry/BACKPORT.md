# Owner-thread event-loop target backport

Base: published `tauri-runtime-wry 2.12.5`, crate SHA-256
`b8c14a025255cc9816d401635035075b09b6cc9973b7b8fd7b8fcb8753f30f92`,
upstream source commit `9319e539f34237035cb4693bed9246660bc0a926`.
Original manifests, source files and both license files are retained.

Only `src/lib.rs` is modified. Its ownership-related changes are copied from
[Tauri PR #15411](https://github.com/tauri-apps/tauri/pull/15411), merged as
`84af754a644920c333c365184d9aa31d688fd055`:

- `Wry` retains the strong event-loop target on its owner thread.
- Sendable `Context` clones contain an atomic `Weak` target and upgrade only
  during owner-thread dispatch.
- Runtime monitor/cursor queries use the owned event loop. Handle display
  queries are marshalled to the owner thread.

The upstream PR's unrelated getter-channel error-handling edits are excluded.
The package version and GTK/Tao/Wry dependencies stay at their original versions.
The formatting configuration is copied from the base upstream revision.

This backport avoids Tauri 2.13's GTK 0.19 migration conflicting with the app's
existing GTK/GLib 0.18 security backport. Replace it with an upstream release
when that migration is reviewed independently.

`scripts/verify-tauri-runtime-backport.mjs` verifies this tree and local Cargo
resolution. The Windows runtime-handle integration test exercises concurrent
clone/drop and late owner-thread dispatch without a WebView or microphone.
