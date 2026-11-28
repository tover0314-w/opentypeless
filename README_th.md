<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <strong>ภาษาไทย</strong> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="โลโก้ OpenTypeless" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">เครื่องมือป้อนข้อความด้วยเสียงแบบโอเพนซอร์สสำหรับ macOS, Windows และ Linux พูดเพื่อเขียน ปรับข้อความ แปลข้อความที่เลือก หรือถามคำถามสั้น ๆ</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">ดาวน์โหลด</a> · <a href="CONTRIBUTING.md">ร่วมพัฒนา</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="ตัวอย่างขั้นตอนการใช้เสียง" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-en.png" width="860" alt="หน้าหลักภาษาอังกฤษ" /></p>

## รุ่นพัฒนา 1.1.90

นี่ไม่ใช่รุ่นเสถียรที่เผยแพร่แล้ว โปรดดูไฟล์ติดตั้งและข้อจำกัดใน Releases แอปรองรับภาษา UI สิบภาษา แต่ยังไม่มีภาษาไทย จึงใช้ภาพ UI ภาษาอังกฤษ ภาพเป็นตัวอย่างในเบราว์เซอร์แยกจากบัญชีจริง และเดโมเดิมมีหน้าตารุ่นก่อน

- ปรับระดับการเรียบเรียง น้ำเสียง โครงสร้าง และคำสั่งแยกตามแอป พร้อมตัวอย่างและการทดสอบโมเดล
- หน้าหลัก โมเดล ประวัติ การปรับแต่ง และพจนานุกรมแยกกัน
- หน้าเข้าสู่ระบบจัดกึ่งกลาง แสดงอีเมล/รหัสผ่าน และเปิดสมัครผ่านเบราว์เซอร์โดยตรง
- แก้การสลับคีย์ลัด การปิด Ask ด้วย Esc และการยกเลิกบันทึก
- ค่าใหม่ใช้คัดลอกอย่างเดียว (`clipboardCopyOnly`) การพิมพ์โดยตรงเลือกเพิ่มได้
- สำรองการตั้งค่าเอง ดาวน์โหลดแบบจำกัด ตรวจไฟล์และลายเซ็นผูกกับรุ่น รวมถึงแก้ GLib บน Linux

## ความสามารถ

| ฟังก์ชัน | การใช้งาน |
| --- | --- |
| พูดและเรียบเรียง | แปลงเสียงเป็นข้อความ ปรับด้วยโมเดลตามต้องการ แล้วคัดลอกหรือป้อนแบบที่รองรับ |
| แปลและแก้ข้อความ | เลือกภาษาเป้าหมาย แล้วพูดคำสั่งเขียนใหม่ สรุป แก้หรือแปลข้อความที่เลือก ต้องเปิดบริบทและให้สิทธิ์ |
| Ask Anything | คำถามเสียงหนึ่งครั้งและคำตอบในหน้าต่างเล็ก บันทึกคำถาม/คำตอบในเครื่องเมื่อเปิดประวัติ |
| ฉากการเขียน | คำสั่งสำหรับอีเมล แชต เอกสาร โครงการ พัฒนา prompt/โค้ด สนับสนุน และโซเชียล พร้อมตัวอย่าง ทดลองและคืนค่า |
| ประวัติและพจนานุกรม | ค้นหา ระยะเก็บ ถอดเสียงซ้ำที่รองรับ คำศัพท์และกฎแทนที่ แก้ไข นำเข้า/ส่งออก |

<img src="docs/images/v1.1.90-ask-window-en.png" width="744" alt="การ์ด Ask ที่ใช้ข้อความตัวอย่าง ไม่ใช่คำตอบจริง" />
<img src="docs/images/v1.1.90-personalization-window-en.png" width="820" alt="การปรับแต่ง" />
<img src="docs/images/v1.1.90-models-window-en.png" width="820" alt="โมเดล" />

| ประวัติ | พจนานุกรม |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-en.png" width="420" alt="ประวัติว่าง" /> | <img src="docs/images/v1.1.90-dictionary-window-en.png" width="420" alt="พจนานุกรม" /> |

