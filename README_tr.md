<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <strong>Türkçe</strong> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="OpenTypeless logosu" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">macOS, Windows ve Linux için açık kaynak sesli giriş. Konuşarak yazın, seçili metni düzenleyin veya çevirin ve kısa sorular sorun.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">İndir</a> · <a href="CONTRIBUTING.md">Katkıda bulun</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="Ses iş akışı gösterimi" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-en.png" width="860" alt="İngilizce ana ekran" /></p>

## 1.1.90 geliştirme sürümü

Bu içerik yayımlanmış kararlı sürümü değil, geliştirme sürümünü anlatır. Kurulum dosyaları ve platform notları Releases bölümündedir. Uygulamanın on arayüz dili arasında Türkçe henüz yoktur; bu belgede İngilizce ekranlar kullanılır. Ekranlar yalıtılmış tarayıcı önizlemeleridir, özgün gösterim daha eski bir düzen içerir.

- Temizleme, ton, yapı ve uygulamaya özel yönergeler için kişiselleştirme; örnekler ve seçilen modelle denemeler.
- Ana ekran, modeller, geçmiş, kişiselleştirme ve sözlük sayfaları.
- Ortalanmış giriş, açık e-posta/parola alanları ve tarayıcı kaydına doğrudan bağlantı.
- Kısayol değiştirme, Esc ile Ask kapatma ve kayıt iptali düzeltmeleri.
- Yeni ayarlar yalnızca kopyalar (`clipboardCopyOnly`); doğrudan yazma isteğe bağlıdır.
- Tercihlerin elle bulut yedeği, sınırlı indirmeler, arşiv ve sürüme bağlı imza denetimleri, Linux GLib güvenlik düzeltmesi.

## Özellikler

| Özellik | Kullanım |
| --- | --- |
| Dikte ve düzenleme | Sesi metne çevirin, isteğe bağlı modelle düzenleyin, kopyalayın veya desteklenen giriş yolunu kullanın. |
| Çeviri ve seçim | Hedef dili seçin; açıkça seçilmiş metni yeniden yazma, özetleme, düzeltme ve çeviri için sesli yönerge verin. Bağlam ayarı ve izin gerekir. |
| Ask Anything | Tek sesli soru, küçük yanıt kartı. Geçmiş açıksa sorular ve yanıtlar yerel kaydedilir. |
| Sahne ve kişiselleştirme | E-posta, sohbet, belge, proje, geliştirme, istem/kod, destek ve sosyal yazım yönergeleri; örnek, deneme ve sıfırlama. |
| Geçmiş ve sözlük | Arama, saklama süresi, desteklenen yeniden transkripsiyon, terimler ve düzeltmeler, düzenleme ve içe/dışa aktarma. |

<img src="docs/images/v1.1.90-ask-window-en.png" width="744" alt="Örnek metinli Ask kartı; gerçek model yanıtı değildir" />
<img src="docs/images/v1.1.90-personalization-window-en.png" width="820" alt="Kişiselleştirme" />
<img src="docs/images/v1.1.90-models-window-en.png" width="820" alt="Modeller" />

| Geçmiş | Sözlük |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-en.png" width="420" alt="Boş geçmiş" /> | <img src="docs/images/v1.1.90-dictionary-window-en.png" width="420" alt="Sözlük" /> |

### Hesap ve ilk adımlar

E-posta girişi uygulamada yapılır. Kayıt ve insan doğrulaması tarayıcıda tamamlanıp uygulamaya döner; Google/GitHub da tarayıcı yetkilendirmesi kullanır. BYOK ses işlemesi OpenTypeless hesabı gerektirmez. Mikrofon, kısayollar, dil, çıktı, görünüm ve açılış ayarlanabilir.
<img src="docs/images/v1.1.90-onboarding-steps-en.gif" width="800" alt="İngilizce kurulum adımları; gerçek kayıt veya hesap oluşturulmaz" />
<details><summary>Ayarlar</summary>

<img src="docs/images/v1.1.90-settings-window-en.png" width="820" alt="Ayarlar" />

</details>

## Kurulum ve kullanım

