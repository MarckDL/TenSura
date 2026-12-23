//! Importa la partida de Electron (localStorage de Chromium, un LevelDB) sin tocar los datos originales:
//! se copia a un directorio temporal y se lee la copia.
use rusty_leveldb::{LdbIterator, Options, DB};
use std::{collections::BTreeMap, fs, path::Path};

const PREFIX: &[u8] = b"_file://\0"; // origen con el que Electron carga dist/index.html
const SAVE_KEY: &str = "tensura-save-v1";

// Chromium antepone 1 byte: 0 = UTF-16LE, 1 = Latin-1.
fn decode(bytes: &[u8]) -> Option<String> {
    let (&tag, rest) = bytes.split_first()?;
    match tag {
        0 => String::from_utf16(
            &rest
                .as_chunks::<2>()
                .0
                .iter()
                .map(|&c| u16::from_le_bytes(c))
                .collect::<Vec<_>>(),
        )
        .ok(),
        1 => Some(rest.iter().map(|&b| b as char).collect()),
        _ => None,
    }
}

fn read_copy(dir: &Path) -> Option<BTreeMap<String, String>> {
    let options = Options {
        create_if_missing: false,
        ..Options::default()
    };
    let mut db = DB::open(dir, options).ok()?;
    let mut iter = db.new_iter().ok()?;
    let mut found = BTreeMap::new();
    while let Some((key, value)) = iter.next() {
        let Some(key) = key.strip_prefix(PREFIX).and_then(decode) else {
            continue;
        };
        if let (true, Some(value)) = (key.starts_with("tensura-"), decode(&value)) {
            found.insert(key, value);
        }
    }
    Some(found)
}

fn read_electron(leveldb: &Path) -> Option<BTreeMap<String, String>> {
    let tmp = std::env::temp_dir().join(format!("tensura-migrate-{}", std::process::id()));
    let _ = fs::remove_dir_all(&tmp);
    let result = (|| {
        fs::create_dir(&tmp).ok()?;
        for entry in fs::read_dir(leveldb).ok()? {
            let entry = entry.ok()?;
            if entry.file_name() != "LOCK" && entry.file_type().ok()?.is_file() {
                fs::copy(entry.path(), tmp.join(entry.file_name())).ok()?;
            }
        }
        read_copy(&tmp)
    })();
    let _ = fs::remove_dir_all(&tmp);
    result
}

/// Script de inicio que copia las claves al almacén de Tauri una sola vez y solo si no hay partida.
/// None si no hay partida de Electron. `config` es ~/.config o %APPDATA%.
pub fn init_script(config: &Path) -> Option<String> {
    let data = read_electron(&config.join("tensura-incremental-rpg/Local Storage/leveldb"))?;
    if !data.contains_key(SAVE_KEY) {
        return None;
    }
    let data = serde_json::to_string(&data).ok()?;
    Some(format!(
        r#"(() => {{ try {{
  if (localStorage.getItem("tensura-migrated-electron")) return;
  if (localStorage.getItem("{SAVE_KEY}") === null) for (const [k, v] of Object.entries({data})) localStorage.setItem(k, v);
  localStorage.setItem("tensura-migrated-electron", "1");
}} catch (e) {{ console.error("migración de la partida", e); }} }})();"#
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn imports_without_touching_the_original() {
        let config = std::env::temp_dir().join(format!("tensura-mig-test-{}", std::process::id()));
        let dir = config.join("tensura-incremental-rpg/Local Storage/leveldb");
        fs::create_dir_all(&dir).unwrap();
        assert!(init_script(&config.join("nada")).is_none());
        {
            let mut db = DB::open(&dir, Options::default()).unwrap();
            db.put(b"_file://\0\x01tensura-save-v1", b"\x01{\"version\":2}")
                .unwrap();
            let utf16: Vec<u8> = std::iter::once(0)
                .chain("año \"x\"".encode_utf16().flat_map(u16::to_le_bytes))
                .collect();
            db.put(b"_file://\0\x01tensura-hud", &utf16).unwrap();
            db.put(b"_http://localhost\0\x01tensura-save-v1", b"\x01otro")
                .unwrap();
            db.flush().unwrap();
        }
        let snapshot = || {
            let mut files: Vec<_> = fs::read_dir(&dir)
                .unwrap()
                .map(|e| {
                    let p = e.unwrap().path();
                    (p.clone(), fs::read(p).unwrap())
                })
                .collect();
            files.sort();
            files
        };
        let before = snapshot();
        let data = read_electron(&dir).unwrap();
        assert_eq!(data["tensura-save-v1"], "{\"version\":2}");
        assert_eq!(data["tensura-hud"], "año \"x\"");
        assert!(init_script(&config)
            .unwrap()
            .contains("tensura-migrated-electron"));
        assert_eq!(snapshot(), before);
        fs::remove_dir_all(&config).unwrap();
    }
}