### บัญชีและเริ่มต้น

เข้าสู่ระบบอีเมลในแอป สมัครและยืนยันว่าเป็นมนุษย์ผ่านเบราว์เซอร์แล้วกลับเข้าแอป Google/GitHub ก็ใช้เบราว์เซอร์ BYOK ไม่ต้องมีบัญชี OpenTypeless ตั้งค่าไมโครโฟน คีย์ลัด ภาษา เอาต์พุต ธีมและการเริ่มระบบได้
<img src="docs/images/v1.1.90-onboarding-steps-en.gif" width="800" alt="ขั้นตอนเริ่มต้นภาษาอังกฤษ ไม่สมัครหรืออัดเสียงจริง" />
<details><summary>การตั้งค่า</summary>

<img src="docs/images/v1.1.90-settings-window-en.png" width="820" alt="การตั้งค่า" />

</details>

## ติดตั้งและใช้งาน

1. เลือกไฟล์ที่มีใน Releases: Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`/`.rpm`
2. Apple Silicon ใช้ `arm64`, Intel ใช้ `x86_64` ตรวจ OS ขั้นต่ำ ลายเซ็นและการรับรอง อย่าปิด Gatekeeper/SmartScreen
3. ตั้งโมเดลและสิทธิ์แล้วทดลองพูด โหมดคัดลอกไม่พิมพ์อัตโนมัติ

| OS | พูด | Ask | แปลข้อความที่เลือก |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | ตั้งค่าได้ |

Linux ขึ้นอยู่กับเดสก์ท็อป KDE/KWin Wayland ใช้ [kwtype](https://github.com/Sporif/KWtype) ส่วนสภาพแวดล้อมอื่นที่รองรับใช้ `wtype` เมื่อเครื่องมือไม่มีหรือผิดพลาด ผลลัพธ์อยู่ในคลิปบอร์ด

## โมเดลและ endpoint

STT: Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow และ macOS Apple Speech

LLM: OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter, Ollama โดย Cloud ขึ้นกับสิทธิ์และโควตาบัญชี
<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- STT เอง: Base URL, ID โมเดลจริง และคีย์ถ้าจำเป็น ต้องรองรับ multipart `/audio/transcriptions`
- LLM แบบ OpenAI ใช้ `/chat/completions` Claude ที่ต่อ `api.anthropic.com` โดยตรงใช้ Anthropic Messages ส่วน OpenRouter ใช้ OpenAI-compatible
- Speaches: `http://localhost:8000/v1`, `Systran/faster-whisper-large-v3`
- Ollama: `http://localhost:11434/v1`, ชื่อโมเดลติดตั้งแล้ว เช่น `llama3.2`
- ติดตั้งโมเดลและเปิดบริการก่อน `localhost` คือเครื่องที่รันแอป ดึงรายการหรือกรอก ID เองได้ บาง gateway ไม่มี `/models` การทดสอบไม่ได้รับรองทุกโมเดลและโหมด

## ความเป็นส่วนตัวและค่าใช้จ่าย

BYOK ส่งเสียง/ข้อความไปผู้ให้บริการที่เลือกหรือบริการในเครื่อง ผู้ให้บริการระยะไกลต้องใช้เน็ตและอาจมีค่าใช้จ่าย Cloud ใช้ proxy ที่จัดการไว้ การตรวจแอปอัตโนมัติไม่ส่งเอกสารทั้งหมดหรือชื่อหน้าต่างดิบ แต่ข้อความถอดเสียงและการเลือกโดยชัดเจนอาจส่งไปโมเดล

คีย์ใช้ที่เก็บข้อมูลรับรอง OS ถ้ามี ประวัติและเสียงเก็บในเครื่องตามการตั้งค่า สำรอง Cloud ด้วยตนเอง ไม่รวมไฟล์เสียงและไม่ใช่ซิงก์ต่อเนื่อง เก็บสำเนาแยกก่อนคืนค่า ยังไม่มีการเรียนรู้นิสัยการเขียนอัตโนมัติ

