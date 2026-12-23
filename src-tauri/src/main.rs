// Cáscara de escritorio en Tauri; equivalente a desktop/main.cjs.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod migrate;
mod updater;

use serde_json::{json, Value};
use std::{
    path::PathBuf,
    sync::atomic::{AtomicBool, Ordering},
    sync::Mutex,
};
use tauri::{
    async_runtime::spawn_blocking,
    ipc::Channel,
    menu::{Menu, MenuItem, PredefinedMenuItem, Submenu},
    webview::{DownloadEvent, NewWindowResponse},
    window::Color,
    AppHandle, Manager, State, WebviewUrl, WebviewWindowBuilder,
};

// El backend decide qué se descarga: el renderer no pasa URLs ni rutas de archivo.
#[derive(Default)]
struct Updates {
    last_check: Mutex<Option<Value>>,
    last_file: Mutex<Option<PathBuf>>,
    downloading: AtomicBool,
}

#[tauri::command]
async fn check_for_updates(app: AppHandle, state: State<'_, Updates>) -> Result<Value, ()> {
    let current = app.package_info().version.to_string();
    let r = spawn_blocking(move || {
        updater::check_for_updates(
            updater::API,
            &current,
            std::env::consts::OS,
            updater::TIMEOUT,
        )
    })
    .await
    .map_err(drop)?;
    *state.last_check.lock().unwrap() = (r["ok"] == true).then(|| r.clone());
    Ok(r)
}

#[tauri::command]
fn open_external(url: String) -> bool {
    updater::is_allowed_url(&url) && tauri_plugin_opener::open_url(url, None::<&str>).is_ok()
}

#[tauri::command]
async fn download_update(
    app: AppHandle,
    state: State<'_, Updates>,
    on_progress: Channel<Value>,
) -> Result<Value, ()> {
    let invalid = json!({ "ok": false, "error": "invalid" });
    let Some(check) = state
        .last_check
        .lock()
        .unwrap()
        .clone()
        .filter(|c| c["available"] == true)
    else {
        return Ok(invalid);
    };
    let (Some(url), Some(name)) = (
        check["downloadUrl"].as_str().map(String::from),
        check["assetName"].as_str().map(String::from),
    ) else {
        return Ok(invalid);
    };
    let Some(dir) = downloads_dir(&app) else {
        return Ok(invalid);
    };
    let size = check["assetSize"].as_u64().unwrap_or(0);
    if state.downloading.swap(true, Ordering::SeqCst) {
        return Ok(json!({ "ok": false, "error": "busy" }));
    }
    let r = spawn_blocking(move || {
        let _ = std::fs::create_dir_all(&dir);
        updater::download_asset(
            updater::fetch,
            &url,
            &name,
            size,
            &dir,
            |received, total| {
                let _ = on_progress.send(json!({ "received": received, "total": total }));
            },
            std::env::consts::OS,
        )
    })
    .await;
    state.downloading.store(false, Ordering::SeqCst);
    let r = r.map_err(drop)?;
    if let Some(path) = r["path"].as_str() {
        *state.last_file.lock().unwrap() = Some(path.into())
    }
    Ok(r)
}

#[tauri::command]
fn show_downloaded_update(state: State<'_, Updates>) -> bool {
    let file = state.last_file.lock().unwrap().clone();
    file.is_some_and(|f| tauri_plugin_opener::reveal_item_in_dir(f).is_ok())
}

// Sin xdg-user-dirs (instalaciones mínimas) download_dir falla; se usa ~/Downloads como hace Electron.
fn downloads_dir(app: &AppHandle) -> Option<PathBuf> {
    let path = app.path();
    path.download_dir()
        .ok()
        .or_else(|| path.home_dir().ok().map(|h| h.join("Downloads")))
}

// Destino para «Exportar JSON»: Descargas, sin pisar un archivo anterior.
fn free_path(dir: PathBuf, name: &str) -> PathBuf {
    let (stem, ext) = name.rsplit_once('.').unwrap_or((name, "json"));
    std::iter::once(dir.join(name))
        .chain((1..).map(|i| dir.join(format!("{stem} ({i}).{ext}"))))
        .find(|p| !p.exists())
        .unwrap()
}

