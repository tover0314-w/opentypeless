//! Content-free managed-cloud diagnostics. Producers only enqueue bounded messages;
//! disk and network access run on a dedicated background task.
use crate::{storage::AppConfig, SessionTokenStore};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    collections::{HashMap, VecDeque},
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, AtomicI64, Ordering},
        Arc, Mutex,
    },
    time::{Duration, Instant},
};
use tauri::{AppHandle, Emitter, Manager};
use tokio::sync::mpsc;

const MAX_QUEUED: usize = 256;
const BATCH_SIZE: usize = 24;
const MAX_EVENT_AGE_MS: i64 = 7 * 86_400_000;

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Event {
    schema_version: u8,
    event_id: String,
    event_name: String,
    occurred_at: i64,
    os: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    attempt_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    upgrade_journey_id: Option<String>,
    payload: Value,
}

#[derive(Clone, Serialize, Deserialize)]
struct QueuedEvent {
    // Local ownership only. Never transmit the token or its hash.
    owner: String,
    event: Event,
}

#[derive(Default)]
pub struct ExperienceService {
    enabled: AtomicBool,
    not_before: AtomicI64,
    sender: Mutex<Option<mpsc::Sender<QueuedEvent>>>,
    path: Mutex<Option<PathBuf>>,
    history_attempts: Mutex<HashMap<i64, (String, String)>>,
}

fn owner(token: &str) -> String {
    format!("{:x}", Sha256::digest(token.as_bytes()))
}

fn managed(config: &AppConfig) -> bool {
    config.stt_provider == "cloud" || (config.polish_enabled && config.llm_provider == "cloud")
}

fn queue_path(path: &Path) -> PathBuf {
    path.join("experience-queue.json")
}
fn disabled_path(path: &Path) -> PathBuf {
    path.join("experience-disabled")
}
fn cutoff_path(path: &Path) -> PathBuf {
    path.join("experience-cutoff")
}

fn write_queue(path: &Path, queue: &VecDeque<QueuedEvent>) {
    if queue.is_empty() {
        let _ = std::fs::remove_file(queue_path(path));
        return;
    }
    let temporary = path.join("experience-queue.tmp");
    if let Ok(bytes) = serde_json::to_vec(queue) {
        use std::io::Write;
        let mut options = std::fs::OpenOptions::new();
        options.write(true).create(true).truncate(true);
        #[cfg(unix)]
        {
            use std::os::unix::fs::OpenOptionsExt;
            options.mode(0o600);
        }
        if let Ok(mut file) = options.open(&temporary) {
            if file.write_all(&bytes).is_ok() {
                drop(file);
                let _ = std::fs::rename(&temporary, queue_path(path));
            }
        }
    }
}

fn read_queue(path: &Path) -> VecDeque<QueuedEvent> {
    let path = queue_path(path);
    if std::fs::metadata(&path).map_or(true, |m| m.len() > 512_000) {
        return VecDeque::new();
    }
    std::fs::read(&path)
        .ok()
        .and_then(|bytes| serde_json::from_slice(&bytes).ok())
        .unwrap_or_default()
}

async fn persist(path: &Path, queue: &VecDeque<QueuedEvent>) {
    let path = path.to_owned();
    let queue = queue.clone();
    let _ = tauri::async_runtime::spawn_blocking(move || write_queue(&path, &queue)).await;
}

impl ExperienceService {
    pub fn start(app: &AppHandle) {
        let state = app.state::<Self>();
        let Ok(path) = app.path().app_data_dir() else {
            return;
        };
        if std::fs::create_dir_all(&path).is_err() {
            return;
        }
        state
            .enabled
            .store(!disabled_path(&path).exists(), Ordering::Release);
        let cutoff = std::fs::read_to_string(cutoff_path(&path))
            .ok()
            .and_then(|value| value.parse().ok())
            .unwrap_or(0);
        state.not_before.store(cutoff, Ordering::Release);
        *state.path.lock().unwrap_or_else(|e| e.into_inner()) = Some(path.clone());
        let (sender, receiver) = mpsc::channel(MAX_QUEUED);
        *state.sender.lock().unwrap_or_else(|e| e.into_inner()) = Some(sender);
        tauri::async_runtime::spawn(worker(app.clone(), path, receiver));
    }

