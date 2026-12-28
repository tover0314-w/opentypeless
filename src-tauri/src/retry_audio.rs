use crate::stt::{whisper_compat::WhisperCompatConfig, ProviderConfig, SttConfig};
use std::time::{Duration, Instant};

pub(crate) const MAX_RETRY_AUDIO_BYTES: usize = 24 * 1024 * 1024;
pub(crate) const RETENTION: Duration = Duration::from_secs(600);

pub async fn cancellable_retry<F, T>(
    mut cancel: tokio::sync::watch::Receiver<bool>,
    operation: F,
) -> Option<T>
where
    F: std::future::Future<Output = T>,
{
    if *cancel.borrow() {
        return None;
    }
    tokio::select! {
        biased;
        _ = cancel.changed() => None,
        result = operation => {
            if *cancel.borrow() { None } else { Some(result) }
        }
    }
}

/// Capsule buttons are transient. Keep only a bounded, in-memory destination binding;
/// the explicit History action is the separate way to choose another provider.
#[derive(Default)]
pub(crate) struct RecoveryTargets(std::collections::VecDeque<RecoveryTarget>);

struct RecoveryTarget {
    history_id: i64,
    session_id: Option<u64>,
    destination: [u8; 32],
}

// Bind quick retries to the transport and the current authorization, not model or VAD tuning.
fn fingerprint(name: &str, endpoint: &str, bearer: bool, plaintext: bool) -> [u8; 32] {
    use sha2::{Digest, Sha256};
    Sha256::new()
        .chain_update(name)
        .chain_update([0])
        .chain_update(endpoint)
        .chain_update([bearer as u8, plaintext as u8])
        .finalize()
        .into()
}

fn realtime_target(config: &crate::stt::openai_realtime::RealtimeConfig) -> [u8; 32] {
    fingerprint(
        crate::stt::config::CUSTOM_REALTIME_PROVIDER,
        &config.endpoint,
        config.authentication == crate::stt::openai_realtime::Authentication::Bearer,
        config.allow_insecure_remote,
    )
}

impl RecoveryTargets {
    fn target(config: &crate::storage::AppConfig) -> Option<[u8; 32]> {
        use crate::stt::config::{CUSTOM_REALTIME_PROVIDER, CUSTOM_WHISPER_PROVIDER};
        let name = config.stt_provider.as_str();
        let target = match name {
            CUSTOM_REALTIME_PROVIDER => realtime_target(&config.stt_realtime),
            CUSTOM_WHISPER_PROVIDER => fingerprint(
                name,
                &crate::stt::config::normalize_custom_whisper_endpoint(&config.stt_custom_base_url)
                    .ok()?,
                false,
                false,
            ),
            _ => fingerprint(name, "", false, false),
        };
        Some(target)
    }

    pub fn remember(
        &mut self,
        history_id: i64,
        session_id: Option<u64>,
        config: &crate::storage::AppConfig,
    ) {
        self.0.retain(|entry| entry.history_id != history_id);
        if let Some(destination) = Self::target(config) {
            self.0.push_front(RecoveryTarget {
                history_id,
                session_id,
                destination,
            });
        }
        self.0.truncate(16);
    }

    pub fn check(
        &self,
        id: i64,
        config: &crate::storage::AppConfig,
    ) -> anyhow::Result<Option<u64>> {
        let target = Self::target(config);
        self.0
            .iter()
            .find(|entry| entry.history_id == id && Some(entry.destination) == target)
            .map(|entry| entry.session_id)
            .ok_or_else(|| anyhow::anyhow!("history_retry_target_changed"))
    }
}

/// A lease stays bound to its original take while the IPC call is in flight.
/// A stale command, expirer or failed upload cannot consume or replace a newer take.
#[derive(Default)]
pub(crate) struct RetrySlot {
    owner: Option<u64>,
    audio: Option<RetryAudio>,
}

impl RetrySlot {
    pub fn publish(&mut self, id: u64, audio: RetryAudio) {
        self.owner = Some(id);
        self.audio = Some(audio);
    }

