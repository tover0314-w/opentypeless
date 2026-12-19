use super::*;
use crate::stt::{config::CUSTOM_REALTIME_PROVIDER, create_configured_provider};
use tokio::net::{TcpListener, TcpStream};
use tokio_tungstenite::tungstenite::handshake::server::{Request, Response};

type Peer = WebSocketStream<TcpStream>;
const VAD: TurnDetection = TurnDetection::ServerVadOrderedPong { silence_ms: 640 };

fn settings(endpoint: String, turn_detection: TurnDetection) -> RealtimeConfig {
    RealtimeConfig {
        endpoint,
        model: "mock-model".into(),
        authentication: Authentication::None,
        wire_rate: 16000,
        turn_detection,
        allow_insecure_remote: false,
    }
}

async fn fixture(mode: TurnDetection) -> (TcpListener, RealtimeConfig) {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!(
        "ws://{}/v1/realtime?intent=transcription",
        listener.local_addr().unwrap()
    );
    (listener, settings(url, mode))
}

async fn emit(ws: &mut Peer, value: Value) {
    ws.send(Message::Text(value.to_string())).await.unwrap();
}

async fn next(ws: &mut Peer) -> Value {
    let Message::Text(text) = ws.next().await.unwrap().unwrap() else {
        panic!("expected text")
    };
    serde_json::from_str(&text).unwrap()
}

async fn accept(listener: TcpListener, auth: bool) -> Peer {
    accept_one(&listener, auth).await
}

async fn accept_one(listener: &TcpListener, auth: bool) -> Peer {
    let (tcp, _) = listener.accept().await.unwrap();
    // Tungstenite fixes the callback error type to an unboxed HTTP response.
    #[allow(clippy::result_large_err)]
    let mut ws = tokio_tungstenite::accept_hdr_async(tcp, move |r: &Request, res: Response| {
        assert_eq!(r.uri().to_string(), "/v1/realtime?intent=transcription");
        let header = r.headers().get(http::header::AUTHORIZATION);
        if auth {
            assert!(header.is_some_and(|h| h == "Bearer synthetic"));
        } else {
            assert!(header.is_none());
        }
        Ok(res)
    })
    .await
    .unwrap();
    emit(&mut ws, json!({"type":"session.created"})).await;
    let update = next(&mut ws).await;
    assert_eq!(update["type"], "session.update");
    let session = &update["session"];
    assert_eq!(session["type"], "transcription");
    assert_eq!(
        session["audio"]["input"]["transcription"]["model"],
        "mock-model"
    );
    let input = &session["audio"]["input"];
    if auth {
        assert_eq!(input["format"]["rate"], 24000);
        assert_eq!(input["transcription"]["language"], "en");
        assert_eq!(input["turn_detection"], Value::Null);
    } else {
        assert_eq!(input["format"]["rate"], 16000);
        assert!(input["transcription"].get("language").is_none());
        if !input["turn_detection"].is_null() {
            assert_eq!(input["turn_detection"]["silence_duration_ms"], 640);
        }
    }
    emit(&mut ws, json!({"type":"session.updated","session":session})).await;
    ws
}

async fn audio(ws: &mut Peer) -> Vec<u8> {
    let event = next(ws).await;
    assert_eq!(event["type"], "input_audio_buffer.append");
    STANDARD.decode(event["audio"].as_str().unwrap()).unwrap()
}

async fn barrier(ws: &mut Peer) {
    assert!(matches!(
        ws.next().await.unwrap().unwrap(),
        Message::Ping(_)
    ));
    ws.flush().await.unwrap();
}

fn committed(id: &str) -> Value {
    json!({"type":"input_audio_buffer.committed","item_id":id})
}

fn completed(id: &str, text: &str) -> Value {
    json!({"type":"conversation.item.input_audio_transcription.completed","item_id":id,"transcript":text})
}

