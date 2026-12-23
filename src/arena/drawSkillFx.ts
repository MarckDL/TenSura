import type Phaser from "phaser";
import type { Particles, Path, Shape, SkillVisual } from "./skillVisuals";

type G = Phaser.GameObjects.Graphics;
const TAU = Math.PI * 2;

const poly = (g: G, x: number, y: number, r: number, sides: number, turn: number) =>
  g.strokePoints(Array.from({ length: sides }, (_, i) => ({ x: x + Math.cos(turn + (i * TAU) / sides) * r, y: y + Math.sin(turn + (i * TAU) / sides) * r })), true, true);
const arc = (g: G, x: number, y: number, r: number, from: number, to: number, squash = 1) =>
  g.strokePoints(Array.from({ length: 13 }, (_, i) => { const a = from + ((to - from) * i) / 12; return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * squash }; }), false, false);

const SHAPES: Record<Shape, (g: G, x: number, y: number, r: number, t: number, dir: number) => void> = {
  ring: (g, x, y, r) => { g.strokeCircle(x, y, r); g.strokeCircle(x, y, r * 0.65); },
  star: (g, x, y, r, t) => g.strokePoints(Array.from({ length: 10 }, (_, i) => { const a = t + (i * TAU) / 10; const k = i % 2 ? r * 0.45 : r; return { x: x + Math.cos(a) * k, y: y + Math.sin(a) * k }; }), true, true),
  hex: (g, x, y, r, t) => { poly(g, x, y, r, 6, t); poly(g, x, y, r * 0.55, 6, -t); },
  slash: (g, x, y, r, _t, d) => { for (const k of [-0.28, 0, 0.28]) g.lineBetween(x - d * r, y + r * (0.55 + k), x + d * r, y - r * (0.55 - k)); },
  rune: (g, x, y, r, t) => { g.strokeCircle(x, y, r); poly(g, x, y, r, 3, t); poly(g, x, y, r, 3, t + Math.PI); },
  spiral: (g, x, y, r, t) => { for (let arm = 0; arm < 3; arm++) g.strokePoints(Array.from({ length: 11 }, (_, i) => { const a = t + (arm * TAU) / 3 + i * 0.4; return { x: x + Math.cos(a) * r * (i / 10), y: y + Math.sin(a) * r * (i / 10) * 0.7 }; }), false, false); },
  pillar: (g, x, y, r) => { for (const k of [-0.45, 0, 0.45]) g.lineBetween(x + r * k, y + r * 0.4, x + r * k, y - r * 1.4); arc(g, x, y + r * 0.4, r * 0.7, 0, TAU, 0.25); },
  crescent: (g, x, y, r, t, d) => { const base = d > 0 ? 0 : Math.PI; arc(g, x, y, r, base - 1.9 + t * 0.3, base + 1.9 + t * 0.3); arc(g, x - d * r * 0.25, y, r * 0.85, base - 1.5 + t * 0.3, base + 1.5 + t * 0.3); },
  bolt: (g, x, y, r) => { for (const k of [-0.6, 0, 0.6]) g.strokePoints([0, 1, 2, 3, 4].map((i) => ({ x: x + r * k + (i % 2 ? r * 0.18 : -r * 0.18), y: y - r * 1.3 + i * r * 0.4 })), false, false); },
  shield: (g, x, y, r) => g.strokePoints([{ x: x - r * 0.75, y: y - r * 0.8 }, { x: x + r * 0.75, y: y - r * 0.8 }, { x: x + r * 0.65, y: y + r * 0.2 }, { x, y: y + r }, { x: x - r * 0.65, y: y + r * 0.2 }], true, true),
  petals: (g, x, y, r, t) => { for (let i = 0; i < 6; i++) { const a = t + (i * TAU) / 6; g.strokeCircle(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.34); } },
  eye: (g, x, y, r) => { arc(g, x, y, r, 0, Math.PI, 0.55); arc(g, x, y, r, Math.PI, TAU, 0.55); g.strokeCircle(x, y, r * 0.3); g.lineBetween(x, y - r * 0.28, x, y + r * 0.28); },
  cross: (g, x, y, r, t) => { for (let i = 0; i < 4; i++) { const a = t * 0.4 + (i * TAU) / 4; g.lineBetween(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2, x + Math.cos(a) * r, y + Math.sin(a) * r); } },
  wave: (g, x, y, r) => { for (const k of [0.4, 0.7, 1]) { arc(g, x, y, r * k, -0.8, 0.8); arc(g, x, y, r * k, Math.PI - 0.8, Math.PI + 0.8); } },
  fang: (g, x, y, r) => { for (const side of [-1, 1]) g.strokePoints([0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: x - r + (i * r) / 3, y: y + side * (i % 2 ? r * 0.15 : r * 0.7) })), false, false); },
  sigil: (g, x, y, r, t) => { poly(g, x, y, r, 4, t); poly(g, x, y, r, 4, -t); g.strokeCircle(x, y, r * 0.4); },
};

