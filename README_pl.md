<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <strong>Polski</strong> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="Logo OpenTypeless" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">Otwarte narzędzie do wprowadzania głosowego dla macOS, Windows i Linux. Dyktuj, porządkuj, tłumacz lub edytuj zaznaczony tekst i zadawaj krótkie pytania.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">Pobierz</a> · <a href="CONTRIBUTING.md">Współtworzenie</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="Demonstracja pracy z głosem" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-en.png" width="860" alt="Ekran główny po angielsku" /></p>

## Wersja rozwojowa 1.1.90

To opis wersji rozwojowej, nie opublikowanego stabilnego wydania. Instalatory i ograniczenia są w Releases. Aplikacja obsługuje dziesięć języków interfejsu, obecnie bez polskiego; ta dokumentacja używa angielskich zrzutów. Obrazy pochodzą z izolowanego podglądu przeglądarkowego, a oryginalna animacja pokazuje również starszy układ.

- Personalizacja stopnia korekty, tonu, struktury i instrukcji dla aplikacji, z przykładami i testem modelu.
- Osobne strony główna, modele, historia, personalizacja i słownik.
- Wyśrodkowane logowanie z widocznymi polami e-mail/hasło i rejestracją bezpośrednio w przeglądarce.
- Poprawki przełączania skrótów, zamykania Ask przez Esc i anulowania nagrania.
- Nowe konfiguracje tylko kopiują (`clipboardCopyOnly`); bezpośrednie wpisywanie jest opcjonalne.
- Ręczna kopia preferencji, ograniczone pobieranie, kontrola archiwów i podpisów wersji, poprawka GLib w Linux.

## Funkcje

| Funkcja | Zastosowanie |
| --- | --- |
| Dyktowanie i korekta | Rozpoznanie mowy, opcjonalna obróbka wybranym modelem, kopiowanie lub obsługiwane wstawianie. |
| Tłumaczenie i zaznaczenie | Wybór języka, polecenia przeredagowania, streszczenia, poprawienia i tłumaczenia zaznaczonego tekstu; wymagane ustawienia i uprawnienia. |
| Ask Anything | Jedno pytanie głosowe i mała karta odpowiedzi. Włączona historia zapisuje pytania i odpowiedzi lokalnie. |
| Scenariusze | Instrukcje dla poczty, czatu, dokumentów, projektów, programowania, promptów/kodu, wsparcia i social media; przykłady, testy i reset. |
| Historia i słownik | Wyszukiwanie, retencja, obsługiwana ponowna transkrypcja, terminy i zamiany, edycja i import/eksport. |

<img src="docs/images/v1.1.90-ask-window-en.png" width="744" alt="Karta Ask z przykładową treścią, nie rzeczywistą odpowiedzią" />
<img src="docs/images/v1.1.90-personalization-window-en.png" width="820" alt="Personalizacja" />
<img src="docs/images/v1.1.90-models-window-en.png" width="820" alt="Modele" />

| Historia | Słownik |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-en.png" width="420" alt="Pusta historia" /> | <img src="docs/images/v1.1.90-dictionary-window-en.png" width="420" alt="Słownik" /> |

### Konto i pierwsze kroki

Logowanie e-mail odbywa się w aplikacji. Rejestracja i weryfikacja człowieka odbywają się w przeglądarce, z powrotem do aplikacji; Google/GitHub też używają przeglądarki. BYOK nie wymaga konta OpenTypeless. Ustawienia obejmują mikrofon, skróty, język, wyjście, wygląd i uruchamianie.
<img src="docs/images/v1.1.90-onboarding-steps-en.gif" width="800" alt="Angielskie kroki konfiguracji bez prawdziwej rejestracji i nagrywania" />
<details><summary>Ustawienia</summary>

<img src="docs/images/v1.1.90-settings-window-en.png" width="820" alt="Ustawienia" />

</details>

## Instalacja i użycie

