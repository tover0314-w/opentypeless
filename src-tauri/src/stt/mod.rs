pub mod aliyun_qwen3_asr;
pub mod apple_speech;
pub mod assemblyai;
pub mod capabilities;
pub mod cloud;
pub mod config;
pub mod deepgram;
pub mod managed_audio;
pub mod openai_realtime;
pub mod volcengine;
pub mod whisper_compat;

use async_trait::async_trait;
use serde::{Deserialize, Serialize};

use crate::error::AppError;

use whisper_compat::{WhisperCompatConfig, WhisperCompatProvider};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SttConfig {
    pub api_key: String,
    pub language: Option<String>,
    pub smart_format: bool,
    pub sample_rate: u32,
    pub resource_id: Option<String>,
    pub operation_id: Option<String>,
    pub managed_audio: Option<managed_audio::ManagedAudioEncodingConfig>,
    pub provider_region: Option<String>,
}

impl Default for SttConfig {
    fn default() -> Self {
        Self {
            api_key: String::new(),
            language: None,
            smart_format: true,
            sample_rate: 16000,
            resource_id: None,
            operation_id: None,
            managed_audio: None,
            provider_region: None,
        }
    }
}

#[derive(Debug, Clone)]
pub enum TranscriptEvent {
    Partial { text: String },
    Final { text: String, confidence: f32 },
    SpeechStarted,
    SpeechEnded,
    Error { message: String },
}

#[async_trait]
pub trait SttProvider: Send + Sync {
    async fn connect(&mut self, config: &SttConfig) -> Result<(), AppError>;
    async fn send_audio(&mut self, chunk: &[u8]) -> Result<(), AppError>;
    /// Replay a saved take after connect. File providers upload once; duplex
    /// providers can consume inbound events during the upload.
    async fn replay_audio(&mut self, pcm: &[u8]) -> Result<Option<String>, AppError> {
        self.send_audio(pcm).await?;
        self.disconnect().await
    }
    async fn recv_transcript(&mut self) -> Result<Option<TranscriptEvent>, AppError>;
    /// Disconnect and optionally return a final transcript (for file-based providers).
    async fn disconnect(&mut self) -> Result<Option<String>, AppError>;
    /// End transport ownership before extracting retry PCM, even with an empty capture queue.
    fn abort_transport(&mut self) {}
    /// Local-only PCM retention after a failed transport. Never perform I/O here.
    fn retain_unsent_audio(&mut self, _chunk: &[u8]) {}
    fn take_retry_audio(&mut self) -> Option<crate::retry_audio::RetryAudio> {
        None
    }
    fn recording_limit_override_seconds(&self) -> Option<u32> {
        None
    }
    fn recording_limit_override_explanation_key(&self) -> Option<&'static str> {
        None
    }
    fn name(&self) -> &str;
}

#[derive(Clone)]
pub enum ProviderConfig {
    Whisper(WhisperCompatConfig),
    Realtime(openai_realtime::RealtimeConfig),
}

impl ProviderConfig {
    pub fn name(&self) -> &str {
        match self {
            Self::Whisper(c) => &c.provider_name,
            Self::Realtime(_) => config::CUSTOM_REALTIME_PROVIDER,
        }
    }

    pub fn build(self, client: Option<reqwest::Client>) -> Box<dyn SttProvider> {
        match self {
            Self::Whisper(c) => match client {
                Some(client) => Box::new(WhisperCompatProvider::with_client(c, client)),
                None => Box::new(WhisperCompatProvider::new(c)),
            },
            Self::Realtime(c) => Box::new(openai_realtime::RealtimeProvider::new(c)),
        }
    }
}

/// Shared by dictation, Ask, practice and explicit history replay.
pub fn create_for_config(
    config: &crate::storage::AppConfig,
    client: reqwest::Client,
) -> Result<Box<dyn SttProvider>, AppError> {
    let custom = match config.stt_provider.as_str() {
        config::CUSTOM_REALTIME_PROVIDER => {
            return Ok(ProviderConfig::Realtime(config.stt_realtime.clone()).build(Some(client)));
        }
        config::CUSTOM_WHISPER_PROVIDER => Some(
            config::build_custom_whisper_config(
                &config.stt_custom_base_url,
                &config.stt_custom_model,
            )
            .map_err(AppError::Config)?,
        ),
        _ => None,
    };
    create_provider(&config.stt_provider, custom, Some(client))
}

