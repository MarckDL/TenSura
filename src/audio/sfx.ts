// Efectos de sonido sintetizados (sin archivos): cada uno es una lista de capas (tono u ruido filtrado) con envolvente.
// Capa de tono: `w` onda; capa de ruido: `n` tipo de filtro. f→f2 barrido exponencial de frecuencia, d duración (s), v volumen, at retardo (s), a ataque (s).
import { SKILL_SFX, SOFT, skillSfxDefs } from "./skillSfx";

export type Layer = { n?: BiquadFilterType; w?: OscillatorType; f: number; f2?: number; d: number; v: number; at?: number; a?: number; q?: number };
export type SfxDef = { layers: Layer[]; gapMs?: number }; // gapMs: separación mínima entre repeticiones del mismo efecto

const t = (w: OscillatorType, f: number, f2: number, d: number, v: number, at = 0, a = 0.004): Layer => ({ w, f, f2, d, v, at, a });
const n = (type: BiquadFilterType, f: number, f2: number, d: number, v: number, at = 0, q = 1): Layer => ({ n: type, f, f2, d, v, at, q, a: 0.003 });
const arp = (notes: number[], step: number, w: OscillatorType, d: number, v: number): Layer[] => notes.map((f, i) => t(w, f, f, d, v, i * step, 0.008));

const C5 = 523.25, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, E6 = 1318.5, G6 = 1568;

const def = (layers: Layer[], gapMs = 45): SfxDef => ({ layers, gapMs });

