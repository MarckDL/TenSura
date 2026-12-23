// Enemigos, jefes y aliados de los capítulos 6-17. Diseños propios por arquetipo (no copian a los personajes oficiales).
import { spider, wisp } from "./creatures";
import { claws, halo, tail, wings } from "./heroes";
import { animalEars, beard, cape, crown, hair, helm, hood, hornOne, horns, humanoid, pauldrons, ponytail, quiver, scarf, shield, tusks, weapons, type Humanoid } from "./humanoids";
import { ball, box, cone, cyl, design, dome, egg, pair, part, ring, shade, sheet, type Design, type Part, type Piece } from "./kit";

const P = Math.PI, GOLD = 0xfbbf24, BONE = 0xf1e6cc, STEEL = 0xc3cad6, DARK = 0x1e1b3a, SKIN = 0xf2cba8, WOOD = 0x6b4423, WHITE = 0xf8fafc, BLACK = 0x14101c, RED = 0xdc2626;
export const man = (o: Humanoid): Design => humanoid({ ears: "none", eye: DARK, ...o });

// --- armas y adornos ---
export const trident = (c: number, tip = STEEL): Piece[] => [[cyl(0.035, 0.035, 1.7), c, 0, -0.2, 0.2, 0.35], [box(0.36, 0.06, 0.06), tip, 0, 0.6, 0.49, 0.35], ...[-0.15, 0, 0.15].map((x) => [cone(0.05, x ? 0.28 : 0.42, 4), tip, x, x ? 0.73 : 0.8, x ? 0.54 : 0.57, 0.35] as Piece)];
export const scythe = (blade = STEEL): Piece[] => [[cyl(0.035, 0.035, 1.8), BLACK, 0, -0.2, 0.2, 0.35], [sheet([[0, 0], [0.25, 0.12], [0.8, -0.3], [0.3, -0.06], [0, -0.14]]), blade, 0, 0.7, 0.52, 0.35]];
const halberd = (blade = STEEL): Piece[] => [...weapons.spear(blade), [sheet([[0, -0.18], [0.3, -0.26], [0.34, 0.1], [0, 0.12]]), blade, 0.02, 0.52, 0.47, 0.35]];
const gun = (c = 0x334155, glowC = 0x38bdf8): Piece[] => [[box(0.08, 0.2, 0.1), WOOD, 0, -0.55, 0.06], [box(0.12, 0.14, 0.5), c, 0, -0.46, 0.28], [cyl(0.035, 0.035, 0.3), STEEL, 0, -0.44, 0.65, P / 2], [ball(0.06), glowC, 0, -0.36, 0.34]];
const greathelm = (c: number, slit: number, crest?: number): Piece[] => [[cyl(0.32, 0.34, 0.52, 8), c, 0, 0.04, 0], [dome(0.32, 0.5, 8), c, 0, 0.28, 0], [box(0.42, 0.055, 0.06), slit, 0, 0.05, 0.31], [box(0.05, 0.34, 0.04), shade(c, 0.6), 0, -0.02, 0.33], ...(crest === undefined ? [] : [[egg(0.07, 0.2, 0.3, 0), crest, 0, 0.55, -0.05] as Piece])];
export const mask = (c: number, eyeC: number, mouth: number): Piece[] => [[egg(0.24, 0.28, 0.08), c, 0, -0.02, 0.27], ...pair(() => box(0.1, 0.05, 0.03), eyeC, 0.1, 0.05, 0.36, 0, 0, 0.35), [box(0.22, 0.04, 0.03), mouth, 0, -0.14, 0.34]];
const jester = (a: number, b: number): Piece[] => [[dome(0.34, 0.45, 8), a, 0, 0.06, 0], ...[-1, 1].flatMap((s) => [[cone(0.13, 0.55, 5), s < 0 ? a : b, s * 0.32, 0.4, -0.04, 0, 0, -s * 1.0] as Piece, [ball(0.07), GOLD, s * 0.56, 0.55, -0.04] as Piece])];
export const long = (c: number): Piece[] => [...hair(c), [egg(0.28, 0.55, 0.13), c, 0, -0.38, -0.24]];
const twintails = (c: number): Piece[] => [...hair(c), ...pair(() => cone(0.14, 0.8, 5), c, 0.42, -0.2, -0.12, P, 0, -0.25), ...pair(() => ball(0.09), RED, 0.33, 0.18, -0.08)];
const tabard = (c: number, mark: number): Piece[] => [[box(0.42, 0.85, 0.05), c, 0, 0.72, 0.33], [box(0.07, 0.34, 0.02), mark, 0, 0.9, 0.36], [box(0.24, 0.07, 0.02), mark, 0, 0.94, 0.36]];
const plate = (c: number, w = 1): Piece[] => [[egg(0.36 * w, 0.3, 0.3 * w), c, 0, 0.98, 0.04], ...pauldrons(c, w)];
export const coat = (c: number, w = 1): Piece[] => [[cyl(0.31 * w, 0.46 * w, 0.62, 8), c, 0, 0.42, -0.04], [box(0.12, 0.5, 0.05), WHITE, 0, 0.93, 0.29 * w]];
const gem = (c: number, y = 1.02, z = 0.34): Part => part("body", [[ball(0.1), c, 0, y, z]], [0, 0, 0], 0, true);
const orbit = (c: number, r: number, y: number, n = 3, size = 0.09): Part => part("spin", Array.from({ length: n }, (_, i) => [ball(size), c, Math.cos((i * P * 2) / n) * r, (i % 2) * 0.2, Math.sin((i * P * 2) / n) * r] as Piece), [0, y, 0], 0, true);
/** Alas de plumas (ángeles, aves): abanico claro escalonado. */
const feathers = (c: number, tip: number, s0 = 1, y = 1.1): Part[] => [-1, 1].map((s) => part("wing", [
  [sheet([[0, 0.05], [s * 0.35 * s0, 0.6 * s0], [s * 1.2 * s0, 0.75 * s0], [s * 0.95 * s0, 0.28 * s0], [s * 0.3 * s0, -0.1]]), c],
  ...[0, 1, 2, 3].map((i) => [sheet([[0, 0], [s * 0.16, -0.05], [s * 0.1, -0.55 * s0]]), i % 2 ? c : tip, s * (0.25 + i * 0.22) * s0, (0.05 + i * 0.12) * s0, -0.01 * i] as Piece),
], [s * 0.16, y, -0.32]));

