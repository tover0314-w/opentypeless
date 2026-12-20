//! Transcription-only WebSocket sessions. The caller supplies the complete
//! endpoint (including any routing query); credentials only go in a header.
#[cfg(test)]
mod tests;
mod turns;

use crate::error::RealtimeFailure as Failure;
use std::time::Duration;

use async_trait::async_trait;
use base64::{engine::general_purpose::STANDARD, Engine as _};
use futures_util::{SinkExt, StreamExt};
use serde_json::{json, Value};
use tokio::time::timeout;
use tokio_tungstenite::{
    connect_async_with_config,
    tungstenite::{client::IntoClientRequest, protocol::WebSocketConfig, Message},
    MaybeTlsStream, WebSocketStream,
};

use super::{ProviderConfig, SttConfig, SttProvider, TranscriptEvent};
use crate::{
    error::AppError,
    retry_audio::{RetryAudio, MAX_RETRY_AUDIO_BYTES},
};
use turns::Turns;

type Socket = WebSocketStream<MaybeTlsStream<tokio::net::TcpStream>>;
const CONNECT: Duration = Duration::from_secs(8);
const PROBE_PONG: Duration = Duration::from_secs(3);
const WRITE: Duration = Duration::from_secs(3);
const FINISH: Duration = Duration::from_secs(15);
const MAX_FINISH: Duration = Duration::from_secs(90);
pub(crate) const FINALIZE_BUDGET: Duration = Duration::from_secs(MAX_FINISH.as_secs() + 10);
const REPLAY_WRITE: Duration = Duration::from_secs(10);
const PCM_BYTES_PER_SECOND: usize = 16000 * 2;

// Servers need not report segment timestamps. Bound by the whole take rather
// than inferring duration from text or completion order. Short takes keep 15s.
fn finish_budget(bytes: usize) -> Duration {
    Duration::from_secs(bytes.div_ceil(4 * PCM_BYTES_PER_SECOND) as u64).clamp(FINISH, MAX_FINISH)
}

fn replay_budget(bytes: usize, rate: u32) -> Duration {
    // Include pacing and allow for the larger 24 kHz payload. The upload
    // and finalization share one deadline; a stalled write still fails early.
    let seconds = bytes.div_ceil(PCM_BYTES_PER_SECOND) as u64;
    let upload = Duration::from_secs((seconds * u64::from(rate)).div_ceil(3 * 16000));
    (upload + finish_budget(bytes)).clamp(Duration::from_secs(120), Duration::from_secs(480))
}

const FRAME_BYTES: usize = 16000 * 2 * 40 / 1000;

#[derive(Clone, Copy, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TurnDetection {
    /// One explicit commit at stop. Requires Ping echo and no automatic commits.
    Manual,
    /// Only for servers that guarantee that Pong follows all VAD events for
    /// preceding audio. This is NOT a guarantee made by WebSocket itself.
    ServerVadOrderedPong { silence_ms: u16 },
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Authentication {
    None,
    Bearer,
}

#[derive(Clone, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct RealtimeConfig {
    pub endpoint: String,
    pub model: String,
    pub authentication: Authentication,
    pub wire_rate: u32,
    pub turn_detection: TurnDetection,
    pub allow_insecure_remote: bool,
}

fn protocol_error() -> AppError {
    AppError::Realtime(Failure::Protocol)
}

fn transport_error() -> AppError {
    AppError::Realtime(Failure::Network)
}

fn socket_error(error: tokio_tungstenite::tungstenite::Error) -> AppError {
    use tokio_tungstenite::tungstenite::Error;
    AppError::Realtime(match error {
        Error::Tls(_) => Failure::Tls,
        Error::Http(r) if matches!(r.status().as_u16(), 401 | 403) => Failure::Authentication,
        Error::Http(r) if matches!(r.status().as_u16(), 404 | 405 | 426) => Failure::Protocol,
        Error::Http(_) => Failure::Server,
        Error::Io(e) if e.kind() == std::io::ErrorKind::PermissionDenied => Failure::Permission,
        Error::ConnectionClosed
        | Error::AlreadyClosed
        | Error::Protocol(
            tokio_tungstenite::tungstenite::error::ProtocolError::ResetWithoutClosingHandshake,
        ) => Failure::Closed,
        Error::Protocol(_) | Error::HttpFormat(_) | Error::Utf8 => Failure::Protocol,
        _ => Failure::Network,
    })
}

