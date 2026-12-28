#![cfg(target_os = "linux")]

use enigo::{Direction, Enigo, Key, Keyboard, Settings};
use std::time::{Duration, Instant};
use x11rb::connection::Connection;
use x11rb::protocol::xproto::{
    ConnectionExt, CreateWindowAux, EventMask, InputFocus, KeyButMask, WindowClass,
};
use x11rb::protocol::Event;

// Run on an isolated Xvfb display so the test never sends input to a user session.
#[test]
#[ignore = "requires an isolated X11 display; run with xvfb-run"]
fn x11_keyboard_output_sends_unicode_and_shortcuts_without_libxdo() {
    let (connection, screen_index) = x11rb::connect(None).unwrap();
    let screen = &connection.setup().roots[screen_index];
    let window = connection.generate_id().unwrap();
    connection
        .create_window(
            x11rb::COPY_DEPTH_FROM_PARENT,
            window,
            screen.root,
            0,
            0,
            100,
            100,
            0,
            WindowClass::INPUT_OUTPUT,
            screen.root_visual,
            &CreateWindowAux::new().event_mask(EventMask::KEY_PRESS | EventMask::KEY_RELEASE),
        )
        .unwrap()
        .check()
        .unwrap();
    connection.map_window(window).unwrap().check().unwrap();
    connection
        .set_input_focus(InputFocus::NONE, x11rb::NONE, x11rb::CURRENT_TIME)
        .unwrap()
        .check()
        .unwrap();
    assert!(matches!(
        opentypeless_lib::selection::capture_x11_dictation_selection(&|| true),
        Err(opentypeless_lib::selection::SelectionError::SelectionUnconfirmed)
    ));
    connection
        .set_input_focus(InputFocus::PARENT, window, x11rb::CURRENT_TIME)
        .unwrap()
        .check()
        .unwrap();

    // An empty PRIMARY must not send Ctrl+C (which interrupts a terminal) or
    // require a clipboard owner. Any extra keypress will also fail the checks below.
    let selection = opentypeless_lib::selection::capture_x11_dictation_selection(&|| true)
        .expect("ordinary dictation with no X11 selection should continue");
    assert_eq!(selection.into_checked(), Ok(None));

    let mut keyboard = Enigo::new(&Settings::default()).unwrap();
    keyboard.text("aA中").unwrap();
    for (modifier, key) in [
        (Key::Shift, Key::Return),
        (Key::Control, Key::Unicode('v')),
        (Key::Control, Key::Unicode('c')),
    ] {
        keyboard.key(modifier, Direction::Press).unwrap();
        keyboard.key(key, Direction::Click).unwrap();
        keyboard.key(modifier, Direction::Release).unwrap();
    }

    let expected = [
        (0x61, KeyButMask::default()),
        (0x41, KeyButMask::default()),
        (0x0100_4e2d, KeyButMask::default()),
        (0xffe1, KeyButMask::default()),
        (0xff0d, KeyButMask::SHIFT),
        (0xffe3, KeyButMask::default()),
        (0x76, KeyButMask::CONTROL),
        (0xffe3, KeyButMask::default()),
        (0x63, KeyButMask::CONTROL),
    ];
    let deadline = Instant::now() + Duration::from_secs(5);
    let mut presses = Vec::new();
    let mut releases = Vec::new();
    while presses.len() < expected.len() || releases.len() < expected.len() {
        assert!(Instant::now() < deadline, "timed out waiting for X11 input");
        match connection.poll_for_event().unwrap() {
            Some(Event::KeyPress(event)) => presses.push(event),
            Some(Event::KeyRelease(event)) => releases.push(event.detail),
            Some(_) => {}
            None => std::thread::sleep(Duration::from_millis(5)),
        }
    }
    // Inspect the mapping before Enigo drops and restores temporary Unicode keys.
    for (event, (expected_symbol, expected_modifier)) in presses.iter().zip(expected) {
        let mapping = connection
            .get_keyboard_mapping(event.detail, 1)
            .unwrap()
            .reply()
            .unwrap();
        assert!(mapping.keysyms.contains(&expected_symbol));
        let modifiers = u16::from(KeyButMask::SHIFT) | u16::from(KeyButMask::CONTROL);
        assert_eq!(
            u16::from(event.state) & modifiers,
            u16::from(expected_modifier)
        );
    }
    for event in presses {
        let index = releases
            .iter()
            .position(|code| *code == event.detail)
            .unwrap();
        releases.remove(index);
    }
    assert!(releases.is_empty());
}
