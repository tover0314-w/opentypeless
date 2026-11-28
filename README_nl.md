<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <strong>Nederlands</strong></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="OpenTypeless-logo" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">Open-source spraakinvoer voor macOS, Windows en Linux. Dicteer, herschrijf of vertaal geselecteerde tekst en stel een korte vraag zonder een chatwerkruimte te openen.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">Download</a> · <a href="CONTRIBUTING.md">Bijdragen</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="Demonstratie van de spraakworkflow" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-en.png" width="860" alt="Engelstalig beginscherm" /></p>

## Ontwikkelversie 1.1.90

Dit is geen gepubliceerde stabiele versie. Installatiebestanden en platformbeperkingen staan bij Releases. De app heeft tien interfacetalen, momenteel zonder Nederlands; deze documentatie gebruikt Engelse screenshots. Beelden komen uit een geïsoleerde browserpreview, de oorspronkelijke demo bevat ook een oudere indeling.

- Personalisatie van opschoning, toon, structuur en instructies per app, met voorbeelden en modeltests.
- Aparte pagina’s voor start, modellen, geschiedenis, personalisatie en woordenboek.
- Gecentreerde aanmelding met zichtbare e-mail/wachtwoordvelden en directe registratie in de browser.
- Verbeteringen voor sneltoetswissels, Esc om Ask te sluiten en opname annuleren.
- Nieuwe configuraties kopiëren alleen (`clipboardCopyOnly`); directe invoer is optioneel.
- Handmatige voorkeurenback-up, begrensde downloads, archiefcontrole en versiegebonden handtekeningen, plus GLib-correctie voor Linux.

## Functies

| Functie | Gebruik |
| --- | --- |
| Dicteren en opschonen | Spraak transcriberen, optioneel met het gekozen model ordenen, daarna kopiëren of ondersteund invoegen. |
| Vertalen en bewerken | Doeltaal kiezen of geselecteerde tekst herschrijven, samenvatten, corrigeren en vertalen. Contextinstelling en toestemming zijn nodig. |
| Ask Anything | Eén gesproken vraag met een kleine antwoordkaart. Ingeschakelde geschiedenis bewaart vragen en antwoorden lokaal. |
| Scenario’s | Instructies voor e-mail, chat, documenten, projecten, ontwikkeling, prompts/code, ondersteuning en sociale berichten; voorbeelden, tests en herstel. |
| Geschiedenis en woordenboek | Zoeken, bewaartermijn, ondersteunde hertranscriptie, termen en vervangingsregels, bewerken en import/export. |

<img src="docs/images/v1.1.90-ask-window-en.png" width="744" alt="Ask-kaart met voorbeeldtekst, geen echte modelreactie" />
<img src="docs/images/v1.1.90-personalization-window-en.png" width="820" alt="Personalisatie" />
<img src="docs/images/v1.1.90-models-window-en.png" width="820" alt="Modellen" />

| Geschiedenis | Woordenboek |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-en.png" width="420" alt="Lege geschiedenis" /> | <img src="docs/images/v1.1.90-dictionary-window-en.png" width="420" alt="Woordenboek" /> |

### Account en eerste stappen

E-mailaanmelding gebeurt in de app; registratie en menselijke verificatie in de browser met terugkeer naar de app. Google/GitHub gebruiken ook browserautorisatie. BYOK-verwerking vereist geen OpenTypeless-account. Stel microfoon, sneltoetsen, taal, uitvoer, thema en opstartgedrag in.
<img src="docs/images/v1.1.90-onboarding-steps-en.gif" width="800" alt="Engelse instelstappen zonder echte registratie of opname" />
<details><summary>Instellingen</summary>

<img src="docs/images/v1.1.90-settings-window-en.png" width="820" alt="Instellingen" />

</details>

## Installatie en gebruik