    fn enqueue(&self, event: QueuedEvent) {
        if !self.enabled.load(Ordering::Acquire)
            || event.event.occurred_at <= self.not_before.load(Ordering::Acquire)
        {
            return;
        }
        if let Some(sender) = self
            .sender
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .as_ref()
        {
            let _ = sender.try_send(event);
        }
    }
}

fn emit_event(
    app: &AppHandle,
    owner: &str,
    event_name: &str,
    attempt_id: Option<&str>,
    journey_id: Option<&str>,
    payload: Value,
) {
    let Some(service) = app.try_state::<ExperienceService>() else {
        return;
    };
    if !service.enabled.load(Ordering::Acquire) {
        return;
    }
    service.enqueue(QueuedEvent {
        owner: owner.to_owned(),
        event: Event {
            schema_version: 1,
            event_id: uuid::Uuid::new_v4().to_string(),
            event_name: event_name.to_owned(),
            occurred_at: chrono::Utc::now().timestamp_millis(),
            os: std::env::consts::OS.to_owned(),
            attempt_id: attempt_id.map(str::to_owned),
            upgrade_journey_id: journey_id.map(str::to_owned),
            payload,
        },
    });
}

#[derive(Debug, PartialEq, Eq)]
enum UploadOutcome {
    Idle,
    Handled,
    Retry,
}

async fn upload_batch(
    service: &ExperienceService,
    session: &SessionTokenStore,
    queue: &mut VecDeque<QueuedEvent>,
    client: &reqwest::Client,
    base_url: &str,
) -> UploadOutcome {
    let cutoff = service.not_before.load(Ordering::Acquire);
    if !service.enabled.load(Ordering::Acquire) {
        queue.clear();
        return UploadOutcome::Idle;
    }
    let (snapshot, recovery_blocked) = session.snapshot_with_recovery_blocked();
    if recovery_blocked {
        queue.clear();
        return UploadOutcome::Idle;
    }
    let oldest = chrono::Utc::now().timestamp_millis() - MAX_EVENT_AGE_MS;
    queue.retain(|item| item.event.occurred_at >= oldest && item.event.occurred_at > cutoff);
    // Until the vault has restored a token, there is no owner to compare.
    // Never discard the offline queue just because the app is starting up.
    let Some(token) = snapshot.token else {
        return UploadOutcome::Idle;
    };
    let current_owner = owner(&token);
    queue.retain(|item| item.owner == current_owner);
    if queue.is_empty() {
        return UploadOutcome::Idle;
    }
    let count = queue.len().min(BATCH_SIZE);
    let events: Vec<_> = queue.iter().take(count).map(|item| &item.event).collect();
    let request = crate::with_desktop_client_version(
        client.post(format!("{base_url}/api/desktop/experience/events")),
    )
    .bearer_auth(&token)
    .json(&json!({"events": events}))
    .timeout(Duration::from_secs(5));
    if !service.enabled.load(Ordering::Acquire)
        || service.not_before.load(Ordering::Acquire) != cutoff
        || session.snapshot().session_epoch != snapshot.session_epoch
    {
        return UploadOutcome::Idle;
    }
    match request.send().await {
        Ok(response) if response.status().is_success() || response.status().as_u16() == 400 => {
            queue.drain(..count);
            UploadOutcome::Handled
        }
        Ok(response) if response.status().as_u16() == 401 => {
            queue.clear();
            UploadOutcome::Handled
        }
        _ => UploadOutcome::Retry,
    }
}

