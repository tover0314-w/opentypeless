//! Platform-independent Windows mute ownership and recovery policy.
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

pub const WINDOWS_MARKER: &str = "background-mute.windows.v1.json";

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct RecoveryRecord {
    pub version: u32,
    pub os: String,
    pub endpoint_id: String,
    pub original_muted: bool,
    pub session: u64,
    pub created_at_ms: u64,
}

impl RecoveryRecord {
    fn valid(&self) -> bool {
        self.version == 1
            && self.os == "windows"
            && !self.endpoint_id.is_empty()
            && !self.endpoint_id.contains('\0')
            && self.endpoint_id.len() <= 4096
            && !self.original_muted
            && self.session > 0
    }
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MuteStatus {
    pub pending_recovery: bool,
    pub can_restore: bool,
    pub can_discard: bool,
    pub error: Option<String>,
}

/// All calls (and any COM objects) stay on the worker thread. Only mute bits are exposed.
pub trait EndpointAdapter {
    fn default_endpoint(&mut self) -> Result<String, String>;
    fn read_muted(&mut self, id: &str) -> Result<bool, String>;
    fn set_muted(&mut self, id: &str, muted: bool) -> Result<(), String>;
    fn watch(&mut self, id: &str, initial_muted: bool) -> Result<(), String>;
    fn external_mute_changed(&mut self) -> bool;
    fn unwatch(&mut self);
}

pub struct MuteController<A> {
    pub adapter: A,
    marker: PathBuf,
    record: Option<RecoveryRecord>,
    pending: bool,
    owned: bool,
    recording: bool,
    enabled: bool,
    session: u64,
    deadline: Option<Instant>,
    error: Option<String>,
}

impl<A: EndpointAdapter> MuteController<A> {
    pub fn new(adapter: A, marker: PathBuf, enabled: bool) -> Self {
        let pending = marker.exists();
        use std::io::Read;
        let record = std::fs::File::open(&marker).ok().and_then(|file| {
            let mut data = Vec::new();
            file.take(16_385).read_to_end(&mut data).ok()?;
            // Bound parsing; a corrupt/unknown record is discard-only, never default-device recovery.
            if data.len() > 16_384 {
                return None;
            }
            serde_json::from_slice::<RecoveryRecord>(&data)
                .ok()
                .filter(RecoveryRecord::valid)
        });
        Self {
            adapter,
            marker,
            record,
            pending,
            owned: false,
            recording: false,
            enabled,
            session: 0,
            deadline: None,
            error: if pending {
                Some("recovery".into())
            } else {
                None
            },
        }
    }

    pub fn status(&self) -> MuteStatus {
        MuteStatus {
            pending_recovery: self.pending && !self.owned,
            can_restore: self.record.is_some() && !self.recording,
            can_discard: !self.recording && !self.owned,
            error: self.error.clone(),
        }
    }

    pub fn report_error(&mut self, stage: &str) {
        self.error = Some(stage.into());
    }

    pub fn wait_duration(&self) -> Duration {
        self.deadline
            .map(|at| at.saturating_duration_since(Instant::now()))
            .unwrap_or(Duration::from_millis(100))
            .min(Duration::from_millis(100))
    }

    pub fn recording_changed(&mut self, recording: bool) {
        self.observe_external_change();
        self.recording = recording;
        self.session = self.session.wrapping_add(1).max(1);
        self.deadline = if recording && self.enabled && !self.pending {
            Some(Instant::now() + Duration::from_millis(500))
        } else {
            None
        };
        if !recording {
            self.restore_owned();
        }
    }

    pub fn enabled_changed(&mut self, enabled: bool) {
        self.enabled = enabled;
        if !enabled {
            self.deadline = None;
            self.observe_external_change();
            self.restore_owned();
        }
        // Enabling in the middle of a recording never re-arms its delayed mute.
    }