/// Compatibility entry point for callers without a full application config.
pub fn create_provider(
    provider_name: &str,
    custom_whisper_config: Option<WhisperCompatConfig>,
    client: Option<reqwest::Client>,
) -> Result<Box<dyn SttProvider>, AppError> {
    match provider_name {
        "cloud" => {
            let api_base_url = crate::api_base_url();
            Ok(match client {
                Some(ref c) => Box::new(cloud::CloudSttProvider::with_client(
                    api_base_url,
                    c.clone(),
                )),
                None => Box::new(cloud::CloudSttProvider::new(api_base_url)),
            })
        }
        "assemblyai" => Ok(Box::new(assemblyai::AssemblyAiProvider::new())),
        "deepgram" => Ok(Box::new(deepgram::DeepgramProvider::new())),
        aliyun_qwen3_asr::ALIYUN_QWEN3_ASR_PROVIDER => {
            Ok(Box::new(aliyun_qwen3_asr::AliyunQwen3AsrProvider::new()))
        }
        apple_speech::APPLE_SPEECH_PROVIDER => {
            Ok(Box::new(apple_speech::AppleSpeechProvider::new()))
        }
        volcengine::VOLCENGINE_DOUBAO_PROVIDER => {
            Ok(Box::new(volcengine::VolcengineDoubaoProvider::new()))
        }
        config::CUSTOM_REALTIME_PROVIDER => Err(AppError::Config(
            "Missing Custom Realtime configuration".into(),
        )),
        config::CUSTOM_WHISPER_PROVIDER => custom_whisper_config
            .map(|c| ProviderConfig::Whisper(c).build(client))
            .ok_or_else(|| {
                AppError::Config("Local / Custom Whisper is missing base URL or model".into())
            }),
        name => {
            // All Whisper-compatible providers share the same HTTP upload logic.
            // Config is centralised in config::build_known_whisper_config.
            let wc = config::build_known_whisper_config(name)
                .ok_or_else(|| AppError::Config(format!("Unknown STT provider: {}", name)))?;
            Ok(ProviderConfig::Whisper(wc).build(client))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_upstream_stt_identifier_has_a_provider_factory_route() {
        let client = reqwest::Client::builder().no_proxy().build().unwrap();
        for (identifier, expected) in [
            ("deepgram", "Deepgram Nova-3"),
            ("assemblyai", "AssemblyAI"),
            ("aliyun-qwen3-asr", "Aliyun Qwen3 Realtime ASR"),
            ("volcengine-doubao", "Volcengine Doubao Realtime ASR"),
            ("glm-asr", "glm-asr"),
            ("openai-whisper", "openai-whisper"),
            ("groq-whisper", "groq-whisper"),
            ("siliconflow", "siliconflow"),
            ("apple-speech", "Apple Speech"),
            ("custom-whisper", "custom-whisper"),
            (config::CUSTOM_REALTIME_PROVIDER, "Custom OpenAI Realtime"),
            ("cloud", "Cloud"),
        ] {
            let app = crate::storage::AppConfig {
                stt_provider: identifier.into(),
                stt_custom_base_url: "http://localhost:8000/v1".into(),
                stt_custom_model: "whisper".into(),
                ..Default::default()
            };
            let provider = create_for_config(&app, client.clone()).unwrap();
            assert_eq!(provider.name(), expected, "{identifier}");
        }
    }

    #[test]
    fn custom_whisper_requires_explicit_config() {
        let result = create_provider(config::CUSTOM_WHISPER_PROVIDER, None, None);
        assert!(result.is_err());
    }

    #[test]
    fn custom_whisper_uses_explicit_config() {
        let cfg = config::build_custom_whisper_config(
            "http://localhost:8000/v1",
            "Systran/faster-whisper-large-v3",
        )
        .unwrap();

        let provider = create_provider(config::CUSTOM_WHISPER_PROVIDER, Some(cfg), None).unwrap();
        assert_eq!(provider.name(), config::CUSTOM_WHISPER_PROVIDER);
    }

    #[test]
    fn creates_volcengine_doubao_realtime_provider() {
        let provider = create_provider("volcengine-doubao", None, None).unwrap();
        assert_eq!(provider.name(), "Volcengine Doubao Realtime ASR");
    }

    #[test]
    fn creates_aliyun_qwen3_realtime_provider() {
        let provider = create_provider("aliyun-qwen3-asr", None, None).unwrap();
        assert_eq!(provider.name(), "Aliyun Qwen3 Realtime ASR");
    }

    #[test]
    fn creates_apple_speech_builtin_local_provider() {
        let provider = create_provider("apple-speech", None, None).unwrap();
        assert_eq!(provider.name(), "Apple Speech");
    }

    #[test]
    fn unknown_stt_provider_returns_error() {
        let result = create_provider("not-a-provider", None, None);
        assert!(result.is_err());
    }
}
