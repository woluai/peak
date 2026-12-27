// Shared entry point for desktop and mobile. On iOS/Android Tauri calls
// `run()` through the generated `mobile_entry_point`; on desktop `main.rs` calls it.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // On-device persistence: a JSON store in the per-platform app-data dir
        // ($APPDATA on desktop, the app sandbox on iOS/Android). Peak keeps ALL
        // of a user's data here — nothing is sent off the device, signed in or not.
        .plugin(tauri_plugin_store::Builder::default().build())
        // Links to the studies behind the strength standards open in the browser.
        .plugin(tauri_plugin_opener::init())
        // GPS for a run, with the screen on or off. iPhone only.
        .plugin(tauri_plugin_run_recorder::init())
        // Log in with Wolu. Optional: the app works without an account.
        .plugin(tauri_plugin_wolu_account::init())
        // The window is made here ("create": false in tauri.conf.json) because the webview cancels
        // downloads unless something says yes. A backup or a CSV then lands in Downloads.
        .setup(|app| {
            let window = &app.config().app.windows[0];
            tauri::WebviewWindowBuilder::from_config(app.handle(), window)?
                .on_download(|_, _| true)
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Peak");
}