#[test]
fn invalid_or_unsafe_settings_fail_before_connecting() {
    for endpoint in [
        "https://example.org",
        "ws://example.org",
        "wss://user@example.org",
        "wss://example.org/#fragment",
        "wss://example.org/?api_key=invalid",
    ] {
        assert!(settings(endpoint.into(), VAD)
            .request(&SttConfig::default())
            .is_err());
    }
    let mut cfg = settings("wss://example.org/endpoint".into(), VAD);
    cfg.authentication = Authentication::Bearer;
    assert!(cfg.request(&SttConfig::default()).is_err());
    cfg.authentication = Authentication::None;
    cfg.wire_rate = 44100;
    assert!(cfg.request(&SttConfig::default()).is_err());
    assert!(create_configured_provider(CUSTOM_REALTIME_PROVIDER, None, None).is_err());
}

#[tokio::test]
async fn manual_sends_fixed_frames_and_tail_before_one_commit() {
    let (listener, mut cfg) = fixture(TurnDetection::Manual).await;
    cfg.authentication = Authentication::Bearer;
    cfg.wire_rate = 24000;
    let peer = tokio::spawn(async move {
        let mut ws = accept(listener, true).await;
        let frame = audio(&mut ws).await;
        assert_eq!(frame.len(), 1920);
        assert_eq!(audio(&mut ws).await, [0, 0, 1, 0, 3, 0]);
        assert_eq!(next(&mut ws).await["type"], "input_audio_buffer.commit");
        emit(&mut ws, committed("item")).await;
        emit(&mut ws, completed("item", "  final  ")).await;
    });
    let mut provider = create_configured_provider(
        CUSTOM_REALTIME_PROVIDER,
        Some(ProviderConfig::Realtime(cfg)),
        None,
    )
    .unwrap();
    provider
        .connect(&SttConfig {
            api_key: "synthetic".into(),
            language: Some("en".into()),
            ..Default::default()
        })
        .await
        .unwrap();
    provider.send_audio(&[0; 2]).await.unwrap();
    provider.send_audio(&[0; FRAME_BYTES - 2]).await.unwrap();
    provider.send_audio(&[0, 0, 3, 0]).await.unwrap();
    assert_eq!(
        provider.disconnect().await.unwrap().as_deref(),
        Some("final")
    );
    assert!(provider.take_retry_audio().is_none());
    peer.await.unwrap();
}

#[tokio::test]
async fn vad_joins_commit_order_once_and_waits_for_the_active_tail() {
    let (listener, cfg) = fixture(VAD).await;
    let peer = tokio::spawn(async move {
        let mut ws = accept(listener, false).await;
        assert_eq!(audio(&mut ws).await, [1; FRAME_BYTES]);
        emit(&mut ws,json!({"type":"conversation.item.input_audio_transcription.delta","item_id":"a","delta":"discard"})).await;
        for e in [
            committed("a"),
            committed("b"),
            committed("b"),
            completed("b", "world"),
            completed("b", "duplicate"),
            committed("c"),
            completed("c", "  "),
            json!({"type":"input_audio_buffer.speech_started","item_id":"d"}),
        ] {
            emit(&mut ws, e).await;
        }
        assert_eq!(audio(&mut ws).await, [2; 6]);
        barrier(&mut ws).await;
        assert_eq!(next(&mut ws).await["type"], "input_audio_buffer.commit");
        for e in [
            committed("d"),
            completed("d", "tail"),
            completed("a", "你好"),
        ] {
            emit(&mut ws, e).await;
        }
    });
    let mut p = RealtimeProvider::new(cfg);
    p.connect(&SttConfig {
        api_key: "unused".into(),
        ..Default::default()
    })
    .await
    .unwrap();
    p.send_audio(&[1; FRAME_BYTES]).await.unwrap();
    for _ in 0..9 {
        assert!(p.recv_transcript().await.unwrap().is_none());
    }
    p.send_audio(&[2; 6]).await.unwrap();
    assert_eq!(p.disconnect().await.unwrap().unwrap(), "你好 world tail");
    peer.await.unwrap();
}