impl Default for RealtimeConfig {
    fn default() -> Self {
        Self {
            endpoint: String::new(),
            model: String::new(),
            authentication: Authentication::Bearer,
            wire_rate: 24000,
            turn_detection: TurnDetection::Manual,
            allow_insecure_remote: false,
        }
    }
}

pub(crate) fn is_loopback(url: &url::Url) -> bool {
    match url.host() {
        Some(url::Host::Ipv4(ip)) => ip.is_loopback(),
        Some(url::Host::Ipv6(ip)) => ip.is_loopback(),
        Some(url::Host::Domain(name)) => name == "localhost",
        None => false,
    }
}

impl RealtimeConfig {
    /// Use the exact routing URL, not a shared provider slot: after an endpoint
    /// change an old take must never be replayed with the new server's key.
    pub fn credential_provider(&self) -> String {
        use sha2::{Digest, Sha256};
        format!("realtime-{:x}", Sha256::digest(self.endpoint.as_bytes()))
    }

    pub fn resolve_secret(
        &self,
        vault: &impl crate::credentials::CredentialSecretReader,
    ) -> anyhow::Result<String> {
        match self.authentication {
            Authentication::None => Ok(String::new()),
            Authentication::Bearer => crate::credentials::resolve_config_secret(
                "",
                "stt",
                &self.credential_provider(),
                vault,
            ),
        }
    }

    pub(crate) fn endpoint_url(&self) -> Result<url::Url, AppError> {
        let invalid = || AppError::Realtime(Failure::Settings);
        let url = url::Url::parse(&self.endpoint).map_err(|_| invalid())?;
        if self.endpoint.trim() != self.endpoint || self.endpoint.chars().any(char::is_control) {
            return Err(invalid());
        }
        if !self
            .endpoint
            .split_once("://")
            .is_some_and(|(scheme, _)| scheme.eq_ignore_ascii_case(url.scheme()))
            || !url.has_host()
            || !(url.scheme() == "wss"
                || (url.scheme() == "ws" && (is_loopback(&url) || self.allow_insecure_remote)))
            || !url.username().is_empty()
            || url.password().is_some()
            || url.fragment().is_some()
            || url.query_pairs().any(|(key, _)| {
                !matches!(
                    key.as_ref(),
                    "intent" | "model" | "api-version" | "deployment"
                )
            })
        {
            return Err(invalid());
        }
        Ok(url)
    }

    fn request(&self, config: &SttConfig) -> Result<http::Request<()>, AppError> {
        let url = self.endpoint_url()?;
        if config.sample_rate != 16000
            || !matches!(self.wire_rate, 16000 | 24000)
            || self.model.trim().is_empty()
            || matches!(
                self.turn_detection,
                TurnDetection::ServerVadOrderedPong { silence_ms: 0 }
            )
        {
            return Err(AppError::Realtime(Failure::Settings));
        }
        let mut req = url
            .as_str()
            .into_client_request()
            .map_err(|_| AppError::Realtime(Failure::Settings))?;
        if self.authentication == Authentication::Bearer {
            let key = config.api_key.trim();
            if key.is_empty() {
                return Err(AppError::Realtime(Failure::Authentication));
            }
            let mut header = http::HeaderValue::from_str(&format!("Bearer {key}"))
                .map_err(|_| AppError::Realtime(Failure::Authentication))?;
            header.set_sensitive(true);
            req.headers_mut()
                .insert(http::header::AUTHORIZATION, header);
        }
        Ok(req)
    }

    fn update(&self, config: &SttConfig) -> Value {
        let mut transcription = json!({"model": self.model.trim()});
        if let Some(lang) = config
            .language
            .as_deref()
            .filter(|s| !s.is_empty() && *s != "multi")
        {
            transcription["language"] = json!(lang);
        }
        let detection = match self.turn_detection {
            TurnDetection::Manual => Value::Null,
            TurnDetection::ServerVadOrderedPong { silence_ms } => json!({
                "type":"server_vad", "silence_duration_ms":silence_ms
            }),
        };
        json!({"type":"session.update","session":{"type":"transcription","audio":{"input":{
            "format":{"type":"audio/pcm","rate":self.wire_rate},
            "transcription":transcription, "turn_detection":detection
        }}}})
    }

    pub(crate) async fn probe(&self, config: &SttConfig) -> Result<u32, AppError> {
        let start = std::time::Instant::now();
        let mut ws = self.open(config).await?;
        // Test the same payload echo required at stop, without sending audio.
        // This cannot establish ordering relative to VAD events on a real take.
        let echo = timeout(PROBE_PONG, ping_barrier(&mut ws, &mut Turns::default())).await;
        let latency = start.elapsed().as_millis() as u32;
        let _ = timeout(WRITE, ws.close(None)).await;
        echo.map_err(|_| AppError::Timeout(PROBE_PONG))??;
        Ok(latency)
    }

