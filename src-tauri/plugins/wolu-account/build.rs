fn main() {
    tauri_plugin::Builder::new(&["account", "check", "log_in", "sign_up", "resend", "sign_out"]).build();
}
