fn main() {
    tauri_plugin::Builder::new(&["account", "check", "usage", "ask", "log_in", "sign_up", "resend", "sign_out"]).build();
}