// Posición de la partícula i en el instante p (0..1): determinista, sin azar.
const PATHS: Record<Path, (i: number, n: number, p: number, r: number, dir: number) => [number, number]> = {
  burst: (i, n, p, r) => [Math.cos((i * TAU) / n) * r * (0.3 + p), Math.sin((i * TAU) / n) * r * (0.3 + p)],
  rise: (i, n, p, r) => [(i / n - 0.5) * r * 1.8, r * 0.5 - (p + (i % 4) * 0.12) * r * 1.6],
  fall: (i, n, p, r) => [(i / n - 0.5) * r * 2.2, -r * 1.5 + (p + (i % 5) * 0.1) * r * 1.8],
  orbit: (i, n, p, r) => [Math.cos((i * TAU) / n + p * 6) * r, Math.sin((i * TAU) / n + p * 6) * r * 0.45],
  converge: (i, n, p, r) => [Math.cos((i * TAU) / n) * r * 1.6 * (1 - p), Math.sin((i * TAU) / n) * r * 1.6 * (1 - p)],
  stream: (i, n, p, r, d) => [d * ((p * 2 + i / n) % 1.4) * r * 2.2, ((i % 5) - 2) * r * 0.14],
  spiral: (i, n, p, r) => [Math.cos((i * TAU * 2) / n + p * 8) * r * ((i + 1) / n + p * 0.4), Math.sin((i * TAU * 2) / n + p * 8) * r * ((i + 1) / n + p * 0.4) * 0.7],
};

const PARTICLES: Record<Particles, (g: G, x: number, y: number, s: number, c: number, a: number, i: number) => void> = {
  sparks: (g, x, y, s, c, a, i) => { g.lineStyle(2, c, a).lineBetween(x - s, y + (i % 2 ? s : -s), x + s, y + (i % 2 ? -s : s)); },
  embers: (g, x, y, s, c, a) => { g.fillStyle(c, a).fillTriangle(x - s * 0.7, y + s * 0.6, x + s * 0.7, y + s * 0.6, x, y - s); },
  shards: (g, x, y, s, c, a) => { g.fillStyle(c, a).fillTriangle(x - s, y, x + s * 0.4, y - s * 0.5, x + s * 0.2, y + s); },
  bubbles: (g, x, y, s, c, a) => { g.lineStyle(1.5, c, a).strokeCircle(x, y, s); },
  motes: (g, x, y, s, c, a) => { g.fillStyle(c, a).fillCircle(x, y, s * 0.7).fillStyle(c, a * 0.3).fillCircle(x, y, s * 1.5); },
  feathers: (g, x, y, s, c, a, i) => { g.fillStyle(c, a).fillEllipse(x, y, i % 2 ? s * 2.4 : s, i % 2 ? s : s * 2.4); },
  drops: (g, x, y, s, c, a) => { g.fillStyle(c, a).fillCircle(x, y, s * 0.7).fillTriangle(x - s * 0.7, y, x + s * 0.7, y, x, y - s * 1.6); },
  notes: (g, x, y, s, c, a) => { g.fillStyle(c, a).fillEllipse(x, y, s * 1.4, s); g.lineStyle(1.5, c, a).lineBetween(x + s * 0.7, y, x + s * 0.7, y - s * 2); },
  chains: (g, x, y, s, c, a, i) => { g.lineStyle(2, c, a).strokeEllipse(x, y, i % 2 ? s * 2 : s, i % 2 ? s : s * 2); },
  dust: (g, x, y, s, c, a) => { g.fillStyle(c, a * 0.7).fillRect(x - s * 0.6, y - s * 0.6, s * 1.2, s * 1.2); },
};

// Con movimiento reducido: la forma quieta que se desvanece, sin partículas ni destello.
export const drawSkillFx = (g: G, visual: SkillVisual, x: number, y: number, dir: number, p: number, reduced: boolean): void => {
  const [main, accent] = visual.colors;
  const alpha = 1 - p;
  const q = reduced ? 0.5 : p;
  const radius = visual.size * (0.45 + 0.55 * Math.min(1, q * 2));
  g.lineStyle(2 + visual.size / 45, main, alpha);
  SHAPES[visual.shape](g, x, y, radius, q * 2.5, dir);
  if (reduced) return;
  if (visual.impact === "flash") g.fillStyle(accent, Math.max(0, 0.3 - p)).fillCircle(x, y, visual.size);
  else if (visual.impact === "ripple") g.lineStyle(2, accent, alpha * 0.7).strokeEllipse(x, y, visual.size * 3 * p, visual.size * 1.4 * p);
  else if (visual.impact === "crack") for (let i = -3; i <= 3; i++) g.lineStyle(2, accent, alpha).lineBetween(x, y + 28, x + i * visual.size * 0.45 * Math.min(1, p * 2), y + 28 + (i % 2 ? -10 : 8));
  for (let i = 0; i < visual.count; i++) {
    const [dx, dy] = PATHS[visual.path](i, visual.count, p, visual.size, dir);
    PARTICLES[visual.particles](g, x + dx, y + dy, 3 + visual.size / 60 + (i % 3), i % 2 ? accent : main, alpha, i);
  }
};

export const drawTrail = (g: G, visual: SkillVisual, x: number, y: number, dir: number): void => {
  const [main, accent] = visual.colors;
  if (visual.trail === "line") g.lineStyle(6, main, 0.6).lineBetween(x, y, x - dir * 70, y).lineStyle(2, accent, 0.9).lineBetween(x, y, x - dir * 90, y);
  for (let i = 1; i <= 5 && visual.trail !== "line" && visual.trail !== "none"; i++) {
    const tx = x - dir * i * 13;
    const off = visual.trail === "zigzag" ? (i % 2 ? 9 : -9) : visual.trail === "wave" ? Math.sin(tx / 14) * 10 : visual.trail === "sparks" ? ((i * 7) % 11) - 5 : 0;
    g.fillStyle(i % 2 ? accent : main, 1 - i / 6).fillCircle(tx, y + off, 5 - i * 0.6);
  }
};
