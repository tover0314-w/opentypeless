//! One consumer owns the capture queue, including its final partial chunk.
//! Cancelling a network await must not transfer ownership to the stop waiter.
use super::{checked_transcript, SttTaskControl, TranscriptEvent};
use crate::{
    audio::{archive::ArchiveBuffer, capture::CaptureStatus, interrupted_tail},
    error::AppError,
    stt::SttProvider,
};
use std::{
    sync::atomic::{AtomicU64, Ordering},
    time::Duration,
};
use tokio::sync::{mpsc, oneshot, watch};

/// Clearing the active take must never reset the sequence: timers and IPC
/// messages for a retired take may outlive the operation that created them.
#[derive(Default)]
pub(super) struct SessionIds {
    sequence: AtomicU64,
    pub active: AtomicU64,
}

impl SessionIds {
    pub fn begin(&self) -> u64 {
        let id = self.sequence.fetch_add(1, Ordering::Relaxed) + 1;
        self.active.store(id, Ordering::SeqCst);
        id
    }

    pub fn retire(&self, id: u64) {
        let _ = self
            .active
            .compare_exchange(id, 0, Ordering::SeqCst, Ordering::SeqCst);
    }
}

pub(super) enum Output {
    Partial(String),
    Final(String),
    Finished(String),
}

// The worker is the sole writer. Stop and dismiss can move this receiver,
// but cannot observe a prefix, even if cancellation wakes them early.
pub(super) type RecordingArchive = oneshot::Receiver<ArchiveBuffer>;

pub(super) struct ArchiveSink {
    buffer: ArchiveBuffer,
    complete: oneshot::Sender<ArchiveBuffer>,
}

impl ArchiveSink {
    pub fn channel() -> (Self, RecordingArchive) {
        let (complete, archive) = oneshot::channel();
        (
            Self {
                buffer: ArchiveBuffer::default(),
                complete,
            },
            archive,
        )
    }
}

const DRAIN_GRACE: Duration =
    interrupted_tail::DRAIN_TIMEOUT.saturating_add(Duration::from_secs(1));

pub(super) async fn take_archived_wav(archive: Option<RecordingArchive>) -> Option<Vec<u8>> {
    tokio::time::timeout(DRAIN_GRACE, archive?)
        .await
        .ok()?
        .ok()?
        .take_wav()
}

pub(super) struct Stream<'a> {
    pub provider: &'a mut dyn SttProvider,
    pub receiver: &'a mut mpsc::Receiver<Vec<u8>>,
    pub capture: &'a CaptureStatus,
    pub archive: Option<ArchiveSink>,
    pub control: &'a SttTaskControl,
    pub cancel: watch::Receiver<bool>,
}

impl Stream<'_> {
    pub async fn run(&mut self, emit: impl FnMut(Output)) -> Result<(), AppError> {
        // A timeout interrupts send, receive AND disconnect. For retry-capable
        // providers send_audio retains the original PCM before its first await.
        let abort = self.control.abort.clone();
        let mut cancelled = self.cancel.clone();
        tokio::select! {
            biased;
            _ = cancelled.wait_for(|value| *value) => return Ok(()),
            _ = abort.notified() => Ok(()),
            result = self.forward(emit) => result,
        }?;
        match self.capture.error() {
            Some(error) => Err(error),
            None => Ok(()),
        }
    }

    async fn forward(&mut self, mut emit: impl FnMut(Output)) -> Result<(), AppError> {
        loop {
            tokio::select! {
                chunk = self.receiver.recv() => {
                    // No await or cancellation check between dequeue and local retention.
                    if let (Some(archive), Some(data)) = (&mut self.archive, &chunk) {
                        archive.buffer.append(data);
                    }
                    if *self.cancel.borrow() { return Ok(()); }
                    if let Some(error) = self.capture.error() {
                        if let Some(data) = chunk {
                            self.provider.retain_unsent_audio(&data);
                        }
                        return Err(error);
                    }
                    let Some(data) = chunk else {
                        if !self.capture.tail_complete() {
                            return Err(AppError::Config("Unconfirmed audio tail".into()));
                        }
                        break;
                    };
                    if let Err(error) = self.provider.send_audio(&data).await {
                        tracing::error!("STT send audio failed");
                        return Err(error);
                    }
                }
                result = self.provider.recv_transcript() => {
                    match checked_transcript(result) {
                        Ok(Some(TranscriptEvent::Partial { text })) => emit(Output::Partial(text)),
                        Ok(Some(TranscriptEvent::Final { text, .. })) => emit(Output::Final(text)),
                        Err(error) => {
                            tracing::error!("STT receive failed");
                            return Err(error);
                        }
                        _ => {}
                    }
                }
            }
        }

        let result = self.provider.disconnect().await;

        match result {
            Ok(Some(text)) => emit(Output::Finished(text)),
            Ok(None) => {}
            Err(error) => {
                tracing::error!("STT disconnect failed");
                return Err(error);
            }
        }
        Ok(())
    }

    /// A cancelled take may still be saved locally, never retried in memory.
    /// Only hand off PCM after both the producer and the consumer confirm EOF.
    pub async fn finish(mut self, failed: bool) -> Option<crate::retry_audio::RetryAudio> {
        if failed || *self.cancel.borrow() {
            self.capture.request_stop();
            let archive = self
                .archive
                .as_mut()
                .filter(|sink| !sink.complete.is_closed())
                .map(|sink| &mut sink.buffer);
            if !interrupted_tail::recover(
                self.receiver,
                self.cancel.clone(),
                self.provider,
                archive,
            )
            .await
            {
                return None;
            }
        }
        if !self.capture.tail_complete() || !self.receiver.is_closed() || !self.receiver.is_empty()
        {
            return None;
        }
        if let Some(sink) = self.archive {
            let _ = sink.complete.send(sink.buffer);
        }
        if failed && !*self.cancel.borrow() {
            self.provider.take_retry_audio()
        } else {
            None
        }
    }
}

