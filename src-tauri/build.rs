fn main() {
    // Declarar los comandos obliga a concederlos uno a uno en capabilities/.
    let commands = &[
        "check_for_updates",
        "open_external",
        "download_update",
        "show_downloaded_update",
    ];
    let manifest = tauri_build::AppManifest::new().commands(commands);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
        .expect("tauri-build");
}
