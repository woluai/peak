fn main() {
    tauri_plugin::Builder::new(&["account", "check", "usage", "models", "ask", "log_in", "sign_up", "resend", "sign_out"]).build();
}
