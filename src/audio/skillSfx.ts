import type { Layer, SfxDef } from "./sfx";

// Sonido propio por habilidad (id de src/data/skills.ts): familia de timbre (elemento) x forma (mecánica) x tono. big = definitiva/Manas (casteo de 2 capas + cola).
export type Family = "fire" | "ice" | "water" | "wind" | "earth" | "bolt" | "dark" | "holy" | "magic" | "phys" | "sound" | "drain";
export type Shape = "proj" | "pierce" | "chain" | "field" | "nova" | "dash" | "cone" | "buff" | "heal" | "summon" | "barrier";
type Row = [Family, Shape, number, boolean?];

export const SKILL_SFX: Record<string, Row> = {
  thrower: ["phys", "proj", 1.3], sniper: ["wind", "pierce", 1.1], "wind-shot": ["wind", "pierce", 1.4], "black-ray": ["dark", "pierce", 0.8], murderer: ["dark", "proj", 1.1],
  bewilder: ["magic", "proj", 0.9], reverser: ["magic", "proj", 0.7], reaper: ["dark", "pierce", 0.6], envy: ["dark", "chain", 1], falsifier: ["dark", "chain", 1.3],
  usurper: ["dark", "chain", 0.8], lust: ["drain", "chain", 1.15], "flame-breath": ["fire", "proj", 1], "hellflare-breath": ["fire", "cone", 0.7], "absolute-severance": ["dark", "cone", 1.2],
  severer: ["bolt", "cone", 1.3], "soul-reaper": ["drain", "cone", 0.75], suppressor: ["ice", "cone", 0.7], charm: ["magic", "cone", 1.7], "ultrasonic-waves": ["sound", "cone", 1.8],
  "black-storm": ["dark", "field", 0.9], "infinity-prison": ["ice", "field", 0.7], sloth: ["dark", "field", 0.5], villain: ["dark", "field", 1.1], musician: ["sound", "nova", 1.2],
  spearhead: ["phys", "dash", 1.2], "shadow-striker": ["dark", "dash", 1], "assassin-art": ["dark", "dash", 1.4], oppressor: ["earth", "dash", 0.7], gluttony: ["drain", "nova", 0.9],
  satan: ["dark", "chain", 0.55, true], belphegor: ["dark", "nova", 0.45, true], asmodeus: ["drain", "nova", 0.6, true], beelzebuth: ["drain", "nova", 0.4, true],
  "absolute-inversion": ["magic", "nova", 0.6, true], "final-symphony": ["sound", "field", 0.9, true], "celestial-shot": ["holy", "pierce", 1, true], "veldora-storm": ["bolt", "field", 0.6, true],
  "ciel-manas": ["magic", "chain", 0.8, true], "michael-manas": ["holy", "pierce", 0.8, true], "lucifer-manas": ["dark", "field", 0.5, true], "logos-manas": ["magic", "dash", 1, true], "origin-manas": ["magic", "chain", 0.9, true],
  berserker: ["phys", "buff", 0.8], commander: ["phys", "buff", 1], cook: ["fire", "buff", 1.5], creator: ["magic", "summon", 1], "divine-berserker": ["holy", "buff", 1],
  healer: ["holy", "heal", 1], cloning: ["magic", "summon", 1.3], "sage-healer": ["water", "heal", 1.2], "banquet-lord": ["phys", "buff", 0.7, true], "genesis-creator": ["magic", "summon", 0.7, true],
  "guardian-shield": ["holy", "barrier", 1], uriel: ["holy", "barrier", 0.8, true], raguel: ["holy", "heal", 0.9, true], "dimension-lord": ["magic", "buff", 0.6, true],
  "ifrit-summon": ["fire", "summon", 0.9], "wind-spirit": ["wind", "buff", 1], "water-spirit": ["water", "heal", 1], "earth-spirit": ["earth", "buff", 0.8],
  "thought-communication": ["sound", "buff", 1.4], "spirit-communication": ["sound", "buff", 1.2], "beast-transformation": ["phys", "buff", 0.6], "wind-transform": ["wind", "buff", 1.3], possess: ["dark", "buff", 0.8],
};

const t = (w: OscillatorType, f: number, f2: number, d: number, v: number, at = 0, a = 0.004): Layer => ({ w, f, f2, d, v, at, a });
const n = (type: BiquadFilterType, f: number, f2: number, d: number, v: number, at = 0, q = 1): Layer => ({ n: type, f, f2, d, v, at, q, a: 0.003 });
const arp = (notes: number[], step: number, w: OscillatorType, d: number, v: number): Layer[] => notes.map((f, i) => t(w, f, f, d, v, i * step, 0.008));
const shift = (layers: Layer[], by: number): Layer[] => layers.map((l) => ({ ...l, at: (l.at ?? 0) + by }));

