use std::time::Duration;
use tokio::sync::{mpsc, watch};

pub(crate) const DRAIN_TIMEOUT: Duration = Duration::from_secs(3);

async fn drain(receiver: &mut mpsc::Receiver<Vec<u8>>, mut retain: impl FnMut(Vec<u8>)) -> bool {
    let deadline = tokio::time::Instant::now() + DRAIN_TIMEOUT;
    loop {
        match tokio::time::timeout_at(deadline, receiver.recv()).await {
            Ok(Some(chunk)) => retain(chunk),
            Ok(None) => return true,
            Err(_) => return false,
        }
    }
}

/// A dismissal cancels transport and memory retry, not the local archive.
/// Never race an archive receive with cancellation: the chunk may be dequeued already.
pub(crate) async fn recover(
    receiver: &mut mpsc::Receiver<Vec<u8>>,
    cancel: watch::Receiver<bool>,
    provider: &mut dyn crate::stt::SttProvider,
    mut archive: Option<&mut super::archive::ArchiveBuffer>,
) -> bool {
    provider.abort_transport();
    let saving = archive.is_some();
    let drain_tail = drain(receiver, |data| {
        if let Some(buffer) = archive.as_deref_mut() {
            buffer.append(&data);
        }
        if !*cancel.borrow() {
            provider.retain_unsent_audio(&data);
        }
    });
    if saving {
        drain_tail.await
    } else {
        crate::retry_audio::cancellable_retry(cancel.clone(), drain_tail)
            .await
            .unwrap_or(false)
    }
}

#[cfg(test)]
mod tests {
    #[tokio::test]
    async fn keeps_tail_delivered_after_capture_failure_until_sender_closes() {
        let (sender, mut receiver) = tokio::sync::mpsc::channel(4);
        tokio::spawn(async move {
            tokio::time::sleep(std::time::Duration::from_millis(10)).await;
            sender.send(vec![1, 2]).await.unwrap();
        });
        let mut audio = Vec::new();
        super::drain(&mut receiver, |chunk| audio.extend(chunk)).await;
        assert_eq!(audio, [1, 2]);
    }

    #[tokio::test(start_paused = true)]
    async fn stuck_capture_sender_cannot_wait_forever() {
        let (_sender, mut receiver) = tokio::sync::mpsc::channel(4);
        let started = tokio::time::Instant::now();
        assert!(!super::drain(&mut receiver, |_| panic!("unexpected chunk")).await);
        assert_eq!(started.elapsed(), std::time::Duration::from_secs(3));
    }
}