// --- hombres lagarto ---
export const lizard = (skin: number, o: Partial<Humanoid> & { crest?: number }): Design => man({
  skin, cloth: 0x6b4423, eye: 0xffd60a, h: 1.9, w: 1.1, ...o,
  head: [[box(0.3, 0.17, 0.34), skin, 0, -0.07, 0.32], [box(0.26, 0.05, 0.3), 0xd9ed92, 0, -0.17, 0.3], ...[0, 1, 2].map((i) => [cone(0.08, 0.28, 4), o.crest ?? 0xef4444, 0, 0.32 - i * 0.07, 0.02 - i * 0.14, -0.4 - i * 0.3] as Piece), ...(o.head ?? [])],
  extra: [tail(skin, o.crest ?? 0xef4444), ...(o.extra ?? [])],
});

// --- orcos ---
export const snout = (): Piece[] => [[egg(0.16, 0.12, 0.1), 0xd9a3ae, 0, -0.05, 0.29], ...pair(() => ball(0.03), 0x4a2233, 0.06, -0.04, 0.38), ...tusks()];
const orc = { skin: 0xb98a9a, h: 2.2, w: 1.45, eye: 0xff5533, ears: "point" as const, boots: 0x2f2a2a };

// --- hombres bestia ---
export const beast = (fur: number, light: number, o: Partial<Humanoid>): Design => man({
  skin: fur, cloth: 0x4a2c2a, muscle: true, eye: 0xfacc15, h: 1.9, w: 1.2, weapon: claws(BONE), off: claws(BONE), ...o,
  head: [...animalEars(fur), [egg(0.15, 0.11, 0.14), light, 0, -0.08, 0.28], [ball(0.045), BLACK, 0, -0.03, 0.42], ...pair(() => cone(0.025, 0.1, 4), WHITE, 0.07, -0.17, 0.34, P), ...(o.head ?? [])],
  extra: [tail(fur, light), ...(o.extra ?? [])],
});
const mane = (c: number, r = 0.37): Piece[] => Array.from({ length: 9 }, (_, i) => { const a = -2.2 + i * 0.55; return [cone(0.13, 0.4, 4), c, Math.sin(a) * r, Math.cos(a) * r, -0.08, -0.3, 0, -a] as Piece; });

// --- humanos ---
const soldier = (armor: number, trim: number, o: Partial<Humanoid> = {}): Design => man({ skin: SKIN, cloth: armor, trim, h: 1.8, head: helm(armor, trim), torso: tabard(trim, GOLD), weapon: weapons.sword(), off: shield(trim), ...o });
export const mage = (robe: number, trim: number, orb: number, o: Partial<Humanoid> = {}): Design => man({ skin: SKIN, cloth: robe, trim, robe: true, h: 1.8, w: 0.92, head: hood(robe), weapon: weapons.staff(orb), ...o });
const archer = (cloth: number, hoodC: number, o: Partial<Humanoid> = {}): Design => man({ skin: SKIN, cloth, h: 1.75, w: 0.95, head: hood(hoodC), torso: quiver(), weapon: weapons.bow(), ...o });
export const knight = (armor: number, accent: number, o: Partial<Humanoid> = {}): Design => man({ skin: SKIN, cloth: armor, pants: shade(armor, 0.75), boots: shade(armor, 0.5), trim: accent, h: 2, w: 1.2, head: greathelm(armor, BLACK, accent), torso: plate(armor, 1.2), weapon: weapons.sword(), off: shield(armor, accent), ...o });
const child = (cloth: number, o: Partial<Humanoid>): Design => man({ skin: SKIN, cloth, h: 1.2, w: 0.85, headSize: 1.3, ...o });

// --- demonios, vampiros, ángeles ---
export const demon = (skin: number, horn: number, o: Partial<Humanoid> & { wing?: number; span?: number }): Design => man({
  skin, cloth: DARK, eye: 0xfde047, ears: "point", h: 1.95, weapon: claws(0xfde047), off: claws(0xfde047), ...o,
  head: [...horns(horn, 0.45, 0.17, 0.55), ...(o.head ?? [])],
  extra: [...(o.wing === undefined ? [] : wings(o.wing, horn, 1.1, o.span ?? 1)), ...(o.extra ?? [])],
});
export const vampire = (cape_: number, hairC: number, o: Partial<Humanoid> = {}): Design => man({
  skin: 0xe9e4f0, cloth: DARK, eye: 0xff1744, ears: "point", h: 1.95, w: 0.95, weapon: weapons.sword(0xff4d6d, 0.9, DARK), ...o,
  head: [...long(hairC), ...pair(() => cone(0.025, 0.09, 4), WHITE, 0.05, -0.17, 0.27, P), ...(o.head ?? [])],
  torso: [...cape(cape_, 1.05), ...pair(() => cone(0.12, 0.42, 4), cape_, 0.26, 1.36, -0.14, -0.2, 0, -0.5), ...(o.torso ?? [])],
});
const seraph = (o: Partial<Humanoid> & { span?: number }): Design => man({
  skin: SKIN, cloth: WHITE, pants: 0xe2e8f0, boots: GOLD, trim: GOLD, eye: 0x38bdf8, h: 2, head: long(0xfde68a), torso: tabard(WHITE, GOLD), ...o,
  extra: [...feathers(WHITE, 0xfde68a, o.span ?? 1), halo(0xfff1a8, 2.25), ...(o.extra ?? [])],
});

// --- dragones ---
/** Dragón Verdadero cuadrúpedo con alas. */
const trueDragon = (hide: number, belly: number, accent: number, scale: number, head: Piece[] = [], extra: Part[] = []): Design => design("quad", [
  part("body", [
    [egg(0.5, 0.52, 0.75), hide, 0, 1.05, -0.1], [egg(0.34, 0.36, 0.55), belly, 0, 0.92, 0.12], [cyl(0.19, 0.3, 0.8), hide, 0, 1.55, 0.52, 0.6], [cyl(0.1, 0.16, 0.75, 5), belly, 0, 1.5, 0.63, 0.6],
    ...[0, 1, 2, 3, 4].map((i) => [cone(0.11, 0.4, 4), accent, 0, 1.62 - Math.abs(i - 1) * 0.04, 0.2 - i * 0.24, -0.4] as Piece),
  ]),
  part("head", [
    [egg(0.27, 0.23, 0.34), hide, 0, 0, 0.1], [box(0.26, 0.14, 0.4), hide, 0, -0.02, 0.45], [box(0.22, 0.08, 0.36), belly, 0, -0.17, 0.4],
    ...pair(() => cone(0.09, 0.7, 5), accent, 0.18, 0.3, -0.2, -0.9, 0, -0.3), ...pair(() => ball(0.06), 0xfff04d, 0.17, 0.09, 0.3), ...pair(() => cone(0.03, 0.14, 4), WHITE, 0.08, -0.11, 0.6, P), ...head,
  ], [0, 1.92, 0.82]),
  ...[[-0.38, 0.3, 0], [0.38, 0.3, 1], [-0.4, -0.55, 1], [0.4, -0.55, 0]].map(([x, z, ph]) =>
    part("leg", [[egg(0.18, 0.34, 0.22), hide, 0, -0.18, 0], [cyl(0.11, 0.09, 0.45), shade(hide, 0.8), 0, -0.52, 0.02], [box(0.26, 0.12, 0.36), hide, 0, -0.76, 0.1], ...[-0.08, 0.08].map((c) => [cone(0.04, 0.14, 4), BONE, c, -0.77, 0.32, P / 2] as Piece)], [x, 0.82, z], ph)),
  part("tail", [[cone(0.3, 1.1, 6), hide, 0, -0.1, -0.5, -P / 2 - 0.25], [cone(0.14, 0.7, 5), hide, 0, -0.34, -1.15, -P / 2 - 0.15], [cone(0.14, 0.36, 4), accent, 0, -0.4, -1.5, -P / 2]], [0, 0.95, -0.7]),
  ...wings(shade(hide, 1.4), accent, 1.5, 1.7),
  ...extra,
], scale);

