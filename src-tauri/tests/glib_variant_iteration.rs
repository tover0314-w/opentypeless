#![cfg(target_os = "linux")]

use glib::variant::ToVariant;

#[test]
fn borrowed_strings_survive_forward_backward_and_skipping_iteration() {
    let value = vec!["first", "你好", "🙂", "last"].to_variant();
    assert_eq!(
        value.array_iter_str().unwrap().collect::<Vec<_>>(),
        ["first", "你好", "🙂", "last"]
    );
    let mut iterator = value.array_iter_str().unwrap();
    assert_eq!(iterator.next(), Some("first"));
    assert_eq!(iterator.next_back(), Some("last"));
    assert_eq!(iterator.nth(1), Some("🙂"));
    assert_eq!(iterator.next(), None);
    assert_eq!(value.array_iter_str().unwrap().nth_back(1), Some("🙂"));
    assert_eq!(value.array_iter_str().unwrap().last(), Some("last"));
    assert_eq!(
        Vec::<String>::new()
            .to_variant()
            .array_iter_str()
            .unwrap()
            .next(),
        None
    );
}
