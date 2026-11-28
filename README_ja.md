<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <strong>日本語</strong> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" height="128" alt="OpenTypeless ロゴ" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">macOS、Windows、Linux 向けのオープンソース音声入力。話して文章を整え、選択したテキストを編集・翻訳し、その場で質問できます。</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">ダウンロード</a> · <a href="#設定">設定</a> · <a href="https://github.com/tover0314-w/opentypeless/discussions">Discussions</a> · <a href="CONTRIBUTING.md">貢献ガイド</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="音声ワークフローのデモ" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-ja.png" width="860" alt="ホーム画面" /></p>

## 1.1.90 開発版の変更

これは開発版の説明です。公開済みの安定版とインストーラーは [Releases](https://github.com/tover0314-w/opentypeless/releases) で確認してください。画面は隔離したブラウザープレビューで、デモには旧版のレイアウトも含まれます。

- 表現の調整量、口調、構成と、アプリ別の指示を設定できる個人設定ページ。
- ホーム、モデル、履歴、個人設定、辞書を分けたナビゲーション。
- 設定内の中央配置ログイン、常時表示するメール・パスワード欄、ブラウザー登録への直接リンク。
- ショートカットの切り替え、Ask の Esc 閉じ、録音キャンセルの修正。
- 新規設定はコピーのみ（`clipboardCopyOnly`）。直接入力は必要に応じて選択。
- 個人設定の手動クラウドバックアップ、更新ダウンロードと署名検証、Linux GLib の安全修正。

## 主な機能

| 機能 | 用途 |
| --- | --- |
| 音声入力と文章調整 | 音声を文字に変換し、必要なら指定モデルで整えてコピーまたは対応する直接入力を行います。 |
| 翻訳・選択テキスト編集 | 翻訳先を選び、選択テキストの書き換え、要約、訂正を音声で指示します。選択テキストの利用は設定と権限が必要です。 |
| Ask Anything | 音声の単発質問に小さな回答ウィンドウで応答します。履歴を有効にすると質問と回答をローカルに保存します。 |
| 個人設定とシーン | メール、チャット、文書、開発などの指示を編集し、参考例の確認、モデルでの試し書き、既定値への復元ができます。 |
| 履歴・辞書 | 履歴検索と保持期間、対応する再文字起こし、用語と訂正ルール、辞書の編集・インポート・エクスポート。 |

<p align="center"><img src="docs/images/v1.1.90-ask-window-ja.png" width="744" alt="Ask 回答カード。本文は英語のサンプルで、実際のモデル応答ではありません" /></p>
Ask の本文は英語のサンプルです。UI の言語と生成内容の言語は別です。
<p align="center"><img src="docs/images/v1.1.90-personalization-window-ja.png" width="820" alt="個人設定" /></p>
<p align="center"><img src="docs/images/v1.1.90-models-window-ja.png" width="820" alt="モデル設定" /></p>

| 履歴 | 辞書 |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-ja.png" width="420" alt="空の履歴" /> | <img src="docs/images/v1.1.90-dictionary-window-ja.png" width="420" alt="辞書" /> |

### アカウントと初期設定

メール・パスワードでログインし、登録はブラウザーで人間認証を完了して戻ります。Google/GitHub 認証もブラウザーを使います。BYOK の音声処理には OpenTypeless アカウントは不要です。設定でマイク、ショートカット、出力、外観、起動動作を管理できます。
<p align="center"><img src="docs/images/v1.1.90-onboarding-steps-ja.gif" width="800" alt="初期設定の手順。登録や録音は実行しません" /></p>
<details><summary>設定画面</summary>

<img src="docs/images/v1.1.90-settings-window-ja.png" width="820" alt="設定" />

</details>

## ダウンロードと開始

1. [Releases](https://github.com/tover0314-w/opentypeless/releases) で Windows の `.exe`/`.msi`、macOS の `.dmg`、Linux の `.AppImage`/`.deb`/`.rpm` を選びます。提供状況は各リリースによります。
2. Apple Silicon は `arm64`、Intel は `x86_64`。署名・公証と最低 OS を確認し、Gatekeeper や SmartScreen を無効にしないでください。
3. モデルページで Cloud、BYOK またはローカル端点を設定し、必要な権限を付与します。
4. 話して結果を確認します。コピーのみでは文字は自動入力されません。

| OS | 音声入力 | Ask | 選択テキスト翻訳 |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | 設定可能 |

Linux の対応はデスクトップ環境によります。KDE/KWin Wayland は [kwtype](https://github.com/Sporif/KWtype)、その他の対応環境は `wtype` を使用します。補助ツールが使えない場合はクリップボードに結果を残します。

## 設定

| 用途 | 接続先 |
| --- | --- |
| STT | Deepgram、AssemblyAI、Aliyun Qwen3 ASR、Volcengine Doubao、GLM-ASR、OpenAI Whisper、Groq Whisper、SiliconFlow、macOS Apple Speech |
| LLM | OpenAI、DeepSeek、Gemini、Claude、Qwen、Moonshot、Doubao、Groq、Zhipu、SiliconFlow、OpenRouter、Ollama |
| ローカル・クラウド | Speaches/Whisper 互換端点、互換 LLM 端点、権限と利用枠に応じた OpenTypeless Cloud |

<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI、Claude、Gemini、DeepSeek、Qwen、OpenRouter、Ollama、Deepgram、AssemblyAI、Groq、Doubao、Zhipu、SiliconFlow、OpenTypeless Cloud" /></p>

- カスタム STT：Base URL、サーバーのモデル ID、必要ならキーを指定します。`/audio/transcriptions` の multipart 転写 API が必要です。
- OpenAI 互換 LLM：`/chat/completions` を使用します。Claude の `api.anthropic.com` 直結は Anthropic Messages、OpenRouter 経由は OpenAI 互換です。
- Speaches：`http://localhost:8000/v1`、モデル例 `Systran/faster-whisper-large-v3`。
- Ollama：`http://localhost:11434/v1`、インストール済みモデルの名前（例 `llama3.2`）。
- モデル一覧取得または ID 手入力が可能です。`/models` がなくても生成 API は動く場合があります。接続テストは全モデル・全モードの動作保証ではありません。

## プライバシーと費用

BYOK は音声と文字を指定サービスまたはローカル端点に送ります。遠隔サービスにはネット接続と利用料金が必要な場合があります。Cloud は管理されたプロキシを使い、利用枠とアクセスはアカウントに依存します。周囲の文書や生のウィンドウタイトルは自動アプリ分類用のモデル入力にしませんが、転写と明示的な選択テキストはモデルに送信される場合があります。

キーは利用可能な OS 資格情報ストアを優先します。履歴・録音保存は設定に従いローカルに保存されます。クラウドバックアップは手動で、録音ファイルを含まず、継続的な同期ではありません。バックアップ復元前に独立したコピーを保持してください。自動的な表現習慣の学習は未実装です。

## 開発と貢献

Node.js 24 推奨（フロントエンド要件 20.19+ または 22.12+）、Rust 1.90 以上、[Tauri 依存関係](https://v2.tauri.app/start/prerequisites/)が必要です。最低ツールチェーン自体は別途確認が必要です。

```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```

出力：`src-tauri/target/release/bundle/`。自分のバックエンドを使う場合はビルド前に `VITE_API_BASE_URL` と `API_BASE_URL` を設定します。
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```

React/TypeScript UI → Tauri/Rust 音声処理 → STT → 任意の LLM → キーボード/クリップボード出力。履歴と辞書は SQLite。詳細は [CONTRIBUTING.md](CONTRIBUTING.md)。

## 困ったとき・FAQ

- ショートカット：設定、権限、競合を確認。入力失敗時はコピーのみを使って切り分けます。
- モデル：URL、モデル ID、キー、利用枠を確認。カスタムゲートウェイには対応プロトコルが必要です。
- オフライン：ローカル STT と LLM のモデルを先にインストールして起動します。Ollama 自体は Whisper サーバーではありません。
- [Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose) には OS、バージョン、再現手順、エラーを記載し、キー・ログインリンク・私的音声は送らないでください。

## ロードマップ・コミュニティ

自動表現学習、任意の継続同期、追加のプラットフォーム/更新検証、より詳しいサービス診断を予定しています。
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## 設定と運用の補足

Cloud はアカウントの利用権限と残量に従い、Pro と Lifetime Starter は任意のプランです。BYOK は提供元に直接支払い、ローカルモデルは自分で管理します。モデルページで STT と LLM を別々に選び、個人設定で表現の指示、設定で録音と出力を調整します。

- 出力にはコピーのみ、貼り付け、対応するキーボード入力と Windows SendInput があります。コピーのみは故障ではありません。選択テキストは明示的に有効にした場合だけ使います。
- macOS のキー監視・入力や録音には対応するシステム権限が必要です。短い空録音は、認識サービスへの接続失敗とは区別してください。
- シーンの指示とアプリ分類は独立です。参考例を見て変更し、モデル試写で確かめます。試写は文字を入力せず、料金は選んだ提供元によります。
- 辞書は固有名詞、訂正ルールは誤認識の置換に使用します。履歴の削除と保持期間は録音ファイルにも関係します。バックアップ復元は置換になり得るため、別のコピーを先に保存します。
- ダーク/ライト/システム、起動時実行、ウィンドウを閉じた後の常駐、録音上限は設定で管理します。更新は提供された正式資産に依存し、テスト包の公証は更新成功の証明ではありません。

Linux のファイル名はダウンロードしたものに置き換えます：
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
NVIDIA/Wayland で起動が失敗する場合の切り分け：
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin は kwtype、他の対応環境は wtype を使用します。未対応環境や権限不足では自動入力を保証しません。技術・モデル提供範囲は[英語版](README.md)と同じですが、スクリーンショットは全モードの実測証明ではありません。

## ライセンス

[MIT](LICENSE)。ライブラリ、フォント、マークは [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) と[素材の出典](docs/provider-icon-sources.md)を参照。サービスのマークは提携や推奨を意味しません。
