# OpenTypeless keyring dependency

The library sources and licenses are byte-for-byte copies of the
[keyring 3.6.3 crate](https://crates.io/crates/keyring/3.6.3). The original archive's
SHA-256 is `eebcc3aff044e5944a8fbaf69eb277d11986064cba30c468730e8b9909fb551c`.

The library manifest comes from Cargo.toml.orig with examples and development
metadata omitted. Its only feature change removes `secret-service?/crypto-rust`
from `crypto-rust`. Cargo otherwise locks the unused asynchronous Secret Service
backend with zbus 4, which has no fix for RUSTSEC-2026-0724.

Keep `linux-native-sync-persistent` and `crypto-rust` together. The synchronous
backend still uses dbus-secret-service with encrypted sessions. Windows and
macOS use their existing native backends. Revisit this patch before switching
to an asynchronous backend. Remove it when the upstream dependency can resolve
without zbus 4.
