<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <strong>Русский</strong> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="Логотип OpenTypeless" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">Открытое приложение для голосового ввода на macOS, Windows и Linux. Диктуйте, редактируйте и переводите выделенный текст или задавайте короткие вопросы.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">Скачать</a> · <a href="#настройка">Настройка</a> · <a href="CONTRIBUTING.md">Участие</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="Демонстрация голосового ввода" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-ru.png" width="860" alt="Главная страница" /></p>

## Версия для разработки 1.1.90

Это не опубликованный стабильный релиз. Установщики и ограничения платформ доступны в [Releases](https://github.com/tover0314-w/opentypeless/releases). Скриншоты сняты с изолированных компонентов в браузере; исходная демонстрация содержит более старый интерфейс.

- Настройки степени обработки, тона, структуры и инструкций для приложений, примеры и проверка с выбранной моделью.
- Отдельные страницы: главная, модели, история, персонализация и словарь.
- Центрированная форма входа с открытыми полями почты/пароля и регистрацией в браузере без промежуточной страницы.
- Исправления смены сочетаний, закрытия Ask через Esc и отмены записи.
- Новые настройки только копируют (`clipboardCopyOnly`); автоматический ввод выбирается отдельно.
- Ручная облачная копия предпочтений, ограничение загрузки обновлений, проверка архивов и версии подписи, исправление GLib для Linux.

## Возможности

| Возможность | Назначение |
| --- | --- |
| Диктовка и обработка | Распознать речь, при необходимости обработать выбранной моделью, скопировать или вставить поддерживаемым способом. |
| Перевод и редактирование | Выбрать язык или голосом изменить, сократить, исправить и перевести явно выделенный текст; нужны соответствующие настройки и разрешения. |
| Ask Anything | Один голосовой вопрос и карточка ответа. При включённой истории вопросы и ответы сохраняются локально. |
| Сценарии | Инструкции для почты, чатов, документов, проектов, разработки, промптов/кода, поддержки и соцсетей; примеры, тестирование и сброс. |
| История и словарь | Поиск, срок хранения, поддерживаемое повторное распознавание, термины и замены, редактирование, импорт/экспорт. |

<img src="docs/images/v1.1.90-ask-window-ru.png" width="744" alt="Карточка Ask с английским примером, не реальный ответ модели" />
Текст ответа — английский пример. Язык интерфейса и язык результата независимы.
<img src="docs/images/v1.1.90-personalization-window-ru.png" width="820" alt="Персонализация" />
<img src="docs/images/v1.1.90-models-window-ru.png" width="820" alt="Модели" />

| История | Словарь |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-ru.png" width="420" alt="Пустая история" /> | <img src="docs/images/v1.1.90-dictionary-window-ru.png" width="420" alt="Словарь" /> |

### Учётная запись и первые шаги

Вход по почте выполняется в приложении. Регистрация и проверка человека — в браузере с возвратом в приложение; Google/GitHub также используют браузер. Для BYOK-обработки учётная запись OpenTypeless не требуется. Доступны настройки микрофона, клавиш, языка, вывода, темы и запуска.
<img src="docs/images/v1.1.90-onboarding-steps-ru.gif" width="800" alt="Предпросмотр начальных шагов без настоящей регистрации или записи" />
<details><summary>Настройки</summary>

<img src="docs/images/v1.1.90-settings-window-ru.png" width="820" alt="Настройки" />

</details>

## Установка и использование

1. Выберите доступный `.exe`/`.msi` для Windows, `.dmg` для macOS, `.AppImage`/`.deb`/`.rpm` для Linux.
2. Apple Silicon — `arm64`, Intel — `x86_64`. Проверьте архитектуру, минимальную ОС, подпись и нотарификацию. Не отключайте Gatekeeper или SmartScreen.
3. Настройте модели, разрешения и проверьте диктовку. Режим копирования не вводит текст автоматически.

| ОС | Диктовка | Ask | Перевод выделения |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | Настраивается |

Linux зависит от окружения рабочего стола. KDE/KWin Wayland использует [kwtype](https://github.com/Sporif/KWtype), другие поддерживаемые среды — `wtype`. Если инструмент отсутствует или не работает, результат остаётся в буфере.

## Настройка

| Назначение | Интеграции |
| --- | --- |
| STT | Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow, Apple Speech на macOS |
| LLM | OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter, Ollama |
| Локально/Cloud | Speaches/Whisper-совместимые сервисы, совместимые LLM и Cloud по правам и квоте |

<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- Свой STT: Base URL, настоящий ID модели и ключ при необходимости; multipart на `/audio/transcriptions`.
- OpenAI-совместимые LLM: `/chat/completions`. Прямой Claude на `api.anthropic.com` — Anthropic Messages; через OpenRouter — OpenAI-совместимый интерфейс.
- Speaches: `http://localhost:8000/v1`, `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1`, имя установленной модели, например `llama3.2`.
- Сначала установите модели и запустите сервис. `localhost` — компьютер приложения. Список или ручной ID; некоторые шлюзы не имеют `/models`. Проверка соединения не гарантирует все модели и режимы.

## Данные и стоимость

BYOK отправляет голос и текст выбранному провайдеру или локальному сервису. Удалённым провайдерам нужны Интернет и, возможно, оплата. Cloud использует управляемый прокси; доступ и лимиты зависят от аккаунта. Автоматическое определение приложения не отправляет целые документы и исходные заголовки окон, но транскрипты и явно выделенный текст могут передаваться модели.

Ключи хранятся в системном хранилище, когда оно доступно. История и аудио сохраняются локально согласно настройкам. Облачная копия ручная, без аудиофайлов и непрерывной синхронизации; перед восстановлением сохраните независимую копию. Автоматическое обучение привычкам ещё не реализовано.

## Разработка

Рекомендуется Node.js 24 (20.19+ или 22.12+), Rust 1.90+ и [зависимости Tauri](https://v2.tauri.app/start/prerequisites/). Минимальная версия инструментов требует отдельной проверки сборки.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
Результат: `src-tauri/target/release/bundle/`. Собственный backend:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → необязательная LLM → клавиатура/буфер. История и словарь — SQLite. [CONTRIBUTING.md](CONTRIBUTING.md).

## Помощь и сообщество

Проверьте разрешения и конфликты клавиш; для модели — URL, ID, ключ и квоту. Для диагностики вставки используйте копирование. Для офлайн-обработки нужны запущенные локальные STT/LLM; Ollama сам по себе не сервер Whisper.

В [Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose) укажите ОС, версию, шаги и ошибку, без ключей, ссылок входа, личных записей и переписки. Планируются обучение предпочтениям, опциональная синхронизация и дополнительная проверка платформ/обновлений.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## Подробности настройки и использования

Cloud зависит от прав и квоты аккаунта; Pro и Lifetime Starter необязательны. BYOK оплачивается у провайдера, локальные модели обслуживаются отдельно. Страница моделей разделяет STT и LLM, персонализация задаёт стиль, настройки управляют записью и выводом.

- Копирование, вставка, поддерживаемый клавиатурный ввод и Windows SendInput — разные стратегии. Режим копирования не является ошибкой. Выделенный текст используется только после явного включения.
- На macOS нужны разрешения микрофона и системного взаимодействия. Запись без речи не равна ошибке соединения.
- Инструкции сценария и классификация приложения независимы. Проверяйте изменения выбранной моделью; примеры не являются результатами теста. Тест не вводит текст в приложения и может быть платным.
- Словарь хранит имена и термины, замены исправляют повторяющиеся ошибки. Срок хранения и удаление истории затрагивают сохранённые записи. Восстановление может заменить данные: сохраните отдельную копию.
- Настраиваются тема, автозапуск, фоновая работа и лимиты записи. Нотарификация тестового пакета не доказывает успешную установку обновления.

Замените имена файлов Linux на скачанные:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
Диагностика запуска NVIDIA/Wayland:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin использует kwtype, другие поддерживаемые среды — wtype. Без разрешений или поддержки окружения прямой ввод не гарантируется. [Английская версия](README.md) содержит технические сведения; скриншоты не подтверждают все режимы.

## Лицензия

[MIT](LICENSE). Библиотеки, шрифты и марки: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [источники](docs/provider-icon-sources.md). Логотипы не означают партнёрства или одобрения.
