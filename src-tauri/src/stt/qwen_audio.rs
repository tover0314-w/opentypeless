//! Qwen Audio 4 uses DashScope inference tasks (streaming) or a multimodal
//! generation request (recorded audio), distinct from Qwen3 Realtime sessions.
use std::time::Duration;

use async_trait::async_trait;
use base64::{engine::general_purpose::STANDARD, Engine as _};
use futures_util::{SinkExt, StreamExt};
use serde_json::{json, Value};
use tokio::time::timeout;
use tokio_tungstenite::{
    connect_async,
    tungstenite::{client::IntoClientRequest, Error as WsError, Message},
};

use super::{whisper_compat::WhisperCompatProvider, SttConfig, SttProvider, TranscriptEvent};
use crate::error::AppError;

pub const STREAMING: &str = "qwen-audio-4-asr-streaming";
pub const RECORDED: &str = "qwen-audio-4-asr";
pub const UPLOAD_TIMEOUT: Duration = Duration::from_secs(60);
// The whole JSON request (including base64 WAV) must fit in 10 MB.
// Leave room for the last capture chunk beyond the UI stop time.
pub const MAX_SECONDS: u32 = 230;
pub const MAX_REQUEST_BYTES: usize = 10_000_000;
// Reserve 10 KB for the WAV header and JSON envelope before encoding.
const MAX_PCM_BYTES: usize = MAX_REQUEST_BYTES / 4 * 3 - 10_000;
const TASK_TIMEOUT: Duration = Duration::from_secs(8);

pub fn endpoint(
    model: &str,
    region: Option<&str>,
    workspace: Option<&str>,
) -> Result<String, AppError> {
    let region = match region {
        Some("china-mainland") => "cn-beijing",
        Some("international") => "ap-southeast-1",
        _ => {
            return Err(AppError::Config(
                "Select a Qwen Audio service region".into(),
            ))
        }
    };
    // Only a single DNS label may precede the fixed regional domain.
    let id = workspace.unwrap_or_default().trim();
    if id.is_empty()
        || id.len() > 63
        || id.to_ascii_lowercase().starts_with("sk-")
        || id.starts_with('-')
        || id.ends_with('-')
        || !id.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'-')
    {
        return Err(AppError::Config(
            "Enter the Model Studio workspace ID (first part of API Host)".into(),
        ));
    }
    let host = format!("{id}.{region}.maas.aliyuncs.com");
    match model {
        STREAMING => Ok(format!("wss://{host}/api-ws/v1/inference")),
        RECORDED => Ok(format!(
            "https://{host}/api/v1/services/aigc/multimodal-generation/generation"
        )),
        _ => Err(AppError::Config("Unknown Qwen Audio model".into())),
    }
}

fn validate(config: &SttConfig, model: &str) -> Result<String, AppError> {
    if config.api_key.trim().is_empty() {
        return Err(AppError::Auth("Qwen Audio API key is empty".into()));
    }
    if config.sample_rate != 16_000 {
        return Err(AppError::Config("Qwen Audio expects 16 kHz PCM".into()));
    }
    endpoint(
        model,
        config.provider_region.as_deref(),
        config.resource_id.as_deref(),
    )
}

fn parameters(language: Option<&str>, streaming: bool) -> Value {
    let mut params = if streaming {
        json!({"format": "pcm", "sample_rate": 16000, "heartbeat": true})
    } else {
        json!({"format": "wav", "sample_rate": "16000"})
    };
    // Audio 4 auto-detects when no hint is supplied. Of the app languages,
    // Ukrainian is unlisted and Turkish is supported only for recorded input.
    match language {
        Some("multi" | "" | "uk") | None => {}
        Some("tr") if streaming => {}
        Some(code) => params["language_hints"] = json!([code]),
    }
    params
}

fn http_error(status: u16) -> AppError {
    match status {
        401 | 403 => AppError::Auth(
            "Check your Qwen Audio workspace, region, API key and model access".into(),
        ),
        _ => AppError::Api {
            status,
            body: String::new(),
        },
    }
}

pub struct Recorded {
    client: reqwest::Client,
    request: Option<(String, SttConfig)>,
    pcm: Vec<u8>,
}

impl Recorded {
    pub fn new(client: reqwest::Client) -> Self {
        Self {
            client,
            request: None,
            pcm: Vec::new(),
        }
    }
}

#[async_trait]
impl SttProvider for Recorded {
    async fn connect(&mut self, config: &SttConfig) -> Result<(), AppError> {
        self.pcm.clear();
        self.request = None;
        self.request = Some((validate(config, RECORDED)?, config.clone()));
        Ok(())
    }

