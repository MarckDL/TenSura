import { create } from "zustand";

// Comprobador de actualizaciones. El puente `window.tensura` solo existe en la app de escritorio.
const KEY = "tensura-updates-v1";
export const APP_VERSION: string = __APP_VERSION__;
export const RELEASES_URL = "https://github.com/MarckDL/TenSura/releases";

export type UpdateInfo = { current: string; latest: string; available: boolean; notes: string; downloadUrl: string | null; assetName: string | null; assetSize: number; publishedAt: string | null; releaseUrl: string };
type Result = ({ ok: true } & UpdateInfo) | { ok: false; error: string };
export type TensuraBridge = {
  checkForUpdates: () => Promise<Result>;
  openExternal: (url: string) => Promise<boolean>;
  downloadUpdate: () => Promise<{ ok: true; path: string } | { ok: false; error: string }>;
  showDownloadedUpdate: () => Promise<boolean>;
  onDownloadProgress: (cb: (p: { received: number; total: number }) => void) => () => void;
};
declare global { interface Window { tensura?: TensuraBridge } }

export const bridge = (): TensuraBridge | undefined => (typeof window === "undefined" ? undefined : window.tensura);
export const isDesktop = () => !!bridge()?.checkForUpdates;

export const ERROR_TEXT: Record<string, string> = {
  timeout: "GitHub tardó demasiado en responder.",
  network: "No hay conexión con GitHub.",
  "rate-limit": "GitHub limitó las consultas; inténtalo en un rato.",
  "no-releases": "Todavía no hay versiones publicadas.",
  size: "La descarga llegó incompleta; reintenta.",
  busy: "Ya hay una descarga en curso.",
};
const errorText = (code: string) => ERROR_TEXT[code] ?? "No se pudo completar la operación.";

const loadAuto = (): boolean => {
  try { const v = JSON.parse(window.localStorage.getItem(KEY) ?? "null"); if (typeof v?.autoCheck === "boolean") return v.autoCheck; } catch { /* valor por defecto */ }
  return isDesktop(); // activada por defecto solo en escritorio
};

type State = {
  autoCheck: boolean;
  status: "idle" | "checking" | "uptodate" | "available" | "error";
  info: UpdateInfo | null;
  error: string | null;
  download: { state: "idle" | "downloading" | "done" | "error"; received: number; total: number; error: string | null };
  setAutoCheck: (value: boolean) => void;
  check: () => Promise<void>;
  startDownload: () => Promise<void>;
};
const idleDownload = { state: "idle", received: 0, total: 0, error: null } as const;

export const useUpdates = create<State>((set, get) => ({
  autoCheck: loadAuto(), status: "idle", info: null, error: null, download: idleDownload,
  setAutoCheck: (value) => {
    set({ autoCheck: value });
    try { window.localStorage.setItem(KEY, JSON.stringify({ autoCheck: value })); } catch { /* dura la sesión */ }
  },
  check: async () => {
    const b = bridge();
    if (!b?.checkForUpdates || get().status === "checking") return;
    set({ status: "checking", error: null });
    try {
      const r = await b.checkForUpdates();
      if (!r.ok) return set({ status: "error", error: errorText(r.error) });
      set({ status: r.available ? "available" : "uptodate", info: r, download: idleDownload });
    } catch { set({ status: "error", error: errorText("network") }); }
  },
  startDownload: async () => {
    const b = bridge();
    if (!b || get().download.state === "downloading") return;
    set({ download: { state: "downloading", received: 0, total: get().info?.assetSize ?? 0, error: null } });
    const off = b.onDownloadProgress((p) => set({ download: { state: "downloading", received: p.received, total: p.total, error: null } }));
    try {
      const r = await b.downloadUpdate();
      set({ download: r.ok ? { ...get().download, state: "done", error: null } : { state: "error", received: 0, total: 0, error: errorText(r.error) } });
    } catch { set({ download: { state: "error", received: 0, total: 0, error: errorText("network") } }); }
    finally { off(); }
  },
}));
