use serde::Serialize;

fn ensure_main(label: &str) -> Result<(), String> {
    if label == "main" {
        Ok(())
    } else {
        Err("Scene previews are only allowed from the main window".into())
    }
}

fn validate_input(scene_id: &str, text: &str, prompt: &str) -> Result<(), String> {
    scene_family(scene_id)?;
    if text.trim().is_empty() || text.chars().count() > 8000 {
        return Err("Enter between 1 and 8000 characters of text".into());
    }
    if prompt.trim().is_empty() || prompt.chars().count() > 4000 {
        return Err("Enter between 1 and 4000 characters of scene instructions".into());
    }
    Ok(())
}

fn scene_family(scene_id: &str) -> Result<crate::app_detector::types::ContextFamily, String> {
    use crate::app_detector::types::ContextFamily;
    match scene_id {
        "system_email" => Ok(ContextFamily::Email),
        "system_work_chat" => Ok(ContextFamily::WorkChat),
        "system_personal_chat" => Ok(ContextFamily::PersonalChat),
        "system_document" => Ok(ContextFamily::Document),
        "system_project_management" => Ok(ContextFamily::ProjectManagement),
        "system_developer_collaboration" => Ok(ContextFamily::DeveloperCollaboration),
        "system_prompt_or_code" => Ok(ContextFamily::PromptOrCode),
        "system_support" => Ok(ContextFamily::Support),
        "system_social" => Ok(ContextFamily::Social),
        _ => Err("Unknown scene".into()),
    }
}

