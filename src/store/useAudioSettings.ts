import { create } from "zustand";

// Ajustes de sonido (solo del navegador, como los del HUD). Por defecto discretos.
const KEY = "tensura-audio-v1";
export type AudioSettings = { master: number; sfx: number; music: number; muted: boolean };
export const AUDIO_DEFAULTS: AudioSettings = { master: 0.4, sfx: 0.6, music: 0.25, muted: false };

export const sanitizeAudio = (raw: unknown): AudioSettings => {
  const source = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const level = (key: "master" | "sfx" | "music") => (typeof source[key] === "number" && Number.isFinite(source[key]) ? Math.min(1, Math.max(0, source[key] as number)) : AUDIO_DEFAULTS[key]);
  return { master: level("master"), sfx: level("sfx"), music: level("music"), muted: typeof source.muted === "boolean" ? source.muted : AUDIO_DEFAULTS.muted };
};

const load = (): AudioSettings => {
  try { return sanitizeAudio(JSON.parse(window.localStorage.getItem(KEY) ?? "null")); } catch { return AUDIO_DEFAULTS; }
};
const pick = (s: AudioSettings): AudioSettings => ({ master: s.master, sfx: s.sfx, music: s.music, muted: s.muted });

export const useAudioSettings = create<AudioSettings & { set: (patch: Partial<AudioSettings>) => void }>((set, get) => ({
  ...load(),
  set: (patch) => {
    set(sanitizeAudio({ ...pick(get()), ...patch }));
    try { window.localStorage.setItem(KEY, JSON.stringify(pick(get()))); } catch { /* sin almacenamiento: dura la sesión */ }
  },
}));