#[tokio::test]
async fn silence_and_stopped_speech_do_not_trigger_a_blind_commit_or_clear() {
    for speech in [false, true] {
        let (listener, cfg) = fixture(VAD).await;
        let peer = tokio::spawn(async move {
            let mut ws = accept(listener, false).await;
            audio(&mut ws).await;
            if speech {
                for kind in ["speech_started", "speech_stopped"] {
                    emit(
                        &mut ws,
                        json!({"type":format!("input_audio_buffer.{kind}"),"item_id":"a"}),
                    )
                    .await;
                }
            }
            barrier(&mut ws).await;
            if speech {
                emit(&mut ws, committed("a")).await;
                emit(&mut ws, completed("a", "auto")).await;
            }
            assert!(!matches!(ws.next().await, Some(Ok(Message::Text(_)))));
        });
        let mut p = RealtimeProvider::new(cfg);
        p.connect(&SttConfig::default()).await.unwrap();
        p.send_audio(&[0; 8]).await.unwrap();
        assert_eq!(
            p.disconnect().await.unwrap().as_deref(),
            speech.then_some("auto")
        );
        peer.await.unwrap();
    }
}

#[tokio::test]
async fn failure_is_redacted_and_explicit_retry_replays_original_audio() {
    let (listener, cfg) = fixture(TurnDetection::Manual).await;
    let peer = tokio::spawn(async move {
        let mut ws = accept_one(&listener, false).await;
        assert_eq!(audio(&mut ws).await, [7; FRAME_BYTES]);
        assert_eq!(audio(&mut ws).await, [7; 8]);
        assert_eq!(next(&mut ws).await["type"], "input_audio_buffer.commit");
        emit(
            &mut ws,
            json!({"type":"error","error":{"message":"sensitive echo"}}),
        )
        .await;
        drop(ws);
        let mut replay = accept_one(&listener, false).await;
        assert_eq!(audio(&mut replay).await, [7; FRAME_BYTES]);
        assert_eq!(audio(&mut replay).await, [7; 8]);
        assert_eq!(next(&mut replay).await["type"], "input_audio_buffer.commit");
        emit(&mut replay, committed("retry")).await;
        emit(&mut replay, completed("retry", "recovered")).await;
    });
    let mut p = RealtimeProvider::new(cfg.clone());
    p.connect(&SttConfig {
        api_key: "unused".into(),
        ..Default::default()
    })
    .await
    .unwrap();
    p.send_audio(&[7; FRAME_BYTES + 8]).await.unwrap();
    let error = p.disconnect().await.unwrap_err();
    assert!(!format!("{error:?}").contains("sensitive echo"));
    let retained = p.take_retry_audio().unwrap();
    assert!(retained.config.api_key.is_empty());
    assert_eq!(retained.pcm, [7; FRAME_BYTES + 8]);
    assert_eq!(retained.provider.name(), CUSTOM_REALTIME_PROVIDER);
    let ProviderConfig::Realtime(original) = &retained.provider else {
        panic!()
    };
    assert_eq!(original.endpoint, cfg.endpoint);
    let mut replay = retained.provider.build(None);
    replay.connect(&retained.config).await.unwrap();
    replay.send_audio(&retained.pcm).await.unwrap();
    assert_eq!(
        replay.disconnect().await.unwrap().as_deref(),
        Some("recovered")
    );
    assert!(p.take_retry_audio().is_none());
    peer.await.unwrap();
}