async fn worker(app: AppHandle, path: PathBuf, mut receiver: mpsc::Receiver<QueuedEvent>) {
    let read_path = path.clone();
    let mut queue = tauri::async_runtime::spawn_blocking(move || read_queue(&read_path))
        .await
        .unwrap_or_default();
    let client = crate::build_shared_http_client();
    let mut next_upload = Instant::now() + Duration::from_secs(2);
    let mut backoff = Duration::from_secs(2);
    loop {
        tokio::select! {
            event = receiver.recv() => {
                let Some(event) = event else { break };
                let service = app.state::<ExperienceService>();
                if !service.enabled.load(Ordering::Acquire) { continue }
                let cutoff = service.not_before.load(Ordering::Acquire);
                let was_empty = queue.is_empty();
                if event.event.occurred_at > cutoff {
                    while queue.len() >= MAX_QUEUED { queue.pop_front(); }
                    queue.push_back(event);
                }
                while let Ok(event) = receiver.try_recv() {
                    if event.event.occurred_at <= cutoff { continue }
                    while queue.len() >= MAX_QUEUED { queue.pop_front(); }
                    queue.push_back(event);
                }
                queue.retain(|item| item.event.occurred_at > cutoff);
                persist(&path, &queue).await;
                if was_empty && !queue.is_empty() {
                    next_upload = Instant::now() + Duration::from_secs(2);
                    backoff = Duration::from_secs(2);
                }
            }
            // No timer is scheduled when the queue is empty.
            _ = tokio::time::sleep_until(tokio::time::Instant::from_std(next_upload)), if !queue.is_empty() => {
                next_upload = Instant::now() + Duration::from_secs(2);
                let service = app.state::<ExperienceService>();
                let session = app.state::<SessionTokenStore>();
                let before = queue.len();
                let outcome = upload_batch(&service, &session, &mut queue, &client, &crate::api_base_url()).await;
                if queue.len() != before {
                    persist(&path, &queue).await;
                }
                match outcome {
                    UploadOutcome::Idle => {}
                    UploadOutcome::Handled => backoff = Duration::from_secs(2),
                    UploadOutcome::Retry => {
                        next_upload = Instant::now() + backoff;
                        backoff = (backoff * 2).min(Duration::from_secs(300));
                    }
                }
            }
        }
    }
}

fn fixed_error(code: &str) -> &'static str {
    match code {
        "microphone_permission_required" => "microphone_permission_required",
        "microphone_permission_ready" => "microphone_permission_ready",
        "microphone_unavailable" => "microphone_unavailable",
        "audio_failed" => "audio_failed",
        "stt_no_speech_detected" => "stt_no_speech_detected",
        "stt_empty_result" => "stt_empty_result",
        "stt_timeout" => "stt_timeout",
        "stt_connection_failed" => "stt_connection_failed",
        "stt_invalid_key" => "stt_invalid_key",
        "stt_quota_exceeded" => "stt_quota_exceeded",
        "stt_failed" => "stt_failed",
        "llm_quota_exceeded" => "llm_quota_exceeded",
        "llm_failed" => "llm_failed",
        "llm_empty_result" => "llm_empty_result",
        "llm_timeout" => "llm_timeout",
        "cloud_session_invalid" => "cloud_session_invalid",
        "accessibility_required" => "accessibility_required",
        "output_target_changed" => "output_target_changed",
        "output_fallback_clipboard" => "output_fallback_clipboard",
        "output_failed" => "output_failed",
        "configuration_failed" => "configuration_failed",
        "cancelled" => "cancelled",
        _ => "unknown",
    }
}

fn elapsed_ms(time: Instant) -> u64 {
    time.elapsed().as_millis().min(86_400_000) as u64
}

#[derive(Clone)]
pub struct ExperienceAttempt(Arc<Attempt>);
struct Attempt {
    app: AppHandle,
    owner: String,
    epoch: String,
    id: String,
    surface: &'static str,
    mode: &'static str,
    configured_strategy: crate::output::InsertionStrategy,
    stt_managed: bool,
    llm_managed: bool,
    state: Mutex<AttemptProgress>,
}
#[derive(Default)]
struct AttemptProgress {
    stop: Option<Instant>,
    capture: bool,
    stt: bool,
    polish: bool,
    output: bool,
    finished: bool,
    polish_success: bool,
    output_result: Option<&'static str>,
    output_elapsed: Option<u64>,
    first_output_elapsed: Option<u64>,
}

impl ExperienceAttempt {
    pub fn begin(
        app: &AppHandle,
        config: &AppConfig,
        id: String,
        surface: &'static str,
        mode: &'static str,
        retry_history_id: Option<i64>,
    ) -> Option<Self> {
        if !managed(config) {
            return None;
        }
        let snapshot = app.try_state::<SessionTokenStore>()?.snapshot();
        let token = snapshot.token?;
        let language = match config.stt_language.as_str() {
            "multi" | "en" | "zh" | "ja" | "ko" | "fr" | "de" | "es" | "pt" | "ru" | "it"
            | "pl" | "ar" | "hi" => config.stt_language.as_str(),
            _ => "other",
        };
        let attempt = Self(Arc::new(Attempt {
            app: app.clone(),
            owner: owner(&token),
            epoch: snapshot.session_epoch,
            id,
            surface,
            mode,
            configured_strategy: crate::output::InsertionStrategy::from_config_value(
                &config.insertion_strategy,
            ),
            stt_managed: config.stt_provider == "cloud",
            llm_managed: config.polish_enabled && config.llm_provider == "cloud",
            state: Mutex::new(AttemptProgress::default()),
        }));
        let mut payload = json!({
            "surface":surface, "mode":mode, "sttManaged":attempt.0.stt_managed,
            "llmManaged":attempt.0.llm_managed, "polishEnabled":config.polish_enabled,
            "strategy":attempt.0.configured_strategy, "language":language
        });
        if let (Some(id), Some(service)) = (retry_history_id, app.try_state::<ExperienceService>())
        {
            if let Some((previous_owner, previous_id)) = service
                .history_attempts
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .get(&id)
            {
                if previous_owner == &attempt.0.owner {
                    payload["retryOf"] = json!(previous_id);
                }
            }
        }
        attempt.event("voice_attempt_started", payload);
        Some(attempt)
    }

