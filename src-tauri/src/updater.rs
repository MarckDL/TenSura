//! Lógica del comprobador de actualizaciones; espejo de desktop/updater.cjs (misma seguridad y códigos de error).
use serde_json::{json, Value};
use std::{
    fs,
    io::{Read, Write},
    path::Path,
    time::Duration,
};

const REPO: &str = "MarckDL/TenSura";
pub const API: &str = "https://api.github.com/repos/MarckDL/TenSura/releases/latest";
pub const TIMEOUT: Duration = Duration::from_secs(8);
const NOTES_MAX: usize = 1500;

fn fail(error: &str) -> Value {
    json!({ "ok": false, "error": error })
}

// Solo versiones X.Y.Z (con prefijo v opcional); el sufijo -prerelease/+build se ignora.
fn core(v: &str) -> Option<[u64; 3]> {
    let v = v.trim();
    let v = v.strip_prefix('v').unwrap_or(v);
    let v = match v.find(['-', '+']) {
        Some(i) if i + 1 < v.len() => &v[..i],
        Some(_) => return None,
        None => v,
    };
    let mut parts = v.split('.').map(|p| {
        if p.bytes().all(|b| b.is_ascii_digit()) {
            p.parse().ok()
        } else {
            None
        }
    });
    let r = [parts.next()??, parts.next()??, parts.next()??];
    parts.next().is_none().then_some(r)
}

pub fn is_newer(current: &str, latest: &str) -> bool {
    matches!((core(current), core(latest)), (Some(a), Some(b)) if b > a)
}

/// Solo enlaces del propio repositorio, por https y sin credenciales.
pub fn is_allowed_url(raw: &str) -> bool {
    let Ok(u) = url::Url::parse(raw) else {
        return false;
    };
    let repo = format!("/{REPO}");
    u.scheme() == "https"
        && u.host_str() == Some("github.com")
        && u.username().is_empty()
        && u.password().is_none()
        && u.port().is_none()
        && (u.path() == repo || u.path().starts_with(&format!("{repo}/")))
}

fn safe_name(name: &str) -> bool {
    !name.bytes().all(|b| b == b'.')
        && name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"_.-".contains(&b))
}

/// platform: el valor de std::env::consts::OS.
pub fn pick_asset<'a>(assets: &'a Value, platform: &str) -> Option<&'a Value> {
    let suffix = match platform {
        "windows" => "-win.exe",
        "linux" => ".AppImage",
        _ => return None,
    };
    assets.as_array()?.iter().find(|a| {
        let (Some(name), Some(url)) = (a["name"].as_str(), a["browser_download_url"].as_str())
        else {
            return false;
        };
        name.ends_with(suffix)
            && safe_name(name)
            && is_allowed_url(url)
            && url.contains("/releases/download/")
    })
}

fn agent(timeout: Option<Duration>, https_only: bool) -> ureq::Agent {
    ureq::Agent::config_builder()
        .timeout_global(timeout)
        .timeout_connect(Some(TIMEOUT))
        .https_only(https_only)
        .http_status_as_error(false)
        .user_agent("TenSura-updater")
        .build()
        .into()
}

/// Nunca falla: devuelve { ok:false, error } con un código que la UI traduce.
pub fn check_for_updates(api: &str, current: &str, platform: &str, timeout: Duration) -> Value {
    let net = |e: ureq::Error| {
        fail(if matches!(e, ureq::Error::Timeout(_)) {
            "timeout"
        } else {
            "network"
        })
    };
    // api solo es http en los tests (servidor local); en la app es la constante API.
    let res = agent(Some(timeout), api.starts_with("https:"))
        .get(api)
        .header("Accept", "application/vnd.github+json")
        .call();
    let mut res = match res {
        Ok(r) => r,
        Err(e) => return net(e),
    };
    match res.status().as_u16() {
        404 => return fail("no-releases"),
        403 | 429 => return fail("rate-limit"),
        200..=299 => {}
        _ => return fail("http"),
    }
    let text = match res.body_mut().read_to_string() {
        Ok(t) => t,
        Err(e) => return net(e),
    };
    let Ok(rel) = serde_json::from_str::<Value>(&text) else {
        return fail("network");
    };
    let tag = rel["tag_name"].as_str().unwrap_or("");
    let latest = tag.strip_prefix('v').unwrap_or(tag);
    if core(latest).is_none() {
        return fail("invalid");
    }
    let asset = pick_asset(&rel["assets"], platform);
    let release_url = rel["html_url"]
        .as_str()
        .filter(|u| is_allowed_url(u))
        .map(String::from)
        .unwrap_or_else(|| format!("https://github.com/{REPO}/releases"));
    json!({
        "ok": true, "current": current, "latest": latest, "available": is_newer(current, latest),
        "notes": rel["body"].as_str().unwrap_or("").chars().take(NOTES_MAX).collect::<String>(),
        "downloadUrl": asset.map(|a| a["browser_download_url"].clone()),
        "assetName": asset.map(|a| a["name"].clone()),
        "assetSize": asset.and_then(|a| a["size"].as_u64()).unwrap_or(0),
        "publishedAt": rel["published_at"].clone(),
        "releaseUrl": release_url,
    })
}

