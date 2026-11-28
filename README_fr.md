<p align="center"><a href="README.md">English</a> · <a href="README_zh.md">中文</a> · <a href="README_ja.md">日本語</a> · <a href="README_ko.md">한국어</a> · <strong>Français</strong> · <a href="README_de.md">Deutsch</a> · <a href="README_es.md">Español</a> · <a href="README_pt.md">Português</a> · <a href="README_ru.md">Русский</a> · <a href="README_it.md">Italiano</a> · <a href="README_ar.md">العربية</a> · <a href="README_hi.md">हिन्दी</a> · <a href="README_tr.md">Türkçe</a> · <a href="README_vi.md">Tiếng Việt</a> · <a href="README_th.md">ภาษาไทย</a> · <a href="README_id.md">Bahasa Indonesia</a> · <a href="README_pl.md">Polski</a> · <a href="README_nl.md">Nederlands</a></p>
<p align="center"><img src="src-tauri/icons/128x128@2x.png" width="128" alt="Logo OpenTypeless" /></p>
<h1 align="center">OpenTypeless</h1>
<p align="center">Saisie vocale open source pour macOS, Windows et Linux. Dictez, reformulez, traduisez un texte sélectionné ou posez une question sans ouvrir un espace de discussion.</p>
<p align="center"><a href="https://github.com/tover0314-w/opentypeless/releases">Télécharger</a> · <a href="#configuration">Configuration</a> · <a href="CONTRIBUTING.md">Contribuer</a> · <a href="https://github.com/tover0314-w/opentypeless/discussions">Discussions</a></p>
<p align="center"><img src="docs/images/voice-flow-demo.gif" width="760" alt="Démonstration du flux vocal" /></p>
<p align="center"><img src="docs/images/v1.1.90-home-window-fr.png" width="860" alt="Accueil" /></p>

## Version de développement 1.1.90