#[tokio::test]
async fn cancelled_receive_preserves_socket_but_dropped_finish_cannot_leak_into_next_take() {
    let (listener, cfg) = fixture(TurnDetection::Manual).await;
    let peer = tokio::spawn(async move {
        let mut ws = accept(listener, false).await;
        audio(&mut ws).await;
        next(&mut ws).await;
        emit(&mut ws, committed("unfinished")).await;
        let _ = ws.next().await;
    });
    let mut p = RealtimeProvider::new(cfg);
    p.connect(&SttConfig::default()).await.unwrap();
    assert!(timeout(Duration::from_millis(10), p.recv_transcript())
        .await
        .is_err());
    p.send_audio(&[0; 6]).await.unwrap();
    assert!(timeout(Duration::from_millis(150), p.disconnect())
        .await
        .is_err());
    assert!(p.disconnect().await.is_err());
    peer.await.unwrap();
    let (listener, cfg) = fixture(VAD).await;
    p.settings = cfg;
    let peer = tokio::spawn(async move {
        let mut ws = accept(listener, false).await;
        audio(&mut ws).await;
        barrier(&mut ws).await;
    });
    p.connect(&SttConfig::default()).await.unwrap();
    p.send_audio(&[0; 2]).await.unwrap();
    assert!(p.disconnect().await.unwrap().is_none());
    peer.await.unwrap();
}

#[tokio::test]
async fn premature_close_is_not_a_partial_success() {
    let (listener, cfg) = fixture(VAD).await;
    let peer = tokio::spawn(async move {
        let mut ws = accept(listener, false).await;
        audio(&mut ws).await;
        emit(&mut ws, committed("a")).await;
        emit(&mut ws, completed("a", "partial")).await;
        emit(&mut ws, committed("b")).await;
        barrier(&mut ws).await;
        ws.close(None).await.unwrap();
    });
    let mut p = RealtimeProvider::new(cfg);
    p.connect(&SttConfig::default()).await.unwrap();
    p.send_audio(&[1; 12]).await.unwrap();
    assert!(p.disconnect().await.is_err());
    assert_eq!(p.take_retry_audio().unwrap().pcm, [1; 12]);
    peer.await.unwrap();
}

#[test]
fn credentials_are_endpoint_scoped_and_keyless_skips_the_vault() {
    struct Vault(String);
    impl crate::credentials::CredentialSecretReader for Vault {
        fn get_secret(&self, namespace: &str, provider: &str) -> anyhow::Result<Option<String>> {
            assert_eq!(namespace, "stt");
            assert_eq!(provider, self.0);
            Ok(Some("synthetic".into()))
        }
    }
    let mut cfg = settings("wss://example.org/a".into(), VAD);
    assert!(cfg
        .resolve_secret(&Vault(String::new()))
        .unwrap()
        .is_empty());
    cfg.authentication = Authentication::Bearer;
    let slot = cfg.credential_provider();
    assert!(!slot.contains("example.org"));
    assert_eq!(
        cfg.resolve_secret(&Vault(slot.clone())).unwrap(),
        "synthetic"
    );
    cfg.endpoint = "wss://example.org/b".into();
    assert_ne!(cfg.credential_provider(), slot);
}

#[test]
fn malformed_or_failed_items_cannot_be_silently_dropped() {
    let mut turns = Turns::default();
    for event in [
        json!({"type":"input_audio_buffer.committed"}),
        json!({"type":"conversation.item.input_audio_transcription.completed","item_id":"a"}),
        json!({"type":"conversation.item.input_audio_transcription.failed","item_id":"a"}),
        json!({"type":"input_audio_buffer.cleared"}),
    ] {
        assert!(turns.accept(&event).is_err());
    }
    turns.accept(&completed("b", "second")).unwrap();
    turns.accept(&committed("a")).unwrap();
    assert!(!turns.ready(false));
    turns.accept(&committed("b")).unwrap();
    turns.accept(&completed("a", "first")).unwrap();
    assert_eq!(turns.text().unwrap(), "first second");
}