    async fn send_audio(&mut self, chunk: &[u8]) -> Result<(), AppError> {
        if self.pcm.len() + chunk.len() > MAX_PCM_BYTES {
            return Err(AppError::Config(
                "Qwen Audio recording exceeds the 10 MB request limit".into(),
            ));
        }
        self.pcm.extend_from_slice(chunk);
        Ok(())
    }

    async fn recv_transcript(&mut self) -> Result<Option<TranscriptEvent>, AppError> {
        std::future::pending().await
    }

    async fn disconnect(&mut self) -> Result<Option<String>, AppError> {
        let Some((url, config)) = self.request.take() else {
            return Ok(None);
        };
        if self.pcm.is_empty() {
            return Ok(None);
        }
        let wav = WhisperCompatProvider::build_wav(&self.pcm, config.sample_rate);
        self.pcm.clear();
        let data = format!("data:audio/wav;base64,{}", STANDARD.encode(wav));
        let response = self
            .client
            .post(url)
            .bearer_auth(config.api_key.trim())
            .timeout(UPLOAD_TIMEOUT)
            .json(&json!({
                "model": RECORDED,
                "input": {
                    "messages": [{
                        "role": "user",
                        "content": [{"type": "input_audio", "input_audio": {"data": data}}]
                    }]
                },
                "parameters": parameters(config.language.as_deref(), false)
            }))
            .send()
            .await?;
        if !response.status().is_success() {
            return Err(http_error(response.status().as_u16()));
        }
        let result =
            crate::cloud_request::read_json_response_with_limit(response, 8 * 1024 * 1024).await?;
        if !result["error"].is_null() {
            return Err(AppError::Config("Qwen Audio transcription failed".into()));
        }
        let text = result["text"]
            .as_str()
            .ok_or_else(|| AppError::Config("Invalid Qwen Audio transcription response".into()))?
            .trim();
        Ok((!text.is_empty()).then(|| text.to_owned()))
    }

    fn name(&self) -> &str {
        RECORDED
    }
}

type Socket =
    tokio_tungstenite::WebSocketStream<tokio_tungstenite::MaybeTlsStream<tokio::net::TcpStream>>;

fn socket_error(error: WsError) -> AppError {
    match error {
        WsError::Http(response) => http_error(response.status().as_u16()),
        _ => AppError::Network("Qwen Audio WebSocket failed".into()),
    }
}

struct Task {
    socket: Socket,
    id: String,
    last_final: u64,
}

enum Event {
    Started,
    Transcript(TranscriptEvent),
    Finished,
}

impl Task {
    async fn action(&mut self, action: &str, payload: Value) -> Result<(), AppError> {
        let message = json!({
            "header": {"action": action, "task_id": self.id, "streaming": "duplex"},
            "payload": payload,
        });
        self.socket
            .send(Message::Text(message.to_string()))
            .await
            .map_err(socket_error)
    }

    async fn start(url: &str, config: &SttConfig) -> Result<Self, AppError> {
        let mut request = url.into_client_request().map_err(socket_error)?;
        request.headers_mut().insert(
            "Authorization",
            format!("Bearer {}", config.api_key.trim())
                .parse()
                .map_err(|_| AppError::Auth("Invalid Qwen Audio key".into()))?,
        );
        let (socket, _) = connect_async(request).await.map_err(socket_error)?;
        let mut task = Self {
            socket,
            id: uuid::Uuid::new_v4().to_string(),
            last_final: 0,
        };
        task.action(
            "run-task",
            json!({
                "task_group": "audio",
                "task": "asr",
                "function": "recognition",
                "model": STREAMING,
                "parameters": parameters(config.language.as_deref(), true),
                "input": {}
            }),
        )
        .await?;
        match task.next().await? {
            Event::Started => Ok(task),
            _ => Err(AppError::Network("Qwen Audio task did not start".into())),
        }
    }