## พัฒนา

แนะนำ Node.js 24 (20.19+ หรือ 22.12+), Rust 1.90+ และ [Tauri dependencies](https://v2.tauri.app/start/prerequisites/) รุ่นเครื่องมือขั้นต่ำต้องทดสอบแยก
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
ผลลัพธ์: `src-tauri/target/release/bundle/` ใช้ backend เอง:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → LLM ตามเลือก → คีย์บอร์ด/คลิปบอร์ด ประวัติ/พจนานุกรมใน SQLite ดู [CONTRIBUTING.md](CONTRIBUTING.md)

## ช่วยเหลือและชุมชน

ตรวจสิทธิ์และคีย์ลัดชนกัน รวมถึง URL, ID, คีย์และโควตา ใช้คัดลอกขณะตรวจปัญหาพิมพ์ Offline ต้องติดตั้งและเปิด STT/LLM ในเครื่อง Ollama ไม่ใช่เซิร์ฟเวอร์ Whisper

[Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose) ให้ OS รุ่น ขั้นตอนและข้อผิดพลาด ไม่ส่งคีย์ ลิงก์เข้าสู่ระบบ เสียงหรือแชตส่วนตัว แผนงานมีเรียนรู้ความชอบ ซิงก์ตามเลือก และทดสอบแพลตฟอร์ม/อัปเดตเพิ่ม
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## รายละเอียดการตั้งค่าและใช้งาน

Cloud ขึ้นกับสิทธิ์และโควตาบัญชี Pro และ Lifetime Starter เป็นแผนตามเลือก BYOK จ่ายผู้ให้บริการโดยตรง ส่วนโมเดลในเครื่องจัดการเอง หน้าโมเดลแยก STT/LLM การปรับแต่งกำหนดรูปแบบข้อความ และการตั้งค่าควบคุมเสียงกับเอาต์พุต

- คัดลอกอย่างเดียว วาง ป้อนด้วยคีย์บอร์ดที่รองรับ และ Windows SendInput เป็นคนละวิธี คัดลอกอย่างเดียวไม่ใช่ข้อผิดพลาด ใช้ข้อความเลือกเมื่อเปิดตัวเลือกชัดเจนเท่านั้น
- macOS ต้องให้สิทธิ์ไมโครโฟนและการทำงานกับระบบ การบันทึกที่ไม่ได้พูดต่างจากเชื่อมต่อบริการล้มเหลว
- คำสั่งฉากกับประเภทแอปแยกกัน ทดสอบคำสั่งด้วยโมเดล ตัวอย่างอ้างอิงไม่ใช่ผลทดสอบ การทดสอบไม่ป้อนข้อความและอาจมีค่าใช้จ่าย
- พจนานุกรมเก็บชื่อและศัพท์ กฎแทนที่แก้ข้อผิดพลาดซ้ำ การลบประวัติและระยะเก็บมีผลต่อเสียงที่บันทึกด้วย การคืนค่าอาจแทนข้อมูลเดิม จึงควรมีสำเนาแยก
- ปรับธีม เริ่มอัตโนมัติ ทำงานพื้นหลัง และจำกัดการบันทึกได้ การรับรองแพ็กเกจทดสอบไม่ได้ยืนยันว่าติดตั้งอัปเดตสำเร็จ

เปลี่ยนชื่อไฟล์ Linux ให้ตรงกับที่ดาวน์โหลด:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
ตรวจปัญหาเริ่มต้น NVIDIA/Wayland:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin ใช้ kwtype สภาพแวดล้อมอื่นที่รองรับใช้ wtype เมื่อขาดสิทธิ์หรือไม่รองรับ ไม่รับประกันการพิมพ์ตรง [ฉบับอังกฤษ](README.md) มีรายละเอียดเทคนิค ภาพไม่ได้ยืนยันทุกโหมด

## ใบอนุญาต

[MIT](LICENSE) ดู [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) และ [แหล่งภาพ](docs/provider-icon-sources.md) โลโก้ไม่ได้หมายถึงพันธมิตรหรือการรับรอง
