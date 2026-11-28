<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <strong>Bahasa Indonesia</strong> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="Logo OpenTypeless" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">Input suara sumber terbuka untuk macOS, Windows, dan Linux. Dikte, rapikan, terjemahkan atau sunting teks pilihan, lalu ajukan pertanyaan singkat.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">Unduh</a> · <a href="CONTRIBUTING.md">Kontribusi</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="Demo alur suara" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-en.png" width="860" alt="Beranda dalam bahasa Inggris" /></p>

## Versi pengembangan 1.1.90

Ini bukan rilis stabil. Installer dan batas platform tersedia di Releases. Aplikasi memiliki sepuluh bahasa UI, belum termasuk bahasa Indonesia; gambar memakai UI Inggris. Gambar adalah pratinjau browser terisolasi, dan demo asli memuat tata letak lama.

- Personalisasi tingkat perapian, nada, struktur, dan instruksi per aplikasi, dengan contoh dan pengujian model.
- Halaman beranda, model, riwayat, personalisasi, dan kamus terpisah.
- Login terpusat dengan email/kata sandi terlihat dan pendaftaran langsung di browser.
- Perbaikan pergantian pintasan, Esc untuk menutup Ask, dan pembatalan rekaman.
- Konfigurasi baru hanya menyalin (`clipboardCopyOnly`); input langsung bersifat opsional.
- Cadangan manual preferensi, unduhan terbatas, pemeriksaan arsip dan tanda tangan versi, serta perbaikan GLib Linux.

## Fitur

| Fitur | Penggunaan |
| --- | --- |
| Dikte dan perapian | Ubah suara ke teks, rapikan opsional memakai model pilihan, salin atau masukkan lewat jalur yang didukung. |
| Terjemahan dan pilihan | Pilih bahasa tujuan, minta penulisan ulang, ringkasan, koreksi atau terjemahan teks yang dipilih. Perlu mengaktifkan konteks dan izin. |
| Ask Anything | Satu pertanyaan suara dan kartu jawaban kecil. Riwayat aktif menyimpan pertanyaan/jawaban secara lokal. |
| Skenario | Instruksi email, chat, dokumen, proyek, pengembangan, prompt/kode, dukungan dan sosial; contoh, uji, pemulihan bawaan. |
| Riwayat dan kamus | Pencarian, retensi, transkripsi ulang yang didukung, istilah dan penggantian, penyuntingan serta impor/ekspor. |

<img src="docs/images/v1.1.90-ask-window-en.png" width="744" alt="Kartu Ask dengan teks contoh, bukan hasil model nyata" />
<img src="docs/images/v1.1.90-personalization-window-en.png" width="820" alt="Personalisasi" />
<img src="docs/images/v1.1.90-models-window-en.png" width="820" alt="Model" />

| Riwayat | Kamus |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-en.png" width="420" alt="Riwayat kosong" /> | <img src="docs/images/v1.1.90-dictionary-window-en.png" width="420" alt="Kamus" /> |

### Akun dan panduan awal

Login email di aplikasi. Pendaftaran dan verifikasi manusia lewat browser lalu kembali; Google/GitHub juga memakai browser. Pemrosesan BYOK tidak memerlukan akun OpenTypeless. Atur mikrofon, pintasan, bahasa, keluaran, tema dan startup.
<img src="docs/images/v1.1.90-onboarding-steps-en.gif" width="800" alt="Panduan Inggris tanpa pendaftaran atau rekaman nyata" />
<details><summary>Pengaturan</summary>

<img src="docs/images/v1.1.90-settings-window-en.png" width="820" alt="Pengaturan" />

</details>

## Instalasi dan penggunaan