pub type Body = (Box<dyn Read>, u64);

/// Petición real de descarga (sin límite global de tiempo; solo https).
pub fn fetch(url: &str) -> Option<Body> {
    let res = agent(None, true).get(url).call().ok()?;
    if !res.status().is_success() {
        return None;
    }
    let body = res.into_body();
    let len = body.content_length().unwrap_or(0);
    Some((Box::new(body.into_reader()), len))
}

/// Descarga a dir/name (vía .part) y comprueba el tamaño; no ejecuta nada.
pub fn download_asset(
    fetch: impl FnOnce(&str) -> Option<Body>,
    url: &str,
    name: &str,
    size: u64,
    dir: &Path,
    mut on_progress: impl FnMut(u64, u64),
    platform: &str,
) -> Value {
    if !is_allowed_url(url) || !safe_name(name) {
        return fail("invalid");
    }
    let dest = dir.join(name);
    let tmp = dir.join(format!("{name}.part"));
    let Some((mut body, len)) = fetch(url) else {
        return fail("http");
    };
    let total = if size > 0 { size } else { len };
    let result = (|| -> std::io::Result<u64> {
        let mut file = fs::File::create(&tmp)?;
        let (mut buf, mut received) = (vec![0; 64 * 1024], 0u64);
        loop {
            let n = body.read(&mut buf)?;
            if n == 0 {
                return Ok(received);
            }
            file.write_all(&buf[..n])?;
            received += n as u64;
            on_progress(received, total);
        }
    })();
    let done = match result {
        Ok(received) if size > 0 && received != size => Err("size"),
        Ok(_) => fs::rename(&tmp, &dest).map_err(|_| "network"),
        Err(_) => Err("network"),
    };
    if let Err(error) = done {
        let _ = fs::remove_file(&tmp);
        return fail(error);
    }
    #[cfg(unix)]
    if platform == "linux" {
        use std::os::unix::fs::PermissionsExt;
        let _ = fs::set_permissions(&dest, fs::Permissions::from_mode(0o755)); // permiso de ejecución, no se ejecuta
    }
    let _ = platform;
    json!({ "ok": true, "path": dest.to_string_lossy() })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{io::Cursor, net::TcpListener, thread};

    const BASE: &str = "https://github.com/MarckDL/TenSura/releases/download/v0.4.0/";

    fn assets() -> Value {
        let a =
            |n: &str| json!({ "name": n, "browser_download_url": format!("{BASE}{n}"), "size": 5 });
        json!([
            a("TenSura-0.4.0-linux.deb"),
            a("TenSura-0.4.0-linux.AppImage"),
            a("TenSura-0.4.0-win.exe")
        ])
    }
    fn release(tag: &str) -> String {
        json!({ "tag_name": tag, "body": "x".repeat(5000), "published_at": "2026-12-01T00:00:00Z",
            "html_url": "https://github.com/MarckDL/TenSura/releases/tag/v0.4.0", "assets": assets() }).to_string()
    }
    // Servidor HTTP de un solo uso; status 0 = no responde (para el timeout).
    fn serve(status: u16, body: String) -> String {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}", l.local_addr().unwrap());
        thread::spawn(move || {
            let (mut s, _) = l.accept().unwrap();
            let _ = s.read(&mut [0; 2048]);
            if status == 0 {
                thread::sleep(Duration::from_secs(2));
                return;
            }
            let _ = write!(
                s,
                "HTTP/1.1 {status} X\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                body.len()
            );
        });
        url
    }
    fn run(status: u16, body: String) -> Value {
        check_for_updates(
            &serve(status, body),
            "0.3.0",
            "linux",
            Duration::from_secs(5),
        )
    }

    #[test]
    fn newer() {
        for (a, b, r) in [
            ("0.3.0", "0.3.1", true),
            ("0.9.0", "0.10.0", true),
            ("0.10.0", "0.9.0", false),
            ("0.3.0", "v0.3.1", true),
            ("v0.3.0", "0.3.0", false),
            ("0.3.0", "0.3.0", false),
            ("0.3.0", "0.3.0-beta.1", false),
            ("0.3.0", "0.4.0-rc.1", true),
            ("0.3.1", "0.3.0", false),
            ("0.3.0", "basura", false),
            ("", "1.0.0", false),
            ("0.3.0", "+1.0.0", false),
            ("0.3.0", "1.0.0.0", false),
        ] {
            assert_eq!(is_newer(a, b), r, "{a} -> {b}");
        }
    }

    #[test]
    fn asset_and_url() {
        let a = assets();
        assert_eq!(
            pick_asset(&a, "windows").unwrap()["name"],
            "TenSura-0.4.0-win.exe"
        );
        assert_eq!(
            pick_asset(&a, "linux").unwrap()["name"],
            "TenSura-0.4.0-linux.AppImage"
        );
        assert!(pick_asset(&a, "macos").is_none());
        assert!(pick_asset(&json!([a[0]]), "linux").is_none());
        assert!(is_allowed_url(
            "https://github.com/MarckDL/TenSura/releases"
        ));
        for u in [
            "http://github.com/MarckDL/TenSura/x",
            "https://github.com/MarckDL/TenSuraEvil",
            "https://github.com.evil.io/MarckDL/TenSura/",
            "https://evilgithub.com/MarckDL/TenSura/",
            "https://x@github.com/MarckDL/TenSura/",
            "https://github.com/other/TenSura",
            "https://github.com/MarckDL/TenSura/../../other",
            "https://github.com:8443/MarckDL/TenSura/",
            "javascript:alert(1)",
            "file:///etc/passwd",
            "nope",
        ] {
            assert!(!is_allowed_url(u), "{u}");
        }
        assert!(pick_asset(
            &json!([{ "name": "a-win.exe", "browser_download_url": "https://evil.io/a-win.exe" }]),
            "windows"
        )
        .is_none());
    }

    #[test]
    fn check() {
        let r = run(200, release("v0.4.0"));
        assert_eq!(
            (&r["ok"], &r["latest"], &r["available"]),
            (&json!(true), &json!("0.4.0"), &json!(true))
        );
        assert_eq!(
            r["downloadUrl"],
            format!("{BASE}TenSura-0.4.0-linux.AppImage")
        );
        assert_eq!(r["notes"].as_str().unwrap().len(), 1500);
        assert_eq!(run(200, release("v0.3.0"))["available"], false);
        for (status, error) in [
            (404, "no-releases"),
            (403, "rate-limit"),
            (429, "rate-limit"),
            (500, "http"),
        ] {
            assert_eq!(run(status, "{}".into()), fail(error));
        }
        assert_eq!(run(200, "<html>".into()), fail("network"));
        assert_eq!(run(200, release("nightly")), fail("invalid"));
        assert_eq!(
            check_for_updates("http://127.0.0.1:1", "0.3.0", "linux", TIMEOUT),
            fail("network")
        );
        assert_eq!(
            check_for_updates(
                &serve(0, String::new()),
                "0.3.0",
                "linux",
                Duration::from_millis(100)
            ),
            fail("timeout")
        );
    }

    #[test]
    fn download() {
        let dir = std::env::temp_dir().join(format!("tensura-dl-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let name = "TenSura-0.4.0-linux.AppImage";
        let url = format!("{BASE}{name}");
        let get = |text: &'static str| {
            move |_: &str| Some((Box::new(Cursor::new(text)) as Box<dyn Read>, 0))
        };

        assert_eq!(
            download_asset(get("hel"), &url, name, 5, &dir, |_, _| {}, "linux"),
            fail("size")
        );
        assert_eq!(fs::read_dir(&dir).unwrap().count(), 0);

        let mut last = (0, 0);
        let r = download_asset(
            get("hello"),
            &url,
            name,
            5,
            &dir,
            |a, b| last = (a, b),
            "linux",
        );
        assert_eq!(r["ok"], true);
        assert_eq!(fs::read_to_string(dir.join(name)).unwrap(), "hello");
        assert_eq!(last, (5, 5));
        assert!(!dir.join(format!("{name}.part")).exists());
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            assert!(fs::metadata(dir.join(name)).unwrap().permissions().mode() & 0o100 != 0);
        }
        let never = |_: &str| -> Option<Body> { panic!("no debe pedir") };
        assert_eq!(
            download_asset(
                never,
                "https://evil.io/a",
                name,
                1,
                &dir,
                |_, _| {},
                "linux"
            ),
            fail("invalid")
        );
        assert_eq!(
            download_asset(never, &url, "../x", 1, &dir, |_, _| {}, "linux"),
            fail("invalid")
        );
        fs::remove_dir_all(&dir).unwrap();
    }
}