    pub fn available(&self) -> Option<u64> {
        self.audio.as_ref().and(self.owner)
    }

    pub fn take(&mut self, id: u64) -> Option<RetryAudio> {
        if self.owner != Some(id) {
            return None;
        }
        self.audio.take()
    }

    pub fn restore(&mut self, id: u64, audio: RetryAudio) {
        if self.owner == Some(id) {
            audio.restore(&mut self.audio);
        }
    }

    pub fn clear(&mut self, id: u64) -> bool {
        if self.owner != Some(id) {
            return false;
        }
        *self = Self::default();
        true
    }
}

pub struct RetryAudio {
    pub provider: ProviderConfig,
    pub config: SttConfig,
    pub pcm: Vec<u8>,
    captured_at: Instant,
}

impl RetryAudio {
    pub fn new(provider: WhisperCompatConfig, config: SttConfig, pcm: Vec<u8>) -> Option<Self> {
        Self::from_provider(ProviderConfig::Whisper(provider), config, pcm)
    }

    pub(crate) fn from_provider(
        provider: ProviderConfig,
        mut config: SttConfig,
        pcm: Vec<u8>,
    ) -> Option<Self> {
        if pcm.is_empty() || pcm.len() > MAX_RETRY_AUDIO_BYTES {
            return None;
        }
        config.api_key.clear();
        Some(Self {
            provider,
            config,
            pcm,
            captured_at: Instant::now(),
        })
    }

    pub fn check_target(&self, current: &crate::storage::AppConfig) -> anyhow::Result<()> {
        use crate::stt::config::CUSTOM_WHISPER_PROVIDER;
        let original = match &self.provider {
            ProviderConfig::Realtime(cfg) => realtime_target(cfg),
            ProviderConfig::Whisper(cfg) => fingerprint(
                &cfg.provider_name,
                if cfg.provider_name == CUSTOM_WHISPER_PROVIDER {
                    &cfg.endpoint
                } else {
                    ""
                },
                false,
                false,
            ),
        };
        anyhow::ensure!(
            RecoveryTargets::target(current) == Some(original),
            "history_retry_target_changed"
        );
        Ok(())
    }

    // Called with the cache mutex held, so the original expiry task cannot
    // race a failed retry returning the take after its deadline.
    pub fn restore(mut self, slot: &mut Option<Self>) -> bool {
        self.config.api_key.clear();
        if self.is_expired() || slot.is_some() {
            return false;
        }
        *slot = Some(self);
        true
    }