1. Kies een beschikbaar bestand: Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`/`.rpm`.
2. Apple Silicon: `arm64`, Intel: `x86_64`. Controleer architectuur, minimaal OS, handtekening en notarisatie. Schakel Gatekeeper/SmartScreen niet uit.
3. Configureer modellen en rechten en test dicteren. Alleen kopiëren typt niet automatisch.

| OS | Dicteren | Ask | Selectie vertalen |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | Instelbaar |

Linux hangt van de desktop af. KDE/KWin Wayland gebruikt [kwtype](https://github.com/Sporif/KWtype), andere ondersteunde omgevingen gebruiken `wtype`. Bij een ontbrekend of falend hulpmiddel blijft de tekst op het klembord.

## Modellen en eigen endpoints

STT: Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow en Apple Speech op macOS.

LLM: OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter en Ollama. Cloud is afhankelijk van accountrechten en quota.
<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- Eigen STT: Base URL, echte model-ID en indien nodig een sleutel; multipart `/audio/transcriptions`.
- OpenAI-compatibele LLM: `/chat/completions`. Claude rechtstreeks op `api.anthropic.com` gebruikt Anthropic Messages; OpenRouter de OpenAI-compatibele interface.
- Speaches: `http://localhost:8000/v1`, `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1`, geïnstalleerde modelnaam, bijvoorbeeld `llama3.2`.
- Installeer modellen en start de server eerst. `localhost` is de computer van de app. Lijst of handmatige ID; sommige gateways hebben geen `/models`. Een verbindingstest garandeert niet alle modellen of modi.

## Privacy en kosten

BYOK stuurt audio/tekst naar de gekozen aanbieder of het lokale endpoint. Externe diensten vereisen internet en kunnen kosten hebben. Cloud gebruikt de beheerde proxy. Automatische appdetectie verstuurt geen volledige documenten of ruwe venstertitels; transcripties en expliciete selecties kunnen wel naar het model gaan.

Sleutels gebruiken waar mogelijk de systeemkluis. Geschiedenis en opnamen worden volgens de instellingen lokaal bewaard. Cloudback-up is handmatig, zonder audio en geen doorlopende synchronisatie. Bewaar vóór herstel een onafhankelijke kopie. Automatisch leren van schrijfgewoonten is nog niet beschikbaar.

## Ontwikkeling

Node.js 24 aanbevolen (20.19+ of 22.12+), Rust 1.90+ en [Tauri-afhankelijkheden](https://v2.tauri.app/start/prerequisites/). De minimale toolchain moet afzonderlijk worden getest.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
Uitvoer: `src-tauri/target/release/bundle/`. Eigen backend:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → optionele LLM → toetsenbord/klembord; SQLite voor geschiedenis/woordenboek. [CONTRIBUTING.md](CONTRIBUTING.md).

## Hulp en community

Controleer rechten en sneltoetsconflicten, model-URL, ID, sleutel en quota. Gebruik alleen kopiëren om invoegproblemen te onderzoeken. Offline vereist draaiende lokale STT/LLM; Ollama is geen Whisper-server.

Geef OS, versie, stappen en fout in een [Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose), zonder sleutels, aanmeldlinks, privéopnamen of gesprekken. Voorkeurenleren, optionele synchronisatie en meer platform-/updatevalidatie staan op de planning.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## Instellingen en gebruik in detail

Cloud volgt accountrechten en quota; Pro en Lifetime Starter zijn optioneel. BYOK betaalt de aanbieder direct, lokale modellen beheert u zelf. Modellen scheidt STT/LLM, personalisatie regelt de tekststijl, instellingen opname en uitvoer.

- Alleen kopiëren, plakken, ondersteunde toetsenbordinvoer en Windows SendInput zijn aparte strategieën. Kopiëren is geen fout. Selectietekst wordt alleen na expliciete activering gebruikt.
- macOS vereist microfoon- en systeemrechten. Een opname zonder spraak is iets anders dan een verbindingsfout.
- Scène-instructies en appclassificatie zijn onafhankelijk. Test wijzigingen met het model; referenties zijn geen testresultaten. Tests typen niet in andere apps en kunnen kosten hebben.
- Het woordenboek bewaart namen en termen, regels vervangen terugkerende fouten. Bewaren en verwijderen van geschiedenis beïnvloeden ook opnamen. Herstel kan gegevens vervangen: bewaar een aparte kopie.
- Thema, autostart, achtergrondwerking en opnamelimieten zijn instelbaar. Notarisatie van een testpakket bewijst geen geslaagde update-installatie.

Pas Linux-bestandsnamen aan uw downloads aan:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
NVIDIA/Wayland-startproblemen onderzoeken:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin gebruikt kwtype, andere ondersteunde desktops wtype. Zonder rechten of desktopondersteuning is directe invoer niet gegarandeerd. De [Engelse versie](README.md) bevat technische details; screenshots bevestigen niet alle modi.

## Licentie

[MIT](LICENSE). Bibliotheken, fonts en merken: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) en [bronnen](docs/provider-icon-sources.md). Logo’s betekenen geen partnerschap of aanbeveling.
