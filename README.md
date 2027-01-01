<p align="center">
  <strong>English</strong> | <a href="README_zh.md">中文</a> | <a href="README_ja.md">日本語</a> | <a href="README_ko.md">한국어</a> | <a href="README_es.md">Español</a> | <a href="README_fr.md">Français</a> | <a href="README_de.md">Deutsch</a> | <a href="README_pt.md">Português</a> | <a href="README_ru.md">Русский</a> | <a href="README_ar.md">العربية</a> | <a href="README_hi.md">हिन्दी</a> | <a href="README_it.md">Italiano</a> | <a href="README_tr.md">Türkçe</a> | <a href="README_vi.md">Tiếng Việt</a> | <a href="README_th.md">ภาษาไทย</a> | <a href="README_id.md">Bahasa Indonesia</a> | <a href="README_pl.md">Polski</a> | <a href="README_nl.md">Nederlands</a>
</p>

<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="128" height="128" alt="OpenTypeless Logo" />
</p>

<h1 align="center">OpenTypeless</h1>

> **Release status:** The screenshots below include the current development UI. For published versions, supported platforms, and installer details, see [Releases](https://github.com/tover0314-w/opentypeless/releases). Internal test builds are not stable releases.

<p align="center">
  Open-source alternative to Wispr Flow and Superwhisper for AI voice input, rewriting, and voice Q&A on macOS, Windows, and Linux.
</p>

<p align="center">
  Press a hotkey, speak naturally, and get clean text in the app you are already using.<br/>
  Or ask a one-shot voice question and get a concise AI answer without opening a chat app.
</p>

<p align="center">
  <a href="https://github.com/tover0314-w/opentypeless/actions/workflows/ci.yml"><img src="https://github.com/tover0314-w/opentypeless/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/tover0314-w/opentypeless/releases"><img src="https://img.shields.io/github/v/release/tover0314-w/opentypeless?color=2ABBA7" alt="Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/tover0314-w/opentypeless" alt="License" /></a>
  <a href="https://github.com/tover0314-w/opentypeless/stargazers"><img src="https://img.shields.io/github/stars/tover0314-w/opentypeless?style=social" alt="Stars" /></a>
  <a href="https://discord.gg/V6rRpJ4RGD"><img src="https://img.shields.io/badge/Discord-Join%20us-5865F2?logo=discord&logoColor=white" alt="Discord" /></a>
</p>

<p align="center">
  <a href="https://www.opentypeless.com"><strong>Website</strong></a> ·
  <a href="https://github.com/tover0314-w/opentypeless/releases"><strong>Download</strong></a> ·
  <a href="#getting-started"><strong>Run locally</strong></a> ·
  <a href="https://github.com/tover0314-w/opentypeless/discussions"><strong>Discussions</strong></a>
</p>

<p align="center">
  If OpenTypeless helps your workflow, a GitHub star helps more people discover the project.
</p>

<p align="center">
  <img src="docs/images/voice-flow-demo.gif" width="760" alt="OpenTypeless voice workflow demonstration" />
</p>

<p align="center">
  <img src="docs/images/v1.1.90-home-window-en.png" width="860" alt="OpenTypeless home workspace" />
</p>

<p align="center">
  <strong>Dictate anywhere</strong> · <strong>Rewrite selected text</strong> · <strong>Ask one-shot voice questions</strong> · <strong>Bring your own keys or use managed cloud words</strong>
</p>

## What's New in 1.1.94

- **Multilingual dictation** uses one localized core polish template, with language- and mode-specific practice examples and a visible translation target.
- **Microphone preview** refreshes the device list without restarting an unchanged input, and distinguishes normal expiry from capture failure.
- **Startup and packaging** add a bounded startup retry and explicit Debian runtime dependencies.

### Highlights from 1.1.92

This version refines onboarding and writing preferences. Download availability is listed on [Releases](https://github.com/tover0314-w/opentypeless/releases).

- **Simpler Personalization** with one polish-style selector, optional personal instructions, editable application scenes, and compact advanced language settings. Provider connections remain in Models.
- **A shorter first-run practice** using the app's existing floating capsule and live microphone feedback, with three consistently grouped permission rows.
- **A clearer voice workspace** with Home, Models, History, Personalization and Dictionary navigation, editable shortcuts and quick output settings.
- **A more consistent account experience** with centered sign-in in Settings, visible email/password fields, a cleaner onboarding layout and a direct, clearly labeled browser-registration action.
- **Shortcut and cancellation fixes** for switching bindings and voice modes, closing Ask with Esc, and cancelling from the capsule.
- **Light-edit defaults** for new installations, with automatic keyboard insertion and clipboard fallback. Existing preferences are preserved.
- **Cloud personalization fixes** for scene-preview metadata and manual backup/restore of expression preferences.
- **Safer update handling** with bounded downloads, archive preflight and version-bound signature checks, plus a Linux GLib upstream safety backport.

Ten interface languages are supported. Cross-platform installation and real-service acceptance remain separate checks; see [Releases](https://github.com/tover0314-w/opentypeless/releases) for published installers.

## Product Highlights

OpenTypeless understands more of the workflow around your voice, not only the words you said:

- **App-aware writing** detects the active application locally and adapts structure and tone for email, chat, documents, issue trackers, coding tools, and more.
- **Voice intent routing** distinguishes dictation, selected-text editing, translation, Ask Anything, and supported voice actions in English, Simplified Chinese, and Traditional Chinese.
- **Multiple shortcuts per workflow** let you assign and reorder more than one binding for Dictation, Ask Anything, and Translation.
- **Switchable translation targets** make it faster to move between the languages you use instead of keeping one fixed output language.
- **A stronger local dictionary** adds correction rules plus dictionary import/export, so recurring names, terminology, and transcription mistakes stay under your control.
- **Per-app style mappings** let you override the built-in app category when a detected app needs a different writing style.
- **Personalization you control** lets you choose a polish style, add personal requirements, and edit each scene's instructions without changing your model provider.

Application detection, mappings, dictionary entries, and correction rules are stored locally. Automatic app detection supplies only reviewed category and style metadata, not raw window titles or surrounding documents. Your transcription, instructions, and explicitly selected text may be sent to the model you configure; enabled history stores the corresponding results locally.

### Voice workflows: dictate, translate, edit and ask

| Workflow | What it does |
| --- | --- |
| Dictation and cleanup | Turn speech into text, optionally organize it with your chosen model, then copy or use supported insertion. |
| Translation | Translate dictated content or explicitly selected text into your configured target language. |
| Selected-text editing | With selected-text context enabled, apply a spoken rewrite, summary, correction or translation instruction. |
| Ask Anything | Speak a one-shot question and read the answer in a small floating card; no chat workspace needed. |

Ask Anything is a shortcut-first voice Q&A flow, not a chat tab. Press the Ask Anything hotkey, speak a question, stop recording, and OpenTypeless transcribes it, sends a one-shot request to the LLM, then shows only the final answer in a small floating note.

It is designed for quick answers without a multi-turn chat interface, an input box, or an extra send step. Questions and answers can appear in local history when history is enabled. If selected-text context is enabled, Ask can also answer questions about the text currently selected in another app.

<p align="center"><img src="docs/images/v1.1.90-ask-window-en.png" width="744" alt="Ask Anything floating answer card with clearly labeled sample content" /></p>

<p align="center"><sub>Real answer-card component with sample text, not a live model response.</sub></p>

Default shortcuts:

| Platform | Dictation | Ask Anything | Translate selected text |
| -------- | --------- | ------------ | ----------------------- |
| macOS    | `Fn`      | `Fn+Space`   | `Fn+LeftShift`          |
| Windows  | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux    | `Ctrl+/`  | `Ctrl+.`     | configurable            |

Linux keeps conservative Ctrl-based defaults because global Right Alt handling is less reliable across desktop environments, especially on Wayland.

### Personalization and app-aware scenes

Choose Off, Minimal, Clean, Structured, Professional, or Custom polishing, optionally add personal requirements, then edit scene instructions for email, work chat, personal chat, documents, project management, developer collaboration, prompts/code, support and social writing. Review before/after reference examples, test instructions with your configured model, restore defaults, or use custom scenes and mappings. Reference examples are not generated test results; automatic learning is not included.

The current screenshots use real UI components in isolated browser previews. They do not show live model results or certify desktop permissions.

<p align="center">
  <img src="docs/images/v1.1.90-personalization-window-en.png" width="820" alt="Personalization window with expression preferences and application scenes" />
</p>

<p align="center">
  <sub>Current personalization UI · browser preview, not a live transcription or model result.</sub>
</p>

<details>
<summary>Editing a scene's instructions</summary>

<p align="center"><img src="docs/images/v1.1.90-scene-editor-detail-en.png" width="820" alt="Work chat reference example and editable scene instructions" /></p>

</details>

### Model choice: Cloud, BYOK and local endpoints

Configure speech recognition and AI rewriting separately. Use managed Cloud, your own provider keys, or compatible local/self-hosted endpoints; connection tests and diagnostics help distinguish a saved configuration from a working service. Cloud selection in this preview does not indicate an active account or entitlement.

<p align="center"><img src="docs/images/v1.1.90-models-window-en.png" width="820" alt="Model configuration window with Cloud selected" /></p>

### History, dictionary and correction rules

Keep searchable local dictation and Ask history, revisit answers, control retention and retry supported transcriptions. Maintain custom terms and correction rules, edit or delete entries, and import/export your dictionary. Cloud backup does not include recording files; this preview uses empty history and dictionary states, not personal records.

| Local history | Dictionary and correction rules |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-en.png" width="420" alt="Current local history empty state" /> | <img src="docs/images/v1.1.90-dictionary-window-en.png" width="420" alt="Current dictionary page and correction-rule tabs" /> |

<details>
<summary>Example correction rules</summary>

<p align="center"><img src="docs/images/v1.1.90-corrections-example-en.png" width="820" alt="Sample replacements for OpenTypeless and GitHub" /></p>

The entries are sample data, not personal dictionary records.

</details>

### Account, onboarding and desktop controls

Use the centered account entry for email/password sign-in, browser registration or Google/GitHub authorization. Optional cloud plans expose quota and manual backup/restore according to account access. Settings brings together voice shortcuts, microphone, language, output strategy, appearance and desktop behavior; account actions are not executed in these previews.

<p align="center">
  <img src="docs/images/v1.1.90-onboarding-steps-en.gif" width="800" alt="Onboarding UI transitions from welcome to processing mode and speech-model setup" />
</p>

<details>
<summary>View desktop settings</summary>

<p align="center">
  <a href="docs/images/v1.1.90-settings-window-en.png"><img src="docs/images/v1.1.90-settings-window-en.png" width="820" alt="Desktop settings window" /></a>
</p>

</details>

<details>
<summary>Earlier-release showcase, demo and screenshots</summary>

<p align="center">
  <img src="docs/images/v1.1.49-app-context-showcase.jpg" width="820" alt="OpenTypeless app-aware voice typing across Gmail, Slack, Google Docs, Cursor, Zendesk, and LinkedIn" />
</p>

<p align="center">
  <sub>Earlier-release showcase and demo below; layout may differ from the current UI.</sub>
</p>

| App-aware AI polish                                                                                                  | Local dictionary and corrections                                                                                     |
| -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/images/v1.1.49-app-aware-polish.jpg" width="420" alt="OpenTypeless v1.1.49 app-aware AI polish" /> | <img src="docs/images/v1.1.49-dictionary.jpg" width="420" alt="OpenTypeless v1.1.49 dictionary and corrections" /> |

<details>
<summary>Earlier-release screenshots: onboarding and voice workspace</summary>

| Onboarding                                                                             | Voice workspace                                                                                                 |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| <img src="docs/images/onboarding-stt.png" width="360" alt="OpenTypeless onboarding" /> | <img src="docs/images/app-main-light.png" width="360" alt="OpenTypeless home dashboard with recording stats" /> |

</details>

</details>

---

## Why OpenTypeless?

Most desktop dictation tools stop at transcription. OpenTypeless adds the AI rewrite layer, provider choice, and open-source control that power users need.

|                        | OpenTypeless                                                         | macOS Dictation | Windows Voice Typing | Whisper Desktop |
| ---------------------- | -------------------------------------------------------------------- | --------------- | -------------------- | --------------- |
| AI text polishing      | ✅ Multiple LLMs                                                     | ❌              | ❌                   | ❌              |
| Ask Anything voice Q&A | ✅                                                                   | ❌              | ❌                   | ❌              |
| STT provider choice    | ✅ Cloud, Deepgram, AssemblyAI, Whisper-compatible, Doubao, and more | ❌ Apple only   | ❌ Microsoft only    | ❌ Whisper only |
| Use results in other apps | ✅ Copy, paste, or supported direct insertion                      | ✅              | ✅                   | ✅ Copy-paste   |
| Translation mode       | ✅                                                                   | ❌              | ❌                   | ❌              |
| Selected-text rewrite  | ✅                                                                   | ❌              | ❌                   | ❌              |
| App-aware writing      | ✅ Local detection and mappings                                      | ❌              | ❌                   | ❌              |
| Multiple shortcuts     | ✅ Per voice workflow                                                 | ❌              | ❌                   | ❌              |
| Open source            | ✅ MIT                                                               | ❌              | ❌                   | ✅              |
| Cross-platform         | ✅ Win/Mac/Linux                                                     | ❌ Mac only     | ❌ Windows only      | ✅              |
| Custom dictionary      | ✅                                                                   | ❌              | ❌                   | ❌              |
| Local/self-hosted models | ✅ Compatible STT and LLM endpoints                                | ❌              | ❌                   | ✅              |

## Additional Features

<details>
<summary>Support and development notes</summary>

- Personalization is configured by you; automatic learning of expression habits is not available yet.
- Cloud backup is manual, not continuous multi-device synchronization.
- Ask Anything is a one-shot model answer, not a web-research flow with verified citations.
- Global shortcuts and text insertion depend on the operating system, permissions, and target application. Check each release's platform notes.

</details>

| Area              | Highlights                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Voice capture     | Native Fn / Right Alt hotkeys on macOS/Windows, Linux Ctrl defaults, multiple bindings per workflow, hold or toggle mode, floating capsule states, idle auto-hide |
| Output            | Keyboard simulation, clipboard paste/copy-only, Windows SendInput, clipboard restore, and output-failure diagnostics                       |
| Language          | Auto-detect speech, dedicated translation shortcut, switchable target languages, and 20+ translation targets                                |
| Desktop polish    | Dark/light/system theme, onboarding, local history search, auto-start, auto-update, cross-platform Tauri app                                |

The app offers ten interface languages: English, Chinese, Japanese, Korean, French, German, Spanish, Portuguese, Russian, and Italian. Speech recognition languages depend on the selected provider.

> [!TIP]
> **Recommended Configuration for Best Experience**
>
> |              | Provider | Model                    |
> | ------------ | -------- | ------------------------ |
> | 🗣️ STT       | Groq     | `whisper-large-v3-turbo` |
> | 🤖 AI Polish | Google   | `gemini-2.5-flash`       |
>
> A starting point for BYOK setup. Availability, pricing, free quotas, and results depend on the providers; check their current terms before use.

## Try It in 5 Minutes

1. Download the latest build for your platform from [Releases](https://github.com/tover0314-w/opentypeless/releases).
2. Choose **BYOK** for full provider control or **Cloud** if you want managed quota without API keys.
3. Pick speech recognition and AI polish providers on the **Models** page.
4. Set one or more shortcuts for Dictation, Ask Anything, and Translation.
5. Open your app, press the hotkey, and speak. New installations use Minimal polishing and automatic keyboard insertion with clipboard fallback; existing preferences are preserved.

## Download

Download the latest version for your platform:

**[Download the latest release](https://github.com/tover0314-w/opentypeless/releases/latest)**

| Your system | Recommended installer |
| -------- | -------------------------------------------- |
| Windows 10/11 x64 | `OpenTypeless_<version>_x64-setup.exe`; use `.msi` for managed installation |
| macOS Apple Silicon or Intel | `OpenTypeless_<version>_universal.dmg` |
| Linux x86_64 | `OpenTypeless_<version>_amd64.AppImage`, or `_amd64.deb` / `.x86_64.rpm` |
| Linux ARM64 | `OpenTypeless_<version>_aarch64.AppImage`, or `_arm64.deb` / `.aarch64.rpm` |

Choose the stable release marked **Latest**; **Pre-release** builds are for testing.
Source code archives, `latest.json`, signatures (`.sig` / `.asc`), and provenance files are not installers. Signatures and provenance are for verification.
On Windows, choose either EXE or MSI, not both.
For one-click version-aware downloads, use the [official download page](https://www.opentypeless.com/en/download). Do not combine a new release tag with an old versioned filename.

## Installation Notes

Release signing differs by platform while distribution is being improved. Always download from the official [GitHub Releases](https://github.com/tover0314-w/opentypeless/releases) page.

### Windows

The Windows installers in the unsigned release mode do not have an Authenticode publisher signature. Updater signatures and checksums are provided, but do not replace Windows publisher verification.

If Windows SmartScreen or publisher validation blocks the installer, stop and
verify the artifact's source, published checksum and signing status. Report the
exact warning and version to the maintainers. Internal unsigned test installers
are not stable releases; do not disable platform protections to treat them as
verified distribution builds.

### macOS

Choose `arm64` for Apple Silicon or `x86_64` for Intel; a universal build must explicitly include both architectures. Availability depends on the release assets.

Check the specific artifact's architecture, minimum macOS version, Developer ID
signature and notarization status. A valid signature alone does not establish
notarization or successful Gatekeeper assessment. If first launch is blocked,
keep platform protections enabled and report the exact warning, version and
artifact checksum rather than removing quarantine.

### Linux

**Ubuntu/Debian** — install the `.deb` package:

```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
```

**AppImage** — make it executable and run:

```bash
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```

**NVIDIA + Wayland users:** The app auto-detects this configuration and applies a workaround. If it still crashes on startup, run:

```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```

**Wayland users:** the required helper depends on the compositor:

- KDE Plasma/KWin Wayland uses [`kwtype`](https://github.com/Sporif/KWtype), which must currently be built and installed using the upstream instructions.
- Other Wayland compositors use `wtype`. On Ubuntu/Debian run `sudo apt install wtype`; on Arch/Manjaro run `sudo pacman -S wtype`.

Global hotkeys can still depend on the desktop environment. If the matching helper is unavailable or fails, OpenTypeless keeps the result in the clipboard instead of running an untrusted user script.

## Prerequisites

- [Node.js](https://nodejs.org/) 24 recommended (CI version); current frontend tooling requires 20.19+ or 22.12+
- [Rust](https://rustup.rs/) (stable toolchain)
- Platform-specific dependencies for Tauri: see [Tauri Prerequisites](https://v2.tauri.app/start/prerequisites/)

The package declares Rust 1.90 or newer to match the patched desktop runtime and updater dependencies. Local verification uses Rust 1.96; Rust 1.90 itself still needs a dedicated minimum-toolchain build check.

## Getting Started

```bash
# Install dependencies
npm install

# Run in development mode
npm run tauri dev

# Build for production
npm run tauri build
```

The built application will be in `src-tauri/target/release/bundle/`.

## Configuration

Open **Models** below Home in the sidebar for speech recognition and AI polish configuration. Expression preferences are in **Personalization**; general preferences remain in Settings.

- **Speech Recognition** — choose STT provider and enter your API key
- **AI Polish** — choose an LLM provider and model, enable app-aware writing, manage per-app style mappings, and configure selected-text context
- **General** — manage multiple Dictation, Ask Anything, and Translation shortcuts, output mode, auto-start, and idle capsule visibility; primary shortcuts can also be edited directly on Home
- **Dictionary** — add or import custom terms, export your dictionary, and create local correction rules for recurring transcription mistakes
- **Scenes** — built-in and local prompt templates with import/export for reusable writing styles
- **Personalization** — polish style, personal requirements, and editable application-scene instructions
- **Account / Upgrade** — sign in, check cloud words, manage Pro or Lifetime Starter access

API keys are stored locally in the OS credential vault where available, with a local fallback for unsupported environments. No BYOK keys are sent to OpenTypeless servers — STT/LLM requests go directly to the provider you configure.

### Supported providers and custom endpoints

Speech recognition and text models are configured separately:

<table>
  <tr>
    <td align="center"><img src="src/assets/provider-icons/openai.svg" width="32" height="32" alt="" /><br />OpenAI</td>
    <td align="center"><img src="src/assets/app-icons/reference/claude.webp" width="32" height="32" alt="" /><br />Claude</td>
    <td align="center"><img src="src/assets/app-icons/reference/gemini.webp" width="32" height="32" alt="" /><br />Gemini</td>
    <td align="center"><img src="src/assets/provider-icons/deepseek.svg" width="32" height="32" alt="" /><br />DeepSeek</td>
    <td align="center"><img src="src/assets/provider-icons/qwen.svg" width="32" height="32" alt="" /><br />Qwen</td>
    <td align="center"><img src="src/assets/provider-icons/openrouter.svg" width="32" height="32" alt="" /><br />OpenRouter</td>
    <td align="center"><img src="src/assets/provider-icons/ollama.svg" width="32" height="32" alt="" /><br />Ollama</td>
  </tr>
  <tr>
    <td align="center"><img src="src/assets/provider-icons/deepgram.svg" width="32" height="32" alt="" /><br />Deepgram</td>
    <td align="center"><img src="src/assets/provider-icons/assemblyai.svg" width="32" height="32" alt="" /><br />AssemblyAI</td>
    <td align="center"><img src="src/assets/provider-icons/groq.svg" width="32" height="32" alt="" /><br />Groq</td>
    <td align="center"><img src="src/assets/provider-icons/doubao.svg" width="32" height="32" alt="" /><br />Doubao</td>
    <td align="center"><img src="src/assets/provider-icons/zhipu.svg" width="32" height="32" alt="" /><br />Zhipu</td>
    <td align="center"><img src="src/assets/provider-icons/siliconflow.svg" width="32" height="32" alt="" /><br />SiliconFlow</td>
    <td align="center"><img src="src-tauri/icons/128x128@2x.png" width="32" height="32" alt="" /><br />OpenTypeless Cloud</td>
  </tr>
</table>

| Use | Available integrations |
| --- | --- |
| Speech recognition | Deepgram, AssemblyAI, Aliyun Qwen3 ASR and Qwen Audio 4, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper and SiliconFlow |
| Local / self-hosted speech | Whisper-compatible transcription endpoints, with a Speaches preset or custom configuration |
| System speech | Apple Speech on macOS |
| Text models | OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow and OpenRouter |
| Local text models | Ollama and compatible local OpenAI-style endpoints |
| Managed processing | OpenTypeless Cloud, subject to account access and quota |

These are integrations, not a certification of every model offered by each provider.

For **Qwen Audio 4**, select **Streaming** (`qwen-audio-4-asr-streaming`) for live transcription or **Recorded** (`qwen-audio-4-asr`) to send a WAV when you stop. The latter limits recordings to 230 seconds to keep the Base64 request under 10 MB. In Models → Speech recognition, select Beijing or Singapore and enter the workspace ID (the part before the first dot of [API Host](https://help.aliyun.com/zh/model-studio/regions/)) and a [Model Studio API key](https://help.aliyun.com/zh/model-studio/get-api-key) from the same region and workspace. Test sends a short silent clip. Usage is billed by Aliyun and each model has its own quota.

For a custom **speech endpoint**, choose **Local / Custom Whisper** and enter the Base URL, the model ID served by that endpoint, and an API key if the server requires one. The app sends a multipart transcription request to `/audio/transcriptions`; it does not accept arbitrary speech API protocols.

For a custom **text endpoint**, select the matching provider configuration and edit its Base URL and model ID. OpenAI-compatible configurations use `/chat/completions`. Direct Claude requests to `api.anthropic.com` use Anthropic Messages; Claude through OpenRouter uses OpenRouter's OpenAI-compatible interface. A custom gateway must support the protocol selected by the app.

| Example | Configuration |
| --- | --- |
| Speaches speech server | Base URL: `http://localhost:8000/v1`; model: `Systran/faster-whisper-large-v3` |
| Ollama text server | Base URL: `http://localhost:11434/v1`; model: the exact name of an installed model, such as `llama3.2` |

Start the server and install its models before testing. `localhost` refers to the computer running OpenTypeless. Use the model ID accepted by your server, not its display name; the examples are not automatic model installation commands.

You can fetch a model list where the provider supports it, or enter an ID manually. Some gateways serve completions without exposing `/models`. Use **Test connection** to check the configured path; success does not certify every recording mode or model capability.

### Cloud Option

OpenTypeless also offers optional managed cloud access so you do not need your own provider keys. Pro and Lifetime Starter plans include shared cloud words for speech recognition and AI rewriting. BYOK remains fully supported.

[Learn more about Pro](https://www.opentypeless.com)

### BYOK vs Cloud

|                  | BYOK Mode                                        | Cloud (Pro) Mode                            |
| ---------------- | ------------------------------------------------ | ------------------------------------------- |
| STT              | Your own API key or local endpoint               | Managed cloud words                         |
| LLM              | Your own API key or local endpoint               | Managed cloud words                         |
| Recognition / AI processing | Direct to your provider or local endpoint | Through www.opentypeless.com |
| Cost             | Pay your provider directly                       | Optional Pro or Lifetime Starter            |

BYOK voice processing does not require an OpenTypeless account or managed cloud proxy. Remote BYOK providers still require internet access. Optional account, backup, and update features have their own network connections.

### Self-Hosting / No Cloud

To use voice processing without OpenTypeless managed cloud:

1. Choose any non-Cloud STT and LLM provider on the **Models** page
2. Enter your own API keys
3. No OpenTypeless account is needed for this processing path. For offline processing, use locally hosted models and endpoints.

If you want to point the optional cloud features at your own backend, set these environment variables before building:

| Variable            | Default                        | Description                     |
| ------------------- | ------------------------------ | ------------------------------- |
| `VITE_API_BASE_URL` | `https://www.opentypeless.com` | Frontend cloud API base URL     |
| `API_BASE_URL`      | `https://www.opentypeless.com` | Rust backend cloud API base URL |

```bash
# Example: build with a custom backend
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```

## Architecture

**Desktop pipeline:**

```mermaid
flowchart TB
  UI["React + TypeScript UI"] --> Tauri["Tauri commands"]
  Hotkeys["Global shortcuts"] --> Tauri
  Tauri --> Audio["Rust audio capture"]
  Audio --> Providers["STT providers"]
  Providers --> Pipeline["Pipeline orchestration"]
  Pipeline --> LLMs["LLM providers"]
  Pipeline --> Storage["SQLite history + dictionary"]
  Pipeline --> Output["Keyboard / clipboard output"]
  Account["Account + updater + cloud quota"] --> UI
  Account --> Tauri
```

```
src/                  # React frontend (TypeScript)
├── components/       # UI components (Settings, History, Capsule, etc.)
├── hooks/            # React hooks (recording, theme, Tauri events)
├── lib/              # Utilities (API client, router, constants)
└── stores/           # Zustand state management

src-tauri/src/        # Rust backend
├── audio/            # Audio capture via cpal
├── stt/              # STT providers (Deepgram, AssemblyAI, Whisper-compat, Cloud)
├── llm/              # LLM providers (OpenAI-compat, Cloud)
├── output/           # Text output (keyboard simulation, clipboard paste)
├── storage/          # Config (tauri-plugin-store) + history/dictionary (SQLite)
├── app_detector/     # Detect active application for context
├── pipeline.rs       # Recording → STT → LLM → Output orchestration
└── lib.rs            # Tauri app setup, commands, hotkey handling
```

## Roadmap

- [ ] Automatic expression-habit learning (planned; not included in this build)
- [ ] Optional continuous cross-device preference synchronization
- [ ] More cross-platform installation and update acceptance coverage
- [ ] More provider-specific setup diagnostics
- [ ] Better Linux desktop-environment guidance
- [ ] More workflow presets for writing, coding, and support replies
- [ ] Plugin-style provider extensions

## FAQ

**Is my audio sent to the cloud?**
In BYOK mode, audio goes directly to your chosen STT provider or local endpoint. Nothing passes through OpenTypeless servers. In Cloud mode, audio is sent to the managed proxy for transcription and quota accounting.

**Can I use it offline?**
Voice processing can work offline with a locally running Whisper-compatible STT endpoint and a local LLM such as Ollama, once the required models are downloaded. Remote BYOK providers require internet access; optional account, backup, and update features remain separate.

**Which languages are supported?**
STT supports 99+ languages depending on the provider. AI polish and translation support 20+ target languages.

**Is the app free?**
The open-source desktop app can be used with BYOK or compatible local endpoints. Provider usage may cost money; managed cloud plans and cloud backup features are optional.

**Can I use my own API gateway?**
Yes, if it implements the app's selected protocol. Set its Base URL, model ID and any required key on Models. An OpenAI-compatible gateway needs Chat Completions; a custom speech server needs the Whisper-compatible transcription endpoint. Keep credentials out of the URL.

**Why does fetching models fail while a manually entered model works?**
The gateway may not implement the model-list endpoint, or your key may not have access to it. Model discovery and inference are separate requests; test the manually configured model before relying on it.

**Why does a local model still need setup?**
OpenTypeless is a client, not a bundled model server. Install the model in your speech server or Ollama, start that service, then configure its reachable address in the app.

## Community

- 💬 [Discord](https://discord.gg/V6rRpJ4RGD) — Chat, get help, share feedback
- 🗣️ [GitHub Discussions](https://github.com/tover0314-w/opentypeless/discussions) — Feature proposals, Q&A
- 🐛 [Issue Tracker](https://github.com/tover0314-w/opentypeless/issues) — Bug reports and feature requests
- 🔒 [Security Policy](SECURITY.md) — Report vulnerabilities responsibly
- 🧭 [Vision](VISION.md) — Project principles and roadmap direction

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, tests and contribution guidelines.

Looking for a place to start? Check out issues labeled [`good first issue`](https://github.com/tover0314-w/opentypeless/labels/good%20first%20issue).

## Troubleshooting and Bug Reports

| Problem | Check first |
| --- | --- |
| A shortcut does not respond | Confirm the configured binding, system permissions and conflicts with another app. |
| A model request fails | Check the provider, Base URL, exact model ID, credential and quota; use the connection test on Models. |
| Text is not inserted | Check the output setting and target app permissions. Copy-only output is intentional; use it while investigating insertion issues. |

If the problem persists, [open an issue](https://github.com/tover0314-w/opentypeless/issues/new/choose) with your OS, app version, reproduction steps and the error shown. Do not include API keys, sign-in links, private recordings or conversation contents. Report security issues privately using [SECURITY.md](SECURITY.md).

## Star History

<a href="https://star-history.com/#tover0314-w/opentypeless&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=tover0314-w/opentypeless&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=tover0314-w/opentypeless&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=tover0314-w/opentypeless&type=Date" />
  </picture>
</a>

## Built With

- [Tauri](https://tauri.app/) for the desktop shell
- [React](https://react.dev/) and [TypeScript](https://www.typescriptlang.org/) for the UI
- [Rust](https://www.rust-lang.org/) for audio capture, providers, hotkeys, output, and local storage
- [i18next](https://www.i18next.com/) for multilingual UI

## License

[MIT](LICENSE)

Third-party libraries, fonts and icon notices are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Provider icon sources are recorded in [the asset source list](docs/provider-icon-sources.md). Provider and application marks identify integrations and contexts; their appearance does not imply affiliation or endorsement.