    pub fn is_expired(&self) -> bool {
        self.captured_at.elapsed() >= RETENTION
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn both_retries_require_current_authorization_and_original_endpoint() {
        use crate::stt::{config::*, openai_realtime::Authentication};
        let mut cfg = crate::storage::AppConfig {
            stt_provider: CUSTOM_REALTIME_PROVIDER.into(),
            ..Default::default()
        };
        cfg.stt_realtime.endpoint = "ws://a.example/stream".into();
        cfg.stt_realtime.allow_insecure_remote = true;
        cfg.stt_realtime.authentication = Authentication::Bearer;
        let mut targets = RecoveryTargets::default();
        targets.remember(3, Some(20 + 3), &cfg);
        let take = RetryAudio::from_provider(
            ProviderConfig::Realtime(cfg.stt_realtime.clone()),
            SttConfig::default(),
            vec![1, 2],
        )
        .unwrap();
        let check = |current: &crate::storage::AppConfig, ok| {
            assert_eq!(targets.check(3, current).is_ok(), ok);
            assert_eq!(take.check_target(current).is_ok(), ok);
        };
        check(&cfg, true);
        cfg.stt_realtime.allow_insecure_remote = false;
        check(&cfg, false);
        cfg.stt_realtime.allow_insecure_remote = true;
        cfg.stt_realtime.authentication = Authentication::None;
        check(&cfg, false);
        cfg.stt_realtime.authentication = Authentication::Bearer;
        cfg.stt_realtime.endpoint = "wss://b.example/stream".into();
        check(&cfg, false);
        cfg.stt_provider = CUSTOM_WHISPER_PROVIDER.into();
        check(&cfg, false);
        cfg.stt_custom_base_url = "https://a.example/v1".into();
        let whisper = RetryAudio::new(
            build_custom_whisper_config(&cfg.stt_custom_base_url, "model").unwrap(),
            SttConfig::default(),
            vec![1, 2],
        )
        .unwrap();
        whisper.check_target(&cfg).unwrap();
        cfg.stt_custom_base_url = "https://b.example/v1".into();
        assert!(whisper.check_target(&cfg).is_err());
        cfg.stt_custom_base_url = "".into();
        assert!(whisper.check_target(&cfg).is_err());
    }

    #[test]
    fn restoring_history_only_retires_the_matching_memory_take() {
        let mut targets = RecoveryTargets::default();
        let cfg = crate::storage::AppConfig::default();
        targets.remember(51, Some(1), &cfg);
        targets.remember(52, Some(2), &cfg);
        targets.remember(53, None, &cfg);
        let mut slot = RetrySlot::default();
        slot.publish(
            2,
            RetryAudio::from_provider(
                ProviderConfig::Realtime(Default::default()),
                SttConfig::default(),
                vec![2, 0],
            )
            .unwrap(),
        );
        assert!(!slot.clear(targets.check(51, &cfg).unwrap().unwrap()));
        assert!(targets.check(53, &cfg).unwrap().is_none());
        assert_eq!(slot.available(), Some(2));
        assert!(slot.clear(targets.check(52, &cfg).unwrap().unwrap()));
        assert_eq!(slot.available(), None);
    }

    #[test]
    fn stale_retry_commands_restores_and_expirations_leave_the_new_take_intact() {
        let audio = |value| {
            RetryAudio::from_provider(
                ProviderConfig::Realtime(Default::default()),
                SttConfig::default(),
                vec![value, 0],
            )
            .unwrap()
        };
        let mut slot = RetrySlot::default();
        slot.publish(1, audio(1));
        let leased = slot.take(1).unwrap();
        assert!(slot.take(1).is_none());
        slot.publish(2, audio(2));
        assert!(slot.take(1).is_none());
        assert!(!slot.clear(1));
        slot.restore(1, leased);
        assert_eq!(slot.available(), Some(2));
        assert_eq!(slot.take(2).unwrap().pcm, [2, 0]);
    }

    #[test]
    fn retry_does_not_refresh_original_expiration_or_restore_expired_pcm() {
        let mut slot = None;
        let mut take = RetryAudio::from_provider(
            ProviderConfig::Realtime(Default::default()),
            SttConfig::default(),
            vec![1, 2],
        )
        .unwrap();
        let original = take.captured_at;
        take.config.api_key = "synthetic".into();
        assert!(take.restore(&mut slot));
        let mut take = slot.take().unwrap();
        assert_eq!(original, take.captured_at);
        assert!(take.config.api_key.is_empty());
        take.captured_at -= RETENTION;
        assert!(!take.restore(&mut slot));
        assert!(slot.is_none());
    }

    #[test]
    fn quick_recovery_requires_the_original_take_and_destination() {
        let mut bindings = super::RecoveryTargets::default();
        let mut cfg = crate::storage::AppConfig {
            stt_provider: crate::stt::config::CUSTOM_REALTIME_PROVIDER.into(),
            ..Default::default()
        };
        cfg.stt_realtime.endpoint = "wss://example.org/a".into();
        bindings.remember(1, Some(20 + 1), &cfg);
        assert!(bindings.check(1, &cfg).is_ok());
        assert!(bindings.check(2, &cfg).is_err());
        cfg.stt_realtime.endpoint = "wss://example.org/b".into();
        bindings.remember(2, Some(20 + 2), &cfg);
        assert_eq!(
            bindings.check(1, &cfg).unwrap_err().to_string(),
            "history_retry_target_changed"
        );
        assert!(bindings.check(2, &cfg).is_ok());
        cfg.stt_provider = crate::stt::config::CUSTOM_WHISPER_PROVIDER.into();
        assert!(bindings.check(2, &cfg).is_err());
        bindings.remember(3, Some(20 + 3), &cfg);
        cfg.stt_custom_base_url = "https://example.org/elsewhere".into();
        assert!(bindings.check(3, &cfg).is_err());
    }
    use super::*;

    #[tokio::test]
    async fn cancellation_ends_idle_chunk_wait_while_producer_remains_open() {
        let (cancel, cancellation) = tokio::sync::watch::channel(false);
        let (producer, mut chunks) = tokio::sync::mpsc::unbounded_channel::<String>();
        let mut pending = Box::pin(cancellable_retry(cancellation, chunks.recv()));
        let mut context = std::task::Context::from_waker(std::task::Waker::noop());
        assert!(std::future::Future::poll(pending.as_mut(), &mut context).is_pending());
        cancel.send(true).unwrap();
        assert!(pending.await.is_none());
        producer.send("Synthetic next chunk".into()).unwrap();
        assert_eq!(chunks.recv().await.as_deref(), Some("Synthetic next chunk"));
    }

    #[tokio::test]
    async fn cancelled_retry_drops_the_pending_operation() {
        let (sender, receiver) = tokio::sync::watch::channel(false);
        let task = tokio::spawn(cancellable_retry(
            receiver,
            std::future::pending::<String>(),
        ));
        sender.send(true).unwrap();
        assert!(tokio::time::timeout(Duration::from_millis(100), task)
            .await
            .unwrap()
            .unwrap()
            .is_none());
    }

    #[tokio::test]
    async fn completed_retry_returns_its_value_without_cancellation() {
        let (_sender, receiver) = tokio::sync::watch::channel(false);
        assert_eq!(
            cancellable_retry(receiver, async { "text" }).await,
            Some("text")
        );
    }

    #[tokio::test]
    async fn cancellation_before_polling_does_not_run_the_operation() {
        let (sender, receiver) = tokio::sync::watch::channel(false);
        sender.send(true).unwrap();
        let ran = std::sync::atomic::AtomicBool::new(false);
        let result = cancellable_retry(receiver, async {
            ran.store(true, std::sync::atomic::Ordering::SeqCst);
            "late text"
        })
        .await;
        assert!(result.is_none());
        assert!(!ran.load(std::sync::atomic::Ordering::SeqCst));
    }

    fn provider() -> WhisperCompatConfig {
        WhisperCompatConfig {
            provider_name: "custom-whisper".to_string(),
            endpoint: "http://localhost:8000/v1/audio/transcriptions".to_string(),
            model: "test".to_string(),
            extra_fields: vec![],
            api_key_required: false,
        }
    }

    #[test]
    fn retains_audio_but_not_credentials() {
        let config = SttConfig {
            api_key: "secret".to_string(),
            ..SttConfig::default()
        };
        let retry = RetryAudio::new(provider(), config, vec![1, 2]).unwrap();
        assert_eq!(retry.pcm, [1, 2]);
        assert!(retry.config.api_key.is_empty());
        assert!(!retry.is_expired());
    }

    #[test]
    fn rejects_empty_or_oversized_audio() {
        assert!(RetryAudio::new(provider(), SttConfig::default(), vec![]).is_none());
        assert!(RetryAudio::new(
            provider(),
            SttConfig::default(),
            vec![0; MAX_RETRY_AUDIO_BYTES + 1],
        )
        .is_none());
    }

    #[test]
    fn expires_after_ten_minutes() {
        let mut retry = RetryAudio::new(provider(), SttConfig::default(), vec![0, 0]).unwrap();
        retry.captured_at = Instant::now() - RETENTION;
        assert!(retry.is_expired());
    }
}