Ces changements concernent la version de développement, pas une version stable publiée. Consultez [Releases](https://github.com/tover0314-w/opentypeless/releases) pour les installateurs. Les captures utilisent des composants isolés dans le navigateur ; la démonstration originale montre aussi une ancienne interface.

- Page de personnalisation : degré de nettoyage, ton, structure et instructions par application, exemples et essais avec le modèle configuré.
- Navigation distincte pour Accueil, Modèles, Historique, Personnalisation et Dictionnaire.
- Connexion centrée, champs e-mail/mot de passe visibles et inscription directement ouverte dans le navigateur.
- Corrections du changement de raccourcis, de la fermeture d’Ask avec Échap et de l’annulation.
- Les nouvelles configurations copient le résultat (`clipboardCopyOnly`) ; l’insertion directe reste optionnelle.
- Sauvegarde manuelle des préférences, téléchargement borné, contrôle des archives et signatures liées à la version ; correctif de sécurité GLib pour Linux.

## Fonctions

| Fonction | Utilisation |
| --- | --- |
| Dictée et reformulation | Transcrire la voix, éventuellement organiser le texte avec le modèle choisi, puis copier ou utiliser une insertion prise en charge. |
| Traduction et sélection | Choisir une langue cible et demander une reformulation, un résumé, une correction ou une traduction du texte explicitement sélectionné. L’option de contexte et les permissions sont nécessaires. |
| Ask Anything | Une question vocale, une réponse dans une petite fenêtre. L’historique local conserve questions et réponses lorsqu’il est activé. |
| Personnalisation | Modifier les consignes des e-mails, discussions, documents, projets, développement, prompts/code, support et réseaux sociaux ; consulter les exemples, tester et restaurer les valeurs par défaut. |
| Historique et dictionnaire | Recherche, rétention, nouvelles transcriptions prises en charge, termes et règles de remplacement, édition et import/export. |

<img src="docs/images/v1.1.90-ask-window-fr.png" width="744" alt="Carte Ask avec texte d’exemple anglais, pas une réponse réelle" />
Le corps de la réponse est un exemple en anglais ; la langue de l’interface et celle du contenu sont indépendantes.
<img src="docs/images/v1.1.90-personalization-window-fr.png" width="820" alt="Personnalisation" />
<img src="docs/images/v1.1.90-models-window-fr.png" width="820" alt="Modèles" />

| Historique | Dictionnaire |
| --- | --- |
| <img src="docs/images/v1.1.90-history-window-fr.png" width="420" alt="Historique vide" /> | <img src="docs/images/v1.1.90-dictionary-window-fr.png" width="420" alt="Dictionnaire" /> |

### Compte et premiers pas

La connexion par e-mail se fait dans l’application. L’inscription et la vérification humaine se font dans le navigateur, puis reviennent à l’application ; Google/GitHub utilisent également une autorisation dans le navigateur. Le traitement BYOK ne nécessite pas de compte OpenTypeless. Les paramètres regroupent microphone, raccourcis, langue, sortie, thème et démarrage.
<img src="docs/images/v1.1.90-onboarding-steps-fr.gif" width="800" alt="Étapes de configuration sans inscription ni enregistrement réels" />
<details><summary>Paramètres</summary>

<img src="docs/images/v1.1.90-settings-window-fr.png" width="820" alt="Paramètres" />

</details>

## Installation et utilisation

1. Choisissez dans Releases un `.exe`/`.msi` Windows, un `.dmg` macOS ou un `.AppImage`/`.deb`/`.rpm` Linux selon les fichiers réellement proposés.
2. Apple Silicon : `arm64` ; Intel : `x86_64`. Vérifiez architecture, OS minimum, signature et notarisation. Ne désactivez pas Gatekeeper ou SmartScreen.
3. Configurez Cloud, BYOK ou un service local sur Modèles, accordez les permissions nécessaires, puis testez une dictée.
4. Le mode copie seule n’insère pas le texte automatiquement.

| Système | Dictée | Ask | Traduction de sélection |
| --- | --- | --- | --- |
| macOS | `Fn` | `Fn+Space` | `Fn+LeftShift` |
| Windows | `Right Alt` | `Right Alt+Space` | `Right Alt+LeftShift` |
| Linux | `Ctrl+/` | `Ctrl+.` | Configurable |

Linux dépend du bureau. KDE/KWin Wayland utilise [kwtype](https://github.com/Sporif/KWtype), les autres environnements compatibles utilisent `wtype`. En cas d’absence ou d’échec de l’outil, le résultat reste dans le presse-papiers.

## Configuration

| Usage | Intégrations |
| --- | --- |
| STT | Deepgram, AssemblyAI, Aliyun Qwen3 ASR, Volcengine Doubao, GLM-ASR, OpenAI Whisper, Groq Whisper, SiliconFlow et Apple Speech sur macOS |
| LLM | OpenAI, DeepSeek, Gemini, Claude, Qwen, Moonshot, Doubao, Groq, Zhipu, SiliconFlow, OpenRouter et Ollama |
| Local et cloud | Serveurs Speaches/Whisper compatibles, endpoints LLM compatibles et OpenTypeless Cloud selon les droits et quotas |

<p align="center"><img src="docs/images/provider-integrations.png" width="930" alt="OpenAI, Claude, Gemini, DeepSeek, Qwen, OpenRouter, Ollama, Deepgram, AssemblyAI, Groq, Doubao, Zhipu, SiliconFlow, OpenTypeless Cloud" /></p>

Un STT personnalisé demande une Base URL, l’identifiant réel du modèle et une clé si le serveur l’exige. Il doit accepter une requête multipart à `/audio/transcriptions`.

Les LLM compatibles OpenAI utilisent `/chat/completions`. Claude directement sur `api.anthropic.com` utilise Anthropic Messages ; via OpenRouter, il utilise l’interface compatible OpenAI. Une passerelle doit implémenter le protocole choisi.

| Exemple | Valeurs |
| --- | --- |
| Speaches | `http://localhost:8000/v1`, modèle `Systran/faster-whisper-large-v3` |
| Ollama | `http://localhost:11434/v1`, nom d’un modèle installé, par exemple `llama3.2` |

Installez les modèles et démarrez le serveur avant le test. `localhost` désigne la machine qui exécute OpenTypeless. La liste peut être récupérée ou l’ID saisi manuellement ; certaines passerelles n’exposent pas `/models`. Un test réussi ne certifie pas tous les modèles et modes.

## Données et coûts

BYOK envoie voix et texte au fournisseur choisi ou à l’endpoint local. Un fournisseur distant nécessite Internet et peut facturer l’usage. Cloud passe par le proxy géré ; droits et quotas dépendent du compte. La détection automatique ne transmet pas tout le document ou les titres bruts des fenêtres, mais les transcriptions et sélections explicites peuvent être envoyées au modèle.

Les clés utilisent le coffre du système lorsqu’il est disponible. L’historique et les enregistrements sont conservés localement selon les paramètres. La sauvegarde cloud est manuelle, sans fichiers audio et sans synchronisation continue. Gardez une copie indépendante avant restauration. L’apprentissage automatique des habitudes n’est pas disponible.

## Développement

Node.js 24 recommandé (20.19+ ou 22.12+ pour les outils actuels), Rust 1.90+ et [dépendances Tauri](https://v2.tauri.app/start/prerequisites/). La version minimale de la chaîne d’outils nécessite une validation séparée.
```bash
npm install
npm run tauri dev
npm test
npm run tauri build
```
Sortie : `src-tauri/target/release/bundle/`. Pour votre backend :
```bash
VITE_API_BASE_URL=https://my-server.example.com API_BASE_URL=https://my-server.example.com npm run tauri build
```
React/TypeScript → Tauri/Rust → STT → LLM optionnel → clavier/presse-papiers ; historique et dictionnaire dans SQLite. Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Aide et FAQ

- Raccourci inactif : permissions, configuration et conflits. Insertion en panne : utilisez la copie seule pour isoler le problème.
- Modèle inaccessible : URL, ID exact, clé et quota. Une passerelle personnalisée doit respecter le protocole.
- Hors connexion : installez et lancez STT et LLM localement. Ollama n’est pas lui-même un serveur Whisper.
- Signalez OS, version, reproduction et erreur dans un [Issue](https://github.com/tover0314-w/opentypeless/issues/new/choose), sans clés, liens de connexion, audio privé ou conversation.

## Feuille de route et communauté

Apprentissage des préférences, synchronisation continue facultative, validation des plateformes et mises à jour, diagnostics supplémentaires.
[Discord](https://discord.gg/V6rRpJ4RGD) · [Discussions](https://github.com/tover0314-w/opentypeless/discussions) · [SECURITY.md](SECURITY.md) · [VISION.md](VISION.md)

## Détails de configuration et d’utilisation

Cloud dépend des droits et du quota du compte ; Pro et Lifetime Starter sont facultatifs. En BYOK, vous payez le fournisseur, et les modèles locaux restent sous votre gestion. Modèles configure STT et LLM séparément ; Personnalisation règle l’expression ; Paramètres règle l’enregistrement et la sortie.

- Choisissez copie seule, collage, saisie clavier compatible ou Windows SendInput. La copie seule n’est pas une panne. Le texte sélectionné n’est utilisé que si cette option est explicitement activée.
- Sur macOS, accordez les permissions nécessaires au micro et aux interactions système. Une prise sans parole et une erreur de connexion au service ne doivent pas être confondues.
- Les instructions de scène et la classification d’application sont distinctes. Modifiez les consignes puis testez avec le modèle ; les exemples de référence ne sont pas ces résultats. Les essais n’insèrent pas de texte et peuvent coûter selon le fournisseur.
- Le dictionnaire garde les noms et termes ; les remplacements corrigent des erreurs récurrentes. La rétention et la suppression du journal affectent aussi l’audio conservé. Une restauration peut remplacer les données : gardez une copie indépendante.
- Thèmes, démarrage automatique, maintien en arrière-plan et limite d’enregistrement sont réglables. La notarisation d’un paquet de test ne prouve pas une mise à jour réussie.

Remplacez les noms Linux par les fichiers téléchargés :
```bash
sudo apt install ./OpenTypeless_x.x.x_amd64.deb
chmod +x OpenTypeless_x.x.x_amd64.AppImage
./OpenTypeless_x.x.x_amd64.AppImage
```
Pour isoler un problème de lancement NVIDIA/Wayland :
```bash
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./OpenTypeless
```
KDE/KWin utilise kwtype ; les autres environnements compatibles utilisent wtype. Une saisie directe n’est pas garantie sans permissions ou prise en charge du bureau. Les capacités techniques sont également détaillées dans la [version anglaise](README.md) ; les captures ne certifient pas tous les modes.

## Licence

[MIT](LICENSE). Bibliothèques, polices et icônes : [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) et [sources](docs/provider-icon-sources.md). Les marques n’impliquent ni affiliation ni approbation.
