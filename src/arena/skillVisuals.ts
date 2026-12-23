// Animación propia de cada habilidad (puro: solo datos). Las primitivas se dibujan en drawSkillFx.ts combinando forma + partículas + trayectoria.
export type Shape = "ring" | "star" | "hex" | "slash" | "rune" | "spiral" | "pillar" | "crescent" | "bolt" | "shield" | "petals" | "eye" | "cross" | "wave" | "fang" | "sigil";
export type Particles = "sparks" | "embers" | "shards" | "bubbles" | "motes" | "feathers" | "drops" | "notes" | "chains" | "dust";
export type Path = "burst" | "rise" | "fall" | "orbit" | "converge" | "stream" | "spiral";
export type Trail = "none" | "dots" | "line" | "zigzag" | "wave" | "sparks";
export type Impact = "none" | "flash" | "ripple" | "crack";

export type SkillVisual = { shape: Shape; colors: [number, number]; particles: Particles; count: number; path: Path; trail: Trail; impact: Impact; shake: number; durationMs: number; size: number };

type Row = [Shape, number, number, Particles, Path, Trail, Impact, number];
// Tres niveles de tamaño: normales, definitivas (mucho mayores) y Manas (las más grandes).
const tier = (size: number, count: number, durationMs: number, shake: number) => (rows: Record<string, Row>): Record<string, SkillVisual> =>
  Object.fromEntries(Object.entries(rows).map(([id, [shape, a, b, particles, path, trail, impact, extra]]) =>
    [id, { shape, colors: [a, b], particles, path, trail, impact, count: count + extra, size: size + extra * 4, durationMs: durationMs + extra * 40, shake: impact === "none" ? 0 : shake }]));

const NORMAL = tier(52, 8, 420, 0.002)({
  thrower: ["cross", 0xe2e8f0, 0x94a3b8, "shards", "stream", "dots", "none", 0],
  sniper: ["eye", 0xbef264, 0x3f6212, "sparks", "converge", "line", "flash", 2],
  "wind-shot": ["crescent", 0x5eead4, 0xccfbf1, "feathers", "stream", "wave", "none", 1],
  "black-ray": ["ring", 0x7c3aed, 0x1e1b4b, "motes", "converge", "line", "flash", 3],
  murderer: ["fang", 0xbe123c, 0x4c0519, "drops", "fall", "dots", "crack", 1],
  bewilder: ["spiral", 0xe879f9, 0x701a75, "bubbles", "orbit", "wave", "ripple", 2],
  reverser: ["hex", 0x60a5fa, 0xf472b6, "shards", "orbit", "zigzag", "ripple", 3],
  reaper: ["crescent", 0x6366f1, 0x0f172a, "motes", "orbit", "dots", "crack", 4],
  envy: ["eye", 0x4ade80, 0x14532d, "chains", "stream", "none", "flash", 4],
  falsifier: ["sigil", 0xc084fc, 0x22d3ee, "shards", "burst", "none", "ripple", 1],
  usurper: ["fang", 0xa21caf, 0xfbbf24, "chains", "converge", "none", "flash", 2],
  lust: ["petals", 0xf472b6, 0x9d174d, "drops", "spiral", "none", "ripple", 3],
  "flame-breath": ["star", 0xf97316, 0xfde047, "embers", "burst", "sparks", "flash", 1],
  "hellflare-breath": ["wave", 0xdc2626, 0xf97316, "embers", "stream", "sparks", "crack", 5],
  "absolute-severance": ["slash", 0xf8fafc, 0xef4444, "shards", "burst", "none", "crack", 4],
  severer: ["slash", 0x38bdf8, 0xc4b5fd, "sparks", "stream", "none", "crack", 2],
  "soul-reaper": ["crescent", 0xa5f3fc, 0x581c87, "feathers", "rise", "none", "ripple", 4],
  suppressor: ["hex", 0x93c5fd, 0x1e3a8a, "dust", "fall", "none", "flash", 1],
  charm: ["petals", 0xfda4af, 0xfb7185, "bubbles", "rise", "none", "none", 2],
  "ultrasonic-waves": ["wave", 0x67e8f9, 0xe0f2fe, "motes", "burst", "none", "ripple", 0],
  "black-storm": ["spiral", 0x4c1d95, 0xfde047, "sparks", "fall", "none", "crack", 5],
  "infinity-prison": ["rune", 0x22d3ee, 0x6366f1, "chains", "converge", "none", "flash", 5],
  sloth: ["ring", 0x64748b, 0x312e81, "bubbles", "fall", "none", "ripple", 2],
  villain: ["sigil", 0x991b1b, 0x18181b, "dust", "orbit", "none", "ripple", 3],
  musician: ["wave", 0xfacc15, 0xf472b6, "notes", "orbit", "none", "ripple", 2],
  spearhead: ["bolt", 0xd6d3d1, 0x60a5fa, "dust", "stream", "none", "crack", 1],
  "shadow-striker": ["slash", 0x8b5cf6, 0x020617, "motes", "stream", "none", "flash", 0],
  "assassin-art": ["cross", 0x7f1d1d, 0xa78bfa, "drops", "burst", "none", "crack", 3],
  oppressor: ["pillar", 0x78350f, 0xa855f7, "dust", "burst", "none", "crack", 5],
  gluttony: ["fang", 0x581c87, 0x84cc16, "drops", "converge", "none", "crack", 5],
  berserker: ["star", 0xef4444, 0x7f1d1d, "embers", "rise", "none", "none", 3],
  commander: ["rune", 0xfbbf24, 0x1d4ed8, "sparks", "rise", "none", "none", 2],
  cook: ["ring", 0xfb923c, 0xfef3c7, "bubbles", "burst", "none", "none", 1],
  creator: ["hex", 0x94a3b8, 0xfbbf24, "dust", "converge", "none", "none", 2],
  "divine-berserker": ["pillar", 0xfde68a, 0xdc2626, "embers", "spiral", "none", "none", 5],
  healer: ["cross", 0x4ade80, 0xecfccb, "motes", "rise", "none", "none", 1],
  cloning: ["eye", 0xa78bfa, 0x22d3ee, "motes", "orbit", "none", "none", 1],
  "sage-healer": ["petals", 0x34d399, 0xfef9c3, "motes", "spiral", "none", "none", 4],
  "guardian-shield": ["shield", 0x60a5fa, 0xfef3c7, "sparks", "orbit", "none", "none", 3],
  "ifrit-summon": ["pillar", 0xf97316, 0x7c2d12, "embers", "rise", "none", "flash", 4],
  "wind-spirit": ["spiral", 0x99f6e4, 0x14b8a6, "feathers", "spiral", "none", "none", 2],
  "water-spirit": ["ring", 0x38bdf8, 0xbae6fd, "drops", "rise", "none", "none", 2],
  "earth-spirit": ["shield", 0xa16207, 0x65a30d, "dust", "rise", "none", "none", 3],
  "thought-communication": ["sigil", 0x5eead4, 0xc7d2fe, "notes", "converge", "none", "none", 0],
  "spirit-communication": ["rune", 0xd8b4fe, 0x99f6e4, "feathers", "orbit", "none", "none", 1],
  "beast-transformation": ["fang", 0xf59e0b, 0x78350f, "dust", "spiral", "none", "none", 4],
  "wind-transform": ["wave", 0x2dd4bf, 0xf0fdfa, "feathers", "burst", "none", "none", 0],
  possess: ["eye", 0x9333ea, 0x111827, "chains", "spiral", "none", "none", 3],
});

