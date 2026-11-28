use std::time::Duration;
use tokio::sync::{mpsc, watch};

pub(crate) async fn drain(
    receiver: &mut mpsc::Receiver<Vec<u8>>,
    cancel: watch::Receiver<bool>,
    mut retain: impl FnMut(Vec<u8>),
) {
    let deadline = tokio::time::Instant::now() + Duration::from_secs(3);
    loop {
        let next = crate::retry_audio::cancellable_retry(
            cancel.clone(),
            tokio::time::timeout_at(deadline, receiver.recv()),
        )
        .await;
        match next {
            Some(Ok(Some(chunk))) => retain(chunk),
            _ => break,
        }
    }
}

#[cfg(test)]
mod tests {
    #[tokio::test]
    async fn keeps_tail_delivered_after_capture_failure_until_sender_closes() {
        let (sender, mut receiver) = tokio::sync::mpsc::channel(4);
        let (_cancel, cancellation) = tokio::sync::watch::channel(false);
        tokio::spawn(async move {
            tokio::time::sleep(std::time::Duration::from_millis(10)).await;
            sender.send(vec![1, 2]).await.unwrap();
        });
        let mut audio = Vec::new();
        super::drain(&mut receiver, cancellation, |chunk| audio.extend(chunk)).await;
        assert_eq!(audio, [1, 2]);
    }

    #[tokio::test]
    async fn cancellation_does_not_consume_or_retain_late_tail() {
        let (sender, mut receiver) = tokio::sync::mpsc::channel(4);
        sender.send(vec![1, 2]).await.unwrap();
        let (_cancel, cancellation) = tokio::sync::watch::channel(true);
        let mut audio = Vec::new();
        super::drain(&mut receiver, cancellation, |chunk| audio.extend(chunk)).await;
        assert!(audio.is_empty());
        assert_eq!(receiver.recv().await, Some(vec![1, 2]));
    }

    #[tokio::test(start_paused = true)]
    async fn stuck_capture_sender_cannot_wait_forever() {
        let (_sender, mut receiver) = tokio::sync::mpsc::channel(4);
        let (_cancel, cancellation) = tokio::sync::watch::channel(false);
        let started = tokio::time::Instant::now();
        super::drain(&mut receiver, cancellation, |_| panic!("unexpected chunk")).await;
        assert_eq!(started.elapsed(), std::time::Duration::from_secs(3));
    }
}
