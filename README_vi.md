<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <strong>Tiếng Việt</strong> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="Logo OpenTypeless" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">Nhập liệu giọng nói mã nguồn mở cho macOS, Windows và Linux. Đọc để viết, chỉnh sửa hoặc dịch văn bản đã chọn và hỏi một câu ngắn.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">Tải xuống</a> · <a href="CONTRIBUTING.md">Đóng góp</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="Minh họa quy trình giọng nói" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-en.png" width="860" alt="Trang chính bằng tiếng Anh" /></p>

## Bản phát triển 1.1.90

Đây không phải bản ổn định đã phát hành. Xem bộ cài và giới hạn nền tảng tại Releases. Ứng dụng có mười ngôn ngữ giao diện, hiện chưa có tiếng Việt; tài liệu dùng ảnh giao diện tiếng Anh. Ảnh là bản xem trước trình duyệt độc lập; demo gốc có bố cục cũ.

- Cá nhân hóa mức chỉnh sửa, giọng văn, cấu trúc và yêu cầu theo ứng dụng; ví dụ và thử với mô hình đã cấu hình.
- Các trang chính, mô hình, lịch sử, cá nhân hóa và từ điển riêng.
- Đăng nhập căn giữa, ô email/mật khẩu luôn hiện và đăng ký trực tiếp qua trình duyệt.
- Sửa đổi phím tắt, Esc đóng Ask và hủy ghi âm.
- Cấu hình mới chỉ sao chép (`clipboardCopyOnly`); nhập trực tiếp là tùy chọn.
- Sao lưu tùy chọn thủ công, tải cập nhật có giới hạn, kiểm tra tệp và chữ ký gắn phiên bản; sửa GLib trên Linux.

## Chức năng

| Chức năng | Cách dùng |
| --- | --- |
| Đọc và chỉnh sửa | Chuyển giọng nói thành chữ, tùy chọn sắp xếp bằng mô hình, rồi sao chép hoặc nhập vào ứng dụng hỗ trợ. |
| Dịch và sửa vùng chọn | Chọn ngôn ngữ đích; yêu cầu viết lại, tóm tắt, sửa hoặc dịch văn bản chọn rõ ràng. Cần bật ngữ cảnh và cấp quyền. |
| Ask Anything | Một câu hỏi giọng nói và thẻ trả lời nhỏ. Khi bật lịch sử, câu hỏi và trả lời lưu trên máy. |
| Ngữ cảnh cá nhân hóa | Yêu cầu cho email, chat, tài liệu, dự án, phát triển, prompt/mã, hỗ trợ và mạng xã hội; ví dụ, thử và khôi phục. |
| Lịch sử và từ điển | Tìm kiếm, thời hạn lưu, nhận dạng lại được hỗ trợ, thuật ngữ và quy tắc thay thế, chỉnh sửa và nhập/xuất. |

<img src="docs/images/v1.1.90-ask-window-en.png" width="744" alt="Thẻ Ask với dữ liệu mẫu, không phải câu trả lời thật" />
<img src="docs/images/v1.1.90-personalization-window-en.png" width="820" alt="Cá nhân hóa" />
<img src="docs/images/v1.1.90-models-window-en.png" width="820" alt="Mô hình" />

| Lịch sử | Từ điển |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-en.png" width="420" alt="Lịch sử trống" /> | <img src="docs/images/v1.1.90-dictionary-window-en.png" width="420" alt="Từ điển" /> |

### Tài khoản và hướng dẫn đầu tiên

Đăng nhập email trong ứng dụng; đăng ký và xác minh người dùng qua trình duyệt rồi quay về. Google/GitHub cũng dùng trình duyệt. Xử lý BYOK không cần tài khoản OpenTypeless. Cài microphone, phím tắt, ngôn ngữ, đầu ra, giao diện và khởi động.
<img src="docs/images/v1.1.90-onboarding-steps-en.gif" width="800" alt="Hướng dẫn bằng tiếng Anh, không đăng ký hay ghi âm thật" />
<details><summary>Cài đặt</summary>

<img src="docs/images/v1.1.90-settings-window-en.png" width="820" alt="Cài đặt" />

</details>

## Cài đặt và sử dụng