const ULTIMATE = tier(170, 22, 900, 0.007)({
  satan: ["eye", 0x16a34a, 0x3b0764, "chains", "burst", "none", "crack", 2],
  belphegor: ["spiral", 0x94a3b8, 0x7c3aed, "dust", "orbit", "none", "ripple", 3],
  asmodeus: ["petals", 0xec4899, 0x7e22ce, "drops", "orbit", "none", "ripple", 2],
  beelzebuth: ["fang", 0x9333ea, 0xa3e635, "motes", "converge", "none", "crack", 6],
  "absolute-inversion": ["hex", 0x38bdf8, 0xdb2777, "shards", "converge", "none", "crack", 4],
  "final-symphony": ["wave", 0xfbbf24, 0x8b5cf6, "notes", "burst", "none", "ripple", 6],
  "celestial-shot": ["cross", 0xfef9c3, 0x38bdf8, "feathers", "stream", "line", "flash", 3],
  "veldora-storm": ["bolt", 0x38bdf8, 0xfde047, "sparks", "spiral", "none", "crack", 8],
  "banquet-lord": ["rune", 0xfb923c, 0xfacc15, "bubbles", "rise", "none", "ripple", 1],
  "genesis-creator": ["hex", 0xa8a29e, 0xfde047, "dust", "rise", "none", "crack", 5],
  uriel: ["shield", 0xfef08a, 0xffffff, "feathers", "orbit", "none", "flash", 7],
  raguel: ["pillar", 0x86efac, 0xfef9c3, "feathers", "fall", "none", "flash", 2],
  "dimension-lord": ["sigil", 0x818cf8, 0x0ea5e9, "shards", "spiral", "none", "ripple", 2],
});

const MANAS = tier(280, 34, 1200, 0.01)({
  "ciel-manas": ["rune", 0x7dd3fc, 0xf0abfc, "sparks", "orbit", "none", "flash", 4],
  "michael-manas": ["bolt", 0xfef9c3, 0xf59e0b, "feathers", "fall", "line", "crack", 6],
  "lucifer-manas": ["star", 0x6b21a8, 0xfbbf24, "embers", "orbit", "none", "ripple", 5],
  "logos-manas": ["hex", 0x22d3ee, 0xf8fafc, "shards", "stream", "none", "crack", 3],
  "origin-manas": ["sigil", 0xffffff, 0xa855f7, "motes", "spiral", "none", "flash", 8],
});

export const skillVisuals: Record<string, SkillVisual> = { ...NORMAL, ...ULTIMATE, ...MANAS };

// Los proyectiles solo llevan el id del lanzamiento (`actor-habilidad-parte-tiempo`): de ahí sale la estela.
export const visualOfProjectile = (projectileId: string): SkillVisual | undefined => {
  const match = Object.keys(skillVisuals).find((id) => projectileId.includes(`-${id}-`));
  return match ? skillVisuals[match] : undefined;
};