    pub fn id(&self) -> &str {
        &self.0.id
    }

    pub fn remember_history(&self, history_id: i64) {
        if let Some(service) = self.0.app.try_state::<ExperienceService>() {
            let mut links = service
                .history_attempts
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            if links.len() >= MAX_QUEUED {
                links.clear();
            }
            links.insert(history_id, (self.0.owner.clone(), self.0.id.clone()));
        }
    }

    fn event(&self, event_name: &str, payload: Value) {
        emit_event(
            &self.0.app,
            &self.0.owner,
            event_name,
            Some(&self.0.id),
            None,
            payload,
        )
    }

    pub fn capture(
        &self,
        result: &str,
        duration: Option<u64>,
        heard: Option<bool>,
        error: Option<&str>,
    ) {
        let mut progress = self.0.state.lock().unwrap_or_else(|e| e.into_inner());
        if progress.capture || progress.finished {
            return;
        }
        progress.capture = true;
        progress.stop = Some(Instant::now());
        let mut payload = json!({"result":result});
        if let Some(duration) = duration {
            payload["durationMs"] = json!(duration.min(86_400_000));
        }
        if let Some(heard) = heard {
            payload["heardAudio"] = json!(heard);
        }
        if let Some(error) = error {
            payload["errorCode"] = json!(fixed_error(error));
        }
        self.event("voice_capture_finished", payload);
    }

    pub fn stt(&self, result: &str, duration: Option<u64>, error: Option<&str>) {
        let mut progress = self.0.state.lock().unwrap_or_else(|e| e.into_inner());
        if progress.stt || progress.finished {
            return;
        }
        progress.stt = true;
        let mut payload = json!({"result":result});
        if let Some(ms) = duration {
            payload["durationMs"] = json!(ms.min(86_400_000));
        }
        if let Some(stop) = progress.stop {
            payload["elapsedMs"] = json!(elapsed_ms(stop));
        }
        if let Some(error) = error {
            payload["errorCode"] = json!(fixed_error(error));
        }
        self.event("voice_stt_finished", payload);
    }

    pub fn polish(&self, result: &str, duration: Option<u64>, error: Option<&str>) {
        let mut progress = self.0.state.lock().unwrap_or_else(|e| e.into_inner());
        if progress.polish || progress.finished {
            return;
        }
        progress.polish = true;
        progress.polish_success = result == "success_nonempty";
        let mut payload = json!({"result":result});
        if let Some(ms) = duration {
            payload["durationMs"] = json!(ms.min(86_400_000));
        }
        if let Some(stop) = progress.stop {
            payload["elapsedMs"] = json!(elapsed_ms(stop));
        }
        if let Some(error) = error {
            payload["errorCode"] = json!(fixed_error(error));
        }
        self.event("voice_polish_finished", payload);
    }

    pub fn output(&self, result: &crate::output::InsertResult, duration: Option<u64>) {
        use crate::output::{InsertStatus, InsertionStrategy};
        let status = match result.status {
            InsertStatus::Inserted => "inserted",
            InsertStatus::PartiallyInserted => "partiallyInserted",
            InsertStatus::CopiedFallback
                if self.0.configured_strategy == InsertionStrategy::ClipboardCopyOnly =>
            {
                "copy_only"
            }
            InsertStatus::CopiedFallback => "copiedFallback",
            InsertStatus::Failed => "failed",
        };
        self.record_output(
            status,
            Some(result.strategy_used),
            result.warning_code.as_deref(),
            duration,
        );
    }

