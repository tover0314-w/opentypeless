# Issues #173 / #179: startup state and native IPC CSP

## Changes

[#173](https://github.com/tover0314-w/opentypeless/issues/173) reports a cold-start
data-load error on a modified Windows 1.1.92 build. The failing request was not
identified, so its exact original cause cannot be declared proven.

The released 1.1.99 source nevertheless has a reproducible startup-state race.
Tauri 2.12.1 constructs configured WebViews before invoking the user's setup hook
(`crates/tauri/src/app.rs`, `setup`). The app previously loaded and registered
`ConfigManager`, `HistoryStore`, `DictionaryStore` and `HotkeyRegistrationError`
inside that hook, after those WebViews could already issue their first commands.
The existing single frontend retry does not establish readiness on slow startup.

`startup::build` now initializes those four states after Tauri has built the local
runtime and initialized its plugins, but before `App::run` creates configured
WebViews. Setup reuses them. Settings must validate before database construction;
invalid settings fail without creating the database or overwriting the settings.
No fallback to default configuration is added. Frontend sources, styles, labels,
the existing retry screen and its behavior are unchanged.

[#179](https://github.com/tover0314-w/opentypeless/issues/179) also identifies a
CSP restriction on the preferred native IPC transport. Add only `ipc:` and
`http://ipc.localhost` to `connect-src`, as shown by the
[official Tauri CSP documentation](https://v2.tauri.app/security/csp/). Preserve
the other connection destinations and all script/style/image restrictions.
The idle cursor-polling fix already shipped in 1.1.98 remains intact.

## Executed regressions

The native standalone test runs each case in a new process on its main thread,
using a temporary application data-directory override and synthetic settings.
It does not touch the installed app's profile, microphone or credentials.

- Before startup initialization moved, the first-read case failed with
  `state() called before manage() for ... ConfigManager`.
- After the startup repair, the first-read case passes before any configured
  WebView exists. Config commit, history, dictionary, correction rules and
  hotkey-registration reads succeed. Invalid settings are rejected before the
  database is created and their original bytes remain unchanged.
- The first-page case loads a real hidden native WebView and runs the original
  startup commands while the user setup hook is delayed by 500ms. It also checks
  `securitypolicyviolation` events using the actual configured CSP.
- Before the CSP addition, the native IPC request triggered one CSP violation;
  an untrusted HTTPS request also triggered one violation.
- After the CSP addition, startup requests succeed, native IPC violations are
  zero, and the untrusted HTTPS request remains blocked.

Local macOS ARM64: all three native cases passed; frontend 238 files / 3,783
tests passed; build passed; ESLint has zero errors and two pre-existing warnings;
Prettier and strict all-targets Rust Clippy passed. Full local Rust passed 2,315
tests with 2 existing ignored tests, plus all three standalone native cases.
Headless Linux skips the native WebView executable but still compiles it;
macOS and Windows execute it.

The repair [CI/CD PR #34](https://github.com/toverwu-qaq/opentypeless/pull/34)
is merged. [CI run 49114774108](https://github.com/toverwu-qaq/opentypeless/actions/runs/49114774108)
passed Windows x64, macOS Intel, Linux x64 and Linux ARM64 checks, along with
audits and CodeQL. Windows native logs explicitly confirm all three startup/CSP
cases: successful first reads, invalid settings rejected before database creation,
and no native IPC policy violations while an untrusted external connection is
blocked. The earlier network-status blocker is resolved. These repairs are
prepared for v1.1.100 publication with unchanged frontend sources.

The native test replaces an old source-string assertion about setup ordering.
It verifies real reads and policy enforcement rather than the presence of a
particular implementation string. The original Windows reporter still needs to
retest the official repaired build before #173 can be closed as confirmed.

## Commands

```sh
cargo test --locked --test startup_bootstrap --manifest-path src-tauri/Cargo.toml
cargo test --locked --manifest-path src-tauri/Cargo.toml
cargo clippy --locked --all-targets --manifest-path src-tauri/Cargo.toml -- -D warnings
NODE_OPTIONS=--no-experimental-webstorage npm test
npm run build
npm run lint
npx prettier --check src/
git diff --check
```