const FAMILY: Record<Family, (p: number, d: number) => Layer[]> = {
  fire: (p, d) => [n("bandpass", 900 * p, 300 * p, 0.28 * d, 0.45, 0, 0.7), n("bandpass", 2200 * p, 900 * p, 0.05, 0.3, 0.06, 2), n("bandpass", 1800 * p, 700 * p, 0.05, 0.28, 0.13, 2), t("sawtooth", 260 * p, 80 * p, 0.2 * d, 0.16)],
  ice: (p, d) => [t("triangle", 2400 * p, 1800 * p, 0.24 * d, 0.26), t("sine", 3200 * p, 2600 * p, 0.2 * d, 0.18, 0.03), n("highpass", 5000, 4000, 0.07, 0.25)],
  water: (p, d) => [t("sine", 500 * p, 1100 * p, 0.16 * d, 0.34), t("sine", 700 * p, 1500 * p, 0.14 * d, 0.22, 0.05), n("bandpass", 2500 * p, 1500 * p, 0.1, 0.18, 0, 3)],
  wind: (p, d) => [n("bandpass", 500 * p, 2600 * p, 0.3 * d, 0.38, 0, 3.5), n("bandpass", 1400 * p, 3200 * p, 0.22 * d, 0.16, 0.06, 5)],
  earth: (p, d) => [t("sine", 90 * p, 38 * p, 0.3 * d, 0.5), n("lowpass", 500 * p, 120 * p, 0.25 * d, 0.4)],
  bolt: (p, d) => [n("highpass", 2200, 6000, 0.1 * d, 0.4), t("sawtooth", 1800 * p, 120 * p, 0.1 * d, 0.22), t("square", 90 * p, 60 * p, 0.16, 0.2, 0.05)],
  dark: (p, d) => [t("sawtooth", 110 * p, 40 * p, 0.35 * d, 0.28), t("sine", 70 * p, 35 * p, 0.4 * d, 0.3), n("lowpass", 600, 100, 0.3 * d, 0.2)],
  holy: (p, d) => [t("sine", 1046 * p, 1046 * p, 0.5 * d, 0.2), t("sine", 1046 * p * 2.76, 1046 * p * 2.76, 0.35 * d, 0.09), t("sine", 1046 * p * 5.4, 1046 * p * 5.4, 0.2 * d, 0.045)],
  magic: (p, d) => [t("sine", 880 * p, 440 * p, 0.2 * d, 0.3), t("triangle", 1320 * p, 660 * p, 0.18 * d, 0.17, 0.02), n("bandpass", 3000, 1500, 0.1, 0.1)],
  phys: (p) => [n("bandpass", 1800 * p, 600 * p, 0.1, 0.36, 0, 1.2), t("triangle", 220 * p, 90 * p, 0.09, 0.24)],
  sound: (p, d) => [t("sine", 660 * p, 660 * p, 0.5 * d, 0.16), t("sine", 660 * p * 1.012, 660 * p * 1.012, 0.5 * d, 0.16), t("sine", 990 * p, 990 * p, 0.4 * d, 0.08, 0.05)],
  drain: (p, d) => [t("sawtooth", 600 * p, 100 * p, 0.5 * d, 0.2), t("sine", 80 * p, 160 * p, 0.5 * d, 0.26), n("bandpass", 1500 * p, 300 * p, 0.4 * d, 0.15, 0, 4)],
};

const SHAPE: Record<Shape, (p: number, fam: Layer[]) => Layer[]> = {
  proj: (p, fam) => [...fam, n("bandpass", 1000 * p, 3000 * p, 0.14, 0.16, 0, 2)],
  pierce: (p, fam) => [...fam, t("sine", 500 * p, 3200 * p, 0.14, 0.14)],
  chain: (p, fam) => [...fam, ...[0, 1, 2].map((i) => t("triangle", 1200 * p * (1 + 0.18 * i), 1000 * p * (1 + 0.18 * i), 0.07, 0.16, 0.07 * i))],
  field: (p, fam) => [...fam, t("triangle", 80 * p, 80 * p, 0.9, 0.13, 0, 0.2), n("lowpass", 400, 300, 0.9, 0.12, 0, 0.5)],
  nova: (p, fam) => [...fam, t("sine", 120 * p, 40 * p, 0.5, 0.4), n("lowpass", 3000, 200, 0.45, 0.3)],
  dash: (p, fam) => [...fam, n("bandpass", 3000 * p, 500 * p, 0.2, 0.32, 0, 1.5)],
  cone: (p, fam) => [...fam, n("bandpass", 400 * p, 2000 * p, 0.35, 0.3, 0, 1.5)],
  buff: (p) => arp([523.25 * p, 659.25 * p, 783.99 * p], 0.07, "triangle", 0.3, 0.2),
  heal: (p) => [...arp([783.99 * p, 1046.5 * p, 1318.5 * p], 0.08, "sine", 0.45, 0.22), t("sine", 784 * p, 784 * p, 0.6, 0.09, 0.05, 0.1)],
  summon: (p, fam) => [t("triangle", 220 * p, 440 * p, 0.5, 0.26), t("sine", 330 * p, 660 * p, 0.5, 0.18, 0.08), t("sine", 880 * p, 1760 * p, 0.3, 0.1, 0.25), ...fam.slice(0, 1)],
  barrier: (p) => [t("sine", 300 * p, 300 * p, 0.5, 0.18), t("triangle", 450 * p, 450 * p, 0.5, 0.16), n("bandpass", 2000, 2000, 0.3, 0.1, 0, 6)],
};