    pub fn first_output(&self) {
        let mut progress = self.0.state.lock().unwrap_or_else(|e| e.into_inner());
        if progress.finished || progress.first_output_elapsed.is_some() {
            return;
        }
        progress.first_output_elapsed = progress.stop.map(elapsed_ms);
    }

    pub fn record_output(
        &self,
        status: &'static str,
        strategy: Option<crate::output::InsertionStrategy>,
        error: Option<&str>,
        duration: Option<u64>,
    ) {
        let mut progress = self.0.state.lock().unwrap_or_else(|e| e.into_inner());
        if progress.output || progress.finished {
            return;
        }
        progress.output = true;
        progress.output_result = Some(status);
        let text_source = if progress.polish_success {
            "polished"
        } else if progress.polish {
            "raw"
        } else {
            "unknown"
        };
        let mut payload = json!({"result":status, "textSource":text_source});
        if let Some(strategy) = strategy {
            payload["strategy"] = json!(strategy);
        }
        if let Some(error) = error {
            payload["errorCode"] = json!(fixed_error(error));
        }
        if let Some(stop) = progress.stop {
            let elapsed = elapsed_ms(stop);
            progress.output_elapsed = Some(elapsed);
            if progress.first_output_elapsed.is_none()
                && matches!(
                    status,
                    "inserted"
                        | "copy_only"
                        | "copiedFallback"
                        | "partiallyInserted"
                        | "practice_result_ready"
                )
            {
                progress.first_output_elapsed = Some(elapsed);
            }
            payload["elapsedMs"] = json!(elapsed);
        }
        if let Some(ms) = duration {
            payload["durationMs"] = json!(ms.min(86_400_000));
        }
        self.event("voice_output_finished", payload);
    }

    pub fn stop_elapsed(&self) -> Option<u64> {
        self.0
            .state
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .stop
            .map(elapsed_ms)
    }

    pub fn fail_pending(&self, error: &crate::error::AppError) {
        let (capture, stt, polish) = {
            let progress = self.0.state.lock().unwrap_or_else(|e| e.into_inner());
            (progress.capture, progress.stt, progress.polish)
        };
        if !capture {
            self.capture("failed", None, None, Some("configuration_failed"));
            self.finish(Some("failed"), Some("capture"));
        } else if !stt {
            let empty = matches!(error, crate::error::AppError::Config(message) if message == "No speech was recognized");
            let code = error.to_user_error().code;
            self.stt(
                if empty { "empty" } else { "failed" },
                self.stop_elapsed(),
                Some(if empty { "stt_empty_result" } else { &code }),
            );
            self.finish(Some("failed"), Some("stt"));
        } else if !polish {
            let code = match error {
                crate::error::AppError::LlmQuota(_) => "llm_quota_exceeded",
                crate::error::AppError::Timeout(_) => "llm_timeout",
                crate::error::AppError::CloudSessionInvalid => "cloud_session_invalid",
                crate::error::AppError::Config(message)
                    if message == "No speech was recognized"
                        || message == "Cloud LLM response is empty" =>
                {
                    "llm_empty_result"
                }
                _ => "llm_failed",
            };
            self.polish(
                if code == "llm_empty_result" {
                    "empty"
                } else {
                    "failed"
                },
                None,
                Some(code),
            );
            self.finish(Some("failed"), Some("polish"));
        } else {
            self.finish(Some("failed"), Some("output"));
        }
    }

    pub fn finish(&self, result: Option<&str>, stage: Option<&str>) {
        let mut progress = self.0.state.lock().unwrap_or_else(|e| e.into_inner());
        if progress.finished {
            return;
        }
        progress.finished = true;
        let result = result.unwrap_or(match progress.output_result {
            Some("inserted" | "copy_only" | "practice_result_ready") => "success",
            Some("copiedFallback" | "partiallyInserted") => "fallback",
            Some("failed") => "failed",
            _ => "unknown",
        });
        let mut payload = json!({"result":result});
        let stage = stage.or_else(|| {
            if matches!(result, "cancelled" | "failed" | "unknown") {
                Some(if !progress.capture {
                    "capture"
                } else if !progress.stt {
                    "stt"
                } else if !progress.polish {
                    "polish"
                } else {
                    "output"
                })
            } else {
                None
            }
        });
        if let Some(stage) = stage {
            payload["stage"] = json!(stage);
        }
        if let Some(elapsed) = progress.output_elapsed {
            payload["stopToOutputMs"] = json!(elapsed);
        }
        if let Some(elapsed) = progress.first_output_elapsed {
            payload["firstOutputMs"] = json!(elapsed);
        }
        self.event("voice_attempt_finished", payload);
    }

