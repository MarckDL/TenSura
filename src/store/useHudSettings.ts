import { create } from "zustand";

// Ajustes del HUD de combate (solo del navegador, no van en la partida guardada).
const KEY = "tensura-hud-v1";
export const HUD_SCALES = [0.85, 1, 1.15, 1.3] as const;
export type HudSettings = { scale: number; showHelp: boolean };
const DEFAULTS: HudSettings = { scale: 1, showHelp: true };

export const sanitizeHud = (raw: unknown): HudSettings => {
  const source = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  return {
    scale: typeof source.scale === "number" && (HUD_SCALES as readonly number[]).includes(source.scale) ? source.scale : DEFAULTS.scale,
    showHelp: typeof source.showHelp === "boolean" ? source.showHelp : DEFAULTS.showHelp,
  };
};

const load = (): HudSettings => {
  try { return sanitizeHud(JSON.parse(window.localStorage.getItem(KEY) ?? "null")); } catch { return DEFAULTS; }
};
const save = (settings: HudSettings) => { try { window.localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* sin almacenamiento: el ajuste dura la sesión */ } };

export const useHudSettings = create<HudSettings & { setScale: (scale: number) => void; setShowHelp: (show: boolean) => void }>((set, get) => ({
  ...load(),
  setScale: (scale) => { set({ scale: sanitizeHud({ scale }).scale }); save({ scale: get().scale, showHelp: get().showHelp }); },
  setShowHelp: (showHelp) => { set({ showHelp }); save({ scale: get().scale, showHelp }); },
}));