const wyvern = (hide: number, belly: number, membrane: number, scale: number, head: Piece[] = [], extra: Part[] = []): Design => design("fly", [
  part("body", [
    [egg(0.33, 0.38, 0.55), hide, 0, 1.05, -0.05], [egg(0.22, 0.26, 0.4), belly, 0, 0.93, 0.1], [cyl(0.13, 0.2, 0.55), hide, 0, 1.4, 0.35, 0.65],
    ...[0, 1, 2].map((i) => [cone(0.07, 0.26, 4), membrane, 0, 1.45, 0.05 - i * 0.2, -0.4] as Piece),
  ]),
  part("head", [[egg(0.2, 0.17, 0.3), hide, 0, 0, 0.1], [box(0.18, 0.07, 0.3), belly, 0, -0.14, 0.24], ...pair(() => cone(0.06, 0.4, 4), BONE, 0.13, 0.2, -0.14, -0.9, 0, -0.3), ...pair(() => ball(0.05), 0xfff04d, 0.13, 0.07, 0.25), ...head], [0, 1.68, 0.56]),
  ...[-1, 1].map((s) => part("leg", [[egg(0.12, 0.24, 0.15), hide, 0, -0.14, 0], [cyl(0.06, 0.05, 0.45, 5), shade(hide, 0.8), 0, -0.48, 0.04], [box(0.18, 0.08, 0.26), BONE, 0, -0.7, 0.08]], [s * 0.24, 0.76, -0.1], s > 0 ? 1 : 0)),
  part("tail", [[cone(0.18, 0.9, 6), hide, 0, -0.08, -0.42, -P / 2 - 0.2], [cone(0.07, 0.5, 4), hide, 0, -0.22, -0.95, -P / 2 - 0.2], [cone(0.1, 0.24, 4), membrane, 0, -0.29, -1.25, -P / 2]], [0, 0.98, -0.5]),
  ...wings(membrane, shade(hide, 0.7), 1.3, 1.45),
  ...extra,
], scale);

/** Pez volador (megalodones y Caribdis). */
const shark = (hide: number, belly: number, scale: number, eyes: Piece[], extra: Part[] = []): Design => design("fly", [
  part("body", [
    [egg(0.42, 0.46, 0.85), hide, 0, 1.15, -0.1], [egg(0.35, 0.3, 0.75), belly, 0, 0.99, 0.02], [sheet([[0, 0], [0.55, 0], [0.62, 0.55]]), shade(hide, 0.7), 0, 1.55, 0.05, 0, P / 2],
    ...[0, 1, 2].flatMap((i) => pair(() => box(0.04, 0.24, 0.05), shade(hide, 0.6), 0.41, 1.15, 0.28 - i * 0.14, 0, 0, 0.2)),
  ]),
  part("head", [
    [egg(0.33, 0.24, 0.4), hide, 0, 0.1, 0.1], [egg(0.26, 0.1, 0.32), belly, 0, -0.24, 0.1], [box(0.34, 0.14, 0.2), 0x7f1d1d, 0, -0.1, 0.22],
    ...[-0.16, -0.08, 0, 0.08, 0.16].flatMap((x) => [[cone(0.035, 0.11, 4), WHITE, x, -0.06, 0.42 - x * x * 2, P] as Piece, [cone(0.035, 0.1, 4), WHITE, x, -0.17, 0.39 - x * x * 2] as Piece]),
    ...eyes,
  ], [0, 1.18, 0.65]),
  part("tail", [[cone(0.25, 0.8, 6), hide, 0, 0, -0.3, -P / 2], [sheet([[0, 0], [0.45, 0.55], [0.25, 0], [0.4, -0.4]]), shade(hide, 0.7), 0, 0, -0.6, 0, P / 2]], [0, 1.15, -0.85]),
  ...[-1, 1].map((s) => part("wing", [[sheet([[0, 0.1], [s * 0.75, -0.2], [s * 0.55, -0.3], [0, -0.15]]), shade(hide, 0.8), 0, 0, 0, -0.9]], [s * 0.36, 1.0, 0.1])),
  ...extra,
], scale);

/** Insectoide humanoide con exoesqueleto. */
const insect = (shell: number, plateC: number, eyeC: number, o: Partial<Humanoid> = {}): Design => man({
  skin: shell, cloth: shell, pants: shade(shell, 0.7), boots: plateC, trim: plateC, eye: eyeC, h: 2.1, muscle: true, ...o,
  head: [...pair(() => egg(0.09, 0.12, 0.06), eyeC, 0.14, 0.04, 0.27), ...pair(() => cone(0.05, 0.22, 4), plateC, 0.1, -0.18, 0.27, P, 0, 0.4), ...(o.head ?? [])],
  torso: [[egg(0.36, 0.28, 0.28), plateC, 0, 1.0, 0.04], ...pair(() => cone(0.12, 0.45, 4), plateC, 0.48, 1.34, 0, 0, 0, -0.8), ...(o.torso ?? [])],
});

/** Armadura mágica gigante. */
const mecha = (c: number, core: number, h: number, o: Partial<Humanoid> = {}): Design => humanoid({
  skin: shade(c, 0.6), cloth: c, pants: shade(c, 0.7), boots: shade(c, 0.45), trim: GOLD, h, w: 1.7, ears: "none", eye: core, headSize: 0.75,
  head: [[box(0.62, 0.34, 0.56), c, 0, 0.2, 0], [box(0.44, 0.09, 0.06), core, 0, 0.03, 0.3]],
  torso: [[box(0.95, 0.55, 0.6), c, 0, 1.0, 0], ...pair(() => box(0.4, 0.34, 0.44), shade(c, 1.3), 0.66, 1.24, 0), ...pair(() => cyl(0.1, 0.12, 0.4), shade(c, 0.5), 0.24, 1.3, -0.34)],
  weapon: [[box(0.34, 0.4, 0.4), shade(c, 1.2), 0, -0.5, 0], [cyl(0.12, 0.12, 0.45), BLACK, 0, -0.55, 0.38, P / 2]],
  off: [[box(0.34, 0.34, 0.34), shade(c, 1.2), 0, -0.55, 0]],
  glow: [gem(core, 1.02, 0.33)], ...o,
});