    pub fn notify_success(&self) {
        let successful_real = {
            let progress = self.0.state.lock().unwrap_or_else(|e| e.into_inner());
            progress.finished
                && matches!(progress.output_result, Some("inserted" | "copy_only"))
                && self.0.mode == "dictate"
                && self.0.surface == "real_dictation"
        };
        if successful_real {
            // Product hints are independent of diagnostic upload/opt-out.
            let _ = self.0.app.emit_to(
                "main",
                "experience:voice-success",
                json!({
                    "attemptId":self.0.id, "sessionEpoch":self.0.epoch,
                    "sttManaged":self.0.stt_managed, "llmManaged":self.0.llm_managed
                }),
            );
        }
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct FrontendEvent {
    event_name: String,
    attempt_id: Option<String>,
    upgrade_journey_id: Option<String>,
    session_epoch: Option<String>,
    source: Option<String>,
    meter: Option<String>,
    remaining_bucket: Option<String>,
    product: Option<String>,
    intent_id: Option<String>,
    result: Option<String>,
    action: Option<String>,
    answer: Option<String>,
}

fn choice<'a>(value: &'a Option<String>, choices: &[&str]) -> Option<&'a str> {
    value.as_deref().filter(|value| choices.contains(value))
}
fn valid_id(id: &Option<String>) -> Option<&str> {
    id.as_deref()
        .filter(|value| value.len() == 36 && uuid::Uuid::parse_str(value).is_ok())
}

fn frontend_payload(event: &FrontendEvent) -> Option<Value> {
    let source = || {
        choice(
            &event.source,
            &[
                "sidebar_usage",
                "stt_settings",
                "llm_settings",
                "quota_near_limit",
                "stt_quota_blocked",
                "llm_quota_blocked",
                "other",
            ],
        )
    };
    let product = || choice(&event.product, &["pro_monthly", "lifetime_starter"]);
    Some(match event.event_name.as_str() {
        "desktop_session_ready" => json!({}),
        "practice_result_displayed" => {
            valid_id(&event.attempt_id)?;
            json!({})
        }
        "upgrade_entry_shown" => {
            let mut payload = json!({"source":source()?});
            if let Some(meter) = choice(&event.meter, &["stt", "llm", "words"]) {
                payload["meter"] = json!(meter);
            }
            if let Some(bucket) = choice(
                &event.remaining_bucket,
                &["near_limit", "under_minute", "blocked"],
            ) {
                payload["remainingBucket"] = json!(bucket);
            }
            payload
        }
        "upgrade_entry_clicked" => json!({"source":source()?}),
        "upgrade_page_viewed" => {
            let mut payload = json!({"source":source()?});
            if let Some(product) = product() {
                payload["recommendedProduct"] = json!(product);
            }
            payload
        }
        "checkout_clicked" => json!({"product":product()?}),
        "checkout_intent_created" => {
            json!({"product":product()?, "intentId":valid_id(&event.intent_id)?})
        }
        "checkout_link_open_result" => {
            let mut payload = json!({"product":product()?, "result":choice(&event.result, &["opened","failed"])?});
            if let Some(id) = valid_id(&event.intent_id) {
                payload["intentId"] = json!(id);
            }
            payload
        }
        "paid_entitlement_visible" => {
            json!({"intentId":valid_id(&event.intent_id)?, "product":product()?})
        }
        "first_use_feedback" => {
            valid_id(&event.attempt_id)?;
            let action = choice(&event.action, &["shown", "answered"])?;
            let mut payload = json!({"action":action});
            if action == "answered" {
                payload["answer"] = json!(choice(
                    &event.answer,
                    &[
                        "satisfied",
                        "recognition",
                        "polish",
                        "slow",
                        "insertion",
                        "other"
                    ]
                )?);
            }
            payload
        }
        _ => return None,
    })
}

