//! Transcription-only WebSocket sessions. The caller supplies the complete
//! endpoint (including any routing query); credentials only go in a header.
#[cfg(test)]
mod tests;
mod turns;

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
const WRITE: Duration = Duration::from_secs(3);
const FINISH: Duration = Duration::from_secs(15);
const FRAME_BYTES: usize = 16000 * 2 * 40 / 1000;

#[derive(Clone, Copy, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TurnDetection {
    /// One explicit commit at stop. No assumption about control-frame ordering.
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
    AppError::Network("Realtime transcription protocol error".into())
}

fn transport_error() -> AppError {
    AppError::Network("Realtime connection failed or closed prematurely".into())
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
        let invalid = || AppError::Config("Invalid Realtime WebSocket endpoint".into());
        let url = url::Url::parse(&self.endpoint).map_err(|_| invalid())?;
        if self.endpoint.trim() != self.endpoint || self.endpoint.chars().any(char::is_control) {
            return Err(invalid());
        }
        let local = match url.host().ok_or_else(invalid)? {
            url::Host::Ipv4(ip) => ip.is_loopback(),
            url::Host::Ipv6(ip) => ip.is_loopback(),
            url::Host::Domain(name) => name == "localhost",
        };
        if !(url.scheme() == "wss"
            || (url.scheme() == "ws" && (local || self.allow_insecure_remote)))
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
            return Err(AppError::Config(
                "Invalid Realtime model, PCM rate or VAD duration".into(),
            ));
        }
        let mut req = url
            .as_str()
            .into_client_request()
            .map_err(|_| AppError::Config("Invalid Realtime endpoint".into()))?;
        if self.authentication == Authentication::Bearer {
            let key = config.api_key.trim();
            if key.is_empty() {
                return Err(AppError::Auth("Missing Realtime API key".into()));
            }
            let mut header = http::HeaderValue::from_str(&format!("Bearer {key}"))
                .map_err(|_| AppError::Auth("Invalid Realtime API key".into()))?;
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

    async fn open(&self, config: &SttConfig) -> Result<Socket, AppError> {
        let limits = WebSocketConfig {
            max_frame_size: Some(1024 * 1024),
            max_message_size: Some(1024 * 1024),
            ..Default::default()
        };
        // tokio-tungstenite performs one handshake and does not follow redirects.
        let (mut ws, _) = connect_async_with_config(self.request(config)?, Some(limits), true)
            .await
            .map_err(|e| match e {
                tokio_tungstenite::tungstenite::Error::Http(r)
                    if matches!(r.status().as_u16(), 401 | 403) =>
                {
                    AppError::Auth("Realtime authentication failed".into())
                }
                _ => transport_error(),
            })?;
        handshake_event(&mut ws, "session.created").await?;
        send(&mut ws, Message::Text(self.update(config).to_string())).await?;
        let ack = handshake_event(&mut ws, "session.updated").await?;
        let input = &ack["session"]["audio"]["input"];
        let vad = &input["turn_detection"];
        if ack["session"]["type"] != "transcription"
            || input["format"]["rate"] != self.wire_rate
            || input["format"]["type"] != "audio/pcm"
            || match self.turn_detection {
                TurnDetection::Manual => input.get("turn_detection") != Some(&Value::Null),
                TurnDetection::ServerVadOrderedPong { .. } => vad["type"] != "server_vad",
            }
        {
            return Err(protocol_error());
        }
        Ok(ws)
    }
}

async fn send(ws: &mut Socket, message: Message) -> Result<(), AppError> {
    timeout(WRITE, ws.send(message))
        .await
        .map_err(|_| AppError::Timeout(WRITE))?
        .map_err(|_| transport_error())
}

enum Incoming {
    Event(Value),
    Pong(Vec<u8>),
}

async fn read(ws: &mut Socket) -> Result<Incoming, AppError> {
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
            _ => return Err(transport_error()),
        }
    }
}

async fn handshake_event(ws: &mut Socket, expected: &str) -> Result<Value, AppError> {
    loop {
        if let Incoming::Event(event) = read(ws).await? {
            if event["type"] == expected {
                return Ok(event);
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
            let pcm = &self.pcm[self.sent..end];
            let audio = if self.settings.wire_rate == 24000 {
                STANDARD.encode(upsample(
                    pcm,
                    self.sent
                        .checked_sub(2)
                        .map(|i| i16::from_le_bytes([self.pcm[i], self.pcm[i + 1]])),
                ))
            } else {
                STANDARD.encode(pcm)
            };
            send(
                ws,
                Message::Text(
                    json!({"type":"input_audio_buffer.append","audio":audio}).to_string(),
                ),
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
        let manual = self.settings.turn_detection == TurnDetection::Manual;
        if !manual {
            let nonce = uuid::Uuid::new_v4().as_bytes().to_vec();
            send(ws, Message::Ping(nonce.clone())).await?;
            loop {
                match read(ws).await? {
                    Incoming::Pong(bytes) if bytes == nonce => break,
                    Incoming::Pong(_) => {}
                    Incoming::Event(event) => self.turns.accept(&event)?,
                }
            }
        }
        if manual || self.turns.active() {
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
        let ws = timeout(CONNECT, self.settings.open(config))
            .await
            .map_err(|_| AppError::Timeout(CONNECT))??;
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
        let text = timeout(FINISH, self.finish(&mut ws))
            .await
            .map_err(|_| AppError::Timeout(FINISH))??;
        self.retry_config = None;
        self.pcm.clear();
        Ok(text)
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