1. Pilih aset yang tersedia: Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`/`.rpm`.
2. Apple Silicon: `arm64`, Intel: `x86_64`. Periksa arsitektur, OS minimum, tanda tangan dan notarisasi. Jangan menonaktifkan Gatekeeper/SmartScreen.
3. Konfigurasikan model dan izin, lalu coba dikte. Mode salin saja tidak mengetik otomatis.

| OS | Dikte | Ask | Terjemahkan pilihan |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | Dapat diatur |

Linux bergantung desktop. KDE/KWin Wayland memakai [kwtype](https://github.com/Sporif/KWtype), lingkungan lain yang didukung memakai `wtype`. Bila alat gagal atau tidak tersedia, teks tetap di clipboard.

## Model dan endpoint khusus

STT: Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow dan Apple Speech macOS.

LLM: OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter, Ollama. Cloud bergantung akses dan kuota akun.
<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- STT sendiri: Base URL, ID model nyata dan kunci jika diperlukan; multipart `/audio/transcriptions`.
- LLM kompatibel OpenAI: `/chat/completions`. Claude langsung di `api.anthropic.com` memakai Anthropic Messages; OpenRouter memakai protokol kompatibel OpenAI.
- Speaches: `http://localhost:8000/v1`, `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1`, model terpasang seperti `llama3.2`.
- Pasang model dan jalankan server dahulu. `localhost` adalah komputer aplikasi. Daftar atau ID manual; sebagian gateway tidak menyediakan `/models`. Uji koneksi tidak menjamin semua model atau mode.

## Privasi dan biaya

BYOK mengirim suara/teks ke penyedia pilihan atau endpoint lokal. Layanan jauh membutuhkan Internet dan mungkin berbayar. Cloud memakai proxy terkelola. Deteksi otomatis tidak mengirim seluruh dokumen atau judul jendela mentah, tetapi transkrip dan pilihan eksplisit dapat dikirim ke model.

Kunci memakai penyimpanan kredensial OS jika tersedia. Riwayat dan audio disimpan lokal sesuai pengaturan. Cadangan cloud manual, tanpa berkas audio dan bukan sinkronisasi terus-menerus. Simpan salinan independen sebelum pemulihan. Pembelajaran kebiasaan ekspresi otomatis belum tersedia.

## Pengembangan

Node.js 24 disarankan (20.19+ atau 22.12+), Rust 1.90+ dan [dependensi Tauri](https://v2.tauri.app/start/prerequisites/); toolchain minimum perlu validasi tersendiri.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
Hasil: `src-tauri/target/release/bundle/`. Backend sendiri:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → LLM opsional → keyboard/clipboard. SQLite untuk riwayat/kamus. [CONTRIBUTING.md](CONTRIBUTING.md).

## Bantuan dan komunitas

Periksa izin dan konflik pintasan; URL, ID, kunci dan kuota model. Pakai salin saja untuk mengisolasi masalah input. Offline perlu STT/LLM lokal yang sudah berjalan; Ollama bukan server Whisper.

Berikan OS, versi, langkah dan kesalahan dalam [Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose), bukan kunci, tautan login, rekaman atau percakapan pribadi. Rencana meliputi pembelajaran preferensi, sinkronisasi opsional dan validasi platform/pembaruan.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## Rincian pengaturan dan penggunaan

Cloud mengikuti akses dan kuota akun; Pro dan Lifetime Starter bersifat opsional. BYOK dibayar ke penyedia, model lokal dikelola sendiri. Halaman model memisahkan STT/LLM; personalisasi mengatur gaya; pengaturan mengatur rekaman dan keluaran.

- Salin saja, tempel, input keyboard yang didukung dan Windows SendInput adalah strategi berbeda. Salin saja bukan kegagalan. Teks pilihan hanya digunakan setelah diaktifkan secara eksplisit.
- macOS membutuhkan izin mikrofon dan interaksi sistem. Rekaman tanpa ucapan berbeda dari kegagalan koneksi.
- Instruksi skenario dan klasifikasi app terpisah. Uji perubahan memakai model; contoh referensi bukan hasil uji. Uji tidak mengetik ke app lain dan dapat dikenakan biaya.
- Kamus menyimpan nama/istilah, aturan mengganti kesalahan berulang. Retensi dan penghapusan riwayat juga memengaruhi rekaman tersimpan. Pemulihan dapat mengganti data: simpan salinan terpisah.
- Tema, startup, tetap berjalan di latar dan batas rekaman dapat diatur. Notarisasi paket uji tidak membuktikan pemasangan pembaruan.

Sesuaikan nama berkas Linux dengan unduhan:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
Periksa masalah startup NVIDIA/Wayland:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin memakai kwtype, lingkungan lain yang didukung memakai wtype. Tanpa izin atau dukungan desktop, input langsung tidak dijamin. [Versi Inggris](README.md) memuat rincian teknis; gambar bukan validasi semua mode.

## Lisensi

[MIT](LICENSE). Pustaka, font dan ikon: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [sumber](docs/provider-icon-sources.md). Logo tidak menyatakan afiliasi atau dukungan.