    async fn next(&mut self) -> Result<Event, AppError> {
        let invalid = || AppError::Network("Invalid Qwen Audio task event".into());
        while let Some(message) = self.socket.next().await {
            let text = match message.map_err(socket_error)? {
                Message::Text(s) => s,
                Message::Close(_) => break,
                _ => continue,
            };
            let v: Value = serde_json::from_str(&text).map_err(|_| invalid())?;
            let header = &v["header"];
            if header["task_id"] != self.id {
                return Err(invalid());
            }
            match header["event"].as_str() {
                Some("task-started") => return Ok(Event::Started),
                Some("task-finished") => return Ok(Event::Finished),
                Some("task-failed") => {
                    return Err(AppError::Config(
                        "Qwen Audio task failed. Check model access and quota.".into(),
                    ))
                }
                Some("result-generated") => {
                    let sentence = &v["payload"]["output"]["sentence"];
                    if sentence["heartbeat"] == true {
                        continue;
                    }
                    let id = sentence["sentence_id"].as_u64().ok_or_else(invalid)?;
                    let text = sentence["text"].as_str().ok_or_else(invalid)?;
                    if id <= self.last_final || text.trim().is_empty() {
                        continue;
                    }
                    let text = text.to_owned();
                    return Ok(Event::Transcript(
                        if sentence["sentence_end"].as_bool().ok_or_else(invalid)? {
                            self.last_final = id;
                            TranscriptEvent::Final {
                                text,
                                confidence: 1.0,
                            }
                        } else {
                            TranscriptEvent::Partial { text }
                        },
                    ));
                }
                _ => return Err(invalid()),
            }
        }
        Err(AppError::Network(
            "Qwen Audio connection closed before task completion".into(),
        ))
    }

    async fn finish(mut self) -> Result<Option<String>, AppError> {
        self.action("finish-task", json!({"input":{}})).await?;
        let mut tail = Vec::new();
        loop {
            match self.next().await? {
                Event::Finished => {
                    let _ = self.socket.close(None).await;
                    return Ok((!tail.is_empty()).then(|| tail.join(" ")));
                }
                Event::Transcript(TranscriptEvent::Final { text, .. }) => tail.push(text),
                _ => {}
            }
        }
    }
}

#[derive(Default)]
pub struct Streaming(Option<Task>);

impl Streaming {
    fn task(&mut self) -> Result<&mut Task, AppError> {
        self.0
            .as_mut()
            .ok_or_else(|| AppError::Network("Qwen Audio is not connected".into()))
    }
}

#[async_trait]
impl SttProvider for Streaming {
    async fn connect(&mut self, config: &SttConfig) -> Result<(), AppError> {
        let url = validate(config, STREAMING)?;
        self.0 = Some(
            timeout(TASK_TIMEOUT, Task::start(&url, config))
                .await
                .map_err(|_| AppError::Timeout(TASK_TIMEOUT))??,
        );
        Ok(())
    }

    async fn send_audio(&mut self, chunk: &[u8]) -> Result<(), AppError> {
        self.task()?
            .socket
            .send(Message::Binary(chunk.to_vec()))
            .await
            .map_err(socket_error)
    }

    async fn recv_transcript(&mut self) -> Result<Option<TranscriptEvent>, AppError> {
        match self.task()?.next().await? {
            Event::Transcript(event) => Ok(Some(event)),
            _ => Err(AppError::Network("Unexpected Qwen Audio task state".into())),
        }
    }

    async fn disconnect(&mut self) -> Result<Option<String>, AppError> {
        let Some(task) = self.0.take() else {
            return Ok(None);
        };
        timeout(TASK_TIMEOUT, task.finish())
            .await
            .map_err(|_| AppError::Timeout(TASK_TIMEOUT))?
    }

