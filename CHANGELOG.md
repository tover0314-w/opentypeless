# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/), and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Add Aliyun Qwen Audio 4 speech recognition for Beijing and Singapore. Choose `qwen-audio-4-asr-streaming` for live text or `qwen-audio-4-asr` to transcribe after recording. Existing Qwen3 settings stay unchanged.

## [1.1.104] - 2026-12-28

### Fixed
- On Linux X11, ordinary dictation skips the copy shortcut when no application owns the primary selection. This keeps automatic typing and pasting working with selected-text context enabled (#95). Ask, explicit selection editing and translation retain their selection checks.

### Security
- Update the Linux D-Bus client to zbus 5.19.1 for [RUSTSEC-2026-0724](https://rustsec.org/advisories/RUSTSEC-2026-0724.html). The encrypted credential store and existing account names are unchanged.

## [1.1.102] - 2026-12-26

### Fixed
- Restore delivery of optional managed-cloud diagnostics after sign-in. Preserve pending events during session restoration and discard expired events or records from a different session.
- Show speech recognition time and AI tokens separately for the one-time trial, Pro and Lifetime. Keep AppSumo on its word allowance and hide stale sidebar balances.

## [1.1.101] - 2026-12-20

### Added
- Optional content-free diagnostics for managed-cloud first use, recognition, polishing, text insertion, and purchase flow.
- A short, dismissible quality feedback prompt after the first successful real dictation and direct upgrade actions at cloud quota limits.
- Check required macOS Accessibility permission before onboarding practice and recover the practice screen after permission is granted.

### Changed
- Redesign the upgrade dialog, highlight monthly Pro, and display the current cloud allowances and usage.

### Fixed
- Send the desktop client version when initiating and exchanging a login handoff.
- Omit unsupported sampling parameters for newer native Anthropic models (#186).
- Remove Linux runtime dependency on libxdo and declare TLS and ALSA RPM library providers (#187).
- Update vulnerable Vite and semver dependencies.

## [1.1.100] - 2026-12-13

### Fixed
- Initialize configuration, history, dictionary and hotkey feedback before configured WebViews can issue their first startup reads (#173).
- Allow the required native IPC endpoints in CSP while preserving existing external connection restrictions (#179).
- Add isolated native startup, invalid-settings and real WebView CSP regressions, without changing the interface.

## [1.1.99] - 2026-12-13

### Fixed
- Backport the Tauri event-loop ownership repair associated with Windows crash reports in #178. Runtime handles use weak references across worker threads while the event-loop target stays owned by its original thread.
- Add a Windows concurrent handle clone/drop regression and include matching PDB symbols in internal Windows test packages.

The original memory-copy access violation in #178 still needs Windows hardware reproduction and a caller stack. This release addresses a confirmed runtime ownership defect; it does not claim every reported crash has the same cause.

## [1.1.96] - 2026-12-08

### Fixed
- Implement Windows recording-time output muting with delayed activation, original-device restoration, and protection for user changes.
- Cancel pending muting and restore application-owned mute state when the recording mute option is disabled.
- Offer explicit recovery choices for Windows mute state left behind by an interrupted session.
- Omit unsupported temperature parameters for the GPT-6 family on direct OpenAI requests.
- Make new recovery and model-migration buttons visible, keyboard-accessible, and usable in narrow windows.
- Update vulnerable transitive development dependencies and the JSON parser without skipping security checks.

### Changed
- New direct OpenAI presets use `gpt-6-luna`; existing configurations change only after the user confirms the migration.
- Warn about the upcoming January 14, 2027 retirement of the old official OpenAI preset, including possible cost and access changes.
- Show recording-mute capability and platform behavior in settings, with localized recovery and migration messages.

## [1.1.95] - 2026-12-04

### Changed
- New installations default to the Organize cleanup option with automatic app-specific writing styles.
- macOS onboarding provides a Keyboard Settings shortcut for Fn conflicts.

### Fixed
- macOS can register the default Fn shortcut after Accessibility permission is granted during onboarding.
- macOS handles the first microphone permission prompt before a dictation session captures its target input field.
- macOS checks focus inside application and window containers and verifies the target again before automatic paste.

## [1.1.94] - 2026-12-02

### Changed
- Ordinary dictation uses one core polishing template for the preferred language, with localized examples for all ten interface languages. Explicit translation still uses its selected target.
- Onboarding examples follow both the selected language and practice mode, and translation practice displays its target language.

### Fixed
- Refreshing the microphone list preserves an active preview when the input device has not changed.
- A microphone preview that reaches its two-minute limit reports that it ended instead of showing a permission error.
- Initial app data loading retries once without reloading the window.
- Debian packages declare their WebKitGTK and other runtime dependencies.

## [1.1.93] - 2026-11-30

### Fixed
- Prevent a Linux startup crash when a hidden capsule receives a mouse click-through request before GTK realizes it.
- Keep Windows microphone preview and dictation running through recoverable WASAPI buffer discontinuities.
- Retry microphone startup briefly when Windows reports that the device is busy and log the stage and audio error category if startup fails.

## [1.1.92] - 2026-11-29

### Changed
- Shortened onboarding to one dictation practice using the existing floating capsule and live microphone feedback.
- Grouped microphone, text output, and browser access in a consistent permission layout.
- Consolidated writing preferences in Personalization while keeping provider and connection settings in Models.
- Added a single polish-style selector, scene instructions, and compact advanced language settings.
- New installations use Minimal polishing and automatic keyboard insertion with clipboard fallback; existing preferences are preserved.

### Fixed
- Keep the sign-in form accessible after signing out while account initialization is pending.
- Check native shortcut registration before enabling onboarding practice and expose registration failures.
- Apply the configured polish style to scene previews and avoid combining multiple competing expression-instruction sources.
- Replace foreground-app and focused-window System Events polling on macOS with native lookups.
- Strengthen Korean punctuation and factual-preservation instructions.

## [1.1.48] - 2026-07-08

### Added
- Default shortcuts: macOS `Fn`, Windows `Right Alt`, with separate Ask and translate shortcuts.
- Linux keeps conservative defaults: `Ctrl+/` for dictation and `Ctrl+.` for Ask Anything.
- Lightweight Ask Anything flow with capsule recording/thinking states and a compact answer note.
- Selected-text context for Ask and polish, with safe truncation and explicit intent routing.
- Built-in scenes, local custom scenes, scene activation metadata, and import/export.
- Local correction rules alongside the custom dictionary.
- macOS Apple Speech provider and stronger custom Whisper/self-hosted STT diagnostics.
- OS credential vault storage for BYOK STT/LLM secrets where available.
- Output strategy diagnostics, clipboard restore safeguards, and Windows SendInput support.

### Changed
- Simplified Settings while keeping key controls discoverable, including idle capsule visibility in General Advanced.
- Restyled Upgrade to match the quieter jelly-card product UI instead of a heavy marketing layout.
- Refined AI polish styles: Minimal, Clean, Structured, and Professional.
- Ask now starts directly from Try Ask / legacy Ask entrypoints instead of opening an empty window.
- Release notes and README now document the platform-specific shortcut defaults more explicitly.

### Fixed
- Strict Rust Clippy checks now pass.
- Onboarding Skip now continues into the app even if best-effort config persistence fails.
- Improved hotkey registration rollback, collision checks, and status reporting.
- Reduced accidental git noise from local release, screenshot, and debug artifacts.
- Completed i18n key coverage across bundled locale files and removed stale onboarding copy that implied clicking the capsule starts recording.

## [0.1.0] - 2026-02-26

### Added
- Initial open-source release under MIT license
- Global hotkey voice recording with hold-to-record and toggle modes
- Floating capsule widget — always-on-top, draggable, with recording/transcribing/polishing states
- 6 STT providers: Deepgram Nova-3, AssemblyAI, OpenAI Whisper, Groq Whisper, GLM-ASR, SiliconFlow
- 11 LLM providers: OpenAI, DeepSeek, Zhipu, Claude, Gemini, Moonshot, Qwen, Groq, Ollama, OpenRouter, SiliconFlow
- Real-time streaming keyboard output — text appears character-by-character as the LLM generates it
- Clipboard output mode as alternative to keyboard simulation
- Selected text context — highlight text before recording to give the LLM additional context
- Translation mode — speak in one language, output in another (20+ target languages)
- Custom dictionary for domain-specific terms and proper nouns
- Per-app detection — adapts formatting based on the active application
- Local history with full-text search and date grouping
- Dark / light / system theme with smooth transitions
- Onboarding wizard for first-time setup
- System tray with quick actions (show/hide, start recording, quit)
- Auto-start on login
- Optional Cloud (Pro) subscription for managed STT/LLM quota
- BYOK (Bring Your Own Key) mode — fully functional without any cloud dependency
- Cross-platform support: Windows, macOS, Linux
- CI/CD with automated builds for all three platforms
