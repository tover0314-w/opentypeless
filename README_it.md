<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <strong>Italiano</strong> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="Logo OpenTypeless" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">Input vocale open source per macOS, Windows e Linux. Detta, riordina, traduci o modifica testo selezionato e fai domande senza aprire una chat.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">Download</a> · <a href="#configurazione">Configurazione</a> · <a href="CONTRIBUTING.md">Contribuire</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="Dimostrazione del flusso vocale" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-it.png" width="860" alt="Pagina iniziale" /></p>

## Sviluppo 1.1.90

Non è una versione stabile pubblicata. Installer e limiti sono in [Releases](https://github.com/tover0314-w/opentypeless/releases). Le immagini mostrano componenti isolati nel browser; la demo originale include un’interfaccia precedente.

- Personalizzazione di pulizia, tono, struttura e istruzioni per app, esempi e prove con il modello configurato.
- Pagine distinte per Home, Modelli, Cronologia, Personalizzazione e Dizionario.
- Login centrato con e-mail/password sempre visibili e registrazione diretta nel browser.
- Correzioni di cambio scorciatoie, chiusura Ask con Esc e annullamento.
- Le nuove configurazioni copiano soltanto (`clipboardCopyOnly`); l’inserimento diretto è facoltativo.
- Backup manuale delle preferenze, download limitati, controllo archivi e firme legate alla versione; correzione GLib per Linux.

## Funzioni

| Funzione | Uso |
| --- | --- |
| Dettatura e revisione | Trascrivi la voce, riordina facoltativamente con il modello scelto, copia o inserisci dove supportato. |
| Traduzione e selezione | Cambia lingua o chiedi riscrittura, sintesi, correzione e traduzione della selezione esplicita; servono impostazioni e permessi. |
| Ask Anything | Una domanda vocale e una scheda di risposta. La cronologia attiva salva domande e risposte localmente. |
| Scenari | Istruzioni per e-mail, chat, documenti, progetti, sviluppo, prompt/codice, assistenza e social; esempi, test e ripristino. |
| Cronologia e dizionario | Ricerca, conservazione, ritrascrizione supportata, termini e sostituzioni, modifica e import/export. |

<img src="docs/images/v1.1.90-ask-window-it.png" width="744" alt="Scheda Ask con esempio inglese, non risposta reale" />
Il testo di Ask è un esempio in inglese; lingua dell’interfaccia e del risultato sono indipendenti.
<img src="docs/images/v1.1.90-personalization-window-it.png" width="820" alt="Personalizzazione" />
<img src="docs/images/v1.1.90-models-window-it.png" width="820" alt="Modelli" />

| Cronologia | Dizionario |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-it.png" width="420" alt="Cronologia vuota" /> | <img src="docs/images/v1.1.90-dictionary-window-it.png" width="420" alt="Dizionario" /> |

### Account e introduzione

Login e-mail nell’app; registrazione e verifica umana nel browser con ritorno all’app. Google/GitHub usano anch’essi il browser. BYOK non richiede un account OpenTypeless. Imposta microfono, scorciatoie, lingua, uscita, tema e avvio.
<img src="docs/images/v1.1.90-onboarding-steps-it.gif" width="800" alt="Passaggi senza registrazione o registrazione audio reali" />
<details><summary>Impostazioni</summary>

<img src="docs/images/v1.1.90-settings-window-it.png" width="820" alt="Impostazioni" />

</details>

## Installazione e uso

1. Scegli i file disponibili: Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`/`.rpm`.
2. Apple Silicon: `arm64`; Intel: `x86_64`. Controlla architettura, OS minimo, firma e notarizzazione. Non disattivare Gatekeeper o SmartScreen.
3. Configura modelli, concedi permessi e prova la dettatura. Solo copia non scrive automaticamente.

| OS | Dettatura | Ask | Traduci selezione |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | Configurabile |

Linux dipende dal desktop: KDE/KWin Wayland usa [kwtype](https://github.com/Sporif/KWtype), altri ambienti supportati usano `wtype`. Se manca o fallisce l’ausilio, il testo resta negli appunti.

## Configurazione

| Uso | Integrazioni |
| --- | --- |
| STT | Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow e Apple Speech su macOS |
| LLM | OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter e Ollama |
| Locale/Cloud | Speaches/Whisper compatibile, endpoint LLM compatibili e Cloud secondo diritti e quota |

<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- STT proprio: Base URL, ID effettivo e chiave se richiesta; multipart su `/audio/transcriptions`.
- LLM compatibile OpenAI: `/chat/completions`. Claude diretto su `api.anthropic.com`: Anthropic Messages; OpenRouter: compatibile OpenAI.
- Speaches: `http://localhost:8000/v1`, `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1`, nome del modello installato, per esempio `llama3.2`.
- Installa modelli e avvia il server. `localhost` è il computer dell’app. Lista o ID manuale; alcuni gateway non espongono `/models`. Un test non garantisce tutti i modelli e modi.

## Privacy e costi

BYOK invia voce/testo al fornitore scelto o endpoint locale. I servizi remoti richiedono Internet e possono costare. Cloud usa il proxy gestito; diritti e limiti dipendono dall’account. Il rilevamento automatico non invia documenti completi o titoli grezzi, ma trascrizioni e selezioni esplicite possono andare al modello.

Le chiavi usano il deposito del sistema se disponibile. Cronologia e audio sono locali secondo le impostazioni. Il backup cloud è manuale, senza audio e non è sincronizzazione continua; mantieni una copia indipendente prima del ripristino. L’apprendimento automatico delle abitudini non è ancora disponibile.

## Sviluppo

Node.js 24 consigliato (20.19+ o 22.12+), Rust 1.90+ e [dipendenze Tauri](https://v2.tauri.app/start/prerequisites/); toolchain minima da verificare separatamente.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
Output: `src-tauri/target/release/bundle/`. Backend proprio:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → LLM opzionale → tastiera/appunti. SQLite per cronologia/dizionario. [CONTRIBUTING.md](CONTRIBUTING.md).

## Assistenza e comunità

Controlla permessi e conflitti delle scorciatoie; URL, ID, chiave e quota per i modelli. Usa solo copia per isolare problemi di inserimento. Offline richiede STT/LLM locali installati e avviati; Ollama non è un server Whisper.

Negli [Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose), includi OS, versione, riproduzione ed errore, non chiavi, link di login, audio o conversazioni private. Sono previsti apprendimento delle preferenze, sincronizzazione opzionale e altre verifiche di piattaforme/aggiornamenti.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## Dettagli di configurazione e uso

Cloud dipende da diritti e quota dell’account; Pro e Lifetime Starter sono facoltativi. BYOK si paga al fornitore, i modelli locali si gestiscono separatamente. Modelli configura STT e LLM; Personalizzazione regola l’espressione; Impostazioni controlla registrazione e uscita.

- Solo copia, incolla, tastiera compatibile e Windows SendInput sono strategie diverse. Solo copia non è un guasto. Il testo selezionato si usa solo dopo attivazione esplicita.
- Su macOS servono permessi per microfono e interazioni di sistema. Una registrazione senza parlato non equivale a un errore di connessione.
- Istruzioni di scenario e classificazione dell’app sono indipendenti. Prova le modifiche con il modello; gli esempi non sono risultati del test. La prova non inserisce testo e può comportare costi.
- Il dizionario conserva nomi e termini; le sostituzioni correggono errori ricorrenti. Conservazione e cancellazione riguardano anche gli audio salvati. Il ripristino può sostituire dati: conserva una copia indipendente.
- Tema, avvio automatico, esecuzione in background e limiti sono configurabili. La notarizzazione di una prova non dimostra che un aggiornamento si installi.

Sostituisci i nomi Linux con i file scaricati:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
Per individuare problemi di avvio NVIDIA/Wayland:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin usa kwtype; gli altri ambienti supportati usano wtype. Senza permessi o supporto desktop non è garantito l’inserimento diretto. La [versione inglese](README.md) contiene dettagli tecnici; le immagini non certificano tutti i modi.

## Licenza

[MIT](LICENSE). Biblioteche, font e icone in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) e [fonti](docs/provider-icon-sources.md). I marchi non indicano affiliazione o approvazione.
