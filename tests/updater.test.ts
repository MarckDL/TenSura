// @vitest-environment node
import { mkdtempSync, readFileSync, existsSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
// @ts-expect-error módulo CommonJS sin tipos
import updater from "../desktop/updater.cjs";

const { isNewer, isAllowedUrl, pickAsset, checkForUpdates, downloadAsset } = updater;
const BASE = "https://github.com/MarckDL/TenSura/releases/download/v0.4.0/";
const assets = [
  { name: "TenSura-0.4.0-linux.deb", browser_download_url: BASE + "TenSura-0.4.0-linux.deb", size: 5 },
  { name: "TenSura-0.4.0-linux.AppImage", browser_download_url: BASE + "TenSura-0.4.0-linux.AppImage", size: 5 },
  { name: "TenSura-0.4.0-win.exe", browser_download_url: BASE + "TenSura-0.4.0-win.exe", size: 5 },
];
const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), { status: 200, ...init });
const release = { tag_name: "v0.4.0", body: "x".repeat(5000), published_at: "2026-12-01T00:00:00Z", html_url: "https://github.com/MarckDL/TenSura/releases/tag/v0.4.0", assets };

describe("isNewer", () => {
  it.each([
    ["0.3.0", "0.3.1", true], ["0.9.0", "0.10.0", true], ["0.10.0", "0.9.0", false],
    ["0.3.0", "v0.3.1", true], ["v0.3.0", "0.3.0", false], ["0.3.0", "0.3.0", false],
    ["0.3.0", "0.3.0-beta.1", false], ["0.3.0", "0.4.0-rc.1", true], ["0.3.1", "0.3.0", false],
    ["0.3.0", "basura", false], ["", "1.0.0", false],
  ])("%s -> %s = %s", (a, b, r) => expect(isNewer(a, b)).toBe(r));
});

describe("pickAsset / isAllowedUrl", () => {
  it("elige por plataforma", () => {
    expect(pickAsset(assets, "win32").name).toBe("TenSura-0.4.0-win.exe");
    expect(pickAsset(assets, "linux").name).toBe("TenSura-0.4.0-linux.AppImage");
    expect(pickAsset(assets, "darwin")).toBeNull();
    expect(pickAsset([assets[0]], "linux")).toBeNull();
  });
  it("rechaza URLs ajenas", () => {
    expect(isAllowedUrl("https://github.com/MarckDL/TenSura/releases")).toBe(true);
    for (const u of ["http://github.com/MarckDL/TenSura/x", "https://github.com/MarckDL/TenSuraEvil", "https://github.com.evil.io/MarckDL/TenSura/", "https://evilgithub.com/MarckDL/TenSura/",
      "https://x@github.com/MarckDL/TenSura/", "https://github.com/other/TenSura", "javascript:alert(1)", "file:///etc/passwd", "nope"]) expect(isAllowedUrl(u)).toBe(false);
    expect(pickAsset([{ name: "a-win.exe", browser_download_url: "https://evil.io/a-win.exe" }], "win32")).toBeNull();
  });
});

describe("checkForUpdates", () => {
  const run = (fetch: unknown, extra = {}) => checkForUpdates({ fetch, current: "0.3.0", platform: "linux", ...extra });
  it("devuelve la nueva versión con notas recortadas y el asset", async () => {
    const r = await run(vi.fn(async () => json(release)));
    expect(r).toMatchObject({ ok: true, current: "0.3.0", latest: "0.4.0", available: true, downloadUrl: BASE + "TenSura-0.4.0-linux.AppImage", assetName: "TenSura-0.4.0-linux.AppImage", publishedAt: release.published_at });
    expect(r.notes.length).toBeLessThanOrEqual(1500);
  });
  it("al día", async () => expect(await run(async () => json({ ...release, tag_name: "v0.3.0" }))).toMatchObject({ ok: true, available: false }));
  it.each([[404, "no-releases"], [403, "rate-limit"], [429, "rate-limit"], [500, "http"]])("HTTP %i -> %s", async (status, error) => {
    expect(await run(async () => json({}, { status }))).toEqual({ ok: false, error });
  });
  it("red caída, JSON inválido y etiqueta rara", async () => {
    expect(await run(async () => { throw new Error("x"); })).toEqual({ ok: false, error: "network" });
    expect(await run(async () => json({ ...release, tag_name: "nightly" }))).toEqual({ ok: false, error: "invalid" });
  });
  it("timeout aborta la petición", async () => {
    const hang = (_u: string, { signal }: { signal: AbortSignal }) => new Promise((_, rej) => signal.addEventListener("abort", () => rej(new Error("abort"))));
    expect(await run(hang, { timeoutMs: 20 })).toEqual({ ok: false, error: "timeout" });
  });
});

describe("downloadAsset", () => {
  const url = BASE + "TenSura-0.4.0-linux.AppImage", name = "TenSura-0.4.0-linux.AppImage";
  const mk = () => mkdtempSync(join(tmpdir(), "tensura-dl-"));
  it("descarga, informa progreso y deja el archivo", async () => {
    const dir = mk(), onProgress = vi.fn();
    const r = await downloadAsset({ fetch: async () => new Response("hello"), url, name, size: 5, dir, onProgress, platform: "linux" });
    expect(r).toEqual({ ok: true, path: join(dir, name) });
    expect(readFileSync(r.path, "utf8")).toBe("hello");
    if (process.platform !== "win32") expect(statSync(r.path).mode & 0o100).toBeTruthy(); // Windows no tiene permiso de ejecución
    expect(onProgress).toHaveBeenLastCalledWith({ received: 5, total: 5 });
    expect(existsSync(r.path + ".part")).toBe(false);
    rmSync(dir, { recursive: true });
  });
  it("tamaño distinto: error y sin archivos", async () => {
    const dir = mk();
    const r = await downloadAsset({ fetch: async () => new Response("hel"), url, name, size: 5, dir, platform: "linux" });
    expect(r).toEqual({ ok: false, error: "size" });
    expect(existsSync(join(dir, name)) || existsSync(join(dir, name + ".part"))).toBe(false);
    rmSync(dir, { recursive: true });
  });
  it("rechaza URL ajena o nombre con ruta", async () => {
    const fetch = vi.fn();
    expect((await downloadAsset({ fetch, url: "https://evil.io/a", name, size: 1, dir: "/tmp" })).ok).toBe(false);
    expect((await downloadAsset({ fetch, url, name: "../x", size: 1, dir: "/tmp" })).ok).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});