1. Wybierz dostępny plik: Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`/`.rpm`.
2. Apple Silicon: `arm64`, Intel: `x86_64`. Sprawdź architekturę, minimalny OS, podpis i notaryzację. Nie wyłączaj Gatekeeper ani SmartScreen.
3. Skonfiguruj modele, nadaj uprawnienia i przetestuj dyktowanie. Samo kopiowanie nie wpisuje tekstu automatycznie.

| OS | Dyktowanie | Ask | Tłumaczenie zaznaczenia |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | Konfigurowalne |

Linux zależy od środowiska pulpitu. KDE/KWin Wayland używa [kwtype](https://github.com/Sporif/KWtype), inne obsługiwane środowiska używają `wtype`. Gdy narzędzie jest niedostępne lub zawodzi, tekst pozostaje w schowku.

## Modele i własne endpointy

STT: Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow oraz Apple Speech w macOS.

LLM: OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter i Ollama. Cloud zależy od uprawnień i limitów konta.
<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- Własny STT: Base URL, rzeczywisty ID modelu i klucz, jeśli potrzebny; multipart `/audio/transcriptions`.
- LLM zgodny z OpenAI: `/chat/completions`. Claude bezpośrednio na `api.anthropic.com` używa Anthropic Messages, OpenRouter interfejsu zgodnego z OpenAI.
- Speaches: `http://localhost:8000/v1`, `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1`, nazwa zainstalowanego modelu, np. `llama3.2`.
- Najpierw zainstaluj modele i uruchom usługę. `localhost` oznacza komputer aplikacji. Lista lub ręczny ID; część bramek nie udostępnia `/models`. Test nie gwarantuje wszystkich modeli i trybów.

## Prywatność i koszty

BYOK wysyła głos/tekst wybranemu dostawcy lub endpointowi lokalnemu. Zdalne usługi wymagają Internetu i mogą być płatne. Cloud używa zarządzanego proxy. Automatyczne wykrywanie nie wysyła całych dokumentów ani surowych tytułów okien, lecz transkrypcja i jawnie zaznaczony tekst mogą trafić do modelu.

Klucze korzystają z systemowego magazynu, jeśli dostępny. Historia i audio są lokalne zgodnie z ustawieniami. Kopia cloud jest ręczna, bez plików audio i bez ciągłej synchronizacji; zachowaj niezależną kopię przed odtworzeniem. Automatyczne uczenie stylu nie jest jeszcze dostępne.

## Rozwój

Zalecany Node.js 24 (20.19+ lub 22.12+), Rust 1.90+ i [zależności Tauri](https://v2.tauri.app/start/prerequisites/). Minimalny zestaw narzędzi wymaga oddzielnego sprawdzenia.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
Wynik: `src-tauri/target/release/bundle/`. Własny backend:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → opcjonalny LLM → klawiatura/schowek; SQLite dla historii/słownika. [CONTRIBUTING.md](CONTRIBUTING.md).

## Pomoc i społeczność

Sprawdź uprawnienia i konflikty skrótów, adresy, ID, klucze i limity modeli. Do diagnozy wstawiania użyj kopiowania. Offline wymaga lokalnych STT/LLM; Ollama nie jest serwerem Whisper.

W [Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose) podaj OS, wersję, kroki i błąd, bez kluczy, linków logowania, prywatnych nagrań i rozmów. Planowane są uczenie preferencji, opcjonalna synchronizacja i dalsze testy platform/aktualizacji.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## Szczegóły ustawień i użytkowania

Cloud zależy od praw i limitów konta; Pro i Lifetime Starter są opcjonalne. BYOK rozlicza dostawcę bezpośrednio, lokalnymi modelami zarządzasz sam. Modele rozdzielają STT/LLM, personalizacja określa styl, ustawienia sterują nagraniem i wyjściem.

- Kopiowanie, wklejanie, obsługiwany wpis klawiaturą i Windows SendInput to różne strategie. Kopiowanie nie jest awarią. Zaznaczony tekst wymaga jawnego włączenia.
- macOS potrzebuje uprawnień mikrofonu i interakcji systemowej. Nagranie bez mowy nie jest błędem połączenia.
- Instrukcje scenariusza i klasyfikacja aplikacji są niezależne. Sprawdź zmiany modelem; przykłady nie są wynikami testu. Test nie wpisuje w innych aplikacjach i może kosztować.
- Słownik przechowuje nazwy i terminy, reguły zastępują powtarzające się błędy. Retencja i usuwanie historii dotyczą też nagrań. Odtworzenie może zastąpić dane: zachowaj osobną kopię.
- Motyw, autostart, praca w tle i limity nagrań są konfigurowalne. Notaryzacja pakietu próbnego nie dowodzi udanej aktualizacji.

Zastąp nazwy Linux nazwami pobranych plików:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
Diagnostyka startu NVIDIA/Wayland:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin używa kwtype, pozostałe obsługiwane środowiska wtype. Bez uprawnień lub wsparcia pulpitu bezpośrednie wpisywanie nie jest gwarantowane. [Wersja angielska](README.md) zawiera informacje techniczne; obrazy nie potwierdzają wszystkich trybów.

## Licencja

[MIT](LICENSE). Biblioteki, fonty i znaki: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [źródła](docs/provider-icon-sources.md). Logo nie oznacza partnerstwa ani rekomendacji.