    async fn open(&self, config: &SttConfig) -> Result<Socket, AppError> {
        timeout(CONNECT, self.negotiate(config))
            .await
            .map_err(|_| AppError::Timeout(CONNECT))?
    }

    async fn negotiate(&self, config: &SttConfig) -> Result<Socket, AppError> {
        let limits = WebSocketConfig {
            max_frame_size: Some(1024 * 1024),
            max_message_size: Some(1024 * 1024),
            ..Default::default()
        };
        // tokio-tungstenite performs one handshake and does not follow redirects.
        let (mut ws, _) = connect_async_with_config(self.request(config)?, Some(limits), true)
            .await
            .map_err(socket_error)?;
        handshake_event(&mut ws, "session.created").await?;
        send(&mut ws, Message::Text(self.update(config).to_string())).await?;
        let ack = handshake_event(&mut ws, "session.updated").await?;
        let input = &ack["session"]["audio"]["input"];
        let vad = &input["turn_detection"];
        // Some compatible servers omit optional fields. Reject explicit disagreement
        // (including disabled transcription) before the first byte of audio is sent.
        if input.get("transcription").is_some_and(|transcription| {
            !transcription.is_object()
                || transcription
                    .get("model")
                    .is_some_and(|m| m != self.model.trim())
        }) || ack["session"]["type"] != "transcription"
            || input["format"]["rate"] != self.wire_rate
            || input["format"]["type"] != "audio/pcm"
            || match self.turn_detection {
                TurnDetection::Manual => input.get("turn_detection") != Some(&Value::Null),
                TurnDetection::ServerVadOrderedPong { silence_ms } => {
                    vad["type"] != "server_vad"
                        || vad
                            .get("silence_duration_ms")
                            .is_some_and(|ms| ms.as_u64() != Some(u64::from(silence_ms)))
                }
            }
        {
            return Err(protocol_error());
        }
        Ok(ws)
    }
}

async fn send(
    ws: &mut (impl futures_util::Sink<Message, Error = tokio_tungstenite::tungstenite::Error> + Unpin),
    message: Message,
) -> Result<(), AppError> {
    send_with_timeout(ws, message, WRITE).await
}

async fn send_with_timeout(
    ws: &mut (impl futures_util::Sink<Message, Error = tokio_tungstenite::tungstenite::Error> + Unpin),
    message: Message,
    budget: Duration,
) -> Result<(), AppError> {
    timeout(budget, ws.send(message))
        .await
        .map_err(|_| AppError::Timeout(budget))?
        .map_err(socket_error)
}

enum Incoming {
    Event(Value),
    Pong(Vec<u8>),
}

async fn read(
    ws: &mut (impl futures_util::Stream<Item = Result<Message, tokio_tungstenite::tungstenite::Error>>
              + Unpin),
) -> Result<Incoming, AppError> {
    loop {
        match ws.next().await {
            Some(Ok(Message::Text(s))) => {
                return serde_json::from_str(&s)
                    .map(Incoming::Event)
                    .map_err(|_| protocol_error())
            }
            Some(Ok(Message::Pong(bytes))) => return Ok(Incoming::Pong(bytes)),
            // Tungstenite queues the matching pong; polling the stream flushes it.
            Some(Ok(Message::Ping(_))) => continue,
            Some(Ok(Message::Close(_))) | None => return Err(AppError::Realtime(Failure::Closed)),
            Some(Err(e)) => return Err(socket_error(e)),
            _ => return Err(protocol_error()),
        }
    }
}

async fn ping_barrier(ws: &mut Socket, turns: &mut Turns) -> Result<(), AppError> {
    let nonce = uuid::Uuid::new_v4().as_bytes().to_vec();
    send(ws, Message::Ping(nonce.clone())).await?;
    loop {
        match read(ws).await? {
            Incoming::Pong(bytes) if bytes == nonce => return Ok(()),
            Incoming::Pong(_) => {}
            Incoming::Event(event) => turns.accept(&event)?,
        }
    }
}