// A timed-out worker can still have a complete recording. Give the drain
// its own bounded budget; without acknowledgment even the WAV is suspect.
pub(super) async fn wait(
    control: &SttTaskControl,
    timeout: Duration,
    on_timeout: impl FnOnce(AppError),
) -> bool {
    if let Err(error) = crate::stt_finalize::wait_for_completion(&control.done, timeout).await {
        on_timeout(error);
        control.abort.notify_one();
        return crate::stt_finalize::wait_for_completion(&control.done, DRAIN_GRACE)
            .await
            .is_ok();
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        retry_audio::RetryAudio,
        stt::{ProviderConfig, SttConfig},
    };

    #[test]
    fn timeout_does_not_reuse_an_id_or_retire_the_next_recording() {
        let ids = SessionIds::default();
        let first = ids.begin();
        ids.retire(first);
        assert_eq!(ids.active.load(Ordering::SeqCst), 0);
        let next = ids.begin();
        assert!(next > first);
        ids.retire(first);
        assert_eq!(ids.active.load(Ordering::SeqCst), next);
    }

    fn control() -> SttTaskControl {
        SttTaskControl {
            id: 11,
            abort: Default::default(),
            done: Default::default(),
        }
    }

    #[derive(Default)]
    struct Stalled {
        pcm: Vec<u8>,
        transport_closed: bool,
        fail_receive: bool,
        finishing: Option<oneshot::Sender<()>>,
    }

    #[async_trait::async_trait]
    impl SttProvider for Stalled {
        async fn connect(&mut self, _: &SttConfig) -> Result<(), AppError> {
            unreachable!()
        }
        async fn send_audio(&mut self, chunk: &[u8]) -> Result<(), AppError> {
            assert!(!self.transport_closed);
            self.pcm.extend(chunk);
            if self.finishing.is_some() {
                return Ok(());
            }
            std::future::pending().await
        }
        async fn recv_transcript(&mut self) -> Result<Option<TranscriptEvent>, AppError> {
            if self.fail_receive {
                return Ok(Some(TranscriptEvent::Error {
                    message: "synthetic".into(),
                }));
            }
            std::future::pending().await
        }
        async fn disconnect(&mut self) -> Result<Option<String>, AppError> {
            self.finishing
                .take()
                .expect("unexpected upload")
                .send(())
                .unwrap();
            std::future::pending().await
        }
        fn abort_transport(&mut self) {
            self.transport_closed = true;
        }
        fn retain_unsent_audio(&mut self, data: &[u8]) {
            assert!(self.transport_closed);
            self.pcm.extend(data);
        }
        fn take_retry_audio(&mut self) -> Option<RetryAudio> {
            assert!(self.transport_closed);
            RetryAudio::from_provider(
                ProviderConfig::Realtime(Default::default()),
                SttConfig::default(),
                std::mem::take(&mut self.pcm),
            )
        }
        fn name(&self) -> &str {
            "synthetic"
        }
    }

    #[tokio::test(start_paused = true)]
    async fn outer_timeout_interrupts_a_stalled_send_and_drains_before_acknowledging() {
        let control = control();
        let mut provider = Stalled::default();
        let (sink, archive) = ArchiveSink::channel();
        let capture = CaptureStatus::new();
        let (tx, mut receiver) = mpsc::channel(3);
        tx.send(vec![1, 2]).await.unwrap();
        tx.send(vec![3, 4]).await.unwrap();
        capture.confirm_test_tail();
        drop(tx);
        let (_sender, cancel) = watch::channel(false);
        let mut stream = Stream {
            provider: &mut provider,
            receiver: &mut receiver,
            capture: &capture,
            archive: Some(sink),
            control: &control,
            cancel,
        };
        let mut timed_out = false;
        let worker = async {
            stream.run(|_| panic!("partial result")).await.unwrap();
            let audio = stream.finish(true).await.unwrap();
            control.done.notify_one();
            audio
        };
        let (audio, ok) = tokio::join!(
            worker,
            wait(&control, Duration::from_secs(2), |_| timed_out = true)
        );
        assert!(timed_out && ok);
        assert_eq!(audio.pcm, [1, 2, 3, 4]);
        let wav = take_archived_wav(Some(archive)).await.unwrap();
        assert_eq!(
            crate::audio::archive::decode_archive_wav(&wav).unwrap(),
            audio.pcm
        );
    }

    #[tokio::test]
    async fn cancelled_capture_close_does_not_start_an_upload() {
        let control = control();
        let mut provider = Stalled::default();
        let capture = CaptureStatus::new();
        let (tx, mut receiver) = mpsc::channel(1);
        let (sender, cancel) = watch::channel(false);
        sender.send_replace(true);
        drop(tx);
        let mut stream = Stream {
            provider: &mut provider,
            receiver: &mut receiver,
            capture: &capture,
            archive: None,
            control: &control,
            cancel,
        };
        // The fake panics if disconnect (file upload) is ever polled.
        stream.run(|_| panic!("cancelled output")).await.unwrap();
    }

    #[tokio::test(start_paused = true)]
    async fn no_ack_or_unclosed_capture_cannot_publish_partial_audio() {
        let control = control();
        assert!(!wait(&control, Duration::from_secs(1), |_| {}).await);
        let control = self::control();
        let mut provider = Stalled {
            fail_receive: true,
            ..Default::default()
        };
        let capture = CaptureStatus::new();
        let (sink, archive) = ArchiveSink::channel();
        let (tx, mut receiver) = mpsc::channel(3);
        let (_sender, cancel) = watch::channel(false);
        let mut stream = Stream {
            provider: &mut provider,
            receiver: &mut receiver,
            capture: &capture,
            archive: Some(sink),
            control: &control,
            cancel,
        };
        assert!(stream.run(|_| panic!("partial result")).await.is_err());
        tx.send(vec![1, 2]).await.unwrap();
        assert!(stream.finish(true).await.is_none());
        assert!(take_archived_wav(Some(archive)).await.is_none());
    }

    #[tokio::test(start_paused = true)]
    async fn dismissal_during_send_keeps_only_complete_local_audio_including_delayed_flush() {
        let control = control();
        let capture = CaptureStatus::new();
        let mut provider = Stalled::default();
        let (sink, archive) = ArchiveSink::channel();
        let (tx, mut receiver) = mpsc::channel(2);
        tx.send(vec![1, 2]).await.unwrap();
        tx.send(vec![3, 4]).await.unwrap();
        let (sender, cancel) = watch::channel(false);
        let mut stream = Stream {
            provider: &mut provider,
            receiver: &mut receiver,
            control: &control,
            archive: Some(sink),
            capture: &capture,
            cancel,
        };
        let worker = async {
            stream.run(|_| panic!("cancelled output")).await.unwrap();
            assert!(stream.finish(false).await.is_none());
        };
        let dismiss = async {
            tokio::time::sleep(Duration::from_millis(10)).await;
            sender.send_replace(true);
            // The worker has already stopped sending. The capture thread still
            // has a partial final chunk to deliver.
            tokio::time::sleep(Duration::from_millis(25)).await;
            tx.send(vec![5, 6]).await.unwrap();
            capture.confirm_test_tail();
            drop(tx);
        };
        let (_, _, wav) = tokio::join!(worker, dismiss, take_archived_wav(Some(archive)));
        assert_eq!(
            crate::audio::archive::decode_archive_wav(&wav.unwrap()).unwrap(),
            [1, 2, 3, 4, 5, 6]
        );
        assert!(provider.transport_closed);
        assert_eq!(provider.pcm, [1, 2]);
    }

    #[tokio::test]
    async fn dismissal_during_disconnect_waits_for_worker_ownership_transfer() {
        let control = control();
        let capture = CaptureStatus::new();
        let (finishing, started) = oneshot::channel();
        let mut provider = Stalled {
            finishing: Some(finishing),
            ..Default::default()
        };
        let (sink, mut archive) = ArchiveSink::channel();
        let (tx, mut receiver) = mpsc::channel(2);
        tx.send(vec![1, 2]).await.unwrap();
        tx.send(vec![3, 4]).await.unwrap();
        capture.confirm_test_tail();
        drop(tx);
        let (sender, cancel) = watch::channel(false);
        let mut stream = Stream {
            provider: &mut provider,
            receiver: &mut receiver,
            control: &control,
            archive: Some(sink),
            capture: &capture,
            cancel,
        };
        let worker = async {
            stream.run(|_| panic!("cancelled output")).await.unwrap();
            stream.finish(false).await
        };
        let stop = async {
            started.await.unwrap();
            assert!(matches!(
                archive.try_recv(),
                Err(oneshot::error::TryRecvError::Empty)
            ));
            sender.send_replace(true);
            take_archived_wav(Some(archive)).await
        };
        let (retry, wav) = tokio::join!(worker, stop);
        assert!(retry.is_none());
        assert!(provider.transport_closed);
        assert_eq!(
            crate::audio::archive::decode_archive_wav(&wav.unwrap()).unwrap(),
            [1, 2, 3, 4]
        );
    }

    #[tokio::test(start_paused = true)]
    async fn cancellation_while_finishing_cannot_publish_a_prefix_or_a_memory_retry() {
        for complete in [true, false] {
            let control = control();
            let capture = CaptureStatus::new();
            let mut provider = Stalled::default();
            let (mut sink, archive) = ArchiveSink::channel();
            sink.buffer.append(&[1, 2]);
            let (tx, mut receiver) = mpsc::channel(1);
            let (sender, cancel) = watch::channel(false);
            let stream = Stream {
                provider: &mut provider,
                receiver: &mut receiver,
                control: &control,
                archive: Some(sink),
                capture: &capture,
                cancel,
            };
            let dismiss = async {
                tokio::time::sleep(Duration::from_millis(10)).await;
                sender.send_replace(true);
                tx.send(vec![3, 4]).await.unwrap();
                if complete {
                    capture.confirm_test_tail();
                }
                drop(tx);
            };
            let (retry, _, wav) = tokio::join!(
                stream.finish(true),
                dismiss,
                take_archived_wav(Some(archive))
            );
            assert!(retry.is_none());
            if complete {
                assert_eq!(
                    crate::audio::archive::decode_archive_wav(&wav.unwrap()).unwrap(),
                    [1, 2, 3, 4]
                );
            } else {
                assert!(wav.is_none());
            }
        }
    }

    #[tokio::test(start_paused = true)]
    async fn missing_worker_ack_cannot_be_replaced_by_a_stop_notification() {
        let (mut sink, archive) = ArchiveSink::channel();
        sink.buffer.append(&[1, 2]);
        let started = tokio::time::Instant::now();
        assert!(take_archived_wav(Some(archive)).await.is_none());
        assert_eq!(started.elapsed(), DRAIN_GRACE);
        assert!(sink.complete.send(sink.buffer).is_err());
    }

    #[tokio::test]
    async fn cancelled_memory_only_take_skips_the_queue_and_retry() {
        let control = control();
        let capture = CaptureStatus::new();
        let mut provider = Stalled::default();
        let (tx, mut receiver) = mpsc::channel(1);
        tx.send(vec![7, 8]).await.unwrap();
        let (_sender, cancel) = watch::channel(true);
        let stream = Stream {
            provider: &mut provider,
            receiver: &mut receiver,
            control: &control,
            archive: None,
            capture: &capture,
            cancel,
        };
        assert!(stream.finish(true).await.is_none());
        assert!(provider.pcm.is_empty());
        assert_eq!(receiver.try_recv().unwrap(), [7, 8]);
    }
}
