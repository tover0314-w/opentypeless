use std::collections::{HashMap, HashSet};

use serde_json::Value;

use super::{protocol_error, AppError};

// Committed events establish order. Completion order (and any interim text)
// is independent of it. Nothing is published until the entire take succeeds.
#[derive(Default)]
pub(super) struct Turns {
    order: Vec<String>,
    committed: HashSet<String>,
    completed: HashMap<String, String>,
    active: Option<String>,
    stopping: HashSet<String>,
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
                if !self.committed.contains(id) && !self.stopping.contains(id) {
                    if self.active.as_deref().is_some_and(|active| active != id) {
                        return Err(protocol_error());
                    }
                    self.active = Some(id.to_owned());
                }
            }
            "input_audio_buffer.speech_stopped" => {
                let id = item_id(event)?;
                if !self.committed.contains(id) {
                    self.stopping.insert(id.to_owned());
                    if self.active.as_deref() == Some(id) {
                        self.active = None;
                    }
                }
            }
            "input_audio_buffer.committed" => {
                let id = item_id(event)?;
                if self.committed.insert(id.to_owned()) {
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
            "error"
            | "conversation.item.input_audio_transcription.failed"
            | "input_audio_buffer.cleared" => return Err(protocol_error()),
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

    pub(super) fn active(&self) -> bool {
        self.active.is_some()
    }

    pub(super) fn ready(&self, require_commit: bool) -> bool {
        (!require_commit || !self.order.is_empty())
            && !self.active()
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
