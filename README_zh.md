<p align="center">
  <a href="README.md">English</a> | <strong>中文</strong> | <a href="README_ja.md">日本語</a> | <a href="README_ko.md">한국어</a> | <a href="README_es.md">Español</a> | <a href="README_fr.md">Français</a> | <a href="README_de.md">Deutsch</a> | <a href="README_pt.md">Português</a> | <a href="README_ru.md">Русский</a> | <a href="README_ar.md">العربية</a> | <a href="README_hi.md">हिन्दी</a> | <a href="README_it.md">Italiano</a> | <a href="README_tr.md">Türkçe</a> | <a href="README_vi.md">Tiếng Việt</a> | <a href="README_th.md">ภาษาไทย</a> | <a href="README_id.md">Bahasa Indonesia</a> | <a href="README_pl.md">Polski</a> | <a href="README_nl.md">Nederlands</a>
</p>

<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="128" height="128" alt="OpenTypeless Logo" />
</p>

<h1 align="center">OpenTypeless</h1>

> **版本说明：** 下方截图包含当前开发界面。正式版本、支持平台和安装包说明请查看 [Releases](https://github.com/tover0314-w/opentypeless/releases)；内部测试包不等于稳定发行版。

<p align="center">
  开源版 Wispr Flow / Superwhisper：面向 macOS、Windows 和 Linux 的 AI 语音输入、改写和语音问答工具。
</p>

<p align="center">
  无论你在写邮件、写代码、聊天还是做笔记 — 只需按下热键，<br/>
  说出你的想法，OpenTypeless 会用 AI 转录并润色你的语音，<br/>
  整理好的文字可复制使用，也可开启自动输入。
</p>

<p align="center">
  如果 OpenTypeless 对你的工作流有帮助，欢迎点一个 GitHub Star，让更多人发现这个项目。
</p>

<p align="center">
  <strong>任意应用听写</strong> · <strong>改写选中文本</strong> · <strong>语音 Ask 一次性问答</strong> · <strong>自备密钥或使用托管 cloud words</strong>
</p>

<p align="center">
  <a href="https://github.com/tover0314-w/opentypeless/actions/workflows/ci.yml"><img src="https://github.com/tover0314-w/opentypeless/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/tover0314-w/opentypeless/releases"><img src="https://img.shields.io/github/v/release/tover0314-w/opentypeless?color=2ABBA7" alt="Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/tover0314-w/opentypeless" alt="License" /></a>
  <a href="https://github.com/tover0314-w/opentypeless/stargazers"><img src="https://img.shields.io/github/stars/tover0314-w/opentypeless?style=social" alt="Stars" /></a>
  <a href="https://discord.gg/V6rRpJ4RGD"><img src="https://img.shields.io/badge/Discord-Join%20us-5865F2?logo=discord&logoColor=white" alt="Discord" /></a>
</p>

<p align="center">
  <img src="docs/images/voice-flow-demo.gif" width="760" alt="OpenTypeless 语音工作流演示" />
</p>

<p align="center">
  <img src="docs/images/v1.1.90-home-window-zh.png" width="860" alt="OpenTypeless 首页工作区" />
</p>

## 1.1.94 版本亮点

- **多语言听写**为首选语言选用一套核心润色模板；练习示例随语言和模式切换，并标明翻译目标。
- **麦克风预览**刷新列表时保留未变化的输入，正常到期不再显示为采集或权限错误。
- **启动与安装**增加一次启动加载重试，并明确 Debian 安装包的运行时依赖。

### 1.1.92 版本亮点

本版本优化首次引导和写作偏好。安装包的发布状态请查看 [Releases](https://github.com/tover0314-w/opentypeless/releases)。

- **更简洁的个性化页面**：统一选择润色风格，填写可选个人要求，编辑应用场景，并收起高级语言配置；模型页保留服务商与连接设置。
- **更短的首次练习**：使用软件原有悬浮胶囊和实时声音反馈，麦克风、文本输出与浏览器权限采用一致的三行布局。
- **更清楚的语音工作区**：首页、模型、历史记录、个性化和词典入口，配合可编辑快捷键与快速输出设置。
- **更一致的账户体验**：设置中的居中登录、直接展示邮箱密码、更简洁的首次引导，以及明确标注的浏览器注册直达入口。
- **快捷键与取消流程修复**：改进按键切换、语音模式衔接、Esc 关闭 Ask 和胶囊取消。
- **默认轻改、直接输入**：新安装采用轻改润色和自动键盘输入，失败时回退到剪贴板；保留老用户已有偏好。
- **云端个性化修复**：修正场景试写的请求元数据，补齐表达偏好的手动云备份与恢复。
- **更新安全加固**：有界下载、归档预检和版本绑定签名检查，并回移 Linux GLib 上游安全修复。

提供十种界面语言。跨平台安装与真实服务验收仍需分别确认，已发布安装包请查看 [Releases](https://github.com/tover0314-w/opentypeless/releases)。

## 产品亮点

- **应用感知写作**会在本地识别当前应用，并针对邮件、聊天、文档、Issue 跟踪、开发工具等场景调整结构和语气。
- **语音意图路由**可区分普通听写、选中文本编辑、翻译、Ask Anything 和受支持的语音操作，并支持简体中文、繁体中文和英文。
- **每个工作流支持多个快捷键**，可为听写、Ask Anything 和翻译分别添加和排序多个按键组合。
- **可切换翻译目标语言**，无需始终固定为同一种输出语言。
- **更完整的本地词典**支持纠错规则以及词典导入导出。
- **按应用设置写作风格**，可覆盖内置应用分类，为特定应用指定其他写作场景。
- **自己掌控个性化表达**，选择润色风格、填写个人要求，编辑各场景的表达要求，无需更换模型服务商。

应用识别、映射、词典和纠错规则保存在本地。自动应用识别只提供经过审核的分类和风格元数据，不读取整篇文档作为模型上下文。你的转写、指令和主动选中的文字可能发送到所配置的模型；开启历史记录后，相应结果会保存在本机。

### 语音工作流：口述、翻译、改写与提问

| 功能 | 用途 |
| --- | --- |
| 口述与整理 | 将语音转成文字，按需用所选模型整理，复制结果或使用受支持的自动输入。 |
| 翻译 | 把口述内容或主动选中的文字翻译成设置的目标语言。 |
| 选中文字编辑 | 开启选中文字上下文后，用语音提出改写、总结、纠错或翻译要求。 |
| Ask Anything | 说出一次性问题，在小浮窗中查看答案，不需要另开聊天工作区。 |

Ask 可对主动选中的文字提问；开启历史记录后，问题和答案保存在本机。下面是实际答案卡片组件，使用明确标注的示例文字，不是实时模型结果。

<p align="center"><img src="docs/images/v1.1.90-ask-window-zh.png" width="744" alt="Ask Anything 浮动答案卡片，内容标注为演示示例" /></p>

### 个性化与应用场景

选择关闭、轻改、整理、结构化、专业表达或自定义润色，填写可选个人要求，分别编辑邮件、工作沟通、日常聊天、文档、项目管理、开发协作、提示词/代码、客服和社交场景。可看参考对比、使用已配置模型试写、恢复默认，以及使用自定义场景和应用映射。参考示例不等于模型测试结果；自动学习本期不包含。

<p align="center">
  <img src="docs/images/v1.1.90-personalization-window-zh.png" width="820" alt="个性化窗口：表达偏好与应用场景" />
</p>

<p align="center">
  <sub>当前个性化界面 · 浏览器预览，不是实时转写或模型生成结果。</sub>
</p>

<details>
<summary>编辑场景表达要求</summary>

<p align="center"><img src="docs/images/v1.1.90-scene-editor-detail-zh.png" width="820" alt="工作沟通场景的参考示例与可编辑表达要求" /></p>

</details>

### 模型选择：Cloud、BYOK 与本地端点

分别配置语音识别与文字整理，选择托管 Cloud、自备密钥或兼容的本地/自托管端点。连接测试和诊断区分“配置已保存”与“服务实际可用”；预览选中 Cloud 不代表已登录或拥有云端额度。

<p align="center"><img src="docs/images/v1.1.90-models-window-zh.png" width="820" alt="模型配置窗口，Cloud 已选中但未登录" /></p>

### 历史记录、词典与纠错规则

搜索本地口述与 Ask 历史、重看答案、设置保留时间并重试受支持的转写。维护自定义术语和纠错规则，编辑、删除或导入导出词典。云备份不包含录音文件；截图使用空历史和空词典，不展示私人记录。

| 本地历史记录 | 词典与纠错规则 |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-zh.png" width="420" alt="当前历史记录空状态" /> | <img src="docs/images/v1.1.90-dictionary-window-zh.png" width="420" alt="当前词典页面与纠错规则入口" /> |

<details>
<summary>纠错规则示例</summary>

<p align="center"><img src="docs/images/v1.1.90-corrections-example-zh.png" width="820" alt="OpenTypeless 和 GitHub 的示例纠错规则" /></p>

条目为示例数据，不是私人词典记录。

</details>

### 账户、首次引导与桌面设置

居中的账户入口支持邮箱密码登录、浏览器注册和 Google/GitHub 授权。可选云计划按账户权限提供额度和手动备份/恢复。设置集中管理快捷键、麦克风、语言、输出方式、外观与桌面行为；预览不执行真实账户操作。

<p align="center">
  <img src="docs/images/v1.1.90-onboarding-steps-zh.gif" width="800" alt="首次引导从欢迎页切换到使用方式和语音模型设置" />
</p>

<details>
<summary>查看桌面设置</summary>

<p align="center">
  <a href="docs/images/v1.1.90-settings-window-zh.png"><img src="docs/images/v1.1.90-settings-window-zh.png" width="820" alt="桌面设置窗口" /></a>
</p>

</details>

<details>
<summary>早期版本展示、演示与截图</summary>

<p align="center"><img src="docs/images/v1.1.49-app-context-showcase.jpg" width="820" alt="早期版本应用场景展示" /></p>

| 应用感知 AI 润色 | 本地词典与纠错规则 |
| --- | --- |
| <img src="docs/images/v1.1.49-app-aware-polish.jpg" width="420" alt="OpenTypeless v1.1.49 应用感知 AI 润色" /> | <img src="docs/images/v1.1.49-dictionary.jpg" width="420" alt="OpenTypeless v1.1.49 本地词典与纠错规则" /> |

<details>
<summary>早期版本截图：主窗口、设置与历史记录</summary>

<p align="center">
  <img src="docs/images/app-main-light.png" width="720" alt="OpenTypeless 主窗口" />
</p>

| 设置 | 历史记录 |
|---|---|
| <img src="docs/images/app-settings.png" width="360" /> | <img src="docs/images/app-history.png" width="360" /> |

</details>

</details>

---

### 默认快捷键

默认热键：

| 平台 | 听写 | Ask Anything | 翻译选中文本 |
|---|---|---|---|
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | 可配置 |

Linux 暂时保持 `Ctrl+/` 和 `Ctrl+.` 作为默认热键，因为不同桌面环境，尤其是 Wayland 下，全局 `Right Alt` 监听不如 Windows 稳定。

## 为什么选择 OpenTypeless？

| | OpenTypeless | macOS 听写 | Windows 语音输入 | Whisper Desktop |
|---|---|---|---|---|
| AI 文本润色 | ✅ 多种 LLM | ❌ | ❌ | ❌ |
| Ask Anything 语音问答 | ✅ | ❌ | ❌ | ❌ |
| STT 服务商选择 | ✅ Cloud、Deepgram、AssemblyAI、Whisper 兼容、Doubao 等 | ❌ 仅 Apple | ❌ 仅 Microsoft | ❌ 仅 Whisper |
| 在其他应用使用结果 | ✅ 复制、粘贴或受支持的直接输入 | ✅ | ✅ | ✅ 复制粘贴 |
| 翻译模式 | ✅ | ❌ | ❌ | ❌ |
| 选中文本改写 | ✅ | ❌ | ❌ | ❌ |
| 开源 | ✅ MIT | ❌ | ❌ | ✅ |
| 跨平台 | ✅ Win/Mac/Linux | ❌ 仅 Mac | ❌ 仅 Windows | ✅ |
| 自定义词典 | ✅ | ❌ | ❌ | ❌ |
| 本地/自托管模型 | ✅ 兼容的 STT 和 LLM 端点 | ❌ | ❌ | ✅ |

## 功能特性

<details>
<summary>支持范围与开发说明</summary>

- 个性化目前由你设置，尚不支持自动学习表达习惯。
- 云备份是手动备份与恢复，不是多设备持续同步。
- Ask Anything 是一次性模型问答，不是带已验证引用的联网研究流程。
- 全局快捷键和文字输入受系统、权限与目标应用影响，具体支持情况请查看各版本说明。

</details>

- 🎙️ 默认热键：macOS `Fn`，Windows `Right Alt`，Linux `Ctrl+/`
- ❓ 独立 Ask Anything 热键：macOS `Fn+Space`，Windows `Right Alt+Space`，Linux `Ctrl+.`
- 💊 浮动胶囊显示准备、录音、转写、润色、Ask thinking 等状态，空闲时可自动隐藏
- 🗣️ 接入 6+ 语音识别服务商，并支持 macOS Apple Speech 与自托管 Whisper 兼容端点
- 🤖 多种大模型润色文本：OpenAI、DeepSeek、Claude、Gemini、Ollama 等
- ✨ 润色风格：轻改、清爽、结构化、专业
- ⚡ 流式响应预览；目标应用的增量插入能力需按实际输出策略分别验收
- ⌨️ 支持键盘模拟、剪贴板粘贴/仅复制、Windows SendInput 和输出失败诊断
- 📝 Ask/润色可读取选中文本，用来提问、总结、改写或翻译
- 🌐 翻译模式：说中文，输出英文（或其他 20+ 语言）
- 📖 自定义词典和本地纠错规则，提升专业术语与常见错词处理
- 🧩 内置场景、本地自定义场景、导入导出和激活状态
- 🔐 BYOK 密钥优先存入系统密钥库，尽量避免明文保存在配置里
- 🔍 自动识别当前应用，适配不同场景
- 📜 本地历史记录，支持全文搜索
- 🌗 深色 / 浅色 / 跟随系统主题
- 🚀 开机自启

> 应用提供十种界面语言：英文、中文、日文、韩文、法文、德文、西班牙文、葡萄牙文、俄文和意大利文。语音识别支持的语言取决于所选服务商。

> [!TIP]
> **推荐配置（开箱即用最佳体验）**
>
> | | 服务商 | 模型 |
> |---|---|---|
> | 🗣️ 语音识别 | Groq | `whisper-large-v3-turbo` |
> | 🤖 AI 润色 | Google | `gemini-2.5-flash` |
>
> 这是一套 BYOK 入门配置。可用性、价格、免费额度和效果取决于服务商，使用前请查看其最新说明。

## 下载安装

下载适用于你平台的最新版本：

**[下载最新正式版](https://github.com/tover0314-w/opentypeless/releases/latest)**

| 你的系统 | 推荐安装包 |
|------|------|
| Windows 10/11 x64 | `OpenTypeless_<version>_x64-setup.exe`；集中管理安装时可选 `.msi` |
| macOS Apple Silicon 或 Intel | `OpenTypeless_<version>_universal.dmg` |
| Linux x86_64 | `OpenTypeless_<version>_amd64.AppImage`，或 `_amd64.deb` / `.x86_64.rpm` |
| Linux ARM64 | `OpenTypeless_<version>_aarch64.AppImage`，或 `_arm64.deb` / `.aarch64.rpm` |

选择标有 **Latest** 的正式版；**Pre-release** 是测试版本。
Source code、`latest.json`、签名文件（`.sig` / `.asc`）和 provenance 文件不是安装包；签名与来源记录用于校验。
Windows 的 EXE 和 MSI 二选一，不要重复安装。
需要直接下载当前版本时，使用[官网下载页](https://www.opentypeless.com/zh/download)。不要把新版本标签与旧版本文件名拼在一起。

## 安装说明

各平台签名和分发方式还在持续完善。请始终从官方 [GitHub Releases](https://github.com/tover0314-w/opentypeless/releases) 下载。

### Windows

采用无签名发布模式的 Windows 安装包未提供 Authenticode 发布者签名。更新签名和校验值仍然提供，但不能替代 Windows 发布者验证。

如果 Windows SmartScreen 或发布者验证阻止安装，请先停止，核对产物来源、
公开校验值和签名状态，并向维护者反馈具体提示及版本。内部未签名测试安装包
不属于稳定发行版本，不应关闭系统防护来将其视为已验证的正式产物。

### macOS

Apple Silicon 选择 `arm64`，Intel 选择 `x86_64`；通用版本应明确包含两种架构，具体以该次发行提供的安装包为准。

请核对具体产物的架构、最低 macOS 版本、Developer ID 签名和公证状态。
签名有效不等于已公证或通过 Gatekeeper 检查。如果首次启动被阻止，请保留
系统防护并反馈具体提示、版本和产物校验值，不通过移除隔离属性绕过检查。

### Linux

**Ubuntu/Debian** 安装 `.deb`：

```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
```

**AppImage** 直接运行：

```bash
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```

**NVIDIA + Wayland 用户：**应用会自动识别并应用兼容处理。如果仍然启动崩溃，可以尝试：

```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```

**Wayland 用户：**输入辅助工具取决于桌面环境。KDE Plasma/KWin 使用 [`kwtype`](https://github.com/Sporif/KWtype)，按其上游说明构建安装；其他受支持的环境使用 `wtype`（Ubuntu/Debian：`sudo apt install wtype`；Arch/Manjaro：`sudo pacman -S wtype`）。全局热键仍受桌面环境影响；所需工具缺失或失败时，结果保留在剪贴板。

## 前置要求

- [Node.js](https://nodejs.org/) 推荐 24（CI 使用版本）；当前前端工具要求 20.19+ 或 22.12+
- [Rust](https://rustup.rs/)（stable 工具链）
- Tauri 平台依赖：参见 [Tauri 前置要求](https://v2.tauri.app/start/prerequisites/)

项目声明使用 Rust 1.90 或更新版本，以满足修补后的桌面运行时与更新插件依赖。本地验证使用 Rust 1.96；仍需独立构建验证 Rust 1.90 是否为完整支持的最低版本。

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式运行
npm run tauri dev

# 构建生产版本
npm run tauri build
```

构建产物位于 `src-tauri/target/release/bundle/`。

## 配置

语音识别和 AI 润色配置位于侧边栏首页下方的**模型**页；表达偏好位于**个性化**，通用偏好仍在设置中。

- **语音识别** — 选择 STT 服务商并输入 API 密钥
- **AI 润色** — 选择 LLM 服务商、模型、API 密钥、润色风格、自定义提示词、翻译和选中文本上下文
- **通用** — 口述、随便问和翻译的多快捷键配置、输出模式、开机自启和胶囊空闲隐藏；主要快捷键也可以直接在首页修改
- **词典** — 添加自定义术语和本地纠错规则
- **场景** — 内置/本地提示词模板，支持导入导出
- **个性化** — 润色风格、个人要求，以及各应用场景的表达要求
- **账户 / Upgrade** — 登录、查看 cloud words、管理 Pro 或 Lifetime Starter 权益

API 密钥会优先存入系统密钥库，不支持时使用本地 fallback。BYOK 密钥不会发送到 OpenTypeless 服务器 — 所有 STT/LLM 请求直接发送到你配置的服务商。

### 支持的服务商与自定义端点

语音识别和文字模型可以分别配置：

<table>
  <tr>
    <td align="center"><img src="src/assets/provider-icons/openai.svg" width="32" height="32" alt="" /><br />OpenAI</td>
    <td align="center"><img src="src/assets/app-icons/reference/claude.webp" width="32" height="32" alt="" /><br />Claude</td>
    <td align="center"><img src="src/assets/app-icons/reference/gemini.webp" width="32" height="32" alt="" /><br />Gemini</td>
    <td align="center"><img src="src/assets/provider-icons/deepseek.svg" width="32" height="32" alt="" /><br />DeepSeek</td>
    <td align="center"><img src="src/assets/provider-icons/qwen.svg" width="32" height="32" alt="" /><br />通义千问</td>
    <td align="center"><img src="src/assets/provider-icons/openrouter.svg" width="32" height="32" alt="" /><br />OpenRouter</td>
    <td align="center"><img src="src/assets/provider-icons/ollama.svg" width="32" height="32" alt="" /><br />Ollama</td>
  </tr>
  <tr>
    <td align="center"><img src="src/assets/provider-icons/deepgram.svg" width="32" height="32" alt="" /><br />Deepgram</td>
    <td align="center"><img src="src/assets/provider-icons/assemblyai.svg" width="32" height="32" alt="" /><br />AssemblyAI</td>
    <td align="center"><img src="src/assets/provider-icons/groq.svg" width="32" height="32" alt="" /><br />Groq</td>
    <td align="center"><img src="src/assets/provider-icons/doubao.svg" width="32" height="32" alt="" /><br />豆包</td>
    <td align="center"><img src="src/assets/provider-icons/zhipu.svg" width="32" height="32" alt="" /><br />智谱</td>
    <td align="center"><img src="src/assets/provider-icons/siliconflow.svg" width="32" height="32" alt="" /><br />硅基流动</td>
    <td align="center"><img src="src-tauri/icons/128x128@2x.png" width="32" height="32" alt="" /><br />OpenTypeless Cloud</td>
  </tr>
</table>

| 用途 | 已接入的方式 |
| --- | --- |
| 语音识别 | Deepgram、AssemblyAI、阿里云 Qwen3 ASR 和 Qwen Audio 4、火山引擎豆包、GLM-ASR、OpenAI Whisper、Groq Whisper、SiliconFlow |
| 本地 / 自托管语音 | Whisper 兼容转写端点，提供 Speaches 预设或自定义配置 |
| 系统语音 | macOS Apple Speech |
| 文字模型 | OpenAI、DeepSeek、Gemini、Claude、Qwen、Moonshot、豆包、Groq、智谱、SiliconFlow、OpenRouter |
| 本地文字模型 | Ollama，以及兼容 OpenAI 接口的本地端点 |
| 托管处理 | OpenTypeless Cloud，按账户权限和额度使用 |

这是接入列表，不代表每个服务商提供的所有型号都已验证。

使用 **Qwen Audio 4** 时，在「模型 → 语音识别」选择「实时识别」（`qwen-audio-4-asr-streaming`）或「录音后识别」（`qwen-audio-4-asr`）。后者会在停止录音后提交 WAV，单次限 230 秒，以便将 Base64 请求体控制在 10 MB 以内。选择北京或新加坡，填写业务空间 ID（[API Host](https://help.aliyun.com/zh/model-studio/regions/) 第一个点之前的部分）和同地域、同业务空间的[百炼 API Key](https://help.aliyun.com/zh/model-studio/get-api-key)。点击「测试」会发送一小段静音。两个模型的额度分别计算，阿里云按实际用量计费。

配置自定义**语音端点**时，选择“本地 / 自定义 Whisper”，填写 Base URL、服务端实际提供的模型 ID，以及服务端需要时使用的 API 密钥。应用向 `/audio/transcriptions` 发送 multipart 转写请求，不支持任意语音 API 协议。

配置自定义**文字端点**时，选择对应的服务商配置，再修改 Base URL 和模型 ID。OpenAI 兼容配置使用 `/chat/completions`；直连 `api.anthropic.com` 的 Claude 配置使用 Anthropic Messages，通过 OpenRouter 调用 Claude 则使用 OpenRouter 的 OpenAI 兼容接口。自定义网关需要支持应用选中的协议。

| 示例 | 配置 |
| --- | --- |
| Speaches 语音服务 | Base URL：`http://localhost:8000/v1`；模型：`Systran/faster-whisper-large-v3` |
| Ollama 文字服务 | Base URL：`http://localhost:11434/v1`；模型：已安装模型的准确名称，例如 `llama3.2` |

测试前先启动服务并安装对应模型。`localhost` 指运行 OpenTypeless 的电脑；模型填写服务端接受的 ID，不是展示名称。上述示例不会自动安装模型。

服务商支持时可以获取模型列表，也可以手动填写模型 ID。有些网关支持生成请求，却不提供 `/models`。用“测试连接”检查实际配置；连接成功不代表所有录音模式和模型能力都已验证。

### Cloud 选项

OpenTypeless 还提供可选的托管云端能力，这样你不需要自己配置 STT/LLM API key。Pro 和 Lifetime Starter 包含共享的 cloud words，可用于语音识别、AI 润色和 Ask Anything。BYOK 仍然完整支持。

[了解更多关于 Pro 的信息](https://www.opentypeless.com)

### BYOK（自备密钥）vs Cloud

| | BYOK 模式 | Cloud 模式 |
|---|---|---|
| STT | 自己的 API 密钥或本地端点 | 托管 cloud words |
| LLM | 自己的 API 密钥或本地端点 | 托管 cloud words |
| 语音识别/AI 处理 | 直接发送到服务商或本地端点 | 通过 www.opentypeless.com |
| 费用 | 直接向服务商付费 | 可选 Pro 或 Lifetime Starter |

BYOK 语音处理无需 OpenTypeless 账户或托管云代理，但远程服务商仍需要联网。可选的账户、备份和更新功能有独立的网络连接。

### 自托管 / 无云依赖

不使用 OpenTypeless 托管云进行语音处理：

1. 在**模型**页选择任意非 Cloud 的 STT 和 LLM 服务商
2. 输入你自己的 API 密钥
3. 此处理路径无需 OpenTypeless 账户；若要离线处理，请使用本机运行的模型和端点。

如果你想将可选的云功能指向自己的后端，在构建前设置以下环境变量：

| 变量 | 默认值 | 说明 |
|---|---|---|
| `VITE_API_BASE_URL` | `https://www.opentypeless.com` | 前端云 API 基础 URL |
| `API_BASE_URL` | `https://www.opentypeless.com` | Rust 后端云 API 基础 URL |

```bash
# 示例：使用自定义后端构建
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```

## 架构

**桌面端 Pipeline：**

```mermaid
flowchart TB
  UI["React + TypeScript UI"] --> Tauri["Tauri commands"]
  Hotkeys["全局热键"] --> Tauri
  Tauri --> Audio["Rust 音频采集"]
  Audio --> Providers["STT 服务商"]
  Providers --> Pipeline["Pipeline 编排"]
  Pipeline --> LLMs["LLM 服务商"]
  Pipeline --> Storage["SQLite 历史记录 + 词典"]
  Pipeline --> Output["键盘 / 剪贴板输出"]
  Account["账户 + 更新 + 云端额度"] --> UI
  Account --> Tauri
```

```
src/                  # React 前端（TypeScript）
├── components/       # UI 组件（Settings、History、Capsule 等）
├── hooks/            # React hooks（录音、主题、Tauri 事件）
├── lib/              # 工具库（API 客户端、路由、常量）
└── stores/           # Zustand 状态管理

src-tauri/src/        # Rust 后端
├── audio/            # 音频采集（cpal）
├── stt/              # STT 服务商（Deepgram、AssemblyAI、Whisper 兼容、Cloud）
├── llm/              # LLM 服务商（OpenAI 兼容、Cloud）
├── output/           # 文本输出（键盘模拟、剪贴板粘贴）
├── storage/          # 配置（tauri-plugin-store）+ 历史/词典（SQLite）
├── app_detector/     # 检测当前活动应用
├── pipeline.rs       # 录音 → STT → LLM → 输出 编排
└── lib.rs            # Tauri 应用设置、命令、热键处理
```

## 路线图

- [ ] 自动学习表达习惯（已规划，本期不包含）
- [ ] 可选的跨设备偏好持续同步
- [ ] 更完整的跨平台安装与升级验收
- [ ] 更细的服务商配置诊断
- [ ] 更清晰的 Linux 桌面环境兼容说明
- [ ] 更多工作流预设：写作、代码、客服回复等
- [ ] 插件式服务商扩展

## 常见问题

**我的音频会上传到云端吗？**
在 BYOK 模式下，音频直接发送到你选择的 STT 服务商或本地端点，不经过 OpenTypeless 服务器。在 Cloud 模式下，音频会发送到托管代理，用于转录和额度统计。

**可以离线使用吗？**
使用本地运行的 Whisper 兼容 STT 端点和本地 LLM（例如 Ollama），语音处理可以离线进行；远程 BYOK 服务商仍需要联网。

**支持哪些语言？**
STT 根据服务商不同支持 99+ 种语言。AI 润色和翻译支持 20+ 种目标语言。

**应用免费吗？**
开源桌面应用可使用自己的 API 密钥（BYOK）或兼容本地端点。服务商调用可能收费；托管 Cloud 计划和云备份功能是可选的。

**可以使用自己的 API 网关吗？**
可以，前提是网关实现应用选中的协议。在模型页填写 Base URL、模型 ID 和所需密钥。OpenAI 兼容文字网关需要支持 Chat Completions，自定义语音服务需要支持 Whisper 兼容转写端点。不要把凭据放进 URL。

**为什么获取模型列表失败，手动填写却可能可用？**
网关可能没有实现模型列表接口，或者密钥没有该接口的权限。模型发现和实际生成是不同请求；手动配置后仍应测试模型是否可用。

**为什么本地模型还需要安装和启动？**
OpenTypeless 是客户端，不内置模型服务器。先在语音服务器或 Ollama 中安装模型并启动服务，再在应用里填写能访问到的地址。

## 社区

- 💬 [Discord](https://discord.gg/V6rRpJ4RGD) — 交流、获取帮助、分享反馈
- 🗣️ [GitHub Discussions](https://github.com/tover0314-w/opentypeless/discussions) — 功能提案、问答
- 🐛 [Issue Tracker](https://github.com/tover0314-w/opentypeless/issues) — Bug 报告和功能请求
- 🔒 [安全策略](SECURITY.md) — 负责任地报告漏洞
- 🧭 [愿景](VISION.md) — 项目原则和路线图方向

## 贡献

开发环境、测试和贡献规范见 [CONTRIBUTING.md](CONTRIBUTING.md)。

寻找入手点？查看标记为 [`good first issue`](https://github.com/tover0314-w/opentypeless/labels/good%20first%20issue) 的 issue。

## 排查问题与反馈

| 问题 | 先检查 |
| --- | --- |
| 快捷键没有响应 | 确认设置的按键、系统权限，以及是否与其他应用冲突。 |
| 模型请求失败 | 核对服务商、Base URL、准确的模型 ID、密钥和额度；在模型页测试连接。 |
| 文字没有自动输入 | 检查输出方式和目标应用权限。“仅复制”不会自动输入，可在排查输入问题时先使用。 |

问题仍存在时，请[提交 Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose)，提供系统、应用版本、复现步骤和错误提示。不要附带 API 密钥、登录链接、私人录音或聊天内容。安全问题请按 [SECURITY.md](SECURITY.md) 私下报告。

## Star History

<a href="https://star-history.com/#tover0314-w/opentypeless&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=tover0314-w/opentypeless&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=tover0314-w/opentypeless&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=tover0314-w/opentypeless&type=Date" />
  </picture>
</a>

## 技术栈

- [Tauri](https://tauri.app/)：桌面应用框架
- [React](https://react.dev/) 和 [TypeScript](https://www.typescriptlang.org/)：界面
- [Rust](https://www.rust-lang.org/)：音频采集、服务商、快捷键、输出与本地存储
- [i18next](https://www.i18next.com/)：多语言界面

## 许可证

[MIT](LICENSE)

第三方库、字体和图标说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)，服务商图标来源见[素材来源清单](docs/provider-icon-sources.md)。服务商和应用标识用于说明接入选项与使用场景，不表示合作关系或官方背书。
