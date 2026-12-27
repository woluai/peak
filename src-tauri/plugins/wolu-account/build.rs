fn main() {
    tauri_plugin::Builder::new(&["account", "check", "usage", "models", "ask", "log_in", "sign_up", "resend", "browser", "qr", "stop", "sign_out"])
        .ios_path("ios")
        .build();
}
