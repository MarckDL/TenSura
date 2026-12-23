// Lógica pura del comprobador de actualizaciones (sin Electron: se prueba con Vitest).
const fs = require("node:fs/promises");
const path = require("node:path");

const REPO = "MarckDL/TenSura";
const API = `https://api.github.com/repos/${REPO}/releases/latest`;
const TIMEOUT_MS = 8000;
const NOTES_MAX = 1500;

// Solo versiones X.Y.Z (con prefijo v opcional); el sufijo -prerelease/+build se ignora.
const core = (v) => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(String(v ?? "").trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};

function isNewer(current, latest) {
  const a = core(current), b = core(latest);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return b[i] > a[i];
  return false;
}

// Solo enlaces del propio repositorio, por https y sin credenciales.
function isAllowedUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { return false; }
  return u.protocol === "https:" && u.hostname === "github.com" && !u.username && !u.password && !u.port
    && (u.pathname === `/${REPO}` || u.pathname.startsWith(`/${REPO}/`));
}

function pickAsset(assets, platform) {
  const suffix = platform === "win32" ? "-win.exe" : platform === "linux" ? ".AppImage" : null;
  if (!suffix || !Array.isArray(assets)) return null;
  return assets.find((a) => a && typeof a.name === "string" && a.name.endsWith(suffix)
    && /^[\w.-]+$/.test(a.name) && isAllowedUrl(a.browser_download_url)
    && a.browser_download_url.includes("/releases/download/")) ?? null;
}

// Nunca lanza: devuelve { ok:false, error } con un código que la UI traduce.
async function checkForUpdates({ fetch, current, platform, timeoutMs = TIMEOUT_MS }) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(API, { signal: ctl.signal, headers: { Accept: "application/vnd.github+json", "User-Agent": "TenSura-updater" } });
    if (res.status === 404) return { ok: false, error: "no-releases" };
    if (res.status === 403 || res.status === 429) return { ok: false, error: "rate-limit" };
    if (!res.ok) return { ok: false, error: "http" };
    const rel = await res.json();
    const latest = typeof rel?.tag_name === "string" ? rel.tag_name.replace(/^v/, "") : "";
    if (!core(latest)) return { ok: false, error: "invalid" };
    const asset = pickAsset(rel.assets, platform);
    return {
      ok: true, current, latest, available: isNewer(current, latest),
      notes: String(rel.body ?? "").slice(0, NOTES_MAX),
      downloadUrl: asset?.browser_download_url ?? null, assetName: asset?.name ?? null,
      assetSize: Number(asset?.size) > 0 ? Number(asset.size) : 0,
      publishedAt: rel.published_at ?? null,
      releaseUrl: isAllowedUrl(rel.html_url) ? rel.html_url : `https://github.com/${REPO}/releases`,
    };
  } catch (e) {
    return { ok: false, error: ctl.signal.aborted ? "timeout" : "network" };
  } finally { clearTimeout(timer); }
}

// Descarga a dir/name (vía .part) y comprueba el tamaño; no ejecuta nada.
async function downloadAsset({ fetch, url, name, size, dir, onProgress, platform }) {
  if (!isAllowedUrl(url) || !/^[\w.-]+$/.test(name)) return { ok: false, error: "invalid" };
  const dest = path.join(dir, name), tmp = `${dest}.part`;
  let fh;
  try {
    const res = await fetch(url);
    if (!res.ok || !res.body) return { ok: false, error: "http" };
    const total = size || Number(res.headers.get("content-length")) || 0;
    fh = await fs.open(tmp, "w");
    let received = 0;
    for await (const chunk of res.body) {
      await fh.write(chunk);
      received += chunk.length;
      onProgress?.({ received, total });
    }
    await fh.close(); fh = null;
    if (size && received !== size) { await fs.rm(tmp, { force: true }); return { ok: false, error: "size" }; }
    await fs.rename(tmp, dest);
    if (platform === "linux") await fs.chmod(dest, 0o755); // permiso de ejecución, no se ejecuta
    return { ok: true, path: dest };
  } catch {
    await fh?.close().catch(() => {});
    await fs.rm(tmp, { force: true }).catch(() => {});
    return { ok: false, error: "network" };
  }
}

module.exports = { isNewer, isAllowedUrl, pickAsset, checkForUpdates, downloadAsset };
