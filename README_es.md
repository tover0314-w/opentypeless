<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <strong>Español</strong> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="Logo de OpenTypeless" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">Entrada de voz de código abierto para macOS, Windows y Linux. Dicta, organiza, traduce o edita texto seleccionado y haz preguntas sin abrir un espacio de chat.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">Descargar</a> · <a href="#configuración">Configuración</a> · <a href="CONTRIBUTING.md">Contribuir</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="Demostración del flujo de voz" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-es.png" width="860" alt="Inicio" /></p>

## Desarrollo 1.1.90

No es una versión estable publicada. Los instaladores y notas de compatibilidad están en [Releases](https://github.com/tover0314-w/opentypeless/releases). Las capturas son vistas aisladas del navegador; la demostración original incluye una interfaz anterior.

- Personalización de limpieza, tono, estructura e instrucciones por aplicación; ejemplos y pruebas con el modelo configurado.
- Inicio, Modelos, Historial, Personalización y Diccionario separados.
- Inicio de sesión centrado con correo/contraseña visibles y registro directo en el navegador.
- Correcciones de cambio de atajos, cierre de Ask con Esc y cancelación.
- Las configuraciones nuevas solo copian (`clipboardCopyOnly`); la inserción directa es opcional.
- Copias manuales de preferencias, descargas limitadas, revisión de archivos y firmas vinculadas a la versión; corrección de seguridad de GLib en Linux.

## Funciones

| Función | Uso |
| --- | --- |
| Dictado y limpieza | Transcribe, organiza opcionalmente con el modelo elegido y copia o inserta donde sea compatible. |
| Traducción y edición | Cambia el idioma de destino o pide reescribir, resumir, corregir o traducir una selección explícita; requiere activar el contexto y los permisos. |
| Ask Anything | Pregunta por voz y lee una respuesta en una tarjeta. Guarda preguntas y respuestas localmente si el historial está activado. |
| Escenas | Instrucciones para correo, chat, documentos, proyectos, desarrollo, prompts/código, soporte y redes sociales; ejemplos, pruebas y restauración. |
| Historial y diccionario | Búsqueda, retención, retranscripción compatible, términos y reemplazos, edición e importación/exportación. |

<img src="docs/images/v1.1.90-ask-window-es.png" width="744" alt="Tarjeta Ask con texto de ejemplo en inglés, no una respuesta real" />
El texto de Ask es un ejemplo en inglés; el idioma del contenido es independiente del idioma de la interfaz.
<img src="docs/images/v1.1.90-personalization-window-es.png" width="820" alt="Personalización" />
<img src="docs/images/v1.1.90-models-window-es.png" width="820" alt="Modelos" />

| Historial | Diccionario |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-es.png" width="420" alt="Historial vacío" /> | <img src="docs/images/v1.1.90-dictionary-window-es.png" width="420" alt="Diccionario" /> |

### Cuenta y primeros pasos

Inicia sesión por correo en la app; el registro y la verificación humana se completan en el navegador y vuelven a la app. Google/GitHub también usan autorización del navegador. BYOK no necesita una cuenta OpenTypeless. Ajusta micrófono, atajos, idioma, salida, apariencia e inicio.
<img src="docs/images/v1.1.90-onboarding-steps-es.gif" width="800" alt="Pasos de configuración sin registro ni grabación reales" />
<details><summary>Ajustes</summary>

<img src="docs/images/v1.1.90-settings-window-es.png" width="820" alt="Ajustes" />

</details>

## Descargar y usar

1. Elige los archivos disponibles: Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`/`.rpm`.
2. Apple Silicon: `arm64`; Intel: `x86_64`. Comprueba arquitectura, OS mínimo, firma y notarización. No desactives Gatekeeper ni SmartScreen.
3. Configura los modelos, concede permisos y prueba un dictado. Solo copiar no escribe automáticamente.

| OS | Dictado | Ask | Traducir selección |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | Configurable |

Linux depende del escritorio. KDE/KWin Wayland usa [kwtype](https://github.com/Sporif/KWtype), otros entornos compatibles usan `wtype`. Si falta el auxiliar, el resultado queda en el portapapeles.

## Configuración

| Uso | Integraciones |
| --- | --- |
| STT | Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow y Apple Speech en macOS |
| LLM | OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter y Ollama |
| Local/Cloud | Speaches/Whisper compatibles, endpoints LLM compatibles y OpenTypeless Cloud según permisos y cuota |

<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- STT propio: Base URL, ID real del modelo y clave si se exige; multipart en `/audio/transcriptions`.
- LLM compatible OpenAI: `/chat/completions`. Claude directo en `api.anthropic.com`: Anthropic Messages; OpenRouter: compatible OpenAI.
- Speaches: `http://localhost:8000/v1`, `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1`, un modelo instalado como `llama3.2`.
- Inicia el servicio e instala los modelos. `localhost` es la máquina de la app. Puedes obtener la lista o introducir el ID; algunos gateways no exponen `/models`. Una prueba no certifica todos los modelos o modos.

## Privacidad y costes

BYOK envía voz/texto al proveedor elegido o endpoint local. Los proveedores remotos necesitan Internet y pueden cobrar. Cloud usa el proxy gestionado; acceso y límites dependen de la cuenta. La detección no envía documentos completos ni títulos brutos, pero las transcripciones y selecciones explícitas pueden ir al modelo.

Las claves usan el almacén del sistema cuando está disponible. Historial y audio se guardan localmente según los ajustes. La copia cloud es manual, no incluye audio ni sincronización continua; conserva otra copia antes de restaurar. El aprendizaje automático de hábitos aún no está disponible.

## Desarrollo

Node.js 24 recomendado (20.19+ o 22.12+), Rust 1.90+ y [dependencias Tauri](https://v2.tauri.app/start/prerequisites/). La toolchain mínima necesita su propia comprobación.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
Salida: `src-tauri/target/release/bundle/`. Backend propio:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → LLM opcional → teclado/portapapeles; SQLite para historial/diccionario. [CONTRIBUTING.md](CONTRIBUTING.md).

## Ayuda y comunidad

Comprueba permisos y conflictos de atajos; URL, modelo, clave y cuota para errores de conexión. Usa solo copiar al investigar la inserción. Para trabajar sin conexión, instala e inicia STT y LLM locales: Ollama no es un servidor Whisper.

Los [Issues](https://github.com/tover0314-w/opentypeless/issues/new/choose) deben incluir OS, versión, reproducción y error, no claves, enlaces de acceso, grabaciones o conversaciones privadas. Se prevén aprendizaje de preferencias, sincronización opcional y más validación de plataformas y actualizaciones.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## Detalles de configuración y uso

Cloud depende de los permisos y la cuota de la cuenta; Pro y Lifetime Starter son opcionales. BYOK se paga directamente al proveedor y los modelos locales se administran por separado. Modelos configura STT y LLM; Personalización controla la expresión; Ajustes controla grabación y salida.

- Solo copiar, pegar, entrada de teclado compatible y Windows SendInput son opciones distintas. Solo copiar no es un fallo. La selección de texto requiere activar explícitamente esa opción.
- En macOS, concede los permisos de micrófono e interacción con el sistema. Una grabación sin voz no equivale a un error de conexión.
- Las instrucciones de escena y la clasificación de aplicaciones son independientes. Prueba tus cambios con el modelo configurado; los ejemplos no son resultados de esa prueba. No se inserta texto y el proveedor puede cobrar.
- El diccionario guarda nombres y términos; las reglas reemplazan errores repetidos. Retención y borrado afectan también a las grabaciones guardadas. Una restauración puede sustituir datos: conserva otra copia.
- Tema, inicio automático, ejecución en segundo plano y límites de grabación son configurables. Un paquete de prueba notarizado no demuestra que una actualización funcione.

Sustituye los nombres Linux por los archivos descargados:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
Para aislar problemas de inicio NVIDIA/Wayland:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin utiliza kwtype; otros entornos compatibles usan wtype. Sin permisos o soporte del escritorio no se garantiza la inserción directa. La [versión inglesa](README.md) incluye detalles técnicos; las capturas no certifican todos los modos.

## Licencia

[MIT](LICENSE). [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) y [fuentes](docs/provider-icon-sources.md) documentan bibliotecas, fuentes e iconos. Las marcas no implican asociación ni respaldo.