const BASE_SFX = {
  // Golpes físicos
  "hit-light": def([n("bandpass", 1800, 600, 0.09, 0.5, 0, 1.2), t("triangle", 220, 90, 0.08, 0.35)]),
  "hit-heavy": def([n("lowpass", 1400, 200, 0.2, 0.7), t("sine", 150, 45, 0.22, 0.7)]),
  "hit-crit": def([n("highpass", 3000, 1200, 0.16, 0.5), t("square", 330, 70, 0.18, 0.4), t("sine", 1568, 2093, 0.14, 0.25, 0.02)], 70),
  // Impactos por elemento
  "hit-fire": def([n("bandpass", 900, 300, 0.28, 0.6, 0, 0.7), t("sawtooth", 260, 80, 0.2, 0.25)]),
  "hit-water": def([t("sine", 500, 1100, 0.14, 0.45), t("sine", 700, 1500, 0.12, 0.3, 0.05), n("bandpass", 2500, 1500, 0.1, 0.25, 0, 3)]),
  "hit-ice": def([t("triangle", 2400, 1800, 0.22, 0.35), t("sine", 3200, 2600, 0.18, 0.25, 0.03), n("highpass", 5000, 4000, 0.07, 0.4)]),
  "hit-wind": def([n("bandpass", 600, 2400, 0.25, 0.5, 0, 2)]),
  "hit-earth": def([t("sine", 90, 38, 0.3, 0.8), n("lowpass", 500, 120, 0.25, 0.6)]),
  "hit-dark": def([t("sawtooth", 110, 40, 0.35, 0.4), t("square", 165, 55, 0.3, 0.2), n("lowpass", 600, 100, 0.3, 0.3)]),
  "hit-holy": def([...arp([C6, E6, G6], 0.045, "sine", 0.3, 0.28), n("highpass", 4000, 3500, 0.06, 0.15)]),
  "hit-lightning": def([n("highpass", 2000, 6000, 0.12, 0.6), t("sawtooth", 1800, 120, 0.1, 0.35), t("square", 90, 60, 0.18, 0.3, 0.05)]),
  "hit-magic": def([t("sine", 880, 440, 0.2, 0.4), t("triangle", 1320, 660, 0.18, 0.25, 0.02), n("bandpass", 3000, 1500, 0.1, 0.15)]),
  // Lanzamiento de habilidades por mecánica
  "cast-projectile": def([t("sawtooth", 300, 900, 0.16, 0.3), n("bandpass", 1000, 3000, 0.16, 0.3, 0, 2)], 60),
  "cast-nova": def([t("sine", 120, 40, 0.5, 0.6), n("lowpass", 3000, 200, 0.45, 0.55), t("triangle", 400, 1200, 0.3, 0.2)], 90),
  "cast-cone": def([n("bandpass", 400, 2000, 0.35, 0.6, 0, 1.5), t("sawtooth", 180, 360, 0.3, 0.2)], 90),
  "cast-dash": def([n("bandpass", 3000, 500, 0.2, 0.55, 0, 1.5), t("sine", 600, 150, 0.15, 0.2)], 80),
  "cast-summon": def([t("triangle", 220, 440, 0.5, 0.35), t("sine", 330, 660, 0.5, 0.25, 0.08), t("sine", 880, 1760, 0.3, 0.15, 0.25)], 120),
  "cast-buff": def([...arp([C5, E5, G5], 0.07, "triangle", 0.3, 0.28)], 100),
  "cast-heal": def([...arp([G5, C6, E6], 0.08, "sine", 0.45, 0.3), t("sine", 784, 784, 0.6, 0.12, 0.05, 0.1)], 100),
  "cast-drain": def([t("sawtooth", 600, 100, 0.5, 0.3), t("sine", 80, 160, 0.5, 0.35), n("bandpass", 1500, 300, 0.4, 0.2, 0, 4)], 120),
  // Movimiento y estado
  dodge: def([n("bandpass", 2500, 700, 0.14, 0.35, 0, 1), t("sine", 500, 250, 0.1, 0.12)], 100),
  jump: def([t("square", 260, 520, 0.09, 0.14)], 120),
  hurt: def([t("sawtooth", 200, 70, 0.2, 0.45), n("lowpass", 1200, 300, 0.15, 0.4)], 120),
  "enemy-die": def([t("sawtooth", 300, 40, 0.35, 0.4), n("lowpass", 2000, 150, 0.3, 0.45)], 70),
  "boss-appear": def([t("sawtooth", 55, 40, 1.4, 0.6, 0, 0.3), t("square", 82, 60, 1.2, 0.3, 0.1, 0.3), n("lowpass", 400, 80, 1.2, 0.5, 0, 0.7)], 1500),
  "boss-phase": def([t("sawtooth", 80, 200, 0.8, 0.5, 0, 0.1), t("square", 160, 400, 0.7, 0.25, 0.05, 0.1), n("bandpass", 300, 1800, 0.7, 0.4, 0, 2)], 800),
  absorb: def([t("sine", 900, 120, 0.9, 0.4, 0, 0.05), t("triangle", 450, 60, 0.9, 0.3), n("bandpass", 2400, 200, 0.8, 0.3, 0, 3)], 150),
  potion: def([t("sine", 420, 900, 0.12, 0.4), t("sine", 500, 1050, 0.12, 0.35, 0.1), t("sine", 600, 1250, 0.14, 0.3, 0.2)], 200),
  // Progreso
  levelup: def([...arp([C5, E5, G5, C6, E6], 0.09, "triangle", 0.35, 0.35), t("sine", C6, C6, 0.7, 0.2, 0.45, 0.02)], 400),
  victory: def([...arp([C5, E5, G5, C6], 0.14, "triangle", 0.4, 0.38), ...arp([G5, C6, E6], 0.14, "sine", 0.9, 0.25).map((l) => ({ ...l, at: 0.56 + (l.at ?? 0) }))], 800),
  defeat: def([...arp([392, 330, 262, 196], 0.22, "sawtooth", 0.5, 0.2), t("sine", 98, 65, 1.2, 0.35, 0.5, 0.05)], 800),
  objective: def([t("triangle", A5, A5, 0.14, 0.35), t("triangle", E6, E6, 0.35, 0.35, 0.11)], 400),
  // Interfaz
  "ui-click": def([t("triangle", 900, 700, 0.05, 0.25), n("highpass", 4000, 4000, 0.02, 0.1)], 30),
  "panel-open": def([t("sine", 400, 800, 0.12, 0.25), n("bandpass", 1500, 3000, 0.1, 0.12)], 120),
  "panel-close": def([t("sine", 700, 330, 0.11, 0.22), n("bandpass", 2500, 1200, 0.09, 0.1)], 120),
  tab: def([t("sine", 660, 880, 0.07, 0.25), t("sine", 990, 990, 0.05, 0.1, 0.04)], 60),
  buy: def([t("square", 1568, 1568, 0.06, 0.18), t("square", 2093, 2093, 0.14, 0.18, 0.06), n("highpass", 6000, 6000, 0.05, 0.12)], 120),
  sell: def([t("square", 2093, 2093, 0.06, 0.16), t("square", 1568, 1568, 0.14, 0.16, 0.06)], 120),
  craft: def([n("bandpass", 1800, 1200, 0.05, 0.4, 0, 3), n("bandpass", 1500, 1000, 0.05, 0.4, 0.12, 3), t("triangle", 330, 330, 0.3, 0.25, 0.2), t("sine", 990, 990, 0.3, 0.2, 0.22)], 250),
  upgrade: def([t("square", 180, 90, 0.12, 0.45), n("bandpass", 4000, 1500, 0.15, 0.5, 0, 6), t("sine", 3136, 3136, 0.8, 0.14, 0.02, 0.003), t("sine", 4186, 4186, 0.6, 0.08, 0.02, 0.003)], 250),
  error: def([t("square", 160, 120, 0.16, 0.25), t("square", 130, 100, 0.2, 0.25, 0.14)], 200),
  claim: def([...arp([C6, E6, G6], 0.06, "sine", 0.25, 0.3), t("square", 3136, 3136, 0.08, 0.1, 0.18), n("highpass", 7000, 7000, 0.12, 0.1, 0.18)], 200),
  danger: def([t("square", 880, 880, 0.1, 0.22), t("square", 660, 660, 0.12, 0.22, 0.14)], 700),
} satisfies Record<string, SfxDef>;

