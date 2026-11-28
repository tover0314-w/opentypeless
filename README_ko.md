<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <strong>한국어</strong> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="OpenTypeless 로고" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">macOS, Windows, Linux용 오픈 소스 음성 입력. 말로 글을 작성하고 정리하며, 선택한 글을 편집·번역하거나 질문할 수 있습니다.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">다운로드</a> · <a href="#설정">설정</a> · <a href="CONTRIBUTING.md">기여 안내</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="음성 작업 데모" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-ko.png" width="860" alt="홈 화면" /></p>

## 1.1.90 개발 버전

안정 버전이 아닌 현재 개발 내용입니다. 설치 파일과 지원 환경은 [Releases](https://github.com/tover0314-w/opentypeless/releases)를 확인하세요. 화면은 계정과 기기에 연결하지 않는 브라우저 미리 보기이며 원래 데모에는 이전 UI가 포함됩니다.

- 개인화 페이지에서 정리 정도, 말투, 구조, 앱별 지시를 설정합니다.
- 홈, 모델, 기록, 개인화, 사전을 구분하고 단축키와 출력 설정을 제공합니다.
- 가운데 정렬된 로그인과 펼쳐진 이메일·비밀번호 입력, 브라우저 회원가입 바로가기를 제공합니다.
- 단축키 변경, Ask의 Esc 닫기, 녹음 취소를 수정했습니다.
- 새 설정은 복사만 사용합니다(`clipboardCopyOnly`). 직접 입력은 선택 사항입니다.
- 개인화 수동 클라우드 백업, 제한된 업데이트 다운로드와 버전 서명 검사, Linux GLib 안전 수정이 포함됩니다.

## 제품 기능

| 기능 | 설명 |
| --- | --- |
| 음성 입력 | 음성을 글로 바꾸고 선택적으로 모델로 정리한 뒤 복사하거나 지원되는 입력 방식을 사용합니다. |
| 번역·선택 영역 편집 | 목표 언어를 바꾸고 선택한 글의 수정, 요약, 교정, 번역을 말로 요청합니다. 설정과 권한이 필요합니다. |
| Ask Anything | 한 번의 음성 질문에 작은 창으로 답합니다. 기록이 켜져 있으면 질문과 답을 로컬에 저장합니다. |
| 개인화·장면 | 이메일, 대화, 문서, 개발 등의 지시를 편집하고 예제를 보거나 모델로 시험 작성할 수 있습니다. |
| 기록·사전 | 로컬 검색과 보관 기간, 지원되는 재전사, 용어·교정 규칙, 사전 편집과 가져오기·내보내기. |

<img src="docs/images/v1.1.90-ask-window-ko.png" width="744" alt="Ask 카드. 본문은 영어 예시이며 실제 응답이 아닙니다" />
Ask 본문은 영어 예시입니다. 인터페이스 언어와 생성 언어는 별개입니다.
<img src="docs/images/v1.1.90-personalization-window-ko.png" width="820" alt="개인화" />
<img src="docs/images/v1.1.90-models-window-ko.png" width="820" alt="모델" />

| 기록 | 사전 |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-ko.png" width="420" alt="빈 기록" /> | <img src="docs/images/v1.1.90-dictionary-window-ko.png" width="420" alt="사전" /> |

### 계정·초기 안내·설정

이메일 로그인은 앱에서, 회원가입과 사람 확인은 브라우저에서 완료하고 돌아옵니다. Google/GitHub도 브라우저 인증을 사용합니다. BYOK 음성 처리는 OpenTypeless 계정 없이 사용할 수 있습니다. 마이크, 단축키, 언어, 출력, 테마, 시작 동작을 설정합니다.
<img src="docs/images/v1.1.90-onboarding-steps-ko.gif" width="800" alt="초기 안내 예시. 가입과 녹음을 실행하지 않습니다" />
<details><summary>설정 화면</summary>

<img src="docs/images/v1.1.90-settings-window-ko.png" width="820" alt="설정" />

</details>

## 다운로드와 사용

1. Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`/`.rpm`은 각 릴리스의 제공 파일을 확인합니다.
2. Apple Silicon은 `arm64`, Intel은 `x86_64`. 서명·공증·최소 OS를 확인하고 Gatekeeper/SmartScreen을 끄지 마세요.
3. 모델 페이지에서 Cloud, BYOK 또는 로컬 서비스를 설정하고 권한을 허용합니다.
4. 말한 결과를 확인합니다. 복사 전용은 자동 입력하지 않습니다.

| OS | 받아쓰기 | Ask | 선택 영역 번역 |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | 설정 가능 |

Linux는 데스크톱 환경에 따라 다릅니다. KDE/KWin Wayland는 [kwtype](https://github.com/Sporif/KWtype), 다른 지원 환경은 `wtype`을 사용합니다. 도구가 없거나 실패하면 결과를 클립보드에 남깁니다.

## 설정

| 용도 | 서비스 |
| --- | --- |
| STT | Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow, macOS Apple Speech |
| LLM | OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter, Ollama |
| 로컬·클라우드 | Speaches/Whisper 호환 서비스, 호환 LLM 엔드포인트, 계정 권한과 한도에 따른 OpenTypeless Cloud |

<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- 사용자 STT는 Base URL, 실제 모델 ID, 필요시 키를 입력하며 `/audio/transcriptions` multipart API가 필요합니다.
- OpenAI 호환 LLM은 `/chat/completions`. `api.anthropic.com`에 직접 연결한 Claude는 Anthropic Messages, OpenRouter는 OpenAI 호환 방식입니다.
- Speaches: `http://localhost:8000/v1`, 모델 예 `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1`, 설치된 모델 이름(예 `llama3.2`).
- `/models`가 없어도 직접 모델 ID 입력이 가능할 수 있습니다. 먼저 서버와 모델을 실행하세요. `localhost`는 앱이 실행되는 컴퓨터입니다. 연결 성공은 모든 모델·모드의 보장이 아닙니다.

## 개인정보와 비용

BYOK는 선택한 서비스나 로컬 서버에 음성·글을 보냅니다. 원격 서비스에는 인터넷과 비용이 필요할 수 있습니다. Cloud는 관리 프록시를 사용하며 권한·한도는 계정에 따릅니다. 자동 앱 감지는 전체 문서나 원래 창 제목을 모델 입력으로 사용하지 않지만, 전사와 명시적으로 선택한 글은 모델로 전송될 수 있습니다.

키는 지원되는 OS 자격 증명 저장소를 우선합니다. 기록과 녹음 보관은 설정에 따라 로컬에 저장합니다. 클라우드 백업은 수동이며 녹음 파일을 포함하지 않고 지속 동기화가 아닙니다. 복원 전 별도 백업을 유지하세요. 표현 습관 자동 학습은 아직 없습니다.

## 개발·기여

Node.js 24 권장(20.19+ 또는 22.12+), Rust 1.90+, [Tauri 의존성](https://v2.tauri.app/start/prerequisites/)이 필요합니다. 최소 도구 버전은 별도 빌드 검증이 필요합니다.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
출력: `src-tauri/target/release/bundle/`. 자체 백엔드는 빌드 전에 두 주소를 지정합니다.
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → 선택적 LLM → 키보드/클립보드. 기록·사전은 SQLite입니다. [CONTRIBUTING.md](CONTRIBUTING.md).

## 문제 해결·FAQ

- 단축키: 권한, 설정, 다른 앱과의 충돌을 확인합니다. 입력 문제는 복사 전용으로 구분합니다.
- 모델: URL, ID, 키, 한도를 확인합니다. 게이트웨이는 선택된 프로토콜을 구현해야 합니다.
- 오프라인: 로컬 STT·LLM을 설치하고 실행해야 합니다. Ollama 자체가 Whisper 서버는 아닙니다.
- [Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose)에 OS·버전·재현·오류를 제공하고 키, 로그인 링크, 개인 녹음은 보내지 마세요.

## 로드맵·커뮤니티

자동 표현 학습, 선택적 지속 동기화, 플랫폼/업데이트 검증, 서비스 진단을 개선할 예정입니다.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## 설정과 운영 세부사항

Cloud는 계정 권한과 남은 한도에 따르며 Pro와 Lifetime Starter는 선택적 요금제입니다. BYOK는 공급자 비용을 직접 부담하고 로컬 모델은 직접 관리합니다. 모델 페이지에서 STT와 LLM을 따로 선택하고 개인화에서 표현 규칙, 설정에서 녹음과 출력을 관리합니다.

- 복사 전용, 붙여넣기, 지원되는 키보드 입력과 Windows SendInput을 선택할 수 있습니다. 복사 전용은 오류가 아닙니다. 선택 영역은 명시적으로 허용한 경우만 사용합니다.
- macOS의 키 감지·입력과 녹음에는 해당 시스템 권한이 필요합니다. 말하지 않은 녹음과 서비스 연결 실패는 다른 상황입니다.
- 장면 지시와 앱 분류는 별개입니다. 참고 예시를 보고 편집한 뒤 모델 시험 작성으로 확인합니다. 시험 작성은 입력하지 않으며 공급자 비용이 발생할 수 있습니다.
- 사전은 이름·용어, 교정 규칙은 반복 오류의 치환에 사용합니다. 기록 보관·삭제는 저장한 오디오에도 영향을 줍니다. 백업 복원은 교체일 수 있어 별도 사본을 먼저 보관하세요.
- 테마, 자동 시작, 창을 닫아도 실행 유지, 녹음 상한은 설정에서 조정합니다. 공증된 시험 패키지 자체가 업데이트 성공을 보장하지는 않습니다.

Linux 명령의 파일명은 실제 다운로드한 이름으로 바꾸세요:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
NVIDIA/Wayland 시작 문제를 구분할 때:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin은 kwtype, 다른 지원 환경은 wtype을 사용합니다. 미지원 환경과 권한 부족에서는 자동 입력을 보장하지 않습니다. [영어 문서](README.md)는 같은 모델·기술 범위를 설명하며 스크린샷은 모든 모드의 실측 인증이 아닙니다.

## 라이선스

[MIT](LICENSE). 라이브러리·폰트·아이콘은 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 및 [출처](docs/provider-icon-sources.md)를 확인하세요. 서비스 로고는 제휴나 보증을 뜻하지 않습니다.
