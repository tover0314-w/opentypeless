use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
pub struct PersonalizationConfig {
    pub enabled: bool,
    pub detail: String,
    pub tone: String,
    pub structure: String,
    pub rules: String,
    pub disabled_families: Vec<String>,
}

impl Default for PersonalizationConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            detail: "clean".into(),
            tone: "natural".into(),
            structure: "auto".into(),
            rules: String::new(),
            disabled_families: vec![],
        }
    }
}

impl PersonalizationConfig {
    pub fn normalize(&mut self) {
        if !matches!(self.detail.as_str(), "minimal" | "clean") {
            self.detail = "clean".into();
        }
        if !matches!(self.tone.as_str(), "natural" | "professional") {
            self.tone = "natural".into();
        }
        if !matches!(self.structure.as_str(), "auto" | "paragraphs") {
            self.structure = "auto".into();
        }
        self.rules = self.rules.trim().chars().take(1000).collect();
        self.disabled_families.retain(|family| {
            matches!(
                family.as_str(),
                "email"
                    | "work_chat"
                    | "personal_chat"
                    | "document"
                    | "project_management"
                    | "developer_collaboration"
                    | "prompt_or_code"
                    | "support"
                    | "social"
            )
        });
        self.disabled_families.sort();
        self.disabled_families.dedup();
    }

    pub fn prompt(&self) -> String {
        if !self.enabled {
            return String::new();
        }
        let mut prompt = String::from(
            "User expression preferences. Preserve facts, names, technical identifiers and explicit constraints. Never invent information. Explicit user instructions and dedicated translation or selected-text operations take priority.",
        );
        prompt.push_str("\nThese preferences do not select cleanup intensity. Respect the globally selected polish style and its wording, ordering and expansion limits.");
        prompt.push_str(if self.tone == "professional" {
            "\nUse a professional, restrained tone without ceremonial greetings or unnecessary politeness."
        } else {
            "\nKeep a natural, direct voice. Do not turn informal speech into business writing."
        });
        prompt.push_str(if self.structure == "paragraphs" {
            "\nPrefer short paragraphs rather than headings or bullet lists, unless explicitly requested."
        } else {
            "\nUse structure only when the content warrants it; do not turn simple messages into lists."
        });
        if !self.rules.is_empty() {
            prompt.push_str("\nAdditional expression preferences:\n");
            prompt.extend(self.rules.chars().take(1000));
        }
        prompt
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn legacy_detail_does_not_inject_a_second_cleanup_instruction() {
        let mut preferences = super::PersonalizationConfig {
            enabled: true,
            rules: "Preserve project names.".into(),
            ..Default::default()
        };
        let organized = preferences.prompt();
        preferences.detail = "minimal".into();
        assert_eq!(organized, preferences.prompt());
        assert!(!organized.contains("Lightly organize"));
        assert!(!organized.contains("Minimal cleanup"));
    }

    #[test]
    fn defaults_do_not_change_existing_dictation() {
        assert!(super::PersonalizationConfig::default().prompt().is_empty());
    }

    #[test]
    fn choices_and_rules_reach_the_prompt_without_overwriting_existing_instructions() {
        let config = crate::storage::AppConfig {
            polish_custom_prompt: "Preserve project names.".into(),
            personalization: super::PersonalizationConfig {
                enabled: true,
                detail: "minimal".into(),
                tone: "professional".into(),
                structure: "paragraphs".into(),
                rules: "Keep API identifiers unchanged.".into(),
                ..Default::default()
            },
            ..Default::default()
        };
        let prompt = config.personalization.prompt();
        for expected in [
            "do not select cleanup intensity",
            "professional",
            "paragraphs",
            "API identifiers",
        ] {
            assert!(prompt.contains(expected));
        }
        assert_eq!(config.polish_custom_prompt, "Preserve project names.");
    }

    #[test]
    fn round_trip_and_normalization_preserve_valid_preferences() {
        let mut preferences = super::PersonalizationConfig {
            enabled: true,
            disabled_families: vec!["email".into(), "unknown".into(), "email".into()],
            ..Default::default()
        };
        preferences.normalize();
        assert_eq!(preferences.disabled_families, ["email"]);
        let json = serde_json::to_string(&preferences).unwrap();
        assert_eq!(
            serde_json::from_str::<super::PersonalizationConfig>(&json).unwrap(),
            preferences
        );
    }

    #[test]
    fn disabled_scene_and_global_adaptation_switch_bypass_automatic_prompt() {
        let mut config = crate::storage::AppConfig::default();
        let family = crate::app_detector::types::ContextFamily::WorkChat;
        assert!(crate::storage::automatic_scene_prompt(&config, family, None).is_some());
        config
            .personalization
            .disabled_families
            .push("work_chat".into());
        assert!(crate::storage::automatic_scene_prompt(&config, family, None).is_none());
        config.personalization.disabled_families.clear();
        config.context_adaptation_enabled = false;
        assert!(crate::storage::automatic_scene_prompt(&config, family, None).is_none());
    }
}