    fn name(&self) -> &str {
        STREAMING
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    fn config() -> SttConfig {
        SttConfig {
            api_key: "synthetic".into(),
            language: Some("zh".into()),
            provider_region: Some("china-mainland".into()),
            resource_id: Some("llm-example".into()),
            ..Default::default()
        }
    }

    #[test]
    fn regional_endpoints_reject_missing_or_untrusted_hosts() {
        assert_eq!(
            validate(&config(), STREAMING).unwrap(),
            "wss://llm-example.cn-beijing.maas.aliyuncs.com/api-ws/v1/inference"
        );
        assert_eq!(endpoint(RECORDED, Some("international"), Some("llm-example")).unwrap(),
            "https://llm-example.ap-southeast-1.maas.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation");
        for id in ["", "host.test", "x/path", "x@host", "x?query", "x#fragment"] {
            assert!(endpoint(STREAMING, Some("china-mainland"), Some(id)).is_err());
        }
        assert!(endpoint(RECORDED, None, Some("llm-example")).is_err());
        assert!(validate(&SttConfig::default(), RECORDED).is_err());
    }

    #[tokio::test]
    async fn recorded_upload_sends_a_wav_and_reads_top_level_text() {
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let server = std::thread::spawn(move || {
            let (mut socket, _) = listener.accept().unwrap();
            let request = crate::http_redirect_tests::read_request(&mut socket);
            let body = r#"{"text":" hello "}"#;
            write!(
                socket,
                "HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n{body}",
                body.len()
            )
            .unwrap();
            request
        });
        let mut provider = Recorded::new(reqwest::Client::builder().no_proxy().build().unwrap());
        provider.connect(&config()).await.unwrap();
        provider.request.as_mut().unwrap().0 = format!("http://{address}");
        provider.send_audio(&[1, 0, 2, 0]).await.unwrap();
        assert_eq!(
            provider.disconnect().await.unwrap().as_deref(),
            Some("hello")
        );
        let request = server.join().unwrap();
        let (headers, body) = request.split_once("\r\n\r\n").unwrap();
        assert!(headers
            .to_lowercase()
            .contains("authorization: bearer synthetic"));
        let body: Value = serde_json::from_str(body).unwrap();
        assert_eq!(body["model"], "qwen-audio-4-asr");
        assert_eq!(body["parameters"]["language_hints"], json!(["zh"]));
        let data = body["input"]["messages"][0]["content"][0]["input_audio"]["data"]
            .as_str()
            .unwrap();
        let wav = STANDARD
            .decode(data.strip_prefix("data:audio/wav;base64,").unwrap())
            .unwrap();
        assert_eq!(&wav[..4], b"RIFF");
        assert_eq!(&wav[44..], &[1, 0, 2, 0]);
        provider.connect(&config()).await.unwrap();
        provider.send_audio(&vec![0; MAX_PCM_BYTES]).await.unwrap();
        assert!(provider.send_audio(&[1, 0]).await.is_err());
    }

    #[tokio::test]
    async fn task_rejection_fails_setup_without_echoing_server_details() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!("ws://{}", listener.local_addr().unwrap());
        let server = tokio::spawn(async move {
            let (stream, _) = listener.accept().await.unwrap();
            let mut ws = tokio_tungstenite::accept_async(stream).await.unwrap();
            let msg = ws.next().await.unwrap().unwrap();
            let start: Value = serde_json::from_str(msg.to_text().unwrap()).unwrap();
            let rejection = json!({"header": {
                "task_id": start["header"]["task_id"],
                "event": "task-failed",
                "error_message": "private server details"
            }});
            ws.send(Message::Text(rejection.to_string())).await.unwrap();
        });
        let result = Task::start(&url, &config()).await;
        assert!(matches!(result, Err(AppError::Config(message)) if !message.contains("private")));
        server.await.unwrap();
    }

    #[tokio::test]
    async fn streaming_delivers_each_sentence_once_including_the_tail() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!("ws://{}", listener.local_addr().unwrap());
        let server = tokio::spawn(async move {
            let (stream, _) = listener.accept().await.unwrap();
            let mut ws = tokio_tungstenite::accept_async(stream).await.unwrap();
            let read =
                |msg: Message| serde_json::from_str::<Value>(msg.to_text().unwrap()).unwrap();
            let start = read(ws.next().await.unwrap().unwrap());
            assert_eq!(start["header"]["action"], "run-task");
            assert_eq!(start["payload"]["model"], "qwen-audio-4-asr-streaming");
            assert_eq!(start["payload"]["parameters"]["format"], "pcm");
            let id = &start["header"]["task_id"];
            let event = |name: &str, sentence: Value| {
                Message::Text(
                    json!({
                        "header":{"event":name,"task_id":id},
                        "payload":{"output":{"sentence":sentence}}
                    })
                    .to_string(),
                )
            };
            ws.send(event("task-started", Value::Null)).await.unwrap();
            assert_eq!(
                ws.next().await.unwrap().unwrap(),
                Message::Binary(vec![1, 0])
            );
            let result = |n: u64, text: &str, done: bool| {
                event(
                    "result-generated",
                    json!({"sentence_id":n,"text":text,"sentence_end":done}),
                )
            };
            ws.send(event("result-generated", json!({"heartbeat":true})))
                .await
                .unwrap();
            ws.send(result(1, "hel", false)).await.unwrap();
            ws.send(result(1, "hello", true)).await.unwrap();
            let finish = read(ws.next().await.unwrap().unwrap());
            assert_eq!(finish["header"]["action"], "finish-task");
            assert_eq!(&finish["header"]["task_id"], id);
            ws.send(result(1, "hello", true)).await.unwrap();
            ws.send(result(2, "world", true)).await.unwrap();
            ws.send(event("task-finished", Value::Null)).await.unwrap();
        });
        let mut provider = Streaming(Some(Task::start(&url, &config()).await.unwrap()));
        provider.send_audio(&[1, 0]).await.unwrap();
        assert!(
            matches!(provider.recv_transcript().await.unwrap(), Some(TranscriptEvent::Partial{text}) if text=="hel")
        );
        assert!(
            matches!(provider.recv_transcript().await.unwrap(), Some(TranscriptEvent::Final{text,..}) if text=="hello")
        );
        assert_eq!(
            provider.disconnect().await.unwrap().as_deref(),
            Some("world")
        );
        server.await.unwrap();
    }
}