const clayman = (): Design => man({
  skin: 0xf3ddd0, cloth: 0x581c87, pants: DARK, trim: GOLD, h: 2.45, w: 0.95, headSize: 0.9,
  head: [...long(0xf97316), ...mask(WHITE, 0x7e22ce, RED).slice(1), [box(0.04, 0.16, 0.03), RED, -0.11, -0.05, 0.29]],
  torso: [...coat(0x7c2d12), ...cape(0x581c87, 1.1), ...pair(() => cone(0.13, 0.4, 5), WHITE, 0.24, 1.34, 0.02, 0, 0, -0.7)],
  weapon: [...claws(WHITE), ...[-0.06, 0.06].map((x) => [cyl(0.006, 0.006, 0.4, 3), 0xe9d5ff, x, -0.82, 0.12, -0.2] as Piece)],
  off: claws(WHITE), glow: [orbit(0xc084fc, 0.95, 1.3, 4)],
});
const milimGirl = (controlled: boolean): Design => man({
  skin: SKIN, cloth: controlled ? 0x4c1d3f : 0xdb2777, pants: DARK, trim: GOLD, h: controlled ? 2.1 : 2.2, w: 0.95, headSize: 1.2, eye: controlled ? 0xff1744 : 0x2563eb,
  head: [...twintails(0xf472b6), ...hornOne(RED, 0.3), ...(controlled ? [[box(0.4, 0.05, 0.04), 0x7e22ce, 0, 0.17, 0.3] as Piece] : [])],
  torso: scarf(WHITE), weapon: [[egg(0.2, 0.2, 0.22, 0), RED, 0, -0.57, 0], ...claws(GOLD)], off: [[egg(0.2, 0.2, 0.22, 0), RED, 0, -0.57, 0], ...claws(GOLD)],
  extra: [...wings(0x9f1239, GOLD, 1.1, controlled ? 0.95 : 1.15), tail(0xbe123c, GOLD)],
  glow: [orbit(controlled ? 0x9d4edd : 0xff5d8f, 0.9, 0.7, 4)],
});
export const hinata = (boss: boolean): Design => man({
  skin: SKIN, cloth: WHITE, pants: DARK, boots: 0x94a3b8, trim: 0x38bdf8, h: boss ? 2.25 : 2, w: 0.92, eye: 0x1d4ed8,
  head: [...hair(BLACK), ...pair(() => egg(0.07, 0.22, 0.14), BLACK, 0.27, -0.12, 0)],
  torso: [...plate(WHITE, 0.9), ...tabard(WHITE, 0x38bdf8), ...cape(boss ? 0x1e3a8a : 0x64748b, 0.95)],
  weapon: weapons.sword(0xe0f2fe, 1.25, DARK), off: boss ? [[cyl(0.04, 0.04, 0.8), DARK, 0, -0.5, -0.1, 1.9]] : [],
  glow: boss ? [orbit(0xbae6fd, 0.85, 1.2, 3, 0.07)] : [],
});

