import { create } from "zustand";

// Ajustes del HUD de combate (solo del navegador, no van en la partida guardada).
const KEY = "tensura-hud-v1";
export const HUD_SCALES = [0.85, 1, 1.15, 1.3] as const;
export type HudSettings = { scale: number; showHelp: boolean; combat3d: boolean }; // combat3d: capítulos 1-5 en 3D
const DEFAULTS: HudSettings = { scale: 1, showHelp: true, combat3d: true };

export const sanitizeHud = (raw: unknown): HudSettings => {
  const source = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  return {
    scale: typeof source.scale === "number" && (HUD_SCALES as readonly number[]).includes(source.scale) ? source.scale : DEFAULTS.scale,
    showHelp: typeof source.showHelp === "boolean" ? source.showHelp : DEFAULTS.showHelp,
    combat3d: typeof source.combat3d === "boolean" ? source.combat3d : DEFAULTS.combat3d,
  };
};

const load = (): HudSettings => {
  try { return sanitizeHud(JSON.parse(window.localStorage.getItem(KEY) ?? "null")); } catch { return DEFAULTS; }
};
const save = (settings: HudSettings) => { try { window.localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* sin almacenamiento: el ajuste dura la sesión */ } };

export const useHudSettings = create<HudSettings & { setScale: (scale: number) => void; setShowHelp: (show: boolean) => void; setCombat3d: (on: boolean) => void }>((set, get) => {
  const patch = (next: Partial<HudSettings>) => { set(next); const { scale, showHelp, combat3d } = get(); save({ scale, showHelp, combat3d }); };
  return {
    ...load(),
    setScale: (scale) => patch({ scale: sanitizeHud({ scale }).scale }),
    setShowHelp: (showHelp) => patch({ showHelp }),
    setCombat3d: (combat3d) => patch({ combat3d }),
  };
});