1. Releases içindeki mevcut Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`/`.rpm` dosyasını seçin.
2. Apple Silicon: `arm64`, Intel: `x86_64`. Mimariyi, en düşük OS sürümünü, imza ve noter onayını kontrol edin; Gatekeeper/SmartScreen'i kapatmayın.
3. Modelleri ve izinleri ayarlayıp dikteyi deneyin. Yalnızca kopyalama otomatik yazmaz.

| OS | Dikte | Ask | Seçimi çevir |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | Ayarlanabilir |

Linux masaüstüne bağlıdır. KDE/KWin Wayland [kwtype](https://github.com/Sporif/KWtype), diğer desteklenen ortamlar `wtype` kullanır. Araç eksikse veya başarısızsa sonuç panoda kalır.

## Modeller ve özel uç noktalar

STT: Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow ve macOS Apple Speech.

LLM: OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter, Ollama. Cloud erişimi hesap ve kotaya bağlıdır.
<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- Özel STT: Base URL, gerçek model ID ve gerekirse anahtar; `/audio/transcriptions` multipart protokolü.
- OpenAI uyumlu LLM: `/chat/completions`. `api.anthropic.com` üzerindeki doğrudan Claude, Anthropic Messages; OpenRouter, OpenAI uyumlu protokol kullanır.
- Speaches: `http://localhost:8000/v1`, `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1`, kurulu model adı, örneğin `llama3.2`.
- Önce modeli kurun ve hizmeti çalıştırın. `localhost` uygulamanın bilgisayarıdır. Liste veya elle ID kullanılabilir; bazı ağ geçitlerinde `/models` yoktur. Bağlantı testi tüm modelleri ve modları garanti etmez.

## Gizlilik ve maliyet

BYOK ses/metni seçilen sağlayıcı veya yerel sunucuya yollar; uzak hizmetler İnternet ve ücret gerektirebilir. Cloud yönetilen vekil kullanır. Otomatik sınıflandırma tüm belgeleri veya ham pencere başlıklarını göndermez, ancak transkript ve açık seçim modele gönderilebilir.

Anahtarlar mümkünse OS kimlik kasasında tutulur. Geçmiş ve ses ayarlara göre yereldir. Bulut yedeği elle yapılır, ses dosyaları içermez ve sürekli eşitleme değildir. Geri yüklemeden önce bağımsız kopya saklayın. Otomatik ifade alışkanlığı öğrenimi henüz yoktur.

## Geliştirme

Node.js 24 önerilir (20.19+ veya 22.12+), Rust 1.90+ ve [Tauri bağımlılıkları](https://v2.tauri.app/start/prerequisites/). En düşük araç sürümü ayrı doğrulanmalıdır.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
Çıktı: `src-tauri/target/release/bundle/`. Kendi backend'iniz:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → isteğe bağlı LLM → klavye/pano; SQLite geçmiş/sözlük. [CONTRIBUTING.md](CONTRIBUTING.md).

## Yardım ve topluluk

İzin ve kısayol çatışmalarını, model URL/ID/anahtar/kotasını kontrol edin. Giriş hatasını yalnızca kopyalama ile ayırın. Çevrimdışı işleme yerel STT/LLM kurulumu gerektirir; Ollama bir Whisper sunucusu değildir.

[Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose) için OS, sürüm, adımlar ve hatayı paylaşın; anahtar, giriş bağlantısı, özel kayıt veya konuşma göndermeyin. Tercih öğrenimi, isteğe bağlı eşitleme ve platform/güncelleme doğrulaması planlanmaktadır.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## Ayarlar ve kullanım ayrıntıları

Cloud hesap hakları ve kotaya bağlıdır; Pro ve Lifetime Starter isteğe bağlıdır. BYOK sağlayıcıya doğrudan ödeme, yerel modeller ayrı yönetim gerektirir. Modeller STT/LLM'yi, kişiselleştirme ifadeyi, ayarlar kayıt ve çıktıyı yönetir.

- Yalnızca kopyala, yapıştır, desteklenen klavye girişi ve Windows SendInput farklıdır. Kopyalama hata değildir. Seçili metin yalnız açıkça etkinleştirildiğinde kullanılır.
- macOS'ta mikrofon ve sistem etkileşim izinleri gerekir. Konuşmasız kayıt bağlantı hatasıyla aynı değildir.
- Sahne yönergeleri ve uygulama sınıfı ayrıdır. Değişikliği modelle deneyin; referans örnekleri test sonucu değildir. Test diğer uygulamalara yazmaz ve sağlayıcı ücreti olabilir.
- Sözlük ad ve terimleri, kurallar tekrarlanan yanlışları tutar. Geçmiş silme/saklama kayıt sesini de etkiler. Geri yükleme veriyi değiştirebilir: ayrı kopya saklayın.
- Tema, otomatik açılış, arka planda çalışma ve kayıt sınırı ayarlanabilir. Test paketinin noter onayı başarılı güncelleme kurulumu anlamına gelmez.

Linux dosya adlarını indirdiğiniz dosyayla değiştirin:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
NVIDIA/Wayland açılışını incelemek için:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin kwtype, diğer desteklenen ortamlar wtype kullanır. İzin veya destek eksikse doğrudan giriş garanti edilmez. [İngilizce sürüm](README.md) teknik ayrıntıları içerir; görseller tüm modların testi değildir.

## Lisans

[MIT](LICENSE). Kitaplık, yazı tipi ve simgeler: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [kaynaklar](docs/provider-icon-sources.md). Markalar ortaklık veya onay anlamına gelmez.
