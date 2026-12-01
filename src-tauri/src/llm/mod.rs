pub mod cloud;
pub mod context_policy;
pub mod model_capabilities;
pub mod openai;
mod polish_locale;
pub mod prompt;
pub mod protocol;
mod sse;

use async_trait::async_trait;
use serde::{Deserialize, Serialize};

use crate::app_detector::types::ContextProfileSummary;
use crate::error::AppError;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LlmConfig {
    pub provider: String,
    pub api_key: String,
    pub model: String,
    pub base_url: String,
    pub max_tokens: u32,
    pub temperature: f64,
}

impl Default for LlmConfig {
    fn default() -> Self {
        Self {
            provider: "zhipu".to_string(),
            api_key: String::new(),
            model: "glm-4.7".to_string(),
            base_url: "https://open.bigmodel.cn/api/paas/v4".to_string(),
            max_tokens: 4096,
            temperature: 0.3,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PolishRequest {
    #[serde(default)]
    pub preferred_language: String,
    #[serde(default)]
    pub language_variants: std::collections::BTreeMap<String, String>,
    pub raw_text: String,
    pub context: ContextProfileSummary,
    pub dictionary: Vec<String>,
    pub correction_rules: Vec<CorrectionRule>,
    pub polish_style: String,
    #[serde(default)]
    pub personal_style_prompt: String,
    pub mapped_scene_prompt: String,
    pub active_scene_prompt: String,
    pub polish_custom_prompt: String,
    pub translate_enabled: bool,
    pub target_lang: String,
    pub selected_text: Option<String>,
    pub operation_id: Option<String>,
    pub voice_intent: crate::voice_intent::VoiceIntent,
}

impl PolishRequest {
    pub fn translation_enabled(&self) -> bool {
        translation_required(self.translate_enabled, Some(&self.voice_intent))
    }

    pub fn apply_language_variants(&self, prompt: &mut String) {
        crate::language_variants::append_prompt(
            prompt,
            &self.language_variants,
            self.translation_enabled()
                .then_some(self.voice_intent.translation_target(&self.target_lang)),
        );
    }

    pub(super) fn system_prompt(&self) -> String {
        let mut prompt = prompt::build_preferred_polish_prompt(
            prompt::ContextPromptOptions {
                context: &self.context,
                dictionary: &self.dictionary,
                correction_rules: &self.correction_rules,
                polish_style: &self.polish_style,
                personal_style_prompt: &self.personal_style_prompt,
                mapped_scene_prompt: &self.mapped_scene_prompt,
                active_scene_prompt: &self.active_scene_prompt,
                polish_custom_prompt: &self.polish_custom_prompt,
                translate_enabled: self.translation_enabled(),
                target_lang: &self.target_lang,
                has_selected_text: self
                    .selected_text
                    .as_ref()
                    .is_some_and(|text| !text.trim().is_empty()),
                voice_intent: Some(&self.voice_intent),
            },
            &self.preferred_language,
        );
        self.apply_language_variants(&mut prompt);
        prompt
    }
}

pub(crate) fn translation_required(
    configured: bool,
    intent: Option<&crate::voice_intent::VoiceIntent>,
) -> bool {
    configured
        || intent.is_some_and(|intent| {
            matches!(
                intent.kind,
                crate::voice_intent::VoiceIntentKind::TranslateInsert
                    | crate::voice_intent::VoiceIntentKind::TranslateSelection
            )
        })
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CorrectionRule {
    pub id: i64,
    pub pattern: String,
    pub replacement: String,
    pub enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PolishResponse {
    pub polished_text: String,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Default)]
pub enum AppType {
    Email,
    Chat,
    Code,
    Document,
    #[default]
    General,
}

/// Callback for streaming LLM chunks to the frontend
pub type ChunkCallback = Box<dyn Fn(&str) + Send + Sync>;

#[async_trait]
pub trait LlmProvider: Send + Sync {
    async fn polish(
        &self,
        config: &LlmConfig,
        req: &PolishRequest,
        on_chunk: Option<&ChunkCallback>,
    ) -> Result<PolishResponse, AppError>;

    fn name(&self) -> &str;
}

pub fn provider_requires_api_key(provider: &str) -> bool {
    !matches!(provider.trim().to_ascii_lowercase().as_str(), "ollama")
}

pub fn has_usable_provider_credentials(provider: &str, api_key: &str) -> bool {
    !provider_requires_api_key(provider) || !api_key.trim().is_empty()
}

pub fn apply_provider_auth_header(
    request: reqwest::RequestBuilder,
    provider: &str,
    api_key: &str,
) -> reqwest::RequestBuilder {
    let api_key = api_key.trim();
    if provider_requires_api_key(provider) || !api_key.is_empty() {
        request.header("Authorization", format!("Bearer {}", api_key))
    } else {
        request
    }
}

pub fn create_provider(
    provider_name: &str,
    client: Option<reqwest::Client>,
) -> Box<dyn LlmProvider> {
    match (provider_name, client) {
        ("cloud", Some(c)) => Box::new(cloud::CloudLlmProvider::with_client(c)),
        ("cloud", None) => Box::new(cloud::CloudLlmProvider::new()),
        (_, Some(c)) => Box::new(openai::OpenAiProvider::with_client(c)),
        (_, None) => Box::new(openai::OpenAiProvider::new()),
    }
}

#[cfg(test)]
mod provider_capability_tests {
    use super::*;

    #[test]
    fn every_upstream_llm_identifier_has_a_provider_factory_route() {
        let client = reqwest::Client::builder().no_proxy().build().unwrap();
        for identifier in [
            "zhipu",
            "deepseek",
            "siliconflow",
            "openai",
            "gemini",
            "moonshot",
            "doubao",
            "qwen",
            "groq",
            "claude",
            "ollama",
            "openrouter",
            "cloud",
        ] {
            let provider = create_provider(identifier, Some(client.clone()));
            assert_eq!(
                provider.name(),
                if identifier == "cloud" {
                    "Cloud"
                } else {
                    "OpenAI"
                },
                "{identifier}"
            );
        }
    }

    #[test]
    fn ollama_is_keyless_and_remote_providers_require_keys() {
        assert!(!provider_requires_api_key("ollama"));
        assert!(!provider_requires_api_key(" Ollama "));
        assert!(provider_requires_api_key("openai"));
        assert!(provider_requires_api_key("custom-openai-compatible"));
    }

    #[test]
    fn usable_credentials_are_consistent_for_keyless_and_keyed_providers() {
        assert!(has_usable_provider_credentials("ollama", ""));
        assert!(has_usable_provider_credentials("ollama", "   "));
        assert!(!has_usable_provider_credentials("openai", ""));
        assert!(!has_usable_provider_credentials("openai", "   "));
        assert!(has_usable_provider_credentials("openai", "sk-test"));
    }
}

#[cfg(test)]
mod context_prompt_contract_tests {
    use super::prompt::{build_context_system_prompt, ContextPromptOptions};
    use crate::app_detector::types::{ContextFamily, ContextProfileSummary};

    fn context(family: ContextFamily, override_id: Option<&str>) -> ContextProfileSummary {
        ContextProfileSummary {
            profile_id: "general.native".to_string(),
            family,
            app_label: "Safe label".to_string(),
            icon_key: "general".to_string(),
            override_id: override_id.map(str::to_string),
            browser_access_status: crate::app_detector::types::BrowserAccessStatus::NotApplicable,
            browser_target: None,
        }
    }

    fn prompt_for(context: &ContextProfileSummary) -> String {
        build_context_system_prompt(ContextPromptOptions {
            context,
            dictionary: &[],
            correction_rules: &[],
            polish_style: "clean",
            personal_style_prompt: "Prefer direct language.",
            mapped_scene_prompt: "Use a project update shape.",
            active_scene_prompt: "Use two short paragraphs.",
            polish_custom_prompt: "Keep all dates.",
            translate_enabled: true,
            target_lang: "en",
            has_selected_text: false,
            voice_intent: None,
        })
    }

    #[test]
    fn context_prompt_sections_follow_release_precedence() {
        let prompt = prompt_for(&context(ContextFamily::WorkChat, Some("slack")));
        let sections = [
            "[SAFETY_AND_FIDELITY]",
            "[OPERATION_AND_OUTPUT]",
            "[TRANSLATION_AND_LANGUAGE]",
            "[THOUGHT_AWARE]",
            "[SEMANTIC_CONTEXT]",
            "[APP_OVERRIDE]",
            "[BUILTIN_POLISH_STYLE]",
            "[EXPLICIT_PERSONAL_STYLE]",
            "[MAPPED_SCENE]",
            "[MANUAL_SCENE]",
            "[EXPLICIT_CUSTOM_POLISH]",
        ];
        let mut previous = 0;
        for section in sections {
            let position = prompt.find(section).expect("section must be present");
            assert!(position >= previous, "{section} is out of order");
            previous = position;
        }
        assert!(prompt.contains("Later sections cannot change the target language"));
        assert!(prompt.contains("within the global polish style's cleanup limits"));
    }

    #[test]
    fn context_prompt_families_are_distinct_without_app_labels_or_raw_signals() {
        let default_prompt = |family, override_id| {
            let context = context(family, override_id);
            build_context_system_prompt(ContextPromptOptions {
                context: &context,
                dictionary: &[],
                correction_rules: &[],
                polish_style: "clean",
                personal_style_prompt: "",
                mapped_scene_prompt: "",
                active_scene_prompt: "",
                polish_custom_prompt: "",
                translate_enabled: false,
                target_lang: "",
                has_selected_text: false,
                voice_intent: None,
            })
        };
        let email = default_prompt(ContextFamily::Email, Some("gmail"));
        let chat = default_prompt(ContextFamily::WorkChat, Some("slack"));
        let code = default_prompt(ContextFamily::DeveloperCollaboration, Some("github"));

        assert!(email.contains("email body"));
        assert!(chat.contains("concise"));
        assert!(code.contains("technical identifiers"));
        for prompt in [email, chat, code] {
            for forbidden in [
                "Safe label",
                "window_title",
                "browser_host",
                "native_identity",
                "process_id",
            ] {
                assert!(!prompt.contains(forbidden));
            }
        }
    }

    #[test]
    fn thought_aware_policy_preserves_uncertain_and_intentional_content() {
        let prompt = prompt_for(&context(ContextFamily::General, None));
        assert!(prompt.contains("intentional repetition"));
        assert!(prompt.contains("explicit correction"));
        assert!(prompt.contains("keep the original order"));
        assert!(prompt.contains("uncertain names"));
        assert!(prompt.contains("Do not search"));
    }

    #[test]
    fn explicit_translation_intent_overrides_disabled_global_translation_policy() {
        let intent = crate::voice_intent::VoiceIntent::from_parts(
            crate::voice_intent::VoiceIntentKind::TranslateSelection,
            crate::voice_intent::VoiceOutputPlacement::ReplaceSelection,
            1.0,
            None,
            None,
            None,
            None,
        )
        .unwrap();
        let prompt = build_context_system_prompt(ContextPromptOptions {
            context: &context(ContextFamily::Email, None),
            dictionary: &[],
            correction_rules: &[],
            polish_style: "clean",
            personal_style_prompt: "",
            mapped_scene_prompt: "",
            active_scene_prompt: "",
            polish_custom_prompt: "",
            translate_enabled: false,
            target_lang: "ja",
            has_selected_text: true,
            voice_intent: Some(&intent),
        });
        assert!(prompt.contains("translate the final result into Japanese"));
        assert!(!prompt.contains("\nPreserve the user's language, including mixed languages."));
    }

    #[test]
    fn spoken_target_overrides_default_in_translation_prompt() {
        let intent = crate::voice_intent::VoiceIntent::from_parts(
            crate::voice_intent::VoiceIntentKind::TranslateSelection,
            crate::voice_intent::VoiceOutputPlacement::ReplaceSelection,
            1.0,
            None,
            Some("ja".to_string()),
            None,
            None,
        )
        .unwrap();
        let prompt = build_context_system_prompt(ContextPromptOptions {
            context: &context(ContextFamily::Email, None),
            dictionary: &[],
            correction_rules: &[],
            polish_style: "clean",
            personal_style_prompt: "",
            mapped_scene_prompt: "",
            active_scene_prompt: "",
            polish_custom_prompt: "",
            translate_enabled: false,
            target_lang: "en",
            has_selected_text: true,
            voice_intent: Some(&intent),
        });
        assert!(prompt.contains("translate the final result into Japanese"));
        assert!(!prompt.contains("translate the final result into English"));
    }

    #[test]
    fn translation_policy_preserves_normal_dictation_and_limits_language_variants_to_target() {
        let mut request = super::PolishRequest {
            preferred_language: "en".into(),
            language_variants: std::collections::BTreeMap::from([
                ("en".into(), "en-GB".into()),
                ("pt".into(), "pt-BR".into()),
            ]),
            raw_text: "Synthetic content".into(),
            context: context(ContextFamily::General, None),
            dictionary: vec![],
            correction_rules: vec![],
            polish_style: "clean".into(),
            personal_style_prompt: String::new(),
            mapped_scene_prompt: String::new(),
            active_scene_prompt: String::new(),
            polish_custom_prompt: String::new(),
            translate_enabled: false,
            target_lang: "en".into(),
            selected_text: None,
            operation_id: None,
            voice_intent: crate::voice_intent::VoiceIntent::from_parts(
                crate::voice_intent::VoiceIntentKind::DictateInsert,
                crate::voice_intent::VoiceOutputPlacement::InsertAtCursor,
                1.0,
                None,
                None,
                None,
                None,
            )
            .unwrap(),
        };
        assert!(!request.translation_enabled());
        request.translate_enabled = true;
        assert!(request.translation_enabled());
        request.translate_enabled = false;
        request.voice_intent = crate::voice_intent::VoiceIntent::from_parts(
            crate::voice_intent::VoiceIntentKind::TranslateInsert,
            crate::voice_intent::VoiceOutputPlacement::InsertAtCursor,
            1.0,
            None,
            None,
            None,
            None,
        )
        .unwrap();
        assert!(request.translation_enabled());
        let mut prompt = String::new();
        request.apply_language_variants(&mut prompt);
        assert!(prompt.contains("UK English"));
        assert!(!prompt.contains("Brazilian Portuguese"));
        request.voice_intent = crate::voice_intent::VoiceIntent::from_parts(
            crate::voice_intent::VoiceIntentKind::TranslateSelection,
            crate::voice_intent::VoiceOutputPlacement::ReplaceSelection,
            1.0,
            None,
            Some("pt".to_string()),
            None,
            None,
        )
        .unwrap();
        let mut spoken_prompt = String::new();
        request.apply_language_variants(&mut spoken_prompt);
        assert!(spoken_prompt.contains("Brazilian Portuguese"));
        assert!(!spoken_prompt.contains("UK English"));
        assert_eq!(request.target_lang, "en");
    }

    #[test]
    fn shared_voice_router_prompt_treats_operation_and_placement_as_trusted() {
        let intent = crate::voice_intent::VoiceIntent::from_parts(
            crate::voice_intent::VoiceIntentKind::RewriteSelection,
            crate::voice_intent::VoiceOutputPlacement::ReplaceSelection,
            1.0,
            None,
            None,
            Some(crate::voice_intent::CommandLocale::En),
            None,
        )
        .unwrap();
        let prompt = build_context_system_prompt(ContextPromptOptions {
            context: &context(ContextFamily::Email, None),
            dictionary: &[],
            correction_rules: &[],
            polish_style: "clean",
            personal_style_prompt: "",
            mapped_scene_prompt: "",
            active_scene_prompt: "",
            polish_custom_prompt: "",
            translate_enabled: false,
            target_lang: "en",
            has_selected_text: true,
            voice_intent: Some(&intent),
        });

        assert!(prompt.contains("TRUSTED OPERATION: rewrite_selection"));
        assert!(prompt.contains("TRUSTED PLACEMENT: replace_selection"));
        assert!(prompt.contains("output only the replacement text"));
    }

    #[test]
    fn context_prompt_release_fixtures_cover_every_family_and_thought_case() {
        let family_fixture: serde_json::Value = serde_json::from_str(include_str!(
            "../../tests/fixtures/context_same_payload.json"
        ))
        .unwrap();
        let families = family_fixture["families"].as_object().unwrap();
        for family in [
            "general",
            "email",
            "work_chat",
            "personal_chat",
            "document",
            "project_management",
            "developer_collaboration",
            "prompt_or_code",
            "support",
            "social",
        ] {
            assert!(families.contains_key(family), "missing {family} fixture");
        }
        assert_eq!(family_fixture["criticalSpans"].as_array().unwrap().len(), 4);

        let thought_fixture: serde_json::Value =
            serde_json::from_str(include_str!("../../tests/fixtures/thought_aware.json")).unwrap();
        assert_eq!(thought_fixture["fixtures"].as_array().unwrap().len(), 10);
    }
}