const hash = (text: string) => [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

// Motivo propio de cada habilidad: ritmo x melodía x ruido de ataque. Código de distancia 2 (dos habilidades cualesquiera difieren en al menos dos de los tres),
// así se distinguen de oído aunque compartan familia y forma.
export const RHYTHMS = [[0], [0, 0.08], [0, 0.2], [0, 0.06, 0.12], [0, 0.14, 0.2], [0, 0.05, 0.26], [0, 0.11, 0.22, 0.33], [0, 0.04, 0.08, 0.12], [0, 0.18, 0.24, 0.3], [0, 0.09, 0.3], [0, 0.26, 0.31]];
export const CONTOURS = [[0, 4, 7, 12], [12, 7, 4, 0], [0, 7, 0, 7], [0, -5, -10, -12], [0, 1, 0, 1], [7, 0, 12, 5], [0, 12, 0, -12], [0, 3, 6, 9], [5, 5, 5, 17], [0, -2, 5, -7], [10, 3, 8, 1]];
const NOISES: [BiquadFilterType, number][] = [["highpass", 6000], ["highpass", 2500], ["bandpass", 3500], ["bandpass", 1600], ["bandpass", 700], ["lowpass", 3000], ["lowpass", 900], ["lowpass", 300], ["notch", 1200], ["peaking", 2200], ["bandpass", 5200]];
const WAVES: OscillatorType[] = ["sine", "triangle", "square", "sawtooth"];
export const motifOf = (id: string): { rhythm: number; contour: number; noise: number } => {
  const i = Object.keys(SKILL_SFX).indexOf(id);
  const rhythm = i % 11;
  const contour = Math.floor(i / 11) % 11;
  return { rhythm, contour, noise: (rhythm + contour) % 11 };
};
const motifLayers = (id: string, pitch: number): Layer[] => {
  const { rhythm, contour, noise } = motifOf(id);
  const wave = WAVES[(rhythm + 2 * contour) % WAVES.length];
  const short = rhythm % 2 === 0;
  const [type, freq] = NOISES[noise];
  const root = 330 * Math.min(1.6, Math.max(0.6, pitch));
  return [
    ...RHYTHMS[rhythm].map((at, step) => { const f = root * 2 ** (CONTOURS[contour][step] / 12); return t(wave, f, short ? f : f * 1.06, short ? 0.07 : 0.16, wave === "square" || wave === "sawtooth" ? 0.08 : 0.16, at, short ? 0.003 : 0.03); }),
    n(type, freq, freq * (contour % 2 ? 0.5 : 1.6), 0.05 + 0.012 * noise, 0.16, RHYTHMS[rhythm][RHYTHMS[rhythm].length - 1], 2),
  ];
};

export const skillSfxLayers = (id: string, [family, shape, pitch, big]: Row): Layer[] => {
  const h = hash(id);
  const p = pitch * (0.95 + (h % 100) / 1000);
  const base = SHAPE[shape](p, FAMILY[family](p, big ? 1.6 : 1));
  const layers = [...base, ...motifLayers(id, pitch)];
  if (!big) return layers;
  // Definitivas: capa 1 = carga ascendente; capa 2 = el efecto + impacto grave; cola de ruido a modo de reverb.
  return [t("sine", 100 * p, 520 * p, 0.5, 0.2, 0, 0.3), n("bandpass", 300 * p, 2400 * p, 0.5, 0.14, 0, 2), ...shift(layers, 0.45), t("sine", 90 * p, 30 * p, 0.9, 0.4, 0.5), n("lowpass", 1800, 200, 1.4, 0.1, 0.55, 0.7)];
};

export const skillSfxDefs = (): Record<string, SfxDef> => Object.fromEntries(Object.entries(SKILL_SFX).map(([id, row]) => [`skill-${id}`, { layers: skillSfxLayers(id, row).map((l) => ({ ...l, v: l.v * SOFT })), gapMs: row[3] ? 250 : 70 }]));
export const SOFT = 0.8; // los efectos nuevos suenan un 20 % más bajos que los anteriores
export const skillSfxId = (skillId: string | undefined): string | null => (skillId && SKILL_SFX[skillId] ? `skill-${skillId}` : null);
