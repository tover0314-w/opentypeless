<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <strong>العربية</strong> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="شعار OpenTypeless" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center" dir="rtl">إدخال صوتي مفتوح المصدر على macOS وWindows وLinux. أمْلِ النص، ونقّحه أو ترجم النص المحدد، واطرح سؤالاً سريعاً دون فتح مساحة دردشة.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">التنزيل</a> · <a href="CONTRIBUTING.md">المساهمة</a> · <a href="https://github.com/tover0314-w/opentypeless/discussions">المناقشات</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="عرض سير العمل الصوتي" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-en.png" width="860" alt="واجهة البداية باللغة الإنجليزية" /></p>

## إصدار التطوير 1.1.90

هذا وصف لنسخة التطوير وليس إصداراً مستقراً منشوراً. راجع Releases لمعرفة ملفات التثبيت والمنصات. التطبيق يوفر عشر لغات للواجهة، وليس العربية حالياً؛ لذلك تستخدم هذه الوثيقة صور الواجهة الإنجليزية. الصور معاينات معزولة، والعرض الأصلي قد يتضمن تخطيطاً قديماً.

- صفحة تخصيص لدرجة التنقيح والنبرة والبنية وتعليمات كل تطبيق، مع أمثلة واختبار بالنموذج المحدد.
- صفحات منفصلة للبداية والنماذج والسجل والتخصيص والقاموس.
- تسجيل دخول في المنتصف مع حقول البريد وكلمة المرور ظاهرة، والانتقال المباشر للتسجيل في المتصفح.
- إصلاح تبديل الاختصارات وإغلاق Ask بمفتاح Esc وإلغاء التسجيل الصوتي.
- الإعدادات الجديدة تنسخ فقط (`clipboardCopyOnly`)؛ الإدخال المباشر خيار مستقل.
- نسخ احتياطي يدوي للتفضيلات، تنزيلات محدودة، فحص الأرشيف وتوقيعات مرتبطة بالإصدار، وإصلاح GLib على Linux.

## الوظائف

| الوظيفة | الاستخدام |
| --- | --- |
| الإملاء والتنقيح | تحويل الصوت إلى نص، وتنظيمه اختيارياً بالنموذج المحدد، ثم نسخه أو إدخاله في التطبيقات المدعومة. |
| الترجمة والتحرير | اختيار لغة الهدف أو طلب إعادة صياغة النص المحدد وتلخيصه وتصحيحه وترجمته. يتطلب سياق التحديد والإذن المناسب. |
| Ask Anything | سؤال صوتي واحد وجواب في بطاقة صغيرة. تُحفظ الأسئلة والأجوبة محلياً عندما يكون السجل مفعلاً. |
| المشاهد والتخصيص | تعليمات للبريد والدردشة والمستندات والمشاريع والتطوير والأكواد والدعم والمنشورات، مع أمثلة واختبار وإعادة ضبط. |
| السجل والقاموس | بحث وفترة حفظ وإعادة تفريغ مدعومة، ومصطلحات وقواعد استبدال وتحرير واستيراد وتصدير. |

<img src="docs/images/v1.1.90-ask-window-en.png" width="744" alt="بطاقة جواب ببيانات مثال وليست نتيجة حقيقية" />
<img src="docs/images/v1.1.90-personalization-window-en.png" width="820" alt="تخصيص الواجهة الإنجليزية" />
<img src="docs/images/v1.1.90-models-window-en.png" width="820" alt="إعداد النماذج" />

| السجل | القاموس |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-en.png" width="420" alt="سجل فارغ" /> | <img src="docs/images/v1.1.90-dictionary-window-en.png" width="420" alt="القاموس" /> |

### الحساب والإعداد الأولي

تسجيل الدخول بالبريد داخل التطبيق، أما التسجيل والتحقق البشري ففي المتصفح مع العودة للتطبيق. يستخدم Google/GitHub تفويض المتصفح أيضاً. معالجة BYOK لا تتطلب حساب OpenTypeless. الإعدادات تشمل الميكروفون والاختصارات واللغة والإخراج والمظهر والتشغيل.
<img src="docs/images/v1.1.90-onboarding-steps-en.gif" width="800" alt="خطوات إعداد بالإنجليزية دون إنشاء حساب أو تسجيل حقيقي" />
<details><summary>الإعدادات</summary>

<img src="docs/images/v1.1.90-settings-window-en.png" width="820" alt="الإعدادات" />

</details>

## التثبيت والاستخدام

1. اختر الملف المتوفر في Releases: Windows `.exe`/`.msi` أو macOS `.dmg` أو Linux `.AppImage`/`.deb`/`.rpm`.
2. Apple Silicon يستخدم `arm64` وIntel يستخدم `x86_64`. تحقق من المعمارية والحد الأدنى للنظام والتوقيع والتوثيق. لا تعطل Gatekeeper أو SmartScreen.
3. اضبط النماذج والأذونات ثم جرّب الإملاء. النسخ فقط لا يدخل النص تلقائياً.

| النظام | الإملاء | Ask | ترجمة التحديد |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | قابل للضبط |

