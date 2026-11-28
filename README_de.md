<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <strong>Deutsch</strong> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="OpenTypeless-Logo" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">Open-Source-Spracheingabe für macOS, Windows und Linux. Texte diktieren, überarbeiten, übersetzen oder eine kurze Frage stellen, ohne einen Chat-Arbeitsbereich zu öffnen.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">Download</a> · <a href="#konfiguration">Konfiguration</a> · <a href="CONTRIBUTING.md">Mitwirken</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="Sprachworkflow-Demo" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-de.png" width="860" alt="Startseite" /></p>

## Entwicklungsstand 1.1.90

Diese Änderungen gehören zum Entwicklungsstand, nicht zu einer veröffentlichten stabilen Version. Installer und Plattformhinweise stehen unter [Releases](https://github.com/tover0314-w/opentypeless/releases). Screenshots sind isolierte Browser-Vorschauen; die ursprüngliche Demo zeigt teilweise eine ältere Oberfläche.

- Personalisierung für Bereinigung, Ton, Struktur und anwendungsspezifische Anweisungen, mit Beispielen und Modelltests.
- Getrennte Seiten für Start, Modelle, Verlauf, Personalisierung und Wörterbuch.
- Zentrierte Anmeldung mit sichtbaren E-Mail-/Passwortfeldern und direkter Registrierung im Browser.
- Korrekturen bei Tastenkürzelwechsel, Esc zum Schließen von Ask und Aufnahmeabbruch.
- Neue Konfigurationen kopieren nur (`clipboardCopyOnly`); direkte Eingabe bleibt optional.
- Manuelle Sicherung der Ausdruckspräferenzen, begrenzte Downloads, Archivprüfung, versionsgebundene Signaturen und Linux-GLib-Sicherheitskorrektur.

## Funktionen

| Funktion | Zweck |
| --- | --- |
| Diktat und Überarbeitung | Sprache transkribieren, optional mit dem ausgewählten Modell ordnen und kopieren oder unterstützt einfügen. |
| Übersetzung und Auswahl | Zielsprache wechseln oder markierten Text per Sprachbefehl überarbeiten, zusammenfassen und korrigieren. Auswahlkontext muss aktiviert und erlaubt sein. |
| Ask Anything | Eine Sprachfrage, eine Antwortkarte. Bei aktiviertem Verlauf werden Frage und Antwort lokal gespeichert. |
| Personalisierung | Vorgaben für E-Mail, Chat, Dokumente, Projekte, Entwicklung, Prompts/Code, Support und soziale Beiträge bearbeiten, testen oder zurücksetzen. |
| Verlauf und Wörterbuch | Suche, Aufbewahrungszeit, unterstützte erneute Transkription, Begriffe und Ersetzungsregeln, Import/Export und Bearbeitung. |

<img src="docs/images/v1.1.90-ask-window-de.png" width="744" alt="Ask-Karte mit englischem Beispieltext, keine echte Modellantwort" />
Der Antworttext ist ein englisches Beispiel. Oberflächen- und Ausgabesprache sind unabhängig.
<img src="docs/images/v1.1.90-personalization-window-de.png" width="820" alt="Personalisierung" />
<img src="docs/images/v1.1.90-models-window-de.png" width="820" alt="Modelle" />

| Verlauf | Wörterbuch |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-de.png" width="420" alt="Leerer Verlauf" /> | <img src="docs/images/v1.1.90-dictionary-window-de.png" width="420" alt="Wörterbuch" /> |

### Konto, Einführung und Einstellungen

E-Mail-Anmeldung erfolgt in der App. Registrierung und menschliche Verifizierung erfolgen im Browser mit Rückkehr zur App; Google/GitHub verwenden ebenfalls Browser-Autorisierung. BYOK-Sprachverarbeitung braucht kein OpenTypeless-Konto. Einstellungen umfassen Mikrofon, Kürzel, Sprache, Ausgabe, Erscheinungsbild und Startverhalten.
<img src="docs/images/v1.1.90-onboarding-steps-de.gif" width="800" alt="Einführungsschritte ohne echte Registrierung oder Aufnahme" />
<details><summary>Einstellungen</summary>

<img src="docs/images/v1.1.90-settings-window-de.png" width="820" alt="Einstellungen" />

</details>

## Installation und Start

1. Verfügbare `.exe`/`.msi` für Windows, `.dmg` für macOS und `.AppImage`/`.deb`/`.rpm` für Linux unter Releases wählen.
2. Apple Silicon: `arm64`, Intel: `x86_64`. Architektur, Mindest-OS, Signatur und Beglaubigung prüfen. Gatekeeper und SmartScreen nicht deaktivieren.
3. Modelle konfigurieren, Berechtigungen erteilen und ein Diktat testen.
4. „Nur kopieren“ fügt Text nicht automatisch ein.

| OS | Diktat | Ask | Auswahl übersetzen |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | Konfigurierbar |

Linux hängt vom Desktop ab: KDE/KWin Wayland verwendet [kwtype](https://github.com/Sporif/KWtype), andere unterstützte Umgebungen `wtype`. Fehlt das Werkzeug oder schlägt es fehl, bleibt der Text in der Zwischenablage.

## Konfiguration

| Zweck | Integrationen |
| --- | --- |
| STT | Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow und macOS Apple Speech |
| LLM | OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter und Ollama |
| Lokal/Cloud | Speaches/Whisper-kompatible Dienste, kompatible LLM-Endpunkte, OpenTypeless Cloud nach Zugriffsrechten und Kontingent |

<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- Eigener STT: Base URL, tatsächliche Modell-ID und erforderlichenfalls Schlüssel. Multipart-Anfragen an `/audio/transcriptions` müssen unterstützt werden.
- OpenAI-kompatible LLMs: `/chat/completions`. Direktes Claude unter `api.anthropic.com`: Anthropic Messages; OpenRouter: OpenAI-kompatibel.
- Speaches: `http://localhost:8000/v1`, Modell `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1`, installiertes Modell, etwa `llama3.2`.
- Modelle vorher installieren und Server starten. `localhost` ist der Rechner der App. Modellliste abrufen oder ID manuell eintragen; manche Gateways haben kein `/models`. Ein Verbindungstest garantiert nicht alle Modelle oder Modi.

## Datenschutz und Kosten

BYOK sendet Audio und Text zum gewählten Anbieter oder lokalen Endpunkt. Remote-Anbieter brauchen Internet und können Gebühren berechnen. Cloud verwendet den verwalteten Proxy; Rechte und Kontingente richten sich nach dem Konto. Automatische Erkennung übermittelt keine vollständigen Dokumente oder rohen Fenstertitel; Transkripte und ausdrücklich markierter Text können an das Modell gehen.

Schlüssel verwenden nach Möglichkeit den System-Schlüsselspeicher. Verlauf und Audio werden entsprechend den Einstellungen lokal aufbewahrt. Cloud-Sicherung ist manuell, enthält keine Aufnahmen und ist keine laufende Synchronisierung. Vor Wiederherstellung eine unabhängige Sicherung behalten. Automatisches Lernen von Ausdrucksgewohnheiten ist noch nicht verfügbar.

## Entwicklung

Node.js 24 empfohlen (Werkzeuge: 20.19+ oder 22.12+), Rust 1.90+ und [Tauri-Abhängigkeiten](https://v2.tauri.app/start/prerequisites/). Die minimale Toolchain benötigt eigene Build-Validierung.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
Ausgabe: `src-tauri/target/release/bundle/`. Eigenes Backend:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → optionales LLM → Tastatur/Zwischenablage. SQLite speichert Verlauf und Wörterbuch. [CONTRIBUTING.md](CONTRIBUTING.md).

## Hilfe und FAQ

- Kürzel: Konfiguration, Rechte und Konflikte prüfen. Einfügefehler mit „nur kopieren“ eingrenzen.
- Modell: URL, ID, Schlüssel, Kontingent und Gateway-Protokoll prüfen.
- Offline: lokale Modelle installieren und Dienste starten. Ollama selbst ist kein Whisper-Server.
- [Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose): OS, Version, Reproduktion und Fehler angeben; keine Schlüssel, Anmeldelinks, privaten Aufnahmen oder Gespräche senden.

## Roadmap und Community

Ausdruckslernen, optionale laufende Synchronisierung, weitere Plattform-/Update-Prüfungen und bessere Diagnosen sind geplant.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## Einrichtung und Betrieb im Detail

Cloud richtet sich nach Kontorechten und Kontingent; Pro und Lifetime Starter sind optional. BYOK wird direkt beim Anbieter bezahlt, lokale Modelle verwalten Sie selbst. Modelle trennt STT und LLM; Personalisierung steuert den Ausdruck, Einstellungen Aufnahme und Ausgabe.

- Nur kopieren, Einfügen, unterstützte Tastatureingabe und Windows SendInput sind verschiedene Ausgabestrategien. „Nur kopieren“ ist kein Fehler. Auswahltext wird nur bei ausdrücklich aktivierter Option genutzt.
- Mikrofon und Systeminteraktionen benötigen auf macOS passende Berechtigungen. Eine Aufnahme ohne Sprache ist nicht dasselbe wie ein Verbindungsfehler.
- Szenenanweisungen und App-Klassifikation sind unabhängig. Nach Änderungen mit dem gewählten Modell testen; Referenzbeispiele sind keine Testergebnisse. Tests tippen nicht in andere Apps und können Anbietergebühren verursachen.
- Begriffe stehen im Wörterbuch, wiederkehrende Fehler in Ersetzungsregeln. Aufbewahrung und Löschen des Verlaufs betreffen auch gespeicherte Aufnahmen. Vor Wiederherstellung eine unabhängige Kopie anlegen, da Daten ersetzt werden können.
- Design, Autostart, Hintergrundbetrieb und Aufnahmelimits sind einstellbar. Eine beglaubigte Test-App beweist keine erfolgreiche Update-Installation.

Linux-Dateinamen an die Downloads anpassen:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
NVIDIA/Wayland-Startprobleme eingrenzen:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin verwendet kwtype, andere unterstützte Umgebungen wtype. Ohne passende Rechte oder Desktop-Unterstützung wird direkte Eingabe nicht garantiert. Weitere technische Angaben stehen in der [englischen Fassung](README.md); Screenshots zertifizieren nicht alle Modi.

## Lizenz

[MIT](LICENSE). [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) und [Quellen](docs/provider-icon-sources.md) dokumentieren Bibliotheken, Schrift und Marken. Logos bedeuten keine Partnerschaft oder Empfehlung.