#[tokio::test]
async fn mismatched_session_is_rejected_before_any_audio() {
    let (listener, cfg) = fixture(VAD).await;
    let peer = tokio::spawn(async move {
        let (tcp, _) = listener.accept().await.unwrap();
        let mut ws = tokio_tungstenite::accept_async(tcp).await.unwrap();
        emit(&mut ws, json!({"type":"session.created"})).await;
        let mut update = next(&mut ws).await;
        update["type"] = json!("session.updated");
        update["session"]["audio"]["input"]["turn_detection"] = Value::Null;
        emit(&mut ws, update).await;
        assert!(!matches!(ws.next().await, Some(Ok(Message::Text(_)))));
    });
    let mut p = RealtimeProvider::new(cfg);
    assert!(p.connect(&SttConfig::default()).await.is_err());
    assert!(p.send_audio(&[0; 2]).await.is_err());
    peer.await.unwrap();
}

#[tokio::test]
async fn midstream_disconnect_retains_the_unsent_tail_for_one_explicit_retry() {
    let (listener, cfg) = fixture(VAD).await;
    let peer = tokio::spawn(async move {
        let mut ws = accept(listener, false).await;
        assert_eq!(audio(&mut ws).await, [5; FRAME_BYTES]);
        ws.close(None).await.unwrap();
    });
    let mut provider = RealtimeProvider::new(cfg.clone());
    provider.connect(&SttConfig::default()).await.unwrap();
    provider.send_audio(&[5; FRAME_BYTES + 6]).await.unwrap();
    assert!(provider.recv_transcript().await.is_err());
    let saved = provider.take_retry_audio().unwrap();
    assert_eq!(saved.pcm, [5; FRAME_BYTES + 6]);
    assert!(matches!(saved.provider, ProviderConfig::Realtime(value) if value == cfg));
    assert!(provider.take_retry_audio().is_none());
    peer.await.unwrap();
}

#[tokio::test]
async fn missing_completion_times_out_with_original_audio() {
    let (listener, cfg) = fixture(TurnDetection::Manual).await;
    let peer = tokio::spawn(async move {
        let mut ws = accept(listener, false).await;
        audio(&mut ws).await;
        assert_eq!(next(&mut ws).await["type"], "input_audio_buffer.commit");
        emit(&mut ws, committed("waiting")).await;
        let _ = ws.next().await;
    });
    let mut p = RealtimeProvider::new(cfg);
    p.connect(&SttConfig::default()).await.unwrap();
    p.send_audio(&[9; FRAME_BYTES]).await.unwrap();
    assert!(matches!(p.disconnect().await,Err(AppError::Timeout(d)) if d==FINISH));
    assert_eq!(p.take_retry_audio().unwrap().pcm, [9; FRAME_BYTES]);
    peer.await.unwrap();
}

#[tokio::test]
async fn vad_does_not_lose_a_late_auto_commit_or_accept_an_unrelated_pong() {
    let (listener, cfg) = fixture(VAD).await;
    let peer = tokio::spawn(async move {
        let mut ws = accept(listener, false).await;
        audio(&mut ws).await;
        emit(
            &mut ws,
            json!({"type":"input_audio_buffer.speech_started","item_id":"end"}),
        )
        .await;
        ws.send(Message::Pong(vec![])).await.unwrap();
        emit(&mut ws, committed("end")).await;
        barrier(&mut ws).await;
        emit(&mut ws, completed("end", "done")).await;
        assert!(!matches!(ws.next().await, Some(Ok(Message::Text(_)))));
    });
    let mut p = RealtimeProvider::new(cfg);
    p.connect(&SttConfig::default()).await.unwrap();
    p.send_audio(&[1; 4]).await.unwrap();
    assert_eq!(p.disconnect().await.unwrap().unwrap(), "done");
    peer.await.unwrap();
}

