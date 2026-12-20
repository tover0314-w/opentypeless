use std::collections::{HashMap, HashSet};

use serde_json::Value;

use super::{protocol_error, AppError};

// Committed events establish order. Completion order (and any interim text)
// is independent of it. Nothing is published until the entire take succeeds.
#[derive(Default)]
pub(super) struct Turns {
    order: Vec<String>,
    committed: HashMap<String, usize>,
    completed: HashMap<String, String>,
    active: Option<String>,
    // Only the explicit commit of a still-active VAD tail may replace its provisional id.
    tail_commit: Option<String>,
    stopping: HashSet<String>,
    // Stops observed before our explicit tail commit belong to older automatic turns.
    pending_auto: HashSet<String>,
    retired_tail: Option<String>,
    text_bytes: usize,
}

fn item_id(event: &Value) -> Result<&str, AppError> {
    event["item_id"]
        .as_str()
        .filter(|s| !s.trim().is_empty() && s.len() <= 256)
        .ok_or_else(protocol_error)
}

impl Turns {
    pub(super) fn accept(&mut self, event: &Value) -> Result<(), AppError> {
        match event["type"].as_str().ok_or_else(protocol_error)? {
            "input_audio_buffer.speech_started" => {
                let id = item_id(event)?;
                if !self.committed.contains_key(id)
                    && !self.stopping.contains(id)
                    && !self.pending_auto.contains(id)
                    && self.retired_tail.as_deref() != Some(id)
                {
                    if self.active.as_deref().is_some_and(|active| active != id) {
                        return Err(protocol_error());
                    }
                    self.active = Some(id.to_owned());
                }
            }
            "input_audio_buffer.speech_stopped" => {
                let id = item_id(event)?;
                if !self.committed.contains_key(id)
                    && !self.pending_auto.contains(id)
                    && self.retired_tail.as_deref() != Some(id)
                {
                    self.stopping.insert(id.to_owned());
                    if self.active.as_deref() == Some(id) {
                        self.active = None;
                    }
                }
            }
            "input_audio_buffer.committed" => {
                let id = item_id(event)?;
                if self.retired_tail.as_deref() == Some(id) {
                    return Err(protocol_error());
                }
                // Completions may arrive out of order, commits may not. A
                // duplicate must name its original predecessor, not today's tail.
                let index = self.committed.get(id).copied().unwrap_or(self.order.len());
                if let Some(previous) = event.get("previous_item_id") {
                    let matches = if index == 0 {
                        previous.is_null()
                    } else {
                        previous.as_str() == Some(self.order[index - 1].as_str())
                    };
                    if !matches {
                        return Err(protocol_error());
                    }
                }
                if index == self.order.len() {
                    let automatic = self.pending_auto.remove(id);
                    if let Some(tail) = self.tail_commit.as_deref() {
                        if tail == id {
                            self.tail_commit = None;
                        } else if !automatic {
                            // A pending auto-commit (or a broken predecessor chain) makes
                            // the association ambiguous. Never publish a partial transcript.
                            if !self.pending_auto.is_empty()
                                || self
                                    .stopping
                                    .iter()
                                    .any(|other| other != tail && other != id)
                            {
                                return Err(protocol_error());
                            }
                            self.retired_tail = Some(tail.to_owned());
                            self.stopping.remove(tail);
                            self.active = None;
                            self.tail_commit = None;
                        }
                    }
                    self.committed.insert(id.to_owned(), index);
                    self.order.push(id.to_owned());
                    self.stopping.remove(id);
                    if self.active.as_deref() == Some(id) {
                        self.active = None;
                    }
                }
            }
            "conversation.item.input_audio_transcription.completed" => {
                let id = item_id(event)?;
                let text = event["transcript"]
                    .as_str()
                    .ok_or_else(protocol_error)?
                    .trim();
                if !self.completed.contains_key(id) {
                    self.text_bytes += text.len();
                    self.completed.insert(id.to_owned(), text.to_owned());
                }
            }
            "error" | "conversation.item.input_audio_transcription.failed" => {
                return Err(AppError::Realtime(super::Failure::Server))
            }
            "input_audio_buffer.cleared" => return Err(protocol_error()),
            // Deltas are provisional. A completed event replaces them, even if empty.
            _ => {}
        }
        if self.order.len() > 4096
            || self.completed.len() > 4096
            || self.stopping.len() > 4096
            || self.text_bytes > 4 * 1024 * 1024
        {
            return Err(protocol_error());
        }
        Ok(())
    }

    pub(super) fn check_manual_commit(&self) -> Result<(), AppError> {
        // A server that already segmented a manual session cannot safely
        // acknowledge our only commit with an earlier completed item.
        if !self.order.is_empty() || !self.ready(false) {
            return Err(protocol_error());
        }
        Ok(())
    }

    pub(super) fn begin_tail_commit(&mut self) -> bool {
        if self.active.is_some() {
            self.pending_auto = std::mem::take(&mut self.stopping);
        }
        self.tail_commit.clone_from(&self.active);
        self.tail_commit.is_some()
    }

    pub(super) fn active(&self) -> bool {
        self.active.is_some()
    }

    pub(super) fn ready(&self, require_commit: bool) -> bool {
        (!require_commit || !self.order.is_empty())
            && self.tail_commit.is_none()
            && !self.active()
            && self.pending_auto.is_empty()
            && self.stopping.is_empty()
            && self.completed.len() == self.order.len()
            && self.order.iter().all(|id| self.completed.contains_key(id))
    }

    pub(super) fn text(&self) -> Option<String> {
        let text = self
            .order
            .iter()
            .map(|id| self.completed[id].as_str())
            .filter(|s| !s.is_empty())
            .collect::<Vec<_>>()
            .join(" ");
        (!text.is_empty()).then_some(text)
    }
}
