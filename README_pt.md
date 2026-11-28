<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <a href="README_fr.md">Français</a> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <strong>Português</strong> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="Logo OpenTypeless" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">Entrada de voz de código aberto para macOS, Windows e Linux. Dite, organize, traduza ou edite texto selecionado e faça perguntas sem abrir um chat.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">Download</a> · <a href="#configuração">Configuração</a> · <a href="CONTRIBUTING.md">Contribuir</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="Demonstração do fluxo de voz" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-pt.png" width="860" alt="Início" /></p>

## Desenvolvimento 1.1.90

Não é uma versão estável publicada. Consulte os instaladores e limites em [Releases](https://github.com/tover0314-w/opentypeless/releases). As capturas são componentes isolados no navegador; a demonstração original também mostra uma interface anterior.

- Personalização de limpeza, tom, estrutura e instruções por aplicativo, com exemplos e testes do modelo.
- Páginas separadas de Início, Modelos, Histórico, Personalização e Dicionário.
- Login centralizado, e-mail/senha sempre visíveis e cadastro direto no navegador.
- Correções de troca de atalhos, Esc para fechar Ask e cancelamento.
- Novas configurações apenas copiam (`clipboardCopyOnly`); inserção direta é opcional.
- Backup manual das preferências, downloads limitados, verificação de arquivos e assinaturas vinculadas à versão; correção GLib no Linux.

## Recursos

| Recurso | Uso |
| --- | --- |
| Ditado e organização | Transcreva, organize opcionalmente com o modelo escolhido e copie ou insira em aplicativos compatíveis. |
| Tradução e edição | Escolha o idioma ou peça reescrita, resumo e correção de uma seleção explícita; exige configuração e permissões. |
| Ask Anything | Pergunta única por voz e resposta em uma pequena janela. Com histórico ativo, perguntas/respostas são salvas localmente. |
| Cenas | Instruções para e-mail, chat, documentos, projetos, desenvolvimento, prompts/código, suporte e redes; exemplos, testes e restauração. |
| Histórico e dicionário | Pesquisa, retenção, retranscrição compatível, termos e regras, edição e importação/exportação. |

<img src="docs/images/v1.1.90-ask-window-pt.png" width="744" alt="Ask com texto de exemplo em inglês, não uma resposta real" />
O corpo da resposta é um exemplo em inglês. Idioma da interface e do conteúdo são independentes.
<img src="docs/images/v1.1.90-personalization-window-pt.png" width="820" alt="Personalização" />
<img src="docs/images/v1.1.90-models-window-pt.png" width="820" alt="Modelos" />

| Histórico | Dicionário |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-pt.png" width="420" alt="Histórico vazio" /> | <img src="docs/images/v1.1.90-dictionary-window-pt.png" width="420" alt="Dicionário" /> |

### Conta e configuração inicial

Login por e-mail ocorre no aplicativo. Cadastro e verificação humana ocorrem no navegador, com retorno ao app; Google/GitHub também usam autorização no navegador. BYOK não exige conta OpenTypeless. Configure microfone, atalhos, idioma, saída, aparência e inicialização.
<img src="docs/images/v1.1.90-onboarding-steps-pt.gif" width="800" alt="Etapas sem cadastro ou gravação reais" />
<details><summary>Configurações</summary>

<img src="docs/images/v1.1.90-settings-window-pt.png" width="820" alt="Configurações" />

</details>

## Instalar e usar

1. Escolha os arquivos disponíveis em Releases: Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`/`.rpm`.
2. Apple Silicon usa `arm64`, Intel usa `x86_64`. Verifique arquitetura, OS mínimo, assinatura e notarização. Não desative Gatekeeper ou SmartScreen.
3. Configure modelos, conceda permissões e teste o ditado. Apenas copiar não insere texto automaticamente.

| OS | Ditado | Ask | Traduzir seleção |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | Configurável |

Linux depende do desktop. KDE/KWin Wayland usa [kwtype](https://github.com/Sporif/KWtype), outros ambientes compatíveis usam `wtype`. Sem o auxiliar ou em caso de erro, o texto fica na área de transferência.

## Configuração

| Uso | Integrações |
| --- | --- |
| STT | Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow e Apple Speech no macOS |
| LLM | OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter e Ollama |
| Local/Cloud | Speaches/Whisper compatível, endpoints LLM compatíveis e Cloud conforme acesso e cota |

<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

- STT próprio: Base URL, ID real do modelo e chave quando necessária; multipart em `/audio/transcriptions`.
- LLM compatível OpenAI: `/chat/completions`. Claude direto em `api.anthropic.com`: Anthropic Messages; via OpenRouter: interface compatível OpenAI.
- Speaches: `http://localhost:8000/v1`, `Systran/faster-whisper-large-v3`.
- Ollama: `http://localhost:11434/v1`, modelo instalado como `llama3.2`.
- Instale modelos e inicie o servidor antes do teste. `localhost` é o computador do app. Lista ou ID manual; alguns gateways não têm `/models`. Teste de conexão não garante todos os modelos/modos.

## Privacidade e custos

BYOK envia áudio/texto ao fornecedor escolhido ou endpoint local. Serviços remotos precisam de Internet e podem cobrar. Cloud usa proxy gerenciado; acesso e cota dependem da conta. Detecção automática não envia documentos completos nem títulos brutos, mas transcrições e seleções explícitas podem ser enviadas ao modelo.

Chaves usam o cofre do sistema quando disponível. Histórico e gravações são locais conforme configuração. Backup cloud é manual, não contém áudio e não é sincronização contínua. Guarde uma cópia independente antes da restauração. Aprendizado automático de hábitos ainda não está disponível.

## Desenvolvimento

Node.js 24 recomendado (20.19+ ou 22.12+), Rust 1.90+ e [dependências Tauri](https://v2.tauri.app/start/prerequisites/); a toolchain mínima requer validação separada.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
Saída: `src-tauri/target/release/bundle/`. Backend próprio:
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → LLM opcional → teclado/área de transferência; SQLite para histórico/dicionário. [CONTRIBUTING.md](CONTRIBUTING.md).

## Ajuda e comunidade

Confira permissões, atalhos e conflitos. Para modelos, verifique URL, ID, chave e cota. Use apenas copiar para investigar inserção. Processamento offline exige instalar e iniciar STT/LLM locais; Ollama não é um servidor Whisper.

Em um [Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose), informe OS, versão, passos e erro, sem chaves, links de login, áudio ou conversas privadas. Planejamos aprendizado de preferências, sincronização opcional e mais validação de plataformas/atualizações.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## Detalhes de configuração e uso

Cloud depende de direitos e cota da conta; Pro e Lifetime Starter são opcionais. BYOK é pago diretamente ao fornecedor e modelos locais são administrados separadamente. Modelos configura STT e LLM; Personalização controla a expressão; Configurações controla gravação e saída.

- Apenas copiar, colar, entrada de teclado compatível e Windows SendInput são estratégias distintas. Apenas copiar não é uma falha. Texto selecionado exige ativar a opção explicitamente.
- No macOS, conceda permissões ao microfone e às interações do sistema. Uma gravação sem fala não equivale a erro de conexão.
- Instruções de cena e classificação de app são independentes. Teste alterações com o modelo; exemplos não são resultados desse teste. O teste não insere texto e pode gerar custo do fornecedor.
- O dicionário guarda nomes e termos; regras substituem erros recorrentes. Retenção e exclusão também afetam áudios guardados. A restauração pode substituir dados: mantenha outra cópia.
- Tema, início automático, execução em segundo plano e limite de gravação são configuráveis. A notarização de um pacote de teste não comprova instalação de atualização.

Substitua os nomes Linux pelos arquivos baixados:
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
Para investigar inicialização NVIDIA/Wayland:
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin usa kwtype; outros ambientes compatíveis usam wtype. Sem permissões ou suporte do desktop não há garantia de entrada direta. A [versão inglesa](README.md) contém detalhes técnicos; capturas não certificam todos os modos.

## Licença

[MIT](LICENSE). Consulte [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) e [fontes](docs/provider-icon-sources.md). Marcas identificam integrações, não parceria ou endosso.
