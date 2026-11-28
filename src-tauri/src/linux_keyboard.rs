use x11rb::connection::Connection;
use x11rb::protocol::xinput::{ConnectionExt as _, EventMask, KeyEventFlags, XIEventMask};
use x11rb::protocol::xproto::ConnectionExt as _;
use x11rb::protocol::Event;
use x11rb::rust_connection::RustConnection;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Key {
    RightAlt,
    LeftShift,
    RightShift,
    Space,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) struct KeyEdge {
    pub key: Key,
    pub pressed: bool,
}

pub(crate) struct X11Keyboard {
    connection: RustConnection,
    keys: Vec<(u8, Key)>,
}

pub(crate) fn decode_pressed_keymap(keys: &[u8; 32]) -> Vec<u16> {
    (0u16..256)
        .filter(|code| keys[usize::from(*code / 8)] & (1 << (*code % 8)) != 0)
        .collect()
}

fn classify_symbols(symbols: &[u32]) -> Option<Key> {
    match symbols.first().copied()? {
        0xffea | 0xfe03 | 0xff7e => Some(Key::RightAlt),
        0xffe1 => Some(Key::LeftShift),
        0xffe2 => Some(Key::RightShift),
        0x20 => Some(Key::Space),
        _ => None,
    }
}

impl X11Keyboard {
    pub(crate) fn connect(session: &str) -> Result<Self, String> {
        if !session.eq_ignore_ascii_case("x11") {
            return Err("Native RightAlt observation requires an X11 desktop session".into());
        }
        let (connection, screen) = x11rb::connect(None).map_err(|error| error.to_string())?;
        let version = connection
            .xinput_xi_query_version(2, 0)
            .map_err(|error| error.to_string())?
            .reply()
            .map_err(|error| error.to_string())?;
        if version.major_version < 2 {
            return Err("XInput 2 keyboard observation is unavailable".into());
        }
        let root = connection.setup().roots[screen].root;
        connection
            .xinput_xi_select_events(
                root,
                &[EventMask {
                    deviceid: 1,
                    mask: vec![XIEventMask::RAW_KEY_PRESS | XIEventMask::RAW_KEY_RELEASE],
                }],
            )
            .map_err(|error| error.to_string())?
            .check()
            .map_err(|error| error.to_string())?;
        connection.flush().map_err(|error| error.to_string())?;
        let mut keyboard = Self {
            connection,
            keys: Vec::new(),
        };
        keyboard.refresh_mapping()?;
        if !keyboard.keys.iter().any(|(_, key)| *key == Key::RightAlt) {
            return Err("The X11 keyboard mapping has no right Alt or AltGr key".into());
        }
        Ok(keyboard)
    }

    fn refresh_mapping(&mut self) -> Result<(), String> {
        let setup = self.connection.setup();
        let first = setup.min_keycode;
        let count = setup.max_keycode - first + 1;
        let mapping = self
            .connection
            .get_keyboard_mapping(first, count)
            .map_err(|error| error.to_string())?
            .reply()
            .map_err(|error| error.to_string())?;
        if mapping.keysyms_per_keycode == 0 {
            return Err("X11 returned an empty keyboard mapping".into());
        }
        self.keys = mapping
            .keysyms
            .chunks(usize::from(mapping.keysyms_per_keycode))
            .enumerate()
            .filter_map(|(offset, symbols)| {
                classify_symbols(symbols).map(|key| (first + offset as u8, key))
            })
            .collect();
        Ok(())
    }

    pub(crate) fn poll(&mut self) -> Result<Option<KeyEdge>, String> {
        let event = self
            .connection
            .poll_for_event()
            .map_err(|error| error.to_string())?;
        let (code, pressed) = match event {
            Some(Event::XinputRawKeyPress(event))
                if !event.flags.contains(KeyEventFlags::KEY_REPEAT) =>
            {
                (event.detail, true)
            }
            Some(Event::XinputRawKeyRelease(event)) => (event.detail, false),
            Some(Event::MappingNotify(_)) => {
                self.refresh_mapping()?;
                return Ok(None);
            }
            _ => return Ok(None),
        };
        Ok(self
            .keys
            .iter()
            .find(|(keycode, _)| u32::from(*keycode) == code)
            .map(|(_, key)| KeyEdge { key: *key, pressed }))
    }

    pub(crate) fn pressed_keys(&self) -> Result<Vec<u16>, String> {
        let keys = self
            .connection
            .query_keymap()
            .map_err(|error| error.to_string())?
            .reply()
            .map_err(|error| error.to_string())?;
        Ok(decode_pressed_keymap(&keys.keys))
    }

    pub(crate) fn held_keys(&self, pressed: &[u16]) -> Vec<Key> {
        self.keys
            .iter()
            .filter(|(code, _)| pressed.contains(&u16::from(*code)))
            .map(|(_, key)| *key)
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keyboard_mapping_distinguishes_sides_and_accepts_altgr() {
        for symbol in [0xffea, 0xfe03, 0xff7e] {
            assert_eq!(classify_symbols(&[symbol]), Some(Key::RightAlt));
        }
        assert_eq!(classify_symbols(&[0xffe9]), None);
        assert_eq!(classify_symbols(&[0xffe1]), Some(Key::LeftShift));
        assert_eq!(classify_symbols(&[0xffe2]), Some(Key::RightShift));
        assert_eq!(classify_symbols(&[0x20]), Some(Key::Space));
        assert_eq!(classify_symbols(&[]), None);
    }

    #[test]
    fn wayland_cannot_silently_use_xwayland_observation() {
        assert!(X11Keyboard::connect("wayland").is_err());
        assert!(X11Keyboard::connect("unknown").is_err());
    }

    #[test]
    fn physical_snapshot_includes_unmapped_keys_and_high_keycodes() {
        let mut keys = [0u8; 32];
        keys[0] = 1;
        keys[7] = 4;
        keys[31] = 128;
        assert_eq!(decode_pressed_keymap(&keys), vec![0, 58, 255]);
    }

    #[test]
    #[ignore = "Requires a real X11 desktop and explicit keyboard observation approval"]
    fn real_x11_connection_can_read_mapping_and_physical_state() {
        assert_eq!(
            std::env::var("OPENTYPELESS_APPROVED_X11_PROBE").as_deref(),
            Ok("1")
        );
        let mut keyboard = X11Keyboard::connect("x11").unwrap();
        assert!(keyboard.pressed_keys().is_ok());
        assert!(keyboard.poll().is_ok());
    }
}