#[tauri::command]
pub fn record_experience_event(app: AppHandle, event: FrontendEvent) {
    let Some(payload) = frontend_payload(&event) else {
        return;
    };
    let Some(config) = app
        .try_state::<crate::storage::ConfigManager>()
        .and_then(|manager| manager.cached_input_config().ok())
    else {
        return;
    };
    if !managed(&config) {
        return;
    }
    let snapshot = app.state::<SessionTokenStore>().snapshot();
    if event
        .session_epoch
        .as_ref()
        .is_some_and(|epoch| epoch != &snapshot.session_epoch)
    {
        return;
    }
    let Some(token) = snapshot.token else { return };
    emit_event(
        &app,
        &owner(&token),
        &event.event_name,
        valid_id(&event.attempt_id),
        valid_id(&event.upgrade_journey_id),
        payload,
    );
}

#[tauri::command]
pub fn experience_diagnostics_enabled(app: AppHandle) -> bool {
    app.state::<ExperienceService>()
        .enabled
        .load(Ordering::Acquire)
}

#[tauri::command]
pub async fn set_experience_diagnostics(app: AppHandle, enabled: bool) -> Result<(), String> {
    let service = app.state::<ExperienceService>();
    let path = service
        .path
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .clone()
        .ok_or("Diagnostics unavailable")?;
    let cutoff = chrono::Utc::now().timestamp_millis();
    if !enabled {
        service.enabled.store(false, Ordering::Release);
        service.not_before.store(cutoff, Ordering::Release);
        service
            .history_attempts
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .clear();
    }
    tauri::async_runtime::spawn_blocking(move || {
        if enabled {
            match std::fs::remove_file(disabled_path(&path)) {
                Ok(()) => Ok(()),
                Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
                Err(error) => Err(error),
            }
        } else {
            std::fs::write(disabled_path(&path), b"disabled")?;
            std::fs::write(cutoff_path(&path), cutoff.to_string())?;
            let _ = std::fs::remove_file(queue_path(&path));
            Ok(())
        }
    })
    .await
    .map_err(|_| "Could not save diagnostics preference".to_string())?
    .map_err(|_| "Could not save diagnostics preference".to_string())?;
    service.enabled.store(enabled, Ordering::Release);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn uploader(token: &str) -> (ExperienceService, SessionTokenStore, reqwest::Client) {
        let service = ExperienceService::default();
        service.enabled.store(true, Ordering::Release);
        let session = SessionTokenStore(
            Arc::new(Mutex::new(token.to_owned())),
            AtomicBool::new(false),
            Mutex::new(uuid::Uuid::new_v4().to_string()),
        );
        let client = reqwest::Client::builder().no_proxy().build().unwrap();
        (service, session, client)
    }

    fn ready(token: &str, occurred_at: i64) -> QueuedEvent {
        QueuedEvent {
            owner: owner(token),
            event: Event {
                schema_version: 1,
                event_id: uuid::Uuid::new_v4().to_string(),
                event_name: "desktop_session_ready".into(),
                occurred_at,
                os: "macos".into(),
                attempt_id: None,
                upgrade_journey_id: None,
                payload: json!({}),
            },
        }
    }

    #[tokio::test]
    async fn restored_session_posts_only_its_own_batch_and_retries_the_same_event() {
        use std::io::Write;
        let token = "synthetic-active-session";
        let (service, session, client) = uploader("");
        let now = chrono::Utc::now().timestamp_millis();
        let current = ready(token, now);
        let mut queue = VecDeque::from([
            ready(token, now - MAX_EVENT_AGE_MS - 1),
            ready("another-session", now),
            current.clone(),
        ]);
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}", listener.local_addr().unwrap());
        assert_eq!(
            upload_batch(&service, &session, &mut queue, &client, &url).await,
            UploadOutcome::Idle
        );
        assert_eq!(queue.len(), 2, "keep valid events until vault recovery");
        *session.0.lock().unwrap() = token.into();
        session.rotate_epoch();
        // Normal login and vault restore both leave recovery_blocked false.
        for (code, expected) in [(503, UploadOutcome::Retry), (204, UploadOutcome::Handled)] {
            let server = listener.try_clone().unwrap();
            let request = std::thread::spawn(move || {
                let (mut socket, _) = server.accept().unwrap();
                let request = crate::http_redirect_tests::read_request(&mut socket);
                write!(
                    socket,
                    "HTTP/1.1 {code} Test\r\nConnection: close\r\nContent-Length: 0\r\n\r\n"
                )
                .unwrap();
                request
            });
            assert_eq!(
                upload_batch(&service, &session, &mut queue, &client, &url).await,
                expected
            );
            let raw = request.join().unwrap();
            let (headers, body) = raw.split_once("\r\n\r\n").unwrap();
            assert!(headers.starts_with("POST /api/desktop/experience/events "));
            let headers = headers.to_ascii_lowercase();
            assert!(headers.contains(&format!("authorization: bearer {token}")));
            assert!(headers.contains(&format!(
                "x-opentypeless-version: {}",
                crate::desktop_client_version()
            )));
            assert_eq!(
                serde_json::from_str::<Value>(body).unwrap(),
                json!({"events":[current.event]})
            );
            assert!(!body.contains(token) && !body.contains(&current.owner));
            assert_eq!(queue.len(), usize::from(code == 503));
        }
    }

    #[tokio::test]
    async fn logout_switch_and_opt_out_never_upload_a_previous_session() {
        let token = "synthetic-session";
        let now = chrono::Utc::now().timestamp_millis();
        for case in ["logout", "switch", "disabled", "cutoff"] {
            let (service, session, client) = uploader(token);
            let mut queue = VecDeque::from([ready(token, now)]);
            match case {
                "logout" => {
                    session.0.lock().unwrap().clear();
                    session.1.store(true, Ordering::SeqCst);
                    session.rotate_epoch();
                }
                "switch" => {
                    *session.0.lock().unwrap() = "another-session".into();
                    session.rotate_epoch();
                }
                "disabled" => service.enabled.store(false, Ordering::Release),
                "cutoff" => service.not_before.store(now, Ordering::Release),
                _ => unreachable!(),
            }
            assert_eq!(
                upload_batch(&service, &session, &mut queue, &client, "invalid-url").await,
                UploadOutcome::Idle,
                "{case}"
            );
            assert!(queue.is_empty(), "{case}");
        }
    }

    #[test]
    fn local_queue_is_bounded_content_free_and_does_not_serialize_owner_in_upload() {
        let dir = std::env::temp_dir().join(format!(
            "opentypeless-experience-test-{}",
            uuid::Uuid::new_v4()
        ));
        std::fs::create_dir_all(&dir).unwrap();
        let token = "synthetic-private-session";
        let item = QueuedEvent {
            owner: owner(token),
            event: Event {
                schema_version: 1,
                event_id: uuid::Uuid::new_v4().to_string(),
                event_name: "voice_stt_finished".into(),
                occurred_at: 100,
                os: "macos".into(),
                attempt_id: Some(uuid::Uuid::new_v4().to_string()),
                upgrade_journey_id: None,
                payload: json!({"result":"success_nonempty","durationMs":830}),
            },
        };
        let queue = VecDeque::from([item.clone()]);
        write_queue(&dir, &queue);
        let restored = read_queue(&dir);
        assert_eq!(restored.len(), 1);
        assert_eq!(restored[0].owner, owner(token));
        let body = serde_json::to_string(&json!({"events":[&restored[0].event]})).unwrap();
        assert!(!body.contains(token));
        assert!(!body.contains(&owner(token)));
        assert!(body.contains("success_nonempty"));
        write_queue(&dir, &VecDeque::new());
        assert!(!queue_path(&dir).exists());
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn a_stalled_uploader_never_blocks_the_producer_or_grows_the_channel() {
        let service = ExperienceService::default();
        service.enabled.store(true, Ordering::Release);
        let (sender, mut receiver) = mpsc::channel(MAX_QUEUED);
        *service.sender.lock().unwrap() = Some(sender);
        let item = QueuedEvent {
            owner: owner("synthetic-session"),
            event: Event {
                schema_version: 1,
                event_id: uuid::Uuid::new_v4().to_string(),
                event_name: "voice_capture_finished".into(),
                occurred_at: 10,
                os: "macos".into(),
                attempt_id: None,
                upgrade_journey_id: None,
                payload: json!({"result":"success"}),
            },
        };
        // No receiver is polled while enqueueing, simulating a stuck network.
        for _ in 0..(MAX_QUEUED * 4) {
            service.enqueue(item.clone());
        }
        let mut received = 0;
        while receiver.try_recv().is_ok() {
            received += 1;
        }
        assert_eq!(received, MAX_QUEUED);
    }

    #[test]
    fn frontend_payload_does_not_forward_unrecognized_content() {
        let event: FrontendEvent = serde_json::from_value(json!({
            "eventName":"upgrade_entry_clicked","source":"private user sentence"
        }))
        .unwrap();
        assert!(frontend_payload(&event).is_none());
        assert_eq!(fixed_error("private provider error"), "unknown");
    }
}