    pub fn tick(&mut self) {
        self.observe_external_change();
        if self.deadline.is_some_and(|at| Instant::now() >= at) {
            self.deadline = None;
            if self.recording && self.enabled && !self.pending {
                if let Err(stage) = self.mute() {
                    self.error = Some(stage);
                }
            }
        }
    }

    fn mute(&mut self) -> Result<(), String> {
        let id = self
            .adapter
            .default_endpoint()
            .map_err(|_| "device".to_string())?;
        if self
            .adapter
            .read_muted(&id)
            .map_err(|_| "query".to_string())?
        {
            return Ok(());
        }
        self.adapter
            .watch(&id, false)
            .map_err(|_| "notification".to_string())?;
        let record = RecoveryRecord {
            version: 1,
            os: "windows".into(),
            endpoint_id: id.clone(),
            original_muted: false,
            session: self.session,
            created_at_ms: SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap_or_default()
                .as_millis()
                .min(u64::MAX as u128) as u64,
        };
        if publish_record(&self.marker, &record).is_err() {
            self.adapter.unwatch();
            // Never overwrite an existing, possibly unresolved recovery task.
            self.pending = self.marker.exists();
            return Err("marker".into());
        }
        self.record = Some(record);
        self.pending = true;
        self.owned = true;
        // Registration/persistence can take time. Do not override a user mute observed meanwhile.
        if self.adapter.external_mute_changed() || self.adapter.read_muted(&id).ok() != Some(false)
        {
            self.adapter.unwatch();
            self.owned = false;
            if !self.clear_record() {
                return Err("marker".into());
            }
            return Ok(());
        }
        // Unknown SetMute outcomes retain ownership and the durable recovery record.
        self.adapter
            .set_muted(&id, true)
            .map_err(|_| "mute".to_string())?;
        if self.adapter.read_muted(&id).ok() != Some(true) {
            return Err("mute".into());
        }
        self.error = None;
        Ok(())
    }

    fn observe_external_change(&mut self) {
        if self.owned && self.adapter.external_mute_changed() {
            self.owned = false;
            self.adapter.unwatch();
            // External takeover must NEVER lead to automatic unmute, even if unlink fails.
            if !self.clear_record() {
                self.error = Some("marker".into());
            }
        }
    }

    fn restore_owned(&mut self) {
        if self.owned && self.restore_record().is_err() {
            self.error = Some("restore".into());
            // Relinquish automatic retries; only an explicit user recovery may retry.
            self.owned = false;
            self.adapter.unwatch();
        }
    }

    fn restore_record(&mut self) -> Result<(), String> {
        let record = self.record.as_ref().ok_or("record")?;
        let id = record.endpoint_id.clone();
        if self.adapter.read_muted(&id).map_err(|_| "device")? {
            self.adapter.set_muted(&id, false).map_err(|_| "restore")?;
        }
        if self.adapter.read_muted(&id).ok() != Some(false) {
            return Err("restore".into());
        }
        self.adapter.unwatch();
        if !self.clear_record() {
            return Err("marker".into());
        }
        Ok(())
    }

    fn clear_record(&mut self) -> bool {
        match std::fs::remove_file(&self.marker) {
            Ok(()) => {}
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => {}
            Err(_) => return false,
        }
        self.pending = false;
        self.owned = false;
        self.record = None;
        self.error = None;
        true
    }

    /// Startup records are historical evidence, not proof of present ownership.
    pub fn resolve_recovery(&mut self, restore: bool) -> Result<(), String> {
        if self.recording || self.owned {
            return Err("recording".into());
        }
        if restore {
            self.restore_record()
        } else {
            if self.clear_record() {
                Ok(())
            } else {
                Err("marker".into())
            }
        }
    }

