//! Core Audio objects are constructed, used and released on the mute worker's COM apartment.
use super::output_mute_state::EndpointAdapter;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use windows::core::{implement, GUID, PCWSTR};
use windows::Win32::Media::Audio::Endpoints::{
    IAudioEndpointVolume, IAudioEndpointVolumeCallback, IAudioEndpointVolumeCallback_Impl,
};
use windows::Win32::Media::Audio::{
    eMultimedia, eRender, IMMDeviceEnumerator, MMDeviceEnumerator, AUDIO_VOLUME_NOTIFICATION_DATA,
};
use windows::Win32::System::Com::{CoCreateInstance, CoTaskMemFree, CLSCTX_ALL};

const EVENT_CONTEXT: GUID = GUID::from_u128(0xb92aa906_a951_4df4_b11b_506e0db6b287);

#[derive(Default)]
struct NotificationState {
    last_muted: AtomicBool,
    external_change: AtomicBool,
}

impl NotificationState {
    fn observe(&self, muted: bool, own_event: bool) {
        let previous = self.last_muted.swap(muted, Ordering::SeqCst);
        // Volume-only notifications do not revoke mute ownership.
        if previous != muted && !own_event {
            self.external_change.store(true, Ordering::SeqCst);
        }
    }
}

#[implement(IAudioEndpointVolumeCallback)]
struct VolumeCallback {
    state: Arc<NotificationState>,
}

impl IAudioEndpointVolumeCallback_Impl for VolumeCallback_Impl {
    fn OnNotify(&self, data: *mut AUDIO_VOLUME_NOTIFICATION_DATA) -> windows::core::Result<()> {
        // Core Audio owns this pointer for the duration of the callback. Copy only scalar fields;
        // never block, call Tauri, or access a COM endpoint from its notification thread.
        if let Some(data) = unsafe { data.as_ref() } {
            self.state.observe(
                data.bMuted.as_bool(),
                data.guidEventContext == EVENT_CONTEXT,
            );
        }
        Ok(())
    }
}

pub struct CoreAudioEndpoint {
    enumerator: Option<IMMDeviceEnumerator>,
    watcher: Option<(String, IAudioEndpointVolume, IAudioEndpointVolumeCallback)>,
    notifications: Arc<NotificationState>,
}

fn failure(stage: &str, error: windows::core::Error) -> String {
    tracing::warn!(
        platform = "windows",
        stage,
        hresult = error.code().0,
        "Background mute failed"
    );
    stage.into()
}

impl CoreAudioEndpoint {
    /// Must only be called after successful CoInitializeEx on this same thread.
    pub fn new(com_ready: bool) -> Self {
        let enumerator = if com_ready {
            unsafe { CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL) }
                .map_err(|e| failure("enumerator", e))
                .ok()
        } else {
            None
        };
        Self {
            enumerator,
            watcher: None,
            notifications: Arc::new(NotificationState::default()),
        }
    }

    pub fn available(&self) -> bool {
        self.enumerator.is_some()
    }

    fn volume(&self, id: &str) -> Result<IAudioEndpointVolume, String> {
        if let Some((watched_id, volume, _)) = &self.watcher {
            if watched_id == id {
                return Ok(volume.clone());
            }
        }
        let wide: Vec<u16> = id.encode_utf16().chain(Some(0)).collect();
        let enumerator = self.enumerator.as_ref().ok_or("com")?;
        unsafe {
            let device = enumerator
                .GetDevice(PCWSTR(wide.as_ptr()))
                .map_err(|e| failure("device", e))?;
            device
                .Activate(CLSCTX_ALL, None)
                .map_err(|e| failure("activate", e))
        }
    }
}

impl EndpointAdapter for CoreAudioEndpoint {
    fn default_endpoint(&mut self) -> Result<String, String> {
        let enumerator = self.enumerator.as_ref().ok_or("com")?;
        unsafe {
            let device = enumerator
                .GetDefaultAudioEndpoint(eRender, eMultimedia)
                .map_err(|e| failure("default", e))?;
            let id = device.GetId().map_err(|e| failure("id", e))?;
            let result = id.to_string().map_err(|e| failure("id", e.into()));
            CoTaskMemFree(Some(id.0.cast()));
            result
        }
    }

    fn read_muted(&mut self, id: &str) -> Result<bool, String> {
        unsafe {
            self.volume(id)?
                .GetMute()
                .map(|value| value.as_bool())
                .map_err(|e| failure("query", e))
        }
    }

    fn set_muted(&mut self, id: &str, muted: bool) -> Result<(), String> {
        unsafe {
            self.volume(id)?
                .SetMute(muted, &EVENT_CONTEXT)
                .map_err(|e| failure("set", e))
        }
    }

    fn watch(&mut self, id: &str, initial_muted: bool) -> Result<(), String> {
        self.unwatch();
        let volume = self.volume(id)?;
        // Give each watcher its own state: late callbacks from an unregistered endpoint cannot
        // revoke ownership of a later recording or a different endpoint.
        self.notifications = Arc::new(NotificationState::default());
        self.notifications
            .last_muted
            .store(initial_muted, Ordering::SeqCst);
        let callback: IAudioEndpointVolumeCallback = VolumeCallback {
            state: self.notifications.clone(),
        }
        .into();
        unsafe {
            volume
                .RegisterControlChangeNotify(&callback)
                .map_err(|e| failure("notification", e))?;
        }
        self.watcher = Some((id.into(), volume, callback));
        Ok(())
    }

    fn external_mute_changed(&mut self) -> bool {
        self.notifications
            .external_change
            .swap(false, Ordering::SeqCst)
    }

    fn unwatch(&mut self) {
        if let Some((_, volume, callback)) = self.watcher.take() {
            let _ = unsafe { volume.UnregisterControlChangeNotify(&callback) }
                .map_err(|e| failure("unregister", e));
        }
    }
}

impl Drop for CoreAudioEndpoint {
    fn drop(&mut self) {
        self.unwatch();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn notifications_distinguish_own_mute_volume_and_external_mute_changes() {
        let state = NotificationState::default();
        state.observe(true, true);
        state.observe(true, false); // user changes volume, mute bit unchanged
        assert!(!state.external_change.load(Ordering::SeqCst));
        state.observe(false, false);
        state.observe(true, false); // unmute then mute still revokes ownership
        assert!(state.external_change.load(Ordering::SeqCst));
    }
}
