use std::sync::Mutex;

use block2::RcBlock;
use objc2::msg_send;
use objc2::runtime::{AnyClass, AnyObject, Bool};
use tokio::sync::oneshot;

#[link(name = "AVFoundation", kind = "framework")]
extern "C" {
    static AVMediaTypeAudio: *const AnyObject;
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Permission {
    Granted,
    NotDetermined,
    Denied,
}

pub(crate) fn permission() -> Permission {
    let Some(device) = AnyClass::get("AVCaptureDevice") else {
        return Permission::Denied;
    };
    let status: isize =
        unsafe { msg_send![device, authorizationStatusForMediaType: AVMediaTypeAudio] };
    match status {
        0 => Permission::NotDetermined,
        3 => Permission::Granted,
        _ => Permission::Denied,
    }
}

fn request_receiver() -> Option<oneshot::Receiver<bool>> {
    let device = AnyClass::get("AVCaptureDevice")?;
    let (send, receive) = oneshot::channel();
    let send = Mutex::new(Some(send));
    let block = RcBlock::new(move |granted: Bool| {
        if let Some(send) = send
            .lock()
            .unwrap_or_else(|error| error.into_inner())
            .take()
        {
            let _ = send.send(granted.as_bool());
        }
    });
    let _: () = unsafe {
        msg_send![device, requestAccessForMediaType: AVMediaTypeAudio, completionHandler: &*block]
    };
    Some(receive)
}

pub(crate) async fn request_permission() -> bool {
    let Some(receive) = request_receiver() else {
        return false;
    };
    matches!(
        tokio::time::timeout(super::STARTUP_TIMEOUT, receive).await,
        Ok(Ok(true))
    )
}