async fn handshake_event(ws: &mut Socket, expected: &str) -> Result<Value, AppError> {
    loop {
        if let Incoming::Event(event) = read(ws).await? {
            if event["type"] == expected {
                return Ok(event);
            }
            if event["type"] == "error" {
                return Err(AppError::Realtime(Failure::Server));
            }
            if event["type"] != "rate_limits.updated" {
                return Err(protocol_error());
            }
        }
    }
}

pub struct RealtimeProvider {
    settings: RealtimeConfig,
    ws: Option<Socket>,
    turns: Turns,
    retry_config: Option<SttConfig>,
    pcm: Vec<u8>,
    sent: usize,
}

impl RealtimeProvider {
    pub fn new(settings: RealtimeConfig) -> Self {
        Self {
            settings,
            ws: None,
            turns: Turns::default(),
            retry_config: None,
            pcm: Vec::new(),
            sent: 0,
        }
    }

    async fn flush_audio(&mut self, ws: &mut Socket, finish: bool) -> Result<(), AppError> {
        while self.sent < self.pcm.len() {
            let end = (self.sent + FRAME_BYTES).min(self.pcm.len());
            if !finish && end - self.sent < FRAME_BYTES {
                break;
            }
            send(
                ws,
                audio_frame(&self.pcm, self.sent, end, self.settings.wire_rate),
            )
            .await?;
            self.sent = end;
        }
        Ok(())
    }

    async fn finish(&mut self, ws: &mut Socket) -> Result<Option<String>, AppError> {
        if self.pcm.is_empty() {
            return Ok(None);
        }
        self.flush_audio(ws, true).await?;
        self.finish_turns(ws).await
    }

    async fn finish_turns(&mut self, ws: &mut Socket) -> Result<Option<String>, AppError> {
        let manual = self.settings.turn_detection == TurnDetection::Manual;
        if manual {
            self.turns.check_manual_commit()?;
        }
        // Fence already queued frames before deciding what to commit. A manual
        // server must not auto-segment; an old result cannot acknowledge our
        // commit. VAD additionally requires preceding speech events in order.
        ping_barrier(ws, &mut self.turns).await?;
        if manual {
            self.turns.check_manual_commit()?;
        }
        if manual || self.turns.begin_tail_commit() {
            send(
                ws,
                Message::Text(json!({"type":"input_audio_buffer.commit"}).to_string()),
            )
            .await?;
        }
        while !self.turns.ready(manual) {
            if let Incoming::Event(event) = read(ws).await? {
                self.turns.accept(&event)?;
            }
        }
        Ok(self.turns.text())
    }
}

fn audio_frame(pcm: &[u8], start: usize, end: usize, rate: u32) -> Message {
    let samples = &pcm[start..end];
    let audio = if rate == 24000 {
        let previous = start
            .checked_sub(2)
            .map(|i| i16::from_le_bytes([pcm[i], pcm[i + 1]]));
        STANDARD.encode(upsample(samples, previous))
    } else {
        STANDARD.encode(samples)
    };
    Message::Text(json!({"type":"input_audio_buffer.append","audio":audio}).to_string())
}

// Poll reads even while a write is blocked. Keep the upload future alive across
// events: dropping/restarting a partially flushed send could duplicate audio.
async fn replay_frames<S: tokio::io::AsyncRead + tokio::io::AsyncWrite + Unpin>(
    ws: &mut WebSocketStream<S>,
    pcm: &[u8],
    rate: u32,
    turns: &mut Turns,
) -> Result<(), AppError> {
    let (mut writer, mut reader) = ws.split();
    let upload = async {
        for (i, start) in (0..pcm.len()).step_by(FRAME_BYTES).enumerate() {
            // Bound bursts to 400 ms of audio, at most 20x real time on long takes.
            if i != 0 && i % 10 == 0 {
                tokio::time::sleep(Duration::from_millis(20)).await;
            }
            send_with_timeout(
                &mut writer,
                audio_frame(pcm, start, (start + FRAME_BYTES).min(pcm.len()), rate),
                REPLAY_WRITE,
            )
            .await?;
        }
        Ok(())
    };
    tokio::pin!(upload);
    loop {
        tokio::select! {
            result = &mut upload => return result,
            incoming = read(&mut reader) => if let Incoming::Event(event) = incoming? {
                turns.accept(&event)?;
            },
        }
    }
}

