<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <strong>हिन्दी</strong> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="OpenTypeless लोगो" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">macOS, Windows और Linux के लिए ओपन-सोर्स वॉइस इनपुट। बोलकर लिखें, चुने हुए टेक्स्ट को सुधारें या अनुवाद करें और एक छोटा प्रश्न पूछें।</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">डाउनलोड</a> · <a href="CONTRIBUTING.md">योगदान</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="वॉइस वर्कफ़्लो डेमो" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-en.png" width="860" alt="अंग्रेज़ी होम स्क्रीन" /></p>

## 1.1.90 विकास संस्करण

यह स्थिर प्रकाशित रिलीज़ नहीं है। इंस्टॉलर और प्लेटफ़ॉर्म जानकारी [Releases](https://github.com/tover0314-w/opentypeless/releases) में देखें। ऐप की दस UI भाषाओं में अभी हिन्दी नहीं है, इसलिए चित्र अंग्रेज़ी UI के हैं। चित्र अलग ब्राउज़र प्रीव्यू हैं; मूल डेमो में पुराना लेआउट भी है।

- सफ़ाई की मात्रा, लहजे, संरचना और ऐप-विशेष निर्देशों की व्यक्तिगत सेटिंग; उदाहरण और मॉडल से परीक्षण।
- होम, मॉडल, इतिहास, व्यक्तिगत सेटिंग और शब्दकोश के अलग पेज।
- बीच में लॉगिन, हमेशा दिखने वाले ईमेल/पासवर्ड फ़ील्ड और ब्राउज़र में सीधे पंजीकरण।
- शॉर्टकट बदलने, Esc से Ask बंद करने और रिकॉर्डिंग रद्द करने के सुधार।
- नए सेटअप में केवल कॉपी (`clipboardCopyOnly`); सीधे इनपुट का विकल्प अलग है।
- पसंद का मैनुअल क्लाउड बैकअप, सीमित डाउनलोड, आर्काइव और संस्करण-सिग्नेचर जाँच तथा Linux GLib सुरक्षा सुधार।

## सुविधाएँ

| सुविधा | उपयोग |
| --- | --- |
| डिक्टेशन और सुधार | आवाज़ को टेक्स्ट में बदलें, चुने मॉडल से वैकल्पिक रूप से व्यवस्थित करें, फिर कॉपी या समर्थित इनपुट करें। |
| अनुवाद और चयन | लक्ष्य भाषा बदलें; चुने टेक्स्ट का पुनर्लेखन, सारांश, सुधार या अनुवाद बोलकर माँगें। संबंधित सेटिंग और अनुमति ज़रूरी हैं। |
| Ask Anything | एक वॉइस प्रश्न, छोटी उत्तर कार्ड। इतिहास चालू होने पर प्रश्न और उत्तर स्थानीय रूप से सहेजे जाते हैं। |
| दृश्य और व्यक्तिगत सेटिंग | ईमेल, चैट, दस्तावेज़, प्रोजेक्ट, विकास, प्रॉम्प्ट/कोड, सपोर्ट और सोशल पोस्ट के निर्देश; उदाहरण, परीक्षण और रीसेट। |
| इतिहास और शब्दकोश | खोज, रखने की अवधि, समर्थित पुनः ट्रांसक्रिप्शन, शब्द और सुधार नियम, संपादन तथा आयात/निर्यात। |

<img src="docs/images/v1.1.90-ask-window-en.png" width="744" alt="अंग्रेज़ी उदाहरण वाला Ask कार्ड, वास्तविक मॉडल उत्तर नहीं" />
<img src="docs/images/v1.1.90-personalization-window-en.png" width="820" alt="व्यक्तिगत सेटिंग" />
<img src="docs/images/v1.1.90-models-window-en.png" width="820" alt="मॉडल सेटिंग" />

| इतिहास | शब्दकोश |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-en.png" width="420" alt="खाली इतिहास" /> | <img src="docs/images/v1.1.90-dictionary-window-en.png" width="420" alt="शब्दकोश" /> |

### खाता और शुरुआती सेटअप

ईमेल लॉगिन ऐप में होता है। पंजीकरण और मानव सत्यापन ब्राउज़र में पूरा होकर ऐप पर लौटते हैं; Google/GitHub भी ब्राउज़र अनुमति इस्तेमाल करते हैं। BYOK वॉइस प्रोसेसिंग के लिए OpenTypeless खाता आवश्यक नहीं। माइक्रोफ़ोन, शॉर्टकट, भाषा, आउटपुट, थीम और स्टार्टअप सेट करें।
<img src="docs/images/v1.1.90-onboarding-steps-en.gif" width="800" alt="अंग्रेज़ी सेटअप चरण, वास्तविक पंजीकरण या रिकॉर्डिंग नहीं" />
<details><summary>सेटिंग</summary>

<img src="docs/images/v1.1.90-settings-window-en.png" width="820" alt="सेटिंग" />

</details>

## स्थापना और उपयोग

1. उपलब्ध फ़ाइल चुनें: Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`/`.rpm`।
2. Apple Silicon पर `arm64`, Intel पर `x86_64`। न्यूनतम OS, हस्ताक्षर और नोटराइज़ेशन देखें; Gatekeeper या SmartScreen बंद न करें।
3. मॉडल और अनुमतियाँ सेट करके डिक्टेशन जाँचें। केवल कॉपी मोड टेक्स्ट स्वतः टाइप नहीं करता।

| OS | डिक्टेशन | Ask | चयन का अनुवाद |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | बदल सकते हैं |

Linux डेस्कटॉप पर निर्भर है। KDE/KWin Wayland के लिए [kwtype](https://github.com/Sporif/KWtype), अन्य समर्थित वातावरण में `wtype`। सहायक न होने या विफल होने पर टेक्स्ट क्लिपबोर्ड में रहता है।

## मॉडल और कस्टम कॉन्फ़िगरेशन

STT: Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow और macOS Apple Speech।

LLM: OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter और Ollama। Cloud उपयोग खाते के अधिकार और कोटे पर निर्भर है।

<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- अपना STT: Base URL, मॉडल ID, आवश्यक हो तो API key; `/audio/transcriptions` पर multipart API चाहिए।
- OpenAI-संगत LLM: `/chat/completions`। सीधे `api.anthropic.com` वाला Claude, Anthropic Messages इस्तेमाल करता है; OpenRouter वाला मार्ग OpenAI-संगत है।
- Speaches: `http://localhost:8000/v1`, `Systran/faster-whisper-large-v3`।
- Ollama: `http://localhost:11434/v1`, स्थापित मॉडल का नाम जैसे `llama3.2`।
- पहले सर्वर और मॉडल चालू करें। `localhost` ऐप चलाने वाला कंप्यूटर है। मॉडल सूची या मैनुअल ID; कुछ गेटवे `/models` नहीं देते। कनेक्शन टेस्ट हर मॉडल या मोड की गारंटी नहीं।

## गोपनीयता और लागत

BYOK आवाज़/टेक्स्ट चुने प्रदाता या स्थानीय सर्वर को भेजता है। दूरस्थ सेवा को इंटरनेट और शुल्क चाहिए हो सकते हैं। Cloud प्रबंधित प्रॉक्सी इस्तेमाल करता है। स्वतः ऐप पहचान पूरे दस्तावेज़ या मूल विंडो शीर्षक नहीं भेजती, लेकिन ट्रांसक्रिप्ट और स्पष्ट चयन मॉडल को भेजे जा सकते हैं।

कुंजियाँ उपलब्ध OS सुरक्षित स्टोर में रखी जाती हैं। इतिहास और रिकॉर्डिंग सेटिंग के अनुसार स्थानीय हैं। क्लाउड बैकअप मैनुअल है, ऑडियो फ़ाइलें शामिल नहीं और लगातार सिंक नहीं। बहाली से पहले अलग कॉपी रखें। अभिव्यक्ति की आदतें स्वतः सीखना अभी उपलब्ध नहीं।

## विकास

Node.js 24 अनुशंसित (20.19+ या 22.12+), Rust 1.90+ और [Tauri निर्भरताएँ](https://v2.tauri.app/start/prerequisites/)। न्यूनतम टूलचेन का अलग परीक्षण आवश्यक है।
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
आउटपुट: `src-tauri/target/release/bundle/`। अपना बैकएंड:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → वैकल्पिक LLM → कीबोर्ड/क्लिपबोर्ड; SQLite में इतिहास और शब्दकोश। [CONTRIBUTING.md](CONTRIBUTING.md)।

## सहायता और समुदाय

शॉर्टकट अनुमति और टकराव जाँचें; मॉडल का URL, ID, key और कोटा देखें। इनपुट समस्या के दौरान कॉपी मोड इस्तेमाल करें। ऑफ़लाइन के लिए स्थानीय STT/LLM स्थापित करके चलाएँ; Ollama स्वयं Whisper सर्वर नहीं।

[Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose) में OS, संस्करण, चरण और त्रुटि दें; कुंजियाँ, लॉगिन लिंक, निजी ऑडियो या चैट न भेजें। भविष्य में आदत सीखना, वैकल्पिक सिंक, प्लेटफ़ॉर्म/अपडेट सत्यापन और बेहतर डायग्नोस्टिक्स।
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## सेटिंग और उपयोग का विवरण

Cloud खाते के अधिकार और कोटे पर निर्भर है; Pro और Lifetime Starter वैकल्पिक योजनाएँ हैं। BYOK में प्रदाता को सीधे भुगतान और स्थानीय मॉडल का प्रबंधन स्वयं करते हैं। मॉडल पेज में STT/LLM अलग, व्यक्तिगत सेटिंग में अभिव्यक्ति और सेटिंग में रिकॉर्डिंग/आउटपुट चुनें।

- केवल कॉपी, पेस्ट, समर्थित कीबोर्ड इनपुट और Windows SendInput अलग विकल्प हैं। केवल कॉपी कोई खराबी नहीं। चयनित टेक्स्ट केवल स्पष्ट रूप से सक्षम करने पर इस्तेमाल होता है।
- macOS में माइक्रोफ़ोन और सिस्टम सहभागिता की अनुमतियाँ चाहिए। बिना बोले रिकॉर्डिंग और कनेक्शन विफलता अलग हैं।
- दृश्य निर्देश और ऐप वर्गीकरण अलग हैं। मॉडल से बदलाव जाँचें; संदर्भ उदाहरण परीक्षण परिणाम नहीं। परीक्षण दूसरे ऐप में नहीं टाइप करता और प्रदाता शुल्क लग सकता है।
- शब्दकोश नाम/शब्द रखता है, नियम बार-बार की गलती बदलते हैं। इतिहास हटाने और रखने की अवधि का असर सहेजे ऑडियो पर भी है। बहाली डेटा बदल सकती है; अलग कॉपी रखें।
- थीम, स्वतः शुरू करना, पृष्ठभूमि में रहना और रिकॉर्डिंग सीमा सेट करें। टेस्ट पैकेज का नोटराइज़ेशन अपडेट सफल होने का प्रमाण नहीं।

Linux फ़ाइल नाम डाउनलोड के अनुसार बदलें:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
NVIDIA/Wayland प्रारंभ समस्या की जाँच:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin में kwtype और अन्य समर्थित वातावरण में wtype। अनुमति या समर्थन न होने पर सीधे इनपुट की गारंटी नहीं। [अंग्रेज़ी संस्करण](README.md) में तकनीकी विवरण हैं; चित्र सभी मोड का प्रमाण नहीं।

## लाइसेंस

[MIT](LICENSE)। लाइब्रेरी, फ़ॉन्ट और लोगो के लिए [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) और [स्रोत](docs/provider-icon-sources.md)। लोगो साझेदारी या समर्थन का दावा नहीं।
