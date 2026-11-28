use std::ffi::c_void;

use crate::error::AppError;

use super::event_identity::{CgEventRef, KEYBOARD_OUTPUT_MARKER};

const UNICODE_EVENT_UNITS: usize = 20;

#[link(name = "CoreGraphics", kind = "framework")]
extern "C" {
    fn CGEventSourceCreate(state_id: i32) -> *const c_void;
    fn CGEventCreateKeyboardEvent(source: *const c_void, key: u16, key_down: bool) -> CgEventRef;
    fn CGEventKeyboardSetUnicodeString(event: CgEventRef, length: usize, text: *const u16);
    fn CGEventSetIntegerValueField(event: CgEventRef, field: u32, value: i64);
    fn CGEventSetFlags(event: CgEventRef, flags: u64);
    #[cfg(test)]
    fn CGEventGetType(event: CgEventRef) -> u32;
    #[cfg(test)]
    fn CGEventGetIntegerValueField(event: CgEventRef, field: u32) -> i64;
    fn CGEventPost(location: u32, event: CgEventRef);
}

#[link(name = "CoreFoundation", kind = "framework")]
extern "C" {
    fn CFRelease(value: *const c_void);
}

struct OwnedQuartzObject(*const c_void);

impl OwnedQuartzObject {
    fn new(value: *const c_void) -> Result<Self, AppError> {
        if value.is_null() {
            Err(AppError::Output(
                "Failed to create macOS Unicode keyboard event".into(),
            ))
        } else {
            Ok(Self(value))
        }
    }
}

impl Drop for OwnedQuartzObject {
    fn drop(&mut self) {
        unsafe { CFRelease(self.0) };
    }
}

struct UnicodeEventPair {
    down: OwnedQuartzObject,
    up: OwnedQuartzObject,
}

impl UnicodeEventPair {
    fn new(source: &OwnedQuartzObject, text: &[u16]) -> Result<Self, AppError> {
        let down = OwnedQuartzObject::new(unsafe {
            CGEventCreateKeyboardEvent(source.0, 0, true).cast()
        })?;
        let up = OwnedQuartzObject::new(unsafe {
            CGEventCreateKeyboardEvent(source.0, 0, false).cast()
        })?;
        for event in [&down, &up] {
            let event = event.0.cast_mut().cast();
            unsafe {
                CGEventKeyboardSetUnicodeString(event, text.len(), text.as_ptr());
                CGEventSetIntegerValueField(event, 42, KEYBOARD_OUTPUT_MARKER);
                CGEventSetIntegerValueField(event, 41, i64::from(std::process::id()));
                CGEventSetFlags(event, 0);
            }
        }
        Ok(Self { down, up })
    }

    fn dispatch(&self, mut post: impl FnMut(CgEventRef)) {
        post(self.down.0.cast_mut().cast());
        post(self.up.0.cast_mut().cast());
    }
}

fn unicode_chunks(text: &str) -> Vec<Vec<u16>> {
    let mut chunks = Vec::new();
    let mut chunk = Vec::new();
    for character in text.chars() {
        if chunk.len() + character.len_utf16() > UNICODE_EVENT_UNITS {
            chunks.push(std::mem::take(&mut chunk));
        }
        chunk.extend(character.encode_utf16(&mut [0; 2]).iter().copied());
    }
    if !chunk.is_empty() {
        chunks.push(chunk);
    }
    chunks
}

pub(crate) fn type_text(text: &str) -> Result<(), AppError> {
    if text.is_empty() {
        return Ok(());
    }
    let source = OwnedQuartzObject::new(unsafe { CGEventSourceCreate(-1) })?;
    let events = unicode_chunks(text)
        .iter()
        .map(|chunk| UnicodeEventPair::new(&source, chunk))
        .collect::<Result<Vec<_>, _>>()?;
    for events in events {
        events.dispatch(|event| unsafe { CGEventPost(0, event) });
        std::thread::sleep(std::time::Duration::from_millis(20));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unicode_output_dispatches_a_matching_release_for_each_press() {
        let source = OwnedQuartzObject::new(unsafe { CGEventSourceCreate(-1) }).unwrap();
        for chunk in unicode_chunks("这是中文 mixed text 😀😀😀😀😀😀😀😀😀😀😀")
        {
            let events = UnicodeEventPair::new(&source, &chunk).unwrap();
            let mut types = Vec::new();
            events.dispatch(|event| types.push(unsafe { CGEventGetType(event) }));
            assert_eq!(types, vec![10, 11]);
            events.dispatch(|event| unsafe {
                assert_eq!(CGEventGetIntegerValueField(event, 9), 0);
                assert!(super::super::event_identity::is_owned_keyboard_output(
                    CGEventGetIntegerValueField(event, 42),
                    CGEventGetIntegerValueField(event, 41),
                ));
            });
        }
    }

    #[test]
    fn unicode_chunks_preserve_surrogate_pairs_and_event_limits() {
        let text = format!("{}😀后续\t\r", "字".repeat(19));
        let chunks = unicode_chunks(&text);
        assert!(chunks
            .iter()
            .all(|chunk| chunk.len() <= UNICODE_EVENT_UNITS));
        assert_eq!(
            chunks
                .iter()
                .map(|chunk| String::from_utf16(chunk).unwrap())
                .collect::<String>(),
            text
        );
        assert!(unicode_chunks("").is_empty());
    }

    #[tokio::test(start_paused = true)]
    async fn completed_unicode_output_does_not_block_shortcut_release() {
        let source = OwnedQuartzObject::new(unsafe { CGEventSourceCreate(-1) }).unwrap();
        let pressed = std::cell::Cell::new(false);
        for chunk in unicode_chunks("整理后的文字 mixed text 😀") {
            let events = UnicodeEventPair::new(&source, &chunk).unwrap();
            events.dispatch(|event| {
                pressed.set(unsafe { CGEventGetType(event) } == 10);
            });
        }
        crate::shortcut_release::wait_for_release(
            || Ok(pressed.get()),
            || true,
            std::time::Duration::from_secs(10),
        )
        .await
        .unwrap();
        assert!(!pressed.get());
    }
}