export const campaignDesigns: Record<string, () => Design> = {
  // --- Cap. 6: lagartos y orcos ---
  "lizardman-scout": () => lizard(0x2a9d8f, { h: 1.75, w: 0.95, weapon: weapons.spear(), crest: 0xf59e0b }),
  "lizardman-warrior": () => lizard(0x1d7874, { h: 2, w: 1.25, weapon: trident(WOOD), off: shield(0x14532d, BONE), torso: pauldrons(0x57534e, 1.25) }),
  gabil: () => lizard(0x0f766e, { h: 2.6, w: 1.35, crest: GOLD, head: [...horns(BONE, 0.3, 0.2, 0.7)], weapon: trident(0x1e3a8a, GOLD), torso: [...plate(0x334155, 1.35), ...cape(0x7f1d1d, 1.3)] }),
  "orc-officer": () => man({ ...orc, h: 2.4, skin: 0x8a9a6a, cloth: 0x556b2f, head: [...snout(), ...helm(0x4b5563, RED)], torso: [...plate(0x4b5563, 1.45), ...cape(0x7f1d1d, 1.4)], weapon: weapons.axe(), off: shield(0x3f3f46, GOLD) }),
  "orc-general": () => man({ ...orc, h: 3, w: 1.65, skin: 0x7d8a58, cloth: 0x2f3320, head: [...snout(), ...helm(0x27272a, GOLD), ...horns(BONE, 0.36, 0.3, 1.0)], torso: [...plate(0x3f3f46, 1.65), ...cape(0x14532d, 1.6)], weapon: halberd(0x9ca3af), off: shield(0x27272a, GOLD) }),
  geld: () => man({ ...orc, h: 3.7, w: 1.85, skin: 0xa8a070, cloth: 0x5c5334, eye: 0xff1744, headSize: 0.95, head: [...snout(), ...crown(0x8b7d3a)], torso: [[egg(0.55, 0.42, 0.42), 0xa8a070, 0, 0.82, 0.16], ...pauldrons(0x44403c, 1.85), ...cape(0x3b0764, 1.8)], weapon: weapons.maul(0x57534e), glow: [orbit(0x8b5cf6, 1.2, 0.35, 5, 0.1)] }),
  // --- Cap. 7: Dwargon, bestias, Carrion, Caribdis ---
  "dwarf-royal-guard": () => knight(0xd97706, 0x1d4ed8, { h: 1.65, w: 1.45, head: [...greathelm(0xd97706, BLACK, 0x1d4ed8), ...beard(0x9a3412)], weapon: weapons.axe() }),
  gazel: () => man({ skin: 0xe8ad86, h: 2.7, w: 1.65, cloth: 0x7c2d12, trim: GOLD, head: [...hair(0x292524), ...beard(0x292524), ...crown()], torso: [...plate(0xeab308, 1.65), ...cape(0x991b1b, 1.6)], weapon: weapons.sword(0xfef9c3, 1.4, DARK), glow: [halo(0xfde68a, 2.3)] }),
  "beastman-warrior": () => beast(0xa16207, 0xf5deb3, { torso: pauldrons(0x57534e, 1.2) }),
  "beastman-berserker": () => beast(0x7f1d1d, 0xd6bfae, { h: 2.2, w: 1.55, eye: 0xff3b4e, head: mane(0x451a03), torso: [[box(0.07, 0.9, 0.06), 0x292524, 0, 0.93, 0.33, 0, 0, 0.7]] }),
  "carrion-hawk": () => man({ skin: 0xd9a066, cloth: 0x0369a1, pants: GOLD, boots: 0xd97706, h: 1.75, w: 0.85, eye: GOLD, head: [[cone(0.11, 0.35, 4), GOLD, 0, -0.07, 0.38, P / 2 + 0.25], ...[-1, 0, 1].map((i) => [cone(0.08, 0.42, 4), 0x0ea5e9, i * 0.13, 0.38, -0.12, -0.6, 0, -i * 0.4] as Piece)], extra: [...feathers(0x0ea5e9, WHITE, 1.1), tail(0x0369a1, WHITE)], weapon: claws(BONE), off: claws(BONE) }),
  phobio: () => beast(0x1f2433, 0x94a3b8, { h: 2.7, w: 1.3, eye: 0xfacc15, cloth: 0x7c2d12, head: [...hair(0x0f172a)], torso: [...pauldrons(GOLD, 1.3), ...[[-0.2, 1.05], [0.18, 0.85], [-0.05, 0.75], [0.22, 1.1]].map(([x, y]) => [ball(0.045), 0x475569, x, y, 0.34] as Piece)], glow: [orbit(0xf97316, 0.9, 0.8, 3)] }),
  "tear-clown": () => mage(0xa21caf, GOLD, 0, { head: [...jester(0xa21caf, 0x0d9488), ...mask(WHITE, 0x0f766e, 0x7f1d1d), [ball(0.035), 0x38bdf8, 0.11, -0.06, 0.37]], weapon: scythe(0xf0abfc), torso: scarf(WHITE) }),
  "footman-clown": () => man({ skin: 0xf3ddd0, cloth: 0x0369a1, pants: RED, trim: GOLD, h: 2.15, w: 1.75, head: [...jester(RED, 0x0369a1), ...mask(WHITE, BLACK, RED)], torso: [[egg(0.55, 0.45, 0.45), 0x0369a1, 0, 0.85, 0.08], ...[0.7, 0.9, 1.1].map((y) => [ball(0.07), GOLD, 0, y, 0.55] as Piece)], weapon: weapons.maul(RED) }),
  megalodon: () => shark(0x2f6b85, 0xd6eaf0, 1, pair(() => ball(0.06), 0xff3b4e, 0.29, 0.14, 0.28)),
  charybdis: () => shark(0x164e63, 0x7dd3c8, 2.3, [[ball(0.2, 1), 0xfde047, 0, 0.2, 0.4], [egg(0.04, 0.14, 0.05), BLACK, 0, 0.2, 0.59], [ring(0.22, 0.045), 0x0b2530, 0, 0.2, 0.42], ...pair(() => cone(0.1, 0.6, 4), BONE, 0.28, 0.3, -0.1, -0.9, 0, -0.6)],
    [orbit(0x67e8f9, 1.05, 1.0, 6, 0.1)]),
  // --- Cap. 8: Blumund, niños y Ramiris ---
  "guild-brawler": () => man({ skin: SKIN, cloth: 0xb45309, h: 1.85, w: 1.35, muscle: true, head: [...hair(0x451a03), ...beard(0x451a03)], torso: [[box(0.6, 0.14, 0.62), 0x292524, 0, 0.8, 0]], weapon: weapons.club(), off: [[egg(0.15, 0.15, 0.16, 0), 0x57534e, 0, -0.56, 0]] }),
  "guild-ranger": () => archer(0x15803d, 0x14532d, { torso: [...quiver(), ...cape(0x365314, 0.95)] }),
  kabal: () => knight(0x0f766e, BONE, { w: 1.25, head: [...hair(0x3f2a14), [box(0.6, 0.09, 0.12), RED, 0, 0.17, 0.2]], off: shield(0x7c3f1d, BONE) }),
  "child-kenya": () => child(0xf59e0b, { head: [...hair(0x451a03), [cone(0.1, 0.22, 4), 0x451a03, 0, 0.38, 0.05, 0.4]], weapon: weapons.sword(0xffa03a, 0.7) }),
  "child-alice": () => child(0xec4899, { robe: true, trim: WHITE, head: [...twintails(0xfde047)], off: [[egg(0.16, 0.18, 0.13), 0xa16207, 0, -0.6, 0.08], [ball(0.11), 0xa16207, 0, -0.38, 0.1], ...pair(() => ball(0.05), 0xa16207, 0.08, -0.29, 0.1)] }),
  "ramiris-warden": () => wisp(0x8b5cf6, 0xede9fe, 1.15, [...feathers(0xc4b5fd, 0x99f6e4, 0.8, 1.05), halo(0x99f6e4, 1.9)]),
  // --- Cap. 9: Falmuth ---
  "falmuth-soldier": () => soldier(0x94a3b8, 0x7f1d1d),
  "falmuth-archer": () => archer(0xa16207, 0x7f1d1d),
  "falmuth-mage": () => mage(0x7c3aed, GOLD, 0xc084fc),
  "falmuth-knight": () => knight(0xcbd5e1, 0x991b1b),
  "falmuth-commander": () => knight(0xeab308, 0x7f1d1d, { h: 2.6, w: 1.4, head: [...greathelm(0xeab308, BLACK), ...crown(STEEL)], torso: [...plate(0xeab308, 1.4), ...cape(0x7f1d1d, 1.4)], weapon: weapons.sword(0xf1f5f9, 1.3) }),
  "hinata-ambush": () => hinata(true),
  // --- Cap. 10: Eurazania y Walpurgis ---
  "dragon-faithful": () => soldier(0x7f1d1d, 0xf59e0b, { head: [...helm(0x7f1d1d, 0xf59e0b), ...horns(BONE, 0.28, 0.26, 0.9)], weapon: weapons.spear(0xf59e0b, RED) }),
  "dragon-acolyte": () => mage(0x9f1239, 0xfb7185, 0xff8c42, { head: [...hood(0x9f1239), ...horns(BONE, 0.24, 0.2, 0.7)] }),
  yamza: () => knight(0x991b1b, GOLD, { h: 2.3, head: [...ponytail(0x1c1917), ...horns(GOLD, 0.34, 0.2, 0.6)], weapon: weapons.sword(0xff8c6b, 1.35, DARK), off: [] }),
  adalmann: () => man({ skin: BONE, cloth: 0x374151, trim: GOLD, robe: true, h: 2.5, eye: 0x57f2e0, head: [...pair(() => ball(0.08), BLACK, 0.11, 0.02, 0.25), ...pair(() => ball(0.035), 0x57f2e0, 0.11, 0.02, 0.32), ...hood(0x4b5563), ...crown(GOLD)], torso: [...cape(0x1f2937, 1.2), ...tabard(0x6b7280, 0x57f2e0)], weapon: weapons.staff(0x57f2e0, BONE), glow: [orbit(0x57f2e0, 0.9, 1.0, 4)] }),
  "clayman-puppet": () => man({ skin: 0xb98a5e, cloth: 0x8b5e3c, pants: 0x6b4423, h: 1.8, w: 0.9, head: [...mask(BONE, BLACK, 0x7f1d1d), [cyl(0.008, 0.008, 0.8, 3), WHITE, 0, 0.68, 0]], torso: [...pair(() => ball(0.14), WOOD, 0.4, 1.13, 0), ...pair(() => cyl(0.008, 0.008, 0.8, 3), WHITE, 0.4, 1.65, 0)], weapon: weapons.dagger(), off: weapons.dagger() }),
  "clayman-sorcerer": () => mage(0x7e22ce, 0x0d9488, 0xe879f9, { head: [...jester(0x581c87, 0x3b0764), ...mask(WHITE, 0x7e22ce, 0x7e22ce)], off: [-0.07, 0, 0.07].map((x) => [cyl(0.006, 0.006, 0.55, 3), 0xe9d5ff, x, -0.8, 0.14, -0.3, 0, x * 2] as Piece) }),
  clayman,
  "milim-walpurgis": () => milimGirl(true),
  "roy-substitute": () => vampire(0x7f1d1d, 0xcbd5e1, { h: 2.45, w: 1.15, torso: plate(0x27272a, 1.15) }),
  "roy-valentine": () => vampire(0x7f1d1d, 0xe2e8f0, { h: 2.55, w: 1.2, torso: plate(0x1f2937, 1.2), head: crown(STEEL), weapon: weapons.sword(0xff4d6d, 1.25, DARK) }),
  // --- Cap. 11: Iglesia y Luminus ---
  "church-paladin": () => knight(0xe2e8f0, GOLD, { torso: [...plate(0xe2e8f0, 1.2), ...tabard(WHITE, GOLD)] }),
  "church-exorcist": () => mage(0xfef3c7, GOLD, 0xfff1a8, { head: [...hair(0x78350f), [cyl(0.18, 0.28, 0.3, 6), WHITE, 0, 0.42, -0.02], [box(0.05, 0.16, 0.03), GOLD, 0, 0.42, 0.23]], torso: tabard(WHITE, GOLD) }),
  "church-inquisitor": () => knight(0xfde047, DARK, { head: [...greathelm(0xfde047, 0xff5533), ...hood(DARK)], torso: [...plate(0xfde047, 1.2), ...cape(DARK, 1.2)], weapon: halberd(0xfef08a), off: [] }),
  hinata: () => hinata(true),
  "edward-sage": () => mage(0x6d28d9, GOLD, 0xc4b5fd, { h: 2.05, head: [...long(0xe2e8f0), ...beard(0xe2e8f0), [cyl(0.42, 0.42, 0.05, 8), 0x4c1d95, 0, 0.27, 0], [cone(0.25, 0.55, 8), 0x4c1d95, 0, 0.55, -0.03, -0.15]], glow: [orbit(0xc4b5fd, 0.8, 1.0)] }),
  "night-shade": () => man({ skin: 0x2a0a45, cloth: 0x3b0764, pants: 0x1a0530, boots: 0x1a0530, trim: 0x3b0764, h: 1.9, w: 0.85, eye: 0x2a0a45, head: [...hood(0x1a0530)], torso: [...cape(0x1a0530, 0.9)], weapon: claws(0xc084fc), off: claws(0xc084fc), glow: [part("body", pair(() => box(0.09, 0.05, 0.03), 0xff3b4e, 0.09, 1.55, 0.33, 0, 0, 0.3)), orbit(0x7e22ce, 0.7, 0.5)] }),
  "luminus-guard": () => knight(0x9f1239, 0x1c1917, { h: 2.2, w: 1.35, weapon: halberd(0xe2e8f0), off: [] }),
  luminus: () => vampire(0x3b0a1e, 0xfde68a, { h: 2.25, w: 0.9, robe: true, cloth: BLACK, trim: 0xbe185d, eye: 0xec4899, head: [...pair(() => ball(0.1), 0xfde68a, 0.3, 0.1, -0.05), ...crown(0xbe185d)], weapon: weapons.staff(0xff5d8f, STEEL), glow: [orbit(0xbe185d, 1, 1.1, 5), halo(0xff8fb1, 2.45)] }),
  // --- Cap. 12: festival y torneo ---
  "carrillon-guard": () => beast(0xb45309, 0xfde68a, { torso: plate(0x57534e, 1.15), head: hair(0x78350f) }),
  "carrillon-talon": () => man({ skin: 0xc9916a, cloth: 0x1e3a8a, pants: BLACK, boots: GOLD, h: 1.8, w: 0.9, eye: GOLD, head: [...long(0x0f172a), [cone(0.09, 0.28, 4), GOLD, 0, -0.07, 0.36, P / 2 + 0.25]], extra: [...feathers(0x1e1b4b, 0x1e3a8a, 1.2), tail(0x1e1b4b, 0x1e3a8a)], weapon: weapons.spear(STEEL, 0x1e3a8a) }),
  carrillon: () => beast(0xd9a066, 0xfde68a, { h: 3, w: 1.6, cloth: 0x7f1d1d, head: mane(0xeab308, 0.42), torso: [...pauldrons(GOLD, 1.6), ...cape(0x991b1b, 1.5)] }),
  "gobta-champion": () => man({ skin: 0xa6d64a, h: 1.9, w: 0.95, headSize: 1.1, ears: "point", cloth: 0x2563eb, head: [[box(0.56, 0.1, 0.58), 0xf59e42, 0, 0.2, 0], ...hair(0x3f6212)], torso: [...scarf(0xef4444), ...pauldrons(0x94a3b8, 1)], weapon: weapons.sword(0x9fd8ff), off: weapons.dagger(0x9fd8ff) }),
  masayuki: () => man({ skin: SKIN, cloth: 0x1d4ed8, pants: WHITE, trim: GOLD, h: 2.15, head: [...hair(0xfacc15), [cone(0.12, 0.3, 4), 0xfacc15, 0.1, 0.36, 0.12, 0.5, 0, -0.4]], torso: [...plate(0x38bdf8, 1), ...cape(RED, 1)], weapon: weapons.sword(0xfef9c3, 1.3), off: shield(0x1d4ed8, GOLD), glow: [orbit(0xfff1a8, 0.9, 1.2, 4, 0.07)] }),
  // --- Cap. 13: laberinto ---
  "dryad-guardian": () => mage(0x15803d, 0x86efac, 0x86efac, { skin: 0xcdebb0, ears: "long", head: [...long(0x166534), ...[0, 1, 2, 3, 4].map((i) => [egg(0.08, 0.17, 0.05), i % 2 ? 0x4ade80 : 0x22c55e, Math.sin(i * 1.26) * 0.27, 0.34, Math.cos(i * 1.26) * 0.2, 0, 0, -Math.sin(i * 1.26) * 0.6] as Piece)], weapon: weapons.staff(0x86efac, 0x78502e) }),
  "labyrinth-weaver": () => spider({ body: 0x14532d, mark: 0xa3e635, eye: 0xffb000, scale: 1.2, spikes: 4 }),
  "labyrinth-golem": () => man({ skin: 0x8a817c, cloth: 0x78716c, pants: 0x57534e, boots: 0x44403c, trim: 0x57534e, h: 2.4, w: 1.75, headSize: 0.8, eye: 0xffa033, head: [[box(0.56, 0.2, 0.5), 0x57534e, 0, 0.24, 0]], torso: [[egg(0.56, 0.36, 0.4, 0), 0x8a817c, 0, 1.06, 0], ...pair(() => egg(0.3, 0.26, 0.3, 0), 0x6b645f, 0.74, 1.24, 0), [egg(0.14, 0.08, 0.1, 0), 0x4d7c0f, 0.3, 1.36, 0.14]], weapon: [[egg(0.28, 0.26, 0.3, 0), 0x78716c, 0, -0.6, 0]], off: [[egg(0.28, 0.26, 0.3, 0), 0x78716c, 0, -0.6, 0]], glow: [gem(0xffa033, 1.08, 0.41)] }),
  "labyrinth-knight": () => knight(0x44403c, 0x7f1d1d, { skin: BONE, w: 0.9, h: 1.95, head: [...pair(() => ball(0.075), BLACK, 0.1, 0.02, 0.26), ...pair(() => ball(0.03), 0xff4d4d, 0.1, 0.02, 0.33), ...helm(0x44403c, 0x7f1d1d)], torso: [...[0.86, 1.0, 1.14].map((y) => [box(0.5, 0.05, 0.06), BONE, 0, y, 0.3] as Piece), ...pauldrons(0x292524, 0.9)], off: shield(0x292524, 0x7f1d1d) }),
  apito: () => insect(0xca8a04, BLACK, 0x7f1d1d, { h: 2.2, w: 0.85, muscle: false, head: [...long(0x292524), ...pair(() => cyl(0.012, 0.012, 0.45, 4), BLACK, 0.14, 0.45, 0.08, 0.3, 0, -0.5)], weapon: [[cone(0.07, 0.85, 5), BONE, 0, -0.55, 0.42, P / 2]], extra: [part("tail", [0, 1, 2, 3].map((i) => [egg(0.25 - i * 0.035, 0.22 - i * 0.03, 0.15), i % 2 ? BLACK : 0xfacc15, 0, -i * 0.11, -0.14 - i * 0.19] as Piece).concat([[cone(0.05, 0.3, 4), BONE, 0, -0.43, -0.9, -P / 2 - 0.5]]), [0, 0.8, -0.2]), ...wings(0xdbeafe, 0x57534e, 1.15, 1.05)] }),
  zegion: () => insect(0x14382b, 0x0b1f18, 0x57f2e0, { h: 2.8, w: 1.35, head: [[cone(0.09, 0.85, 5), 0x0b1f18, 0, 0.55, 0.2, 0.5], [cone(0.05, 0.35, 4), 0x0b1f18, 0, 0.72, 0.28, -0.4]], torso: cape(0x052e16, 1.3), weapon: [[sheet([[0, 0], [0.1, -0.1], [0.14, 0.75]]), 0x57f2e0, 0, -0.4, 0.1, 1.2]], glow: [gem(0x57f2e0, 1.0, 0.34), orbit(0x57f2e0, 1.1, 0.8, 4, 0.07)] }),
  "veldora-guardian": () => trueDragon(0x1e3a8a, 0x60a5fa, 0x9ef7ff, 1.6, [], [orbit(0x9ef7ff, 1.2, 1.3, 4)]),
  // --- Cap. 14: Consejo, Ruminas y Leon ---
  "council-guard": () => soldier(0x94a3b8, 0x1e3a8a, { h: 2, w: 1.15, weapon: halberd(), head: [...helm(0x94a3b8, WHITE), [cone(0.08, 0.34, 4), WHITE, 0, 0.56, -0.05]] }),
  "ruminas-vampire": () => vampire(0x7f1d1d, 0x292524, { extra: wings(0x4c0519, 0xe11d48, 1.1, 0.85), weapon: claws(0xff4d6d), off: claws(0xff4d6d) }),
  "ruminas-templar": () => knight(0x1f2937, 0xb91c1c, { head: greathelm(0x1f2937, 0xff1744, 0xb91c1c), torso: [...plate(0x1f2937, 1.2), ...cape(0xb91c1c, 1.2)], weapon: weapons.sword(0xcbd5e1, 1.3, DARK), off: [] }),
  "leon-knight": () => knight(0xfacc15, WHITE, { torso: [...plate(0xfacc15, 1.2), ...cape(WHITE, 1.1)] }),
  "leon-gunner": () => demon(0xb9a7c9, BLACK, { cloth: 0x292524, h: 1.85, w: 0.9, head: hair(0xe2e8f0), torso: coat(0x1c1917, 0.9), weapon: gun(BLACK, 0xc084fc), off: gun(BLACK, 0xc084fc) }),
  leon: () => man({ skin: SKIN, cloth: 0xeab308, pants: WHITE, boots: 0xa16207, trim: WHITE, eye: 0xd97706, h: 2.55, w: 1.1, head: [...long(0xfde047), ...crown()], torso: [...plate(0xfacc15, 1.1), ...cape(WHITE, 1.15)], weapon: weapons.sword(0xfffbe0, 1.5), glow: [halo(0xfff1a8, 2.3), orbit(0xfde68a, 1, 0.8, 4)] }),
  // --- Cap. 15: el Imperio ---
  "ludora-trooper": () => soldier(0x64748b, DARK, { head: [...helm(0x475569, DARK), [box(0.44, 0.09, 0.06), 0x38bdf8, 0, 0.04, 0.3]], torso: plate(0x475569, 1), weapon: gun(), off: [] }),
  "ludora-juggernaut": () => mecha(0x475569, 0x38bdf8, 2.8),
  "imperial-gatekeeper": () => mecha(0x334155, 0xf97316, 3, { off: [[box(0.75, 1.05, 0.12), 0x334155, 0.08, -0.4, 0.3], [box(0.16, 0.85, 0.04), GOLD, 0.08, -0.4, 0.38], [box(0.55, 0.14, 0.04), GOLD, 0.08, -0.2, 0.38]], weapon: halberd(0xf97316) }),
  velgrynd: () => trueDragon(0xb91c1c, 0xfca311, 0xffd23f, 1.7, [], [orbit(0xff7b1c, 1.2, 1.3, 5, 0.12)]),
  "ludora-marshal": () => man({ skin: 0xd9a98c, cloth: 0x1f2937, pants: BLACK, trim: GOLD, h: 2.55, w: 1.2, head: [...hair(0xcbd5e1), [cyl(0.34, 0.3, 0.18, 8), 0x1f2937, 0, 0.32, 0], [box(0.4, 0.05, 0.2), BLACK, 0, 0.23, 0.27], [ball(0.06), GOLD, 0, 0.34, 0.32]], torso: [...coat(0x1f2937, 1.2), ...pauldrons(GOLD, 1.2), ...cape(0x7f1d1d, 1.2), ...[-0.14, -0.04, 0.06].map((x) => [ball(0.035), GOLD, x, 1.08, 0.37] as Piece)], weapon: weapons.sword(0x7ef9ff, 1.3, DARK), off: gun() }),
  // --- Cap. 16: Guy, Velzard y serafines ---
  "crimson-servant": () => demon(0x9f1239, BLACK, { cloth: 0x450a0a, wing: 0x1c1917, torso: plate(0xb91c1c, 1), weapon: weapons.sword(0xff7b1c, 1.1, DARK), off: [] }),
  "crimson-archdemon": () => demon(0x8b8794, 0x2e1065, { h: 2.9, w: 1.45, muscle: true, cloth: 0x2e1065, wing: 0x3b0764, span: 1.25, head: horns(0x1c1917, 0.6, 0.28, 1.1), glow: [orbit(0x7e22ce, 1.1, 0.8, 4)] }),
  "guy-crimson": () => demon(SKIN, 0x1c1917, { h: 2.85, w: 1.15, ears: "none", eye: 0xff1744, cloth: 0x7f1d1d, head: long(0xdc2626), torso: [...plate(0xb91c1c, 1.15), ...cape(0x450a0a, 1.3)], weapon: weapons.sword(0xff3b4e, 1.5, DARK), off: [], wing: 0x7f1d1d, span: 1.3, glow: [halo(0xff3b4e, 2.35), orbit(0xff3b4e, 1.1, 0.7, 5)] }),
  "frost-drake": () => wyvern(0x7dd3fc, 0xf0f9ff, 0x38bdf8, 1.15, [[cone(0.06, 0.3, 4), WHITE, 0, 0.24, 0.1, -0.3]]),
  "ice-spirit": () => design("float", [
    part("body", [[cone(0.45, 1.1, 7), 0x7dd3fc, 0, 0.75, 0], [egg(0.2, 0.3, 0.16), 0xe0f2fe, 0, 1.4, 0]]),
    part("head", [[ball(0.22, 1), 0xf0f9ff], ...pair(() => box(0.07, 0.035, 0.03), 0x0369a1, 0.08, 0.02, 0.21), ...[-2, -1, 0, 1, 2].map((i) => [cone(0.08, 0.6, 4), i % 2 ? 0xbae6fd : 0x38bdf8, i * 0.11, 0.2 - Math.abs(i) * 0.1, -0.2, -0.9, 0, -i * 0.3] as Piece)], [0, 1.84, 0]),
    ...[-1, 1].map((s) => part("arm", [[cyl(0.06, 0.045, 0.55, 5), 0xe0f2fe, 0, -0.27, 0], [cone(0.08, 0.3, 4), 0xbae6fd, 0, -0.66, 0, P]], [s * 0.3, 1.55, 0], s < 0 ? 1 : 0)),
    orbit(0xe0f2fe, 0.7, 1.0, 6, 0.08),
  ]),
  velzard: () => trueDragon(0xbae6fd, 0xf8fafc, 0x38bdf8, 1.75, [[cone(0.07, 0.45, 4), WHITE, 0, 0.35, 0.05, -0.3]], [orbit(0xe0f2fe, 1.25, 1.2, 6, 0.1)]),
  "seraph-soldier": () => seraph({ head: helm(0xfde68a, WHITE), weapon: weapons.spear(GOLD), off: shield(WHITE, GOLD) }),
  "seraph-captain": () => seraph({ h: 2.35, w: 1.2, span: 1.3, head: [...greathelm(0xfde68a, 0x38bdf8, WHITE)], torso: [...plate(0xfde68a, 1.2), ...cape(WHITE, 1.2)], weapon: weapons.sword(0xfffbe0, 1.35), off: shield(GOLD, WHITE) }),
  "seraph-archer": () => seraph({ w: 0.9, torso: [...tabard(WHITE, GOLD), ...quiver()], weapon: weapons.bow(GOLD) }),
  // --- Cap. 17: dragonoides, Milim y el final ---
  "dragonoid-soldier": () => man({ skin: 0xe0a47c, cloth: 0xdc2626, trim: GOLD, eye: 0xfacc15, h: 1.95, w: 1.1, head: [...hair(0x7f1d1d), ...horns(BONE, 0.34, 0.2, 0.7)], torso: plate(0xb91c1c, 1.1), weapon: weapons.spear(GOLD), extra: [...wings(0x991b1b, BONE, 1.1, 0.95), tail(0xb91c1c, GOLD)] }),
  "milim-wyvern": () => wyvern(0x9a3412, 0xfdba74, 0x7c2d12, 1.4, pair(() => cone(0.05, 0.3, 4), 0x1c1917, 0.2, 0.05, -0.05, 0, 0, -1.4)),
  milim: () => milimGirl(false),
  "chaos-spawn": () => wyvern(0x4c1d95, 0xa78bfa, 0x2e1065, 1.25, [...pair(() => ball(0.05), 0xff3b4e, 0.08, 0.18, 0.22), [ball(0.07), 0xff3b4e, 0, 0.14, 0.34]], [orbit(0xa855f7, 0.95, 1.0, 4)]),
  ivarage: () => trueDragon(0x2e1065, 0x581c87, 0xe11d48, 1.95,
    [...pair(() => ball(0.05), 0xff1744, 0.12, 0.2, 0.28), [ball(0.09), 0xff1744, 0, 0.22, 0.2]],
    [part("body", [...[-1, 1].flatMap((s) => [[cyl(0.1, 0.18, 1.0), 0x2e1065, s * 0.55, 1.6, 0.35, 0.5, 0, -s * 0.6] as Piece, [egg(0.2, 0.17, 0.3), 0x2e1065, s * 0.85, 2.0, 0.72] as Piece, [cone(0.06, 0.4, 4), 0xe11d48, s * 0.85, 2.25, 0.55, -0.7] as Piece, ...pair(() => ball(0.04), 0xff1744, 0.09, 2.05, 0.98).map(([g, c, x = 0, y, z]) => [g, c, x + s * 0.85, y, z] as Piece)])]), orbit(0xc026d3, 1.4, 1.2, 6, 0.13)]),
};