    pub fn shutdown(&mut self) {
        self.recording = false;
        self.deadline = None;
        self.observe_external_change();
        self.restore_owned();
        self.adapter.unwatch();
    }
}

fn publish_record(path: &Path, record: &RecoveryRecord) -> std::io::Result<()> {
    use std::io::Write;
    let parent = path
        .parent()
        .ok_or_else(|| std::io::Error::other("marker parent"))?;
    std::fs::create_dir_all(parent)?;
    let temporary = parent.join(format!(
        ".background-mute-{}-{}.tmp",
        std::process::id(),
        record.session
    ));
    let result = (|| {
        let mut file = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temporary)?;
        file.write_all(&serde_json::to_vec(record)?)?;
        file.sync_all()?;
        drop(file);
        // Atomic same-directory publication without replacement of a pending record.
        std::fs::hard_link(&temporary, path)
    })();
    let _ = std::fs::remove_file(temporary);
    result
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;
    use std::sync::atomic::{AtomicU64, Ordering};

    #[derive(Default)]
    struct FakeEndpoint {
        default: String,
        devices: HashMap<String, bool>,
        writes: Vec<(String, bool)>,
        external: bool,
        query_fails: bool,
        set_fails: bool,
        watch_fails: bool,
        takeover_on_watch: bool,
    }
    impl EndpointAdapter for FakeEndpoint {
        fn default_endpoint(&mut self) -> Result<String, String> {
            if self.default.is_empty() {
                Err("no device".into())
            } else {
                Ok(self.default.clone())
            }
        }
        fn read_muted(&mut self, id: &str) -> Result<bool, String> {
            if self.query_fails {
                return Err("query".into());
            }
            self.devices.get(id).copied().ok_or("disconnected".into())
        }
        fn set_muted(&mut self, id: &str, muted: bool) -> Result<(), String> {
            self.writes.push((id.into(), muted));
            if let Some(value) = self.devices.get_mut(id) {
                *value = muted;
            }
            if self.set_fails {
                Err("unknown result".into())
            } else {
                Ok(())
            }
        }
        fn watch(&mut self, _: &str, _: bool) -> Result<(), String> {
            if self.watch_fails {
                return Err("watch".into());
            }
            self.external = self.takeover_on_watch;
            Ok(())
        }
        fn external_mute_changed(&mut self) -> bool {
            std::mem::take(&mut self.external)
        }
        fn unwatch(&mut self) {}
    }