// 640 input samples per full frame: phase repeats exactly at each boundary.
// A 1/3-sample delay lets us interpolate across frames without lookahead.
fn upsample(pcm: &[u8], previous: Option<i16>) -> Vec<u8> {
    let mut out = Vec::with_capacity(pcm.len() * 3 / 2 + 1);
    let mut last = previous;
    for (i, pair) in pcm.as_chunks::<2>().0.iter().enumerate() {
        let current = i16::from_le_bytes(*pair);
        let prior = last.unwrap_or(current) as i32;
        let value = if i.is_multiple_of(2) {
            (prior + 2 * current as i32) / 3
        } else {
            (2 * prior + current as i32) / 3
        };
        out.extend_from_slice(&(value as i16).to_le_bytes());
        if !i.is_multiple_of(2) {
            out.extend_from_slice(pair);
        }
        last = Some(current);
    }
    out
}

#[async_trait]
impl SttProvider for RealtimeProvider {
    async fn connect(&mut self, config: &SttConfig) -> Result<(), AppError> {
        self.ws = None;
        self.turns = Turns::default();
        self.sent = 0;
        self.pcm.clear();
        self.retry_config = None;
        let ws = self.settings.open(config).await?;
        let mut retry = config.clone();
        retry.api_key = String::new();
        self.retry_config = Some(retry);
        self.ws = Some(ws);
        Ok(())
    }

    async fn send_audio(&mut self, chunk: &[u8]) -> Result<(), AppError> {
        let mut ws = self.ws.take().ok_or_else(transport_error)?;
        if !chunk.len().is_multiple_of(2) || chunk.len() > MAX_RETRY_AUDIO_BYTES - self.pcm.len() {
            self.retry_config = None;
            return Err(AppError::Config("Invalid or oversized Realtime PCM".into()));
        }
        self.pcm.extend_from_slice(chunk);
        self.flush_audio(&mut ws, false).await?;
        self.ws = Some(ws);
        Ok(())
    }

    async fn replay_audio(&mut self, pcm: &[u8]) -> Result<Option<String>, AppError> {
        // Replay owns a fresh connection. The caller already owns the original PCM.
        let mut ws = self.ws.take().ok_or_else(transport_error)?;
        if pcm.is_empty()
            || !pcm.len().is_multiple_of(2)
            || pcm.len() > MAX_RETRY_AUDIO_BYTES
            || !self.pcm.is_empty()
        {
            return Err(AppError::Realtime(Failure::Settings));
        }
        self.retry_config = None;
        let budget = replay_budget(pcm.len(), self.settings.wire_rate);
        let finish = finish_budget(pcm.len());
        timeout(budget, async {
            replay_frames(&mut ws, pcm, self.settings.wire_rate, &mut self.turns).await?;
            timeout(finish, self.finish_turns(&mut ws))
                .await
                .map_err(|_| AppError::Timeout(finish))?
        })
        .await
        .map_err(|_| AppError::Timeout(budget))?
    }

    async fn recv_transcript(&mut self) -> Result<Option<TranscriptEvent>, AppError> {
        let ws = self.ws.as_mut().ok_or_else(transport_error)?;
        // The recording loop can cancel this future on every audio chunk.
        // Keep the socket in self and apply each received event synchronously.
        let result = match read(ws).await {
            Ok(Incoming::Event(event)) => self.turns.accept(&event),
            Ok(Incoming::Pong(_)) => Ok(()),
            Err(error) => Err(error),
        };
        if result.is_err() {
            self.ws = None;
        }
        result.map(|_| None)
    }

    async fn disconnect(&mut self) -> Result<Option<String>, AppError> {
        let mut ws = self.ws.take().ok_or_else(transport_error)?;
        let finish = finish_budget(self.pcm.len());
        let text = timeout(finish, self.finish(&mut ws))
            .await
            .map_err(|_| AppError::Timeout(finish))??;
        self.retry_config = None;
        self.pcm.clear();
        Ok(text)
    }

    fn abort_transport(&mut self) {
        self.ws = None;
    }

    fn retain_unsent_audio(&mut self, chunk: &[u8]) {
        if self.retry_config.is_none() {
            return;
        }
        if !chunk.len().is_multiple_of(2) || chunk.len() > MAX_RETRY_AUDIO_BYTES - self.pcm.len() {
            self.retry_config = None;
            self.pcm.clear();
        } else {
            self.pcm.extend_from_slice(chunk);
        }
    }

    fn take_retry_audio(&mut self) -> Option<RetryAudio> {
        if self.ws.is_some() {
            return None;
        }
        RetryAudio::from_provider(
            ProviderConfig::Realtime(self.settings.clone()),
            self.retry_config.take()?,
            std::mem::take(&mut self.pcm),
        )
    }

    fn name(&self) -> &str {
        "Custom OpenAI Realtime"
    }
}