#[tokio::test]
async fn two_minutes_stream_before_stop_and_only_the_tail_finishes_afterward() {
    // Accelerated transport test, not a wall-clock latency measurement.
    let (listener, cfg) = fixture(VAD).await;
    let peer = tokio::spawn(async move {
        let mut ws = accept(listener, false).await;
        for segment in 0..15 {
            for _ in 0..200 {
                assert_eq!(audio(&mut ws).await, [segment; FRAME_BYTES]);
            }
            let id = segment.to_string();
            emit(&mut ws, committed(&id)).await;
            if segment != 14 {
                emit(&mut ws, completed(&id, &id)).await;
            }
        }
        barrier(&mut ws).await;
        emit(&mut ws, completed("14", "14")).await;
    });
    let mut p = RealtimeProvider::new(cfg);
    p.connect(&SttConfig::default()).await.unwrap();
    for segment in 0..15 {
        for _ in 0..200 {
            p.send_audio(&[segment; FRAME_BYTES]).await.unwrap();
        }
        // Waiting for the peer here proves no end-of-recording upload is needed.
        for _ in 0..if segment == 14 { 1 } else { 2 } {
            assert!(timeout(Duration::from_secs(3), p.recv_transcript())
                .await
                .unwrap()
                .unwrap()
                .is_none());
        }
    }
    assert_eq!(
        p.disconnect().await.unwrap().as_deref(),
        Some("0 1 2 3 4 5 6 7 8 9 10 11 12 13 14")
    );
    peer.await.unwrap();
}

#[tokio::test]
async fn persisted_settings_route_capture_and_replay_to_the_configured_socket() {
    use crate::storage::AppConfig;
    let (listener, settings) = fixture(VAD).await;
    let config: AppConfig = serde_json::from_value(json!({
        "stt_provider":CUSTOM_REALTIME_PROVIDER,
        "stt_realtime":{
            "endpoint":settings.endpoint, "model":"mock-model",
            "authentication":"none","wire_rate":16000,
            "turn_detection":{"server_vad_ordered_pong":{"silence_ms":640}},
            "allow_insecure_remote":false
        }
    }))
    .unwrap();
    let serialized = serde_json::to_vec(&config).unwrap();
    let saved: AppConfig = serde_json::from_slice(&serialized).unwrap();
    assert_eq!(saved.stt_realtime, settings);
    let peer = tokio::spawn(async move {
        for _ in 0..2 {
            let mut ws = accept_one(&listener, false).await;
            assert_eq!(audio(&mut ws).await, [3; FRAME_BYTES]);
            assert_eq!(audio(&mut ws).await, [3; 4]);
            emit(&mut ws, committed("a")).await;
            barrier(&mut ws).await;
            emit(&mut ws, completed("a", "verified")).await;
        }
    });
    for size in [320, FRAME_BYTES + 4] {
        let mut p = crate::stt::create_for_config(&saved, reqwest::Client::new()).unwrap();
        p.connect(&SttConfig::default()).await.unwrap();
        for chunk in [3; FRAME_BYTES + 4].chunks(size) {
            p.send_audio(chunk).await.unwrap();
        }
        assert_eq!(p.disconnect().await.unwrap().as_deref(), Some("verified"));
    }
    peer.await.unwrap();
}

#[test]
fn legacy_settings_do_not_activate_realtime_or_inherit_other_keys() {
    let config: crate::storage::AppConfig =
        serde_json::from_value(json!({"stt_provider":"custom-whisper"})).unwrap();
    assert_eq!(config.stt_realtime, RealtimeConfig::default());
    assert_eq!(config.stt_provider, "custom-whisper");
    let mut realtime = config;
    realtime.stt_provider = CUSTOM_REALTIME_PROVIDER.into();
    realtime.stt_api_key = "unused".into();
    realtime.stt_custom_api_key = "unused".into();
    realtime.stt_realtime.authentication = Authentication::None;
    struct Unused;
    impl crate::credentials::CredentialSecretReader for Unused {
        fn get_secret(&self, _: &str, _: &str) -> anyhow::Result<Option<String>> {
            panic!("keyless must not touch vault")
        }
    }
    assert!(
        crate::credentials::resolve_stt_config_secret(&realtime, &Unused)
            .unwrap()
            .is_empty()
    );
}