fn scene_preview_profile_id(scene_id: &str) -> Result<String, String> {
    use crate::app_detector::types::ContextFamily;
    let prefix = match scene_family(scene_id)? {
        ContextFamily::Email => "email",
        ContextFamily::WorkChat => "chat",
        ContextFamily::PersonalChat => "message",
        ContextFamily::Document => "doc",
        ContextFamily::ProjectManagement => "project",
        ContextFamily::DeveloperCollaboration => "dev",
        ContextFamily::PromptOrCode => "prompt",
        ContextFamily::Support => "support",
        ContextFamily::Social => "social",
        ContextFamily::General => return Err("Unknown scene".into()),
    };
    Ok(format!("{prefix}.scene_preview"))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScenePreviewResult {
    text: String,
    provider: String,
    model: String,
    elapsed_ms: u64,
}

#[tauri::command]
pub async fn preview_scene_text<R: tauri::Runtime>(
    window: tauri::Window<R>,
    scene_id: String,
    text: String,
    prompt: String,
    config_state: tauri::State<'_, crate::storage::ConfigManager>,
    token_store: tauri::State<'_, crate::SessionTokenStore>,
    client: tauri::State<'_, reqwest::Client>,
) -> Result<ScenePreviewResult, String> {
    ensure_main(window.label())?;
    validate_input(&scene_id, &text, &prompt)?;
    let config = config_state
        .load()
        .await
        .map_err(|error| error.to_string())?;
    if config.llm_provider.trim().is_empty() || config.llm_model.trim().is_empty() {
        return Err("Configure a language model before trying this scene".into());
    }
    let session = token_store.snapshot();
    let api_key = if config.llm_provider == "cloud" {
        session
            .token
            .clone()
            .filter(|token| !token.is_empty())
            .ok_or("Sign in before using the cloud model")?
    } else {
        crate::credentials::resolve_llm_config_secret(
            &config,
            &crate::credentials::SystemCredentialVault,
        )
        .map_err(|error| error.to_string())?
    };
    if config.llm_provider != "cloud"
        && !crate::llm::has_usable_provider_credentials(&config.llm_provider, &api_key)
    {
        return Err("Configure the language model credential before trying this scene".into());
    }
    let request = crate::llm::PolishRequest {
        preferred_language: config.ui_language.clone(),
        personal_style_prompt: config.personalization.prompt(),
        language_variants: config.language_variants.clone(),
        raw_text: text,
        context: crate::app_detector::types::ContextProfileSummary {
            profile_id: scene_preview_profile_id(&scene_id)?,
            family: scene_family(&scene_id)?,
            app_label: "Scene preview".into(),
            icon_key: "general".into(),
            override_id: None,
            browser_access_status: crate::app_detector::types::BrowserAccessStatus::NotApplicable,
            browser_target: None,
        },
        dictionary: vec![],
        correction_rules: vec![],
        polish_style: config.polish_style.clone(),
        mapped_scene_prompt: prompt,
        active_scene_prompt: String::new(),
        polish_custom_prompt: config.polish_custom_prompt.clone(),
        translate_enabled: false,
        target_lang: String::new(),
        selected_text: None,
        operation_id: Some(uuid::Uuid::new_v4().to_string()),
        voice_intent: crate::voice_intent::VoiceIntent::from_parts(
            crate::voice_intent::VoiceIntentKind::DictateInsert,
            crate::voice_intent::VoiceOutputPlacement::InsertAtCursor,
            1.0,
            None,
            None,
            None,
            None,
        )
        .map_err(|error| error.to_string())?,
    };
    let llm_config = crate::llm::LlmConfig {
        provider: config.llm_provider.clone(),
        api_key,
        model: config.llm_model.clone(),
        base_url: config.llm_base_url.clone(),
        max_tokens: 4096,
        temperature: 0.3,
    };
    let provider = crate::llm::create_provider(&config.llm_provider, Some(client.inner().clone()));
    let started = std::time::Instant::now();
    let output = tokio::time::timeout(
        std::time::Duration::from_secs(90),
        provider.polish(&llm_config, &request, None),
    )
    .await
    .map_err(|_| "Scene preview timed out".to_string())?
    .map_err(|error| error.to_string())?;
    let current_session = token_store.snapshot();
    if config.llm_provider == "cloud"
        && (current_session.session_epoch != session.session_epoch
            || current_session.token != session.token)
    {
        return Err("Cloud session changed during scene preview; try again".into());
    }
    if output.polished_text.trim().is_empty() {
        return Err("The model returned an empty result".into());
    }
    Ok(ScenePreviewResult {
        text: output.polished_text,
        provider: config.llm_provider,
        model: config.llm_model,
        elapsed_ms: started.elapsed().as_millis() as u64,
    })
}

#[cfg(test)]
mod tests {
    #[tokio::test]
    #[ignore = "Requires explicit authorization for one live model request"]
    async fn authorized_live_scene_preview_with_saved_model() {
        let settings_path = std::env::var("OPENTYPELESS_LIVE_TEST_SETTINGS").unwrap();
        let settings: serde_json::Value =
            serde_json::from_slice(&std::fs::read(settings_path).unwrap()).unwrap();
        let config =
            crate::storage::AppConfig::from_stored_value(settings["app_config"].clone()).unwrap();
        assert_eq!(config.llm_provider, "openrouter");
        let api_key = crate::credentials::resolve_llm_config_secret(
            &config,
            &crate::credentials::SystemCredentialVault,
        )
        .unwrap();
        assert!(
            !api_key.is_empty(),
            "Native credential vault returned no key"
        );
        let request = crate::llm::PolishRequest {
            preferred_language: config.ui_language.clone(),
            personal_style_prompt: "Keep a natural direct voice. Preserve constraints.".into(),
            language_variants: config.language_variants.clone(),
            raw_text: "嗯，检查登录事件，不要重构。".into(),
            context: crate::app_detector::types::ContextProfileSummary {
                profile_id: super::scene_preview_profile_id("system_work_chat").unwrap(),
                family: super::scene_family("system_work_chat").unwrap(),
                app_label: "Scene preview".into(),
                icon_key: "general".into(),
                override_id: None,
                browser_access_status:
                    crate::app_detector::types::BrowserAccessStatus::NotApplicable,
                browser_target: None,
            },
            dictionary: vec![],
            correction_rules: vec![],
            polish_style: "clean".into(),
            mapped_scene_prompt: crate::storage::scene_prompt_for_id(
                &crate::storage::AppConfig::default(),
                "system_work_chat",
            )
            .unwrap(),
            active_scene_prompt: String::new(),
            polish_custom_prompt: String::new(),
            translate_enabled: false,
            target_lang: String::new(),
            selected_text: None,
            operation_id: Some(uuid::Uuid::new_v4().to_string()),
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
        let llm_config = crate::llm::LlmConfig {
            provider: config.llm_provider.clone(),
            api_key,
            model: config.llm_model.clone(),
            base_url: config.llm_base_url.clone(),
            max_tokens: 4096,
            temperature: 0.3,
        };
        let provider = crate::llm::create_provider(
            &config.llm_provider,
            Some(crate::build_shared_http_client()),
        );
        let outcome = provider.polish(&llm_config, &request, None).await;
        match outcome {
            Ok(response) => {
                assert!(!response.polished_text.trim().is_empty());
                println!("Native scene preview succeeded: non-empty response");
            }
            Err(error) => {
                let safe = match error {
                    crate::error::AppError::Api { status, .. } => format!("HTTP {status}"),
                    crate::error::AppError::Config(_) => "response/configuration error".into(),
                    crate::error::AppError::Network(_) => "network error".into(),
                    crate::error::AppError::Timeout(_) => "timeout".into(),
                    _ => "provider error".into(),
                };
                panic!("Native scene preview failed: {safe}");
            }
        }
    }

    #[test]
    fn scene_preview_uses_cloud_compatible_semantic_profile_ids() {
        let source = include_str!("scene_preview.rs");
        let production = source.split("#[cfg(test)]").next().unwrap();
        assert!(!production.contains("format!(\"{scene_id}.scene_preview\")"));
        assert!(production.contains("scene_preview_profile_id("));
        assert_eq!(
            super::scene_preview_profile_id("system_work_chat").unwrap(),
            "chat.scene_preview"
        );
        assert!(super::scene_preview_profile_id("unknown").is_err());
        for (scene_id, expected) in [
            ("system_email", "email.scene_preview"),
            ("system_work_chat", "chat.scene_preview"),
            ("system_personal_chat", "message.scene_preview"),
            ("system_document", "doc.scene_preview"),
            ("system_project_management", "project.scene_preview"),
            ("system_developer_collaboration", "dev.scene_preview"),
            ("system_prompt_or_code", "prompt.scene_preview"),
            ("system_support", "support.scene_preview"),
            ("system_social", "social.scene_preview"),
        ] {
            assert_eq!(super::scene_preview_profile_id(scene_id).unwrap(), expected);
        }
    }

    #[test]
    fn scene_preview_uses_the_saved_cleanup_intensity() {
        let source = include_str!("scene_preview.rs");
        let production = source.split("#[cfg(test)]").next().unwrap();
        assert!(production.contains("polish_style: config.polish_style.clone()"));
        assert!(!production.contains("polish_style: \"clean\".into()"));
    }

    #[test]
    fn all_system_scenes_resolve_to_their_own_context_family() {
        use crate::app_detector::types::ContextFamily;
        for (scene_id, family) in [
            ("system_email", ContextFamily::Email),
            ("system_work_chat", ContextFamily::WorkChat),
            ("system_personal_chat", ContextFamily::PersonalChat),
            ("system_document", ContextFamily::Document),
            (
                "system_project_management",
                ContextFamily::ProjectManagement,
            ),
            (
                "system_developer_collaboration",
                ContextFamily::DeveloperCollaboration,
            ),
            ("system_prompt_or_code", ContextFamily::PromptOrCode),
            ("system_support", ContextFamily::Support),
            ("system_social", ContextFamily::Social),
        ] {
            assert_eq!(super::scene_family(scene_id).unwrap(), family);
            assert!(super::validate_input(scene_id, "text", "prompt").is_ok());
        }
    }

    #[test]
    fn rejects_secondary_window_before_accessing_state() {
        assert!(super::ensure_main("main").is_ok());
        assert!(super::ensure_main("capsule").is_err());
        assert!(super::ensure_main("ask").is_err());
        assert!(super::ensure_main("unknown").is_err());
    }

    #[test]
    fn rejects_invalid_scene_and_input_without_model_work() {
        assert!(super::validate_input("unknown", "text", "prompt").is_err());
        assert!(super::validate_input("system_email", "text", "prompt").is_ok());
        assert!(super::validate_input("system_work_chat", " ", "prompt").is_err());
        assert!(super::validate_input("system_work_chat", "text", "").is_err());
        assert!(super::validate_input("system_work_chat", &"文".repeat(8001), "prompt").is_err());
        assert!(super::validate_input("system_work_chat", "text", &"文".repeat(4001)).is_err());
        assert!(super::validate_input("system_work_chat", "text", "prompt").is_ok());
    }
}