يعتمد Linux على بيئة سطح المكتب. KDE/KWin Wayland يستخدم [kwtype](https://github.com/Sporif/KWtype)، والبيئات المدعومة الأخرى تستخدم `wtype`. يبقى النص في الحافظة إذا غابت الأداة أو فشلت.

## النماذج والاتصالات المخصصة

STT: Deepgram وAssemblyAI وAliyun Qwen3 ASR وVolcengine Doubao وGLM-ASR وOpenAI Whisper وGroq Whisper وSiliconFlow وApple Speech على macOS.

LLM: OpenAI وDeepSeek وGemini وClaude وQwen وMoonshot وDoubao وGroq وZhipu وSiliconFlow وOpenRouter وOllama. يتوفر OpenTypeless Cloud بحسب صلاحيات الحساب وحصته.

<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- STT مخصص: Base URL ومعرّف النموذج ومفتاح عند الحاجة؛ يجب دعم multipart على `/audio/transcriptions`.
- LLM المتوافق مع OpenAI يستخدم `/chat/completions`. اتصال Claude المباشر بـ `api.anthropic.com` يستخدم Anthropic Messages، وOpenRouter يستخدم بروتوكول OpenAI.
- Speaches: `http://localhost:8000/v1` والنموذج `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1` واسم نموذج مثبت مثل `llama3.2`.
- ثبّت النماذج وشغّل الخدمة أولاً. `localhost` هو جهاز التطبيق. يمكن جلب القائمة أو إدخال ID؛ بعض البوابات لا توفر `/models`. الاختبار لا يضمن جميع النماذج والأنماط.

## الخصوصية والتكلفة

BYOK يرسل الصوت والنص للمزود المحدد أو الخدمة المحلية؛ الخدمات البعيدة تحتاج الإنترنت وقد تكون مدفوعة. Cloud يستخدم الوكيل المدار. لا يرسل التصنيف التلقائي المستند كاملاً أو عنوان النافذة الخام، لكن النص المفرغ والتحديد الصريح قد يرسلان للنموذج.

تُحفظ المفاتيح في مخزن النظام حيث يتوفر. السجل والصوت محليان وفق الإعدادات. النسخ السحابي يدوي، لا يتضمن ملفات الصوت وليس مزامنة مستمرة؛ احتفظ بنسخة مستقلة قبل الاستعادة. التعلم التلقائي لأسلوب التعبير لم يُنفذ بعد.

## التطوير

Node.js 24 موصى به (20.19+ أو 22.12+)، وRust 1.90+ و[متطلبات Tauri](https://v2.tauri.app/start/prerequisites/). يلزم تحقق مستقل للحد الأدنى من الأدوات.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
النتيجة في `src-tauri/target/release/bundle/`. لاستخدام خادمك:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → LLM اختياري → لوحة المفاتيح/الحافظة؛ السجل والقاموس في SQLite. [CONTRIBUTING.md](CONTRIBUTING.md).

## المساعدة والمجتمع

تحقق من الأذونات وتعارض الاختصارات، ومن URL وID والمفتاح والحصة عند فشل النموذج. استخدم النسخ فقط لتشخيص الإدخال. للعمل دون إنترنت شغّل STT وLLM محليين؛ Ollama ليس خادم Whisper.

أرسل النظام والإصدار والخطوات والخطأ في [Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose)، دون مفاتيح أو روابط دخول أو تسجيلات خاصة. الخطط: تعلم التفضيلات، مزامنة اختيارية، تحقق إضافي للمنصات والتحديثات وتشخيص الخدمات.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## تفاصيل الإعداد والاستخدام

يتحدد Cloud بصلاحيات الحساب وحصته؛ خطتا Pro وLifetime Starter اختياريتان. في BYOK تدفع للمزود مباشرة وتدير النماذج المحلية بنفسك. تضبط صفحة النماذج STT وLLM بشكل منفصل، والتخصيص أسلوب التعبير، والإعدادات التسجيل والإخراج.

- النسخ فقط واللصق وإدخال لوحة المفاتيح المدعوم وWindows SendInput خيارات مختلفة. النسخ فقط ليس خطأ. لا يستخدم النص المحدد إلا بعد تفعيل الخيار صراحة.
- على macOS امنح أذونات الميكروفون والتفاعل مع النظام. تسجيل بلا كلام يختلف عن فشل الاتصال بالخدمة.
- تعليمات المشهد وتصنيف التطبيق مستقلان. جرّب التعديل بالنموذج؛ الأمثلة المرجعية ليست نتيجة التجربة. الاختبار لا يكتب في التطبيقات وقد تكون له تكلفة.
- القاموس للأسماء والمصطلحات، وقواعد الاستبدال للأخطاء المتكررة. حذف السجل وفترة حفظه يؤثران في التسجيلات المحفوظة أيضاً. الاستعادة قد تستبدل البيانات؛ احتفظ بنسخة منفصلة.
- المظهر والتشغيل التلقائي والعمل في الخلفية وحدود التسجيل قابلة للضبط. توثيق حزمة اختبار لا يثبت نجاح تثبيت تحديث.

استبدل أسماء Linux بأسماء الملفات التي نزلتها:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
لتشخيص مشكلة تشغيل NVIDIA/Wayland:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
يستخدم KDE/KWin أداة kwtype، والبيئات الأخرى المدعومة wtype. لا نضمن الإدخال المباشر دون دعم البيئة وأذوناتها. راجع [النسخة الإنجليزية](README.md) للتفاصيل التقنية؛ الصور ليست اختباراً لجميع الأنماط.

## الترخيص

[MIT](LICENSE). راجع [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) و[مصادر الأيقونات](docs/provider-icon-sources.md). الشعارات لا تعني شراكة أو تأييداً.