fn menu(app: &AppHandle) -> tauri::Result<Menu<tauri::Wry>> {
    let item = |id: &str, text: &str, key: &str| MenuItem::with_id(app, id, text, true, Some(key));
    let game = Submenu::with_items(
        app,
        "Juego",
        true,
        &[
            &item("reload", "Recargar", "CmdOrCtrl+R")?,
            &item("fullscreen", "Pantalla completa", "F11")?,
            &PredefinedMenuItem::separator(app)?,
            &item("quit", "Salir", "CmdOrCtrl+Q")?,
        ],
    )?;
    let view = Submenu::with_items(
        app,
        "Ver",
        true,
        &[
            &item("zoom-in", "Acercar", "CmdOrCtrl+Plus")?,
            &item("zoom-out", "Alejar", "CmdOrCtrl+-")?,
            &item("zoom-reset", "Tamaño real", "CmdOrCtrl+0")?,
        ],
    )?;
    #[cfg(debug_assertions)]
    view.append(&item(
        "devtools",
        "Herramientas de desarrollo",
        "CmdOrCtrl+Shift+I",
    )?)?;
    Menu::with_items(app, &[&game, &view])
}

fn main() {
    let zoom = Mutex::new(1.0_f64);
    tauri::Builder::default()
        // Una sola instancia: evita dos ventanas escribiendo el mismo localStorage.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        .manage(Updates::default())
        .invoke_handler(tauri::generate_handler![
            check_for_updates,
            open_external,
            download_update,
            show_downloaded_update
        ])
        .menu(menu)
        .on_menu_event(move |app, event| {
            let Some(w) = app.get_webview_window("main") else {
                return;
            };
            let mut z = zoom.lock().unwrap();
            let _ = match event.id().as_ref() {
                "reload" => w.reload(),
                "fullscreen" => w.is_fullscreen().and_then(|f| w.set_fullscreen(!f)),
                "quit" => {
                    app.exit(0);
                    Ok(())
                }
                #[cfg(debug_assertions)]
                "devtools" => {
                    w.open_devtools();
                    Ok(())
                }
                id => {
                    *z = match id {
                        "zoom-in" => (*z * 1.2).min(3.0),
                        "zoom-out" => (*z / 1.2).max(0.5),
                        _ => 1.0,
                    };
                    w.set_zoom(*z)
                }
            };
        })
        .setup(|app| {
            let downloads = downloads_dir(app.handle());
            let mut window = WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title("TenSura Incremental RPG")
                .inner_size(1280.0, 720.0)
                .min_inner_size(960.0, 540.0)
                .background_color(Color(0x0b, 0x10, 0x20, 0xff))
                // Bloquea navegación/ventanas externas.
                .on_navigation(|u| {
                    matches!(u.scheme(), "tauri" | "blob")
                        || u.host_str() == Some("tauri.localhost")
                        || (cfg!(debug_assertions) && u.host_str() == Some("localhost"))
                })
                .on_new_window(|_, _| NewWindowResponse::Deny)
                // Solo los blob: que genera la propia app (exportar partida).
                .on_download(move |_, event| match event {
                    DownloadEvent::Requested { url, destination } => {
                        let name = destination
                            .file_name()
                            .and_then(|n| n.to_str())
                            .unwrap_or("tensura-save.json")
                            .to_owned();
                        match (&downloads, url.scheme()) {
                            (Some(dir), "blob") => {
                                let _ = std::fs::create_dir_all(dir);
                                *destination = free_path(dir.clone(), &name);
                                true
                            }
                            _ => false,
                        }
                    }
                    DownloadEvent::Finished {
                        path: Some(path),
                        success: true,
                        ..
                    } => {
                        let _ = tauri_plugin_opener::reveal_item_in_dir(path);
                        true
                    }
                    _ => true,
                });
            if let Some(script) = app
                .path()
                .config_dir()
                .ok()
                .and_then(|c| migrate::init_script(&c))
            {
                window = window.initialization_script(script);
            }
            window.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error al iniciar TenSura");
}
