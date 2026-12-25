//! Records a run with the iPhone's own GPS, screen on or off. All of it is in ios/Sources; other
//! platforms get an empty plugin, and the app doesn't offer to record there.
use tauri::{plugin::{Builder, TauriPlugin}, Runtime};

#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_run_recorder);

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::<R>::new("run-recorder")
        .setup(|_app, _api| {
            #[cfg(target_os = "ios")]
            _api.register_ios_plugin(init_plugin_run_recorder)?;
            Ok(())
        })
        .build()
}