// --- Ronda 2: movimiento, golpes con variantes, UI y evolución. Todo lo nuevo pasa por soft(): un 20 % más bajo que lo anterior. ---
const soft = (d: SfxDef): SfxDef => ({ ...d, layers: d.layers.map((l) => ({ ...l, v: l.v * SOFT })) });
const C4 = 261.63, C7 = 2093;

// Fanfarria de evolución en 3 etapas: carga ascendente (0-1,3 s), impacto (1,3 s) y arpegio mayor con brillo (1,45-3,4 s). La versión final añade una octava grave y campanillas.
const evolveLayers = (grand: boolean): Layer[] => [
  t("sine", 110, 880, 1.3, 0.3, 0, 0.7), t("triangle", 220, 1760, 1.3, 0.14, 0, 0.7), n("bandpass", 200, 3000, 1.3, 0.14, 0, 2),
  t("sine", 100, 30, 0.9, 0.55, 1.3, 0.01), n("lowpass", 3000, 150, 0.8, 0.4, 1.3), n("highpass", 6000, 6000, 0.3, 0.14, 1.3),
  ...arp([C5, E5, G5, C6, E6, G6, C7], 0.12, "triangle", 0.7, 0.26).map((l) => ({ ...l, at: 1.45 + (l.at ?? 0) })),
  t("sine", C6, C6, 1.6, 0.14, 1.5, 0.05), t("sine", E6, E6, 1.6, 0.1, 1.5, 0.05), t("sine", 3136, 3136, 0.7, 0.07, 2.2, 0.01), t("sine", 4186, 4186, 0.6, 0.05, 2.35, 0.01),
  ...(grand ? [t("sine", C4, C4, 2.2, 0.2, 1.4, 0.1), t("sine", C5, C5, 2.2, 0.14, 1.4, 0.1), t("sine", 2093 * 1.5, 2093 * 1.5, 1.2, 0.06, 2.6, 0.01), n("lowpass", 1800, 200, 1.4, 0.1, 1.5, 0.7)] : []),
];