1. Chọn tệp có trong Releases: Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`/`.rpm`.
2. Apple Silicon dùng `arm64`, Intel dùng `x86_64`. Kiểm tra kiến trúc, OS tối thiểu, chữ ký và công chứng; không tắt Gatekeeper/SmartScreen.
3. Cấu hình mô hình, quyền rồi thử đọc. Chỉ sao chép không tự gõ chữ.

| OS | Đọc | Ask | Dịch vùng chọn |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | Tùy chỉnh |

Linux phụ thuộc môi trường desktop. KDE/KWin Wayland dùng [kwtype](https://github.com/Sporif/KWtype), môi trường hỗ trợ khác dùng `wtype`. Nếu thiếu hoặc lỗi, kết quả giữ ở clipboard.

## Mô hình và endpoint tùy chỉnh

STT: Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow và Apple Speech trên macOS.

LLM: OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter, Ollama. Cloud theo quyền và hạn mức tài khoản.
<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- STT tùy chỉnh: Base URL, ID thật của mô hình và khóa khi cần; API multipart `/audio/transcriptions`.
- LLM tương thích OpenAI: `/chat/completions`. Claude trực tiếp tới `api.anthropic.com` dùng Anthropic Messages; qua OpenRouter dùng giao thức OpenAI.
- Speaches: `http://localhost:8000/v1`, `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1`, tên mô hình đã cài, như `llama3.2`.
- Cài mô hình và chạy dịch vụ trước. `localhost` là máy chạy ứng dụng. Lấy danh sách hoặc nhập ID; một số gateway không có `/models`. Test kết nối không bảo đảm mọi mô hình hay chế độ.

## Dữ liệu và chi phí

BYOK gửi âm thanh/văn bản tới dịch vụ đã chọn hoặc endpoint cục bộ. Dịch vụ từ xa cần Internet và có thể tính phí. Cloud dùng proxy được quản lý. Phân loại ứng dụng không gửi toàn tài liệu hay tiêu đề cửa sổ thô, nhưng bản chép và vùng chọn có thể gửi tới mô hình.

Khóa ưu tiên lưu trong kho bảo mật OS. Lịch sử và âm thanh lưu trên máy theo cài đặt. Sao lưu cloud thủ công, không chứa tệp âm thanh và không đồng bộ liên tục. Giữ bản sao độc lập trước khôi phục. Học thói quen biểu đạt tự động chưa có.

## Phát triển

Khuyến nghị Node.js 24 (20.19+ hoặc 22.12+), Rust 1.90+ và [phụ thuộc Tauri](https://v2.tauri.app/start/prerequisites/). Toolchain tối thiểu cần kiểm chứng riêng.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
Đầu ra: `src-tauri/target/release/bundle/`. Backend riêng:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → LLM tùy chọn → bàn phím/clipboard; SQLite chứa lịch sử/từ điển. [CONTRIBUTING.md](CONTRIBUTING.md).

## Trợ giúp và cộng đồng

Kiểm tra quyền và xung đột phím; URL, ID, khóa và hạn mức mô hình. Dùng chỉ sao chép khi kiểm tra lỗi nhập. Offline cần STT/LLM cục bộ đã chạy; Ollama không phải máy chủ Whisper.

[Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose) cần OS, phiên bản, bước và lỗi; không gửi khóa, liên kết đăng nhập, âm thanh hay chat riêng. Dự kiến học tùy chọn, đồng bộ tùy chọn và kiểm chứng nền tảng/cập nhật.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## Chi tiết cấu hình và sử dụng

Cloud theo quyền và hạn mức tài khoản; Pro và Lifetime Starter là tùy chọn. BYOK trả trực tiếp cho nhà cung cấp, mô hình cục bộ tự quản lý. Trang mô hình tách STT/LLM; cá nhân hóa điều chỉnh biểu đạt; cài đặt quản lý ghi âm và đầu ra.

- Chỉ sao chép, dán, nhập bàn phím được hỗ trợ và Windows SendInput là các cách khác nhau. Chỉ sao chép không phải lỗi. Vùng chọn chỉ dùng sau khi bật rõ ràng.
- macOS cần quyền microphone và tương tác hệ thống. Ghi không có lời nói khác với lỗi kết nối.
- Yêu cầu cảnh và phân loại ứng dụng độc lập. Thử thay đổi với mô hình; ví dụ tham khảo không phải kết quả thử. Thử viết không nhập vào ứng dụng khác, có thể tốn phí.
- Từ điển giữ tên/thuật ngữ, quy tắc thay lỗi lặp. Xóa và thời hạn lịch sử ảnh hưởng âm thanh đã lưu. Khôi phục có thể thay dữ liệu: giữ bản sao riêng.
- Chủ đề, tự khởi động, chạy nền và giới hạn ghi có thể chỉnh. Công chứng gói thử không chứng minh cài cập nhật thành công.

Thay tên tệp Linux bằng tên tải xuống:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
Kiểm tra lỗi khởi động NVIDIA/Wayland:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin dùng kwtype, môi trường hỗ trợ khác dùng wtype. Thiếu quyền hoặc hỗ trợ không bảo đảm nhập trực tiếp. [Bản tiếng Anh](README.md) có chi tiết kỹ thuật; ảnh không xác nhận tất cả chế độ.

## Giấy phép

[MIT](LICENSE). Thư viện, font và biểu tượng: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [nguồn](docs/provider-icon-sources.md). Logo không có nghĩa hợp tác hay bảo chứng.
