# Issue #178: Windows runtime ownership investigation

## Evidence from the released binary

Source report: [OpenTypeless #178](https://github.com/tover0314-w/opentypeless/issues/178).
The original reporter reproduced the finish-dictation crash in 1.1.97 with both
`0xc0000005` and `0xc000041d` at RVA `0xdf9bc7`. Another reporter recorded
`0xc000001d` at RVA `0x422c0c` and also observed crashes while idle.

Downloaded the original [Windows 1.1.97 CI artifact](https://github.com/toverwu-qaq/opentypeless/actions/runs/48348297017),
extracted the MSI cabinet with `olefile` and macOS `tar`, and inspected its PE
exception table and x64 instructions with `pefile` and Capstone. The installed
application has PE timestamp `0x6b198339`, matching both reports, and SHA-256
`e5c0b1c7af4c75f5222c5b712ee0427bdc1634b051eabeac94fc94ac65c64272`.

- RVA `0xdf9bc7` is a vector store in the CRT memory-copy routine beginning at
  `0xdf9910`: `vmovdqu ymmword ptr [rcx + r9 - 0xc0], ymm1`. Without saved
  registers and the caller stack, this does not identify who supplied the invalid
  destination or prove audio teardown caused it.
- RVA `0x422c0c` is `ud2`, a deliberate compiler trap. It is the target of failed
  reference-count increments in the callback beginning at `0x42290c`, including
  a non-atomic increment at `0x4229b5`. It is not evidence of an unsupported CPU
  instruction set.
- The callback's adjacent vtable/source-location records identify
  `tauri-runtime-wry-2.12.5/src/lib.rs`. Its captured context, IPC request copy,
  and callback dispatch match `create_ipc_handler` in that published source.
  The binary has no COFF symbols and the artifact contains no PDB, so this is a
  source/disassembly match rather than symbolication of the reporter's dump.

## Upstream defect and repair

[Tauri #15408](https://github.com/tauri-apps/tauri/issues/15408) documents the
same Windows ownership defect. `Context::clone` clones
`DispatcherMainThreadContext::window_target`, which contains Tao's
`Rc<EventLoopRunner>`. Tauri's sendable runtime/webview handles can clone and
drop this non-atomic reference count on worker threads. Lost count updates can
free a live event-loop runner and corrupt later callbacks.

The original installed runtime 2.12.5 still has this ownership shape. This gives
a concrete defect to fix and a strong explanation for the second reporter's
reference-count trap. It remains unproven that the original reporter's memory
copy failure has the same cause; a matching dump/caller stack or a successful
Windows reproduction comparison is still required.

Backport the official repair in [Tauri PR #15411](https://github.com/tauri-apps/tauri/pull/15411),
merged as `84af754a644920c333c365184d9aa31d688fd055` and shipped in 2.13.0:
the runtime owns the strong event-loop target on its owner thread; sendable
contexts carry an atomic `Weak` handle and upgrade it only on the owner thread.
This fixes ownership rather than adding another panic catcher or making the
underlying main-thread-only runner broadly thread safe.

Directly upgrading to 2.13.0 fails Cargo resolution: its GTK 0.19 dependency
conflicts with the app's GTK/GLib 0.18 security backport. Instead vendor the
published 2.12.5 runtime and apply only the official ownership-related hunks to
`src/lib.rs`. Keep its package version and platform dependencies. Record the
base crate checksum, source revision and patch in `vendor/tauri-runtime-wry/BACKPORT.md`.
No frontend, window configuration, layout, styles, or UI text changes are needed.

## Verification

`src-tauri/tests/windows_runtime_handle.rs` constructs a real Wry runtime without
a WebView or microphone, then overlaps 100,000 clone/drop pairs on each of eight
workers and the owner thread. The runtime outlives all workers. After owner-thread
destruction, a surviving handle must reject a late task instead of retaining or
using the destroyed target. The test is Windows-only and uses no unsafe code.

The internal Windows test-package workflow now includes the matching PDB beside
the executable, so another crash can be resolved to a function and caller stack.

Local validation on macOS ARM64:

- Frontend: 238 files, 3,783 tests passed; production build passed.
- Rust library: 1,911 passed, 2 existing ignored. The complete library and
  integration run passed 2,316 tests with the same 2 ignored tests.
- Strict all-targets Clippy, root and vendored formatting, and `git diff --check`
  passed. Cargo metadata resolves only the local patched runtime 2.12.5, with
  Tao 0.37.2, Wry 0.57.3 and the existing local GLib 0.18.5.
- The base crate checksum matches the published archive. Compared with that
  archive, only `src/lib.rs` changes (46 additions, 16 deletions); the added
  files are the backport record and upstream formatting configuration.

Remote verification is tracked in [CI/CD draft PR #32](https://github.com/toverwu-qaq/opentypeless/pull/32),
the [Windows internal test-package run](https://github.com/toverwu-qaq/opentypeless/actions/runs/49074481513),
and the [four-platform CI run](https://github.com/toverwu-qaq/opentypeless/actions/runs/49074894053).
Both remote runs completed successfully. The complete Windows CI run passed
2,280 tests with 2 existing ignored tests, including
`concurrent_handle_clones_do_not_release_the_owner_thread_event_loop`.
Windows, macOS Intel, Linux x64 and Linux ARM64 native checks passed, as did
frontend checks, dependency audits and CodeQL.

The [internal Windows artifact](https://github.com/toverwu-qaq/opentypeless/actions/runs/49074481513/artifacts/16660436363)
was downloaded and independently verified. Its ZIP is 90,160,292 bytes and
matches the published Actions SHA-256
`2b1081dbc6612a70576d37b668fafadf94dd5383822da7a5761e72a7ebec572d`.
Every package checksum passes, and the executable's CodeView GUID/age matches
the PDB information stream. `BUILD-INFO.txt` identifies source
`d32ee43488c1f9ced5e8213efdb1cdb6444133c4`. The CI merge commit has identical
`src` and `src-tauri` inputs. The local ZIP is saved under
`/Users/bytedance/.codex/artifacts/issue-178/OpenTypeless-issue-178-windows-test-d32ee43.zip`.

The internal package still uses application version 1.1.98; distinguish it by
its issue-specific ZIP name and `BUILD-INFO.txt`. No new public release has been
published. Real Windows dictation and idle-soak verification with the original
Local / Custom Whisper settings is still required before closing #178. A new
crash should be investigated with the dump and this package's matching PDB.
The original reporter's access violation remains unproven to share the same cause.