const NEW_SFX = {
  // Movimiento
  "step-1": def([n("lowpass", 900, 250, 0.06, 0.22, 0, 0.8), t("sine", 130, 70, 0.06, 0.14)], 120),
  "step-2": def([n("lowpass", 1200, 300, 0.055, 0.2, 0, 0.8), t("sine", 150, 80, 0.055, 0.12)], 120),
  land: def([n("lowpass", 700, 150, 0.12, 0.3, 0, 0.8), t("sine", 110, 45, 0.14, 0.3)], 150),
  "dash-whoosh": def([n("bandpass", 2800, 400, 0.24, 0.36, 0, 1.2), n("highpass", 5000, 1500, 0.12, 0.1), t("sine", 480, 140, 0.18, 0.1)], 120),
  // Golpes cuerpo a cuerpo (3 variantes: el combate alterna por contador) y daño recibido (3 variantes)
  "melee-1": def([n("bandpass", 1900, 650, 0.09, 0.42, 0, 1.2), t("triangle", 230, 95, 0.08, 0.3)], 60),
  "melee-2": def([n("bandpass", 1500, 500, 0.1, 0.42, 0, 1), t("triangle", 190, 80, 0.09, 0.32), t("sine", 900, 600, 0.04, 0.08)], 60),
  "melee-3": def([n("bandpass", 2300, 800, 0.08, 0.4, 0, 1.4), t("triangle", 270, 110, 0.07, 0.28), n("highpass", 4500, 3000, 0.04, 0.12)], 60),
  "hurt-1": def([t("sawtooth", 200, 70, 0.2, 0.36), n("lowpass", 1200, 300, 0.15, 0.32)], 120),
  "hurt-2": def([t("sawtooth", 170, 60, 0.22, 0.34), t("square", 90, 50, 0.16, 0.14), n("lowpass", 900, 250, 0.16, 0.3)], 120),
  "hurt-3": def([t("triangle", 240, 80, 0.18, 0.4), n("bandpass", 1400, 400, 0.12, 0.3, 0, 1.5)], 120),
  block: def([t("square", 1200, 900, 0.05, 0.14), n("bandpass", 3500, 2000, 0.07, 0.3, 0, 4), t("sine", 160, 80, 0.12, 0.3)], 100),
  reflect: def([t("sine", 1400, 2800, 0.18, 0.22), t("triangle", 2100, 4200, 0.16, 0.12, 0.03), n("highpass", 6000, 6000, 0.08, 0.18)], 120),
  // Botín y sucesos
  loot: def([t("sine", 1568, 1568, 0.05, 0.2), t("sine", 2093, 2093, 0.12, 0.2, 0.05)], 90),
  soul: def([t("sine", 500, 1400, 0.3, 0.18, 0, 0.05), t("sine", 750, 2100, 0.28, 0.1, 0.04, 0.05)], 120),
  "ally-die": def([...arp([392, 330, 262], 0.16, "triangle", 0.4, 0.22), t("sine", 98, 70, 0.7, 0.2, 0.3, 0.05)], 600),
  "ally-summon": def([t("sine", 300, 900, 0.4, 0.22, 0, 0.05), t("triangle", 450, 1350, 0.4, 0.14, 0.05), n("bandpass", 1200, 3000, 0.3, 0.1, 0, 3)], 150),
  evolve: def(evolveLayers(false), 2500),
  "evolve-ultimate": def(evolveLayers(true), 2500),
  // Interfaz
  select: def([t("sine", 740, 880, 0.05, 0.2), t("sine", 1100, 1100, 0.04, 0.08, 0.025)], 50),
  equip: def([n("bandpass", 1800, 1200, 0.04, 0.3, 0, 3), t("triangle", 520, 780, 0.1, 0.2, 0.03)], 100),
  unequip: def([n("bandpass", 1500, 900, 0.04, 0.25, 0, 3), t("triangle", 650, 390, 0.1, 0.18, 0.03)], 100),
  "rank-up": def([...arp([C5, G5, C6, E6], 0.07, "square", 0.18, 0.12), t("sine", 3136, 3136, 0.6, 0.1, 0.2, 0.003), n("bandpass", 4000, 1500, 0.12, 0.25, 0, 6)], 250),
  fuse: def([t("sine", 200, 800, 0.5, 0.25, 0, 0.2), t("triangle", 300, 1200, 0.5, 0.15, 0.05, 0.2), t("sine", C6, C6, 0.5, 0.18, 0.5), n("highpass", 5000, 5000, 0.1, 0.1, 0.5)], 400),
} satisfies Record<string, SfxDef>;

const SKILL_DEFS = skillSfxDefs() as Record<`skill-${keyof typeof SKILL_SFX}`, SfxDef>;
const softened = <T extends Record<string, SfxDef>>(defs: T): T => Object.fromEntries(Object.entries(defs).map(([id, d]) => [id, soft(d)])) as T;

export const SFX = { ...BASE_SFX, ...softened(NEW_SFX), ...SKILL_DEFS };

export type SfxId = keyof typeof SFX;
export const SFX_IDS = Object.keys(SFX) as SfxId[];
export const isSfxId = (id: string): id is SfxId => id in SFX;