    struct TestDirectory(PathBuf);
    impl TestDirectory {
        fn new() -> Self {
            static NEXT: AtomicU64 = AtomicU64::new(0);
            let path = std::env::temp_dir().join(format!(
                "opentypeless-mute-test-{}-{}",
                std::process::id(),
                NEXT.fetch_add(1, Ordering::SeqCst)
            ));
            std::fs::create_dir_all(&path).unwrap();
            Self(path)
        }
        fn marker(&self) -> PathBuf {
            self.0.join(WINDOWS_MARKER)
        }
        fn controller(&self) -> MuteController<FakeEndpoint> {
            let adapter = FakeEndpoint {
                default: "speaker-A".into(),
                devices: HashMap::from([("speaker-A".into(), false), ("speaker-B".into(), false)]),
                ..Default::default()
            };
            MuteController::new(adapter, self.marker(), true)
        }
    }
    impl Drop for TestDirectory {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.0);
        }
    }
    fn fire(controller: &mut MuteController<FakeEndpoint>) {
        controller.deadline = Some(Instant::now());
        controller.tick();
    }

    #[test]
    fn delayed_mute_restores_original_endpoint_not_new_default() {
        let dir = TestDirectory::new();
        let mut state = dir.controller();
        state.recording_changed(true);
        assert!(state.wait_duration() > Duration::ZERO);
        assert!(state.adapter.writes.is_empty());
        fire(&mut state);
        let record: RecoveryRecord =
            serde_json::from_slice(&std::fs::read(dir.marker()).unwrap()).unwrap();
        assert_eq!(record.endpoint_id, "speaker-A");
        state.adapter.default = "speaker-B".into();
        state.recording_changed(false);
        assert_eq!(
            state.adapter.writes,
            [("speaker-A".into(), true), ("speaker-A".into(), false)]
        );
        assert!(!dir.marker().exists());
    }

    #[test]
    fn short_recordings_cancel_and_a_new_recording_waits_its_own_delay() {
        let dir = TestDirectory::new();
        let mut state = dir.controller();
        state.recording_changed(true);
        state.recording_changed(false);
        state.tick();
        assert!(state.adapter.writes.is_empty());
        assert!(state.deadline.is_none());
        state.recording_changed(true);
        state.tick();
        assert!(state.adapter.writes.is_empty());
        fire(&mut state);
        assert_eq!(state.adapter.writes.len(), 1);
        state.shutdown();
        assert!(!dir.marker().exists());
    }

    #[test]
    fn disabling_restores_immediately_and_reenabling_does_not_arm_mid_recording() {
        let dir = TestDirectory::new();
        let mut state = dir.controller();
        state.recording_changed(true);
        fire(&mut state);
        state.enabled_changed(false);
        assert!(!state.adapter.devices["speaker-A"]);
        assert!(!dir.marker().exists());
        state.enabled_changed(true);
        state.tick();
        assert!(state.deadline.is_none());
        state.recording_changed(false);
        state.recording_changed(true);
        fire(&mut state);
        assert!(state.adapter.devices["speaker-A"]);
    }

    #[test]
    fn disabling_before_delay_prevents_mute() {
        let dir = TestDirectory::new();
        let mut state = dir.controller();
        state.recording_changed(true);
        state.enabled_changed(false);
        state.tick();
        assert!(state.deadline.is_none());
        assert!(state.adapter.writes.is_empty());
    }

    #[test]
    fn already_muted_missing_device_and_query_or_watch_failure_never_write() {
        for mode in 0..4 {
            let dir = TestDirectory::new();
            let mut state = dir.controller();
            match mode {
                0 => {
                    state.adapter.devices.insert("speaker-A".into(), true);
                }
                1 => state.adapter.default.clear(),
                2 => state.adapter.query_fails = true,
                _ => state.adapter.watch_fails = true,
            }
            state.recording_changed(true);
            fire(&mut state);
            state.shutdown();
            assert!(state.adapter.writes.is_empty());
            assert!(!dir.marker().exists());
        }
    }

    #[test]
    fn marker_publication_failure_prevents_set_mute() {
        let dir = TestDirectory::new();
        let mut state = dir.controller();
        state.marker = dir.0.clone(); // a directory cannot be replaced by a file
        state.recording_changed(true);
        fire(&mut state);
        assert!(state.adapter.writes.is_empty());
        assert_eq!(state.status().error.as_deref(), Some("marker"));
    }

    #[test]
    fn external_takeover_before_set_or_after_mute_never_auto_unmutes() {
        for before_set in [true, false] {
            let dir = TestDirectory::new();
            let mut state = dir.controller();
            state.adapter.takeover_on_watch = before_set;
            state.recording_changed(true);
            fire(&mut state);
            if !before_set {
                state.adapter.external = true;
            }
            state.recording_changed(false);
            state.shutdown();
            assert!(!state.adapter.writes.iter().any(|(_, muted)| !muted));
            assert!(!dir.marker().exists());
        }
    }

    #[test]
    fn unknown_set_outcome_keeps_record_until_confirmed_restore() {
        let dir = TestDirectory::new();
        let mut state = dir.controller();
        state.adapter.set_fails = true;
        state.recording_changed(true);
        fire(&mut state);
        assert!(dir.marker().exists());
        assert!(state.owned);
        state.adapter.set_fails = false;
        state.recording_changed(false);
        assert!(!dir.marker().exists());
        assert!(!state.adapter.devices["speaker-A"]);
    }

    #[test]
    fn disconnected_original_device_keeps_manual_recovery_and_never_touches_default() {
        let dir = TestDirectory::new();
        let mut state = dir.controller();
        state.recording_changed(true);
        fire(&mut state);
        state.adapter.devices.remove("speaker-A");
        state.adapter.default = "speaker-B".into();
        state.recording_changed(false);
        assert!(state.status().pending_recovery);
        assert!(state.status().can_restore);
        assert!(state.resolve_recovery(true).is_err());
        assert!(dir.marker().exists());
        assert_eq!(state.adapter.writes.len(), 1);
        state.adapter.devices.insert("speaker-A".into(), true);
        state.resolve_recovery(true).unwrap();
        assert!(!dir.marker().exists());
    }

    #[test]
    fn startup_never_restores_without_consent_and_blocks_new_mutes() {
        let dir = TestDirectory::new();
        let mut previous = dir.controller();
        previous.recording_changed(true);
        fire(&mut previous);
        let mut state = MuteController::new(previous.adapter, dir.marker(), true);
        assert!(state.status().pending_recovery);
        assert!(state.status().can_restore);
        state.recording_changed(true);
        state.tick();
        assert_eq!(state.adapter.writes.len(), 1);
        assert!(!state.status().can_discard);
        assert!(state.resolve_recovery(true).is_err());
        state.recording_changed(false);
        state.shutdown();
        assert_eq!(state.adapter.writes.len(), 1);
        state.resolve_recovery(false).unwrap(); // keep current state; no SetMute
        assert!(state.adapter.devices["speaker-A"]);
        assert_eq!(state.adapter.writes.len(), 1);
    }

    #[test]
    fn startup_restores_original_device_only_after_explicit_consent() {
        let dir = TestDirectory::new();
        let mut previous = dir.controller();
        previous.recording_changed(true);
        fire(&mut previous);
        previous.adapter.default = "speaker-B".into();
        let mut state = MuteController::new(previous.adapter, dir.marker(), true);
        state.tick();
        state.shutdown();
        assert_eq!(state.adapter.writes.len(), 1);
        state.resolve_recovery(true).unwrap();
        assert_eq!(
            state.adapter.writes.last(),
            Some(&("speaker-A".into(), false))
        );
        assert!(!dir.marker().exists());
    }

    #[test]
    fn external_takeover_with_failed_marker_cleanup_never_auto_restores() {
        let dir = TestDirectory::new();
        let mut state = dir.controller();
        state.recording_changed(true);
        fire(&mut state);
        std::fs::remove_file(dir.marker()).unwrap();
        std::fs::create_dir(dir.marker()).unwrap(); // deterministic unlink failure
        state.adapter.external = true;
        state.tick();
        state.recording_changed(false);
        state.enabled_changed(false);
        state.shutdown();
        assert!(state.status().pending_recovery);
        assert!(!state.owned);
        assert_eq!(state.adapter.writes.len(), 1);
        assert!(state.adapter.devices["speaker-A"]);
        std::fs::remove_dir(dir.marker()).unwrap();
    }

    #[test]
    fn corrupt_unknown_and_oversized_records_are_discard_only() {
        for bytes in [
            b"invalid json".to_vec(),
            b"{\"version\":999}".to_vec(),
            vec![b'x'; 20_000],
        ] {
            let dir = TestDirectory::new();
            std::fs::write(dir.marker(), bytes).unwrap();
            let mut state = dir.controller();
            assert!(state.status().pending_recovery);
            assert!(!state.status().can_restore);
            assert!(state.resolve_recovery(true).is_err());
            assert!(state.adapter.writes.is_empty());
            state.resolve_recovery(false).unwrap();
        }
    }

    #[test]
    fn publishing_never_overwrites_an_unresolved_record() {
        let dir = TestDirectory::new();
        let mut state = dir.controller();
        state.recording_changed(true);
        fire(&mut state);
        let before = std::fs::read(dir.marker()).unwrap();
        let record = state.record.as_ref().unwrap();
        assert!(publish_record(&dir.marker(), record).is_err());
        assert_eq!(std::fs::read(dir.marker()).unwrap(), before);
    }
}
