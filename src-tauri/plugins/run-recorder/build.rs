fn main() {
    tauri_plugin::Builder::new(&["watch", "unwatch", "start", "pause", "resume", "clear", "poll", "say", "share", "settings"])
        .ios_path("ios")
        .build();
}
