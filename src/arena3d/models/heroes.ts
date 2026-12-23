// Héroe: una familia por raza base; cada evolución añade tamaño y galas. Diseños propios.
import { evolutions } from "../../data/evolutions";
import { spider, slime, wisp, wolf } from "./creatures";
import { animalEars, beard, cape, crown, hair, helm, horns, humanoid, pauldrons, ponytail, quiver, scarf, shield, skeleton, tusks, weapons, type Humanoid } from "./humanoids";
import { ball, box, cone, cyl, dome, egg, pair, part, ring, sheet, type Design, type Part, type Piece } from "./kit";

const P = Math.PI, TEAL = 0x4fe3d6, DARK = 0x1e1b3a, GOLD = 0xfbbf24, BONE = 0xf1e6cc, SKIN = 0xf2cba8;

export const wings = (c: number, bone: number, y = 1.08, s0 = 1): Part[] => [-1, 1].map((s) => part("wing", [
  [sheet([[0, 0], [s * 0.4 * s0, 0.55 * s0], [s * 1.15 * s0, 0.5 * s0], [s * 0.9 * s0, 0.08], [s * 0.68 * s0, 0.14], [s * 0.5 * s0, -0.24 * s0], [s * 0.26 * s0, -0.08]]), c],
  [cyl(0.04, 0.03, 0.68 * s0, 4), bone, s * 0.2 * s0, 0.27 * s0, 0, 0, 0, -s * 0.63], [cyl(0.03, 0.015, 0.76 * s0, 4), bone, s * 0.77 * s0, 0.53 * s0, 0, 0, 0, s * 1.64],
], [s * 0.14, y, -0.32]));
export const tail = (c: number, tip: number, y = 0.66): Part => part("tail", [[cone(0.13, 0.75, 6), c, 0, -0.14, -0.33, -P / 2 - 0.4], [cone(0.08, 0.3, 4), tip, 0, -0.32, -0.74, -P / 2 - 0.4]], [0, y, -0.2]);
export const halo = (c: number, y: number): Part => part("spin", [[ring(0.3, 0.028), c, 0, 0, 0, P / 2], ...[0, 1, 2, 3].map((i) => [ball(0.06), c, Math.cos((i * P) / 2) * 0.66, -0.35, Math.sin((i * P) / 2) * 0.66] as Piece)], [0, y, 0], 0, true);

/** Galas por nivel de evolución sobre un humanoide. */
const evolve = (o: Humanoid, tier: number): Design => {
  const w = o.w ?? 1;
  return humanoid({
    ...o,
    h: (o.h ?? 1.75) * (1 + tier * 0.09),
    trim: tier ? GOLD : o.trim,
    head: [...(o.head ?? []), ...(tier >= 3 ? crown() : [])],
    torso: [...(o.torso ?? []), ...(tier >= 1 ? pauldrons(GOLD, w) : []), ...(tier >= 2 ? cape(0x3730a3, w) : [])],
    glow: [...(o.glow ?? []), ...(tier >= 3 ? [halo(0xfff1a8, 2.2)] : [])],
  });
};

/** Forma humana del slime (la de la demo): capucha-gota turquesa, túnica índigo y fajín naranja. */
const slimeHuman = (tier: number): Design => {
  const coat = tier >= 2 ? 0x1f1b4d : 0x343a8f, trim = tier >= 3 ? GOLD : 0xf59e42;
  const drop: Part = part("alt", [[egg(0.6, 0.42, 0.72), TEAL, 0, 0.4, 0], ...pair(() => box(0.09, 0.15, 0.04), DARK, 0.18, 0.5, 0.66)]);
  return humanoid({
    skin: 0xf7d9c4, cloth: coat, pants: DARK, boots: 0x3b2f5c, trim, ears: "none", headSize: 1.12, eye: tier >= 3 ? 0xd97706 : DARK, h: 1.76 + tier * 0.09,
    head: [
      [dome(0.37, 0.52, 10), TEAL, 0, 0.07, -0.05, -0.35], [ball(0.3, 1), TEAL, 0, -0.06, -0.17], [cone(0.12, 0.42, 6), TEAL, 0, 0.45, -0.15, -0.55], [ball(0.07), 0xc9fff8, 0, 0.62, -0.27],
      ...(tier >= 3 ? crown() : []),
    ],
    torso: [[cyl(0.3, 0.42, 0.4, 8), coat, 0, 0.46, 0], [box(0.12, 0.45, 0.05), trim, 0.1, 0.45, -0.4, 0.25], [cyl(0.29, 0.2, 0.14), 0xe8f7ff, 0, 1.18, 0],
      ...(tier >= 2 ? cape(0x111033, 1) : []), ...(tier >= 3 ? pauldrons(GOLD, 1) : [])],
    weapon: weapons.sword(0x9fd8ff, 0.8, DARK),
    extra: [drop, ...(tier >= 2 ? wings(0x241b4f, TEAL, 1.1, 1.1) : [])],
    glow: tier >= 3 ? [halo(0xfff1a8, 2.2)] : [],
  });
};

/** Dragón pequeño cuadrúpedo (lesser-dragon y Dragón Verdadero). */
const dragon = (tier: number): Design => {
  const hide = tier ? 0xb91c1c : 0x2f9e6b, belly = tier ? 0xfca311 : 0xd9ed92;
  const base = wolf({ fur: hide, light: belly, eye: 0xfff04d, scale: 1.05 + tier * 0.6, headExtra: [...pair(() => cone(0.07, 0.45, 5), BONE, 0.14, 0.32, -0.14, -0.9, 0, -0.2)], extra: [0.3, 0, -0.3, -0.6].map((z) => [cone(0.09, 0.28, 4), belly, 0, 1.2, z, -0.3] as Piece) });
  return { ...base, parts: [...base.parts, ...wings(shade2(hide), BONE, 1.15, 1 + tier * 0.25)] };
};
const shade2 = (c: number) => ((c >> 1) & 0x7f7f7f) + 0x303030;

const nagaTail = (c: number, belly: number): Part[] => Array.from({ length: 4 }, (_, j) => {
  const at = (i: number): [number, number, number] => [Math.sin(i * 0.8) * 0.22, i ? (0.3 - i * 0.03) * 0.8 : 0.5, i ? 0.1 - i * 0.27 : 0];
  const base = at(j * 2);
  return part("seg", [0, 1].flatMap((n) => {
    const i = j * 2 + n, r = 0.3 - i * 0.03, [x, y, z] = at(i).map((v, k) => v - base[k]);
    return [[egg(r, r * 0.8, 0.24), i % 2 ? c : shade2(c), x, y, z] as Piece, [egg(r * 0.7, r * 0.3, 0.2), belly, x, y - r * 0.55, z] as Piece];
  }), base, j * 1.6);
});

const families: Record<string, (tier: number) => Design> = {
  slime: (tier) => (tier ? slimeHuman(tier) : slime(TEAL, [[cone(0.11, 0.3, 6), TEAL, 0, 0.88, -0.02, -0.35], [cyl(0.57, 0.6, 0.08, 14), 0xf59e42, 0, 0.21, 0], [box(0.14, 0.24, 0.05), 0xf59e42, 0.45, 0.12, 0.42, 0, 0.8, 0.35]])),
  human: (tier) => evolve({ skin: SKIN, cloth: 0x2563eb, ears: "none", eye: DARK, head: hair(0x6b3f1d), weapon: weapons.sword(tier ? 0xfef08a : undefined), off: shield(0x1d4ed8, tier ? GOLD : undefined), torso: scarf(TEAL) }, tier),
  goblin: (tier) => evolve({ skin: tier ? 0x6aa84f : 0x9ccc3c, h: 1.45 + tier * 0.2, headSize: 1.18 - tier * 0.08, w: 0.95 + tier * 0.12, cloth: 0x8a5a2b, head: tier ? ponytail(0x1f2a1a) : hair(0x2f2418), torso: scarf(TEAL), weapon: tier ? weapons.sword() : weapons.club(), off: tier ? shield(0x7c3f1d) : [] }, tier),
  skeleton: (tier) => skeleton(tier ? 0x4c1d95 : 0x0d9488, tier ? [...pauldrons(0x1f2937, 1), ...cape(0x4c1d95, 1), [box(0.6, 0.42, 0.14), 0x374151, 0, 1.02, 0.14]] : scarf(TEAL), 1 + tier * 0.22),
  wolf: (tier) => wolf({
    fur: [0x8a6b52, 0x3b3f6b, 0xf1f5ff][tier] ?? 0x8a6b52, light: [0xe7d3bd, 0xa5b4fc, 0x93c5fd][tier] ?? 0xe7d3bd, eye: tier === 2 ? GOLD : 0x57f2e0, scale: 1 + tier * 0.3, collar: TEAL,
    headExtra: tier ? [[cone(0.07, 0.42, 5), tier === 2 ? GOLD : 0xc4b5fd, 0, 0.4, 0.26, 0.45]] : [],
    extra: tier === 2 ? [...pair(() => sheet([[0, 0], [0.25, 0.5], [0.12, 0.45], [0.02, 0.62]]), GOLD, 0.3, 0.95, 0.2), [ball(0.09), GOLD, 0, 1.2, 0.3]] : [],
  }),
  lizardman: (tier) => evolve({
    skin: tier ? 0x2fbf9f : 0x4c9a5a, cloth: 0x6b4423, ears: "none", eye: 0xffd60a, h: 1.9, w: 1.15,
    head: [[box(0.3, 0.17, 0.34), tier ? 0x2fbf9f : 0x4c9a5a, 0, -0.07, 0.32], [box(0.26, 0.05, 0.3), 0xd9ed92, 0, -0.17, 0.3], ...[0, 1, 2].map((i) => [cone(0.08, 0.26, 4), 0xef4444, 0, 0.32 - i * 0.07, 0.02 - i * 0.14, -0.4 - i * 0.3] as Piece), ...(tier ? horns(BONE, 0.3, 0.18, 0.6) : [])],
    torso: scarf(TEAL), weapon: weapons.spear(), off: shield(0x14532d),
    extra: [tail(tier ? 0x2fbf9f : 0x4c9a5a, 0xef4444), ...(tier ? wings(0x0f766e, BONE) : [])],
  }, tier),
  orc: (tier) => evolve({ skin: tier >= 3 ? 0x7f6a93 : 0xc4876b, h: 2.15, w: 1.45 + tier * 0.1, cloth: tier >= 2 ? 0x581c87 : 0x52525b, eye: tier >= 3 ? 0xff3b4e : DARK, head: [[egg(0.16, 0.12, 0.1), 0xd9a3ae, 0, -0.05, 0.29], ...tusks(), ...(tier >= 2 ? horns(BONE, 0.34, 0.2, 0.7) : [])], torso: scarf(TEAL), weapon: tier >= 2 ? weapons.maul(0x6b21a8) : weapons.axe(), off: tier >= 1 ? shield(0x3f3f46) : [], glow: tier >= 3 ? [part("spin", [0, 1, 2, 3, 4].map((i) => [ball(0.11), 0x9d4edd, Math.cos(i * 1.257) * 1, i * 0.18, Math.sin(i * 1.257) * 1] as Piece), [0, 0.6, 0], 0, true)] : [] }, tier),
  ogre: (tier) => evolve({ skin: tier ? 0xf0b496 : 0xd97a5b, h: 2.3 - tier * 0.15, w: 1.4 - tier * 0.12, muscle: !tier, cloth: tier ? 0x111827 : 0x4a2c2a, eye: 0xb91c1c, head: [...(tier >= 2 ? [...horns(0x7f1d1d, 0.55), ...ponytail(0xf8fafc)] : [...horns(BONE), ...hair(0x2b1a16)])], torso: scarf(TEAL), weapon: tier ? weapons.sword(tier >= 2 ? 0xff8c6b : undefined, 1.15) : weapons.club() }, tier),
  dwarf: (tier) => evolve({ skin: 0xe8ad86, h: 1.4, w: 1.4, headSize: 1.15, ears: "none", eye: DARK, cloth: 0x166534, head: [...beard(0xb45309), ...(tier ? crown() : helm(0x9ca3af, 0xb45309))], torso: scarf(TEAL), weapon: weapons.maul(tier ? GOLD : undefined), off: tier ? shield(0x991b1b, GOLD) : [] }, tier),
  elf: (tier) => evolve({ skin: 0xf6d7b8, h: 1.95, w: 0.85, ears: "long", eye: 0x15803d, cloth: tier ? 0xf0fdf4 : 0x15803d, robe: tier > 0, head: ponytail(0xf5e6a3), torso: [...scarf(TEAL), ...quiver()], weapon: tier ? weapons.staff(0x86efac, 0xd9c7a7) : weapons.bow(), glow: tier ? [halo(0x86efac, 2.35)] : [] }, tier),
  beastfolk: (tier) => evolve({ skin: 0xd9a066, muscle: true, cloth: 0x7c2d12, ears: "none", eye: 0xfacc15, w: 1.2 + tier * 0.15, h: 1.9, head: [...animalEars(0x92400e), ...hair(0x92400e), [egg(0.14, 0.1, 0.09), 0xf5deb3, 0, -0.08, 0.28]], torso: [...scarf(TEAL), ...(tier ? Array.from({ length: 7 }, (_, i) => [cone(0.12, 0.34, 4), 0x92400e, Math.sin(-1.5 + i * 0.5) * 0.36, 1.32 + Math.cos(-1.5 + i * 0.5) * 0.24, -0.16, -0.5, 0, 1.5 - i * 0.5] as Piece) : [])], weapon: claws(BONE), off: claws(BONE), extra: [tail(0x92400e, 0xf5deb3)] }, tier),
  harpy: (tier) => evolve({ skin: SKIN, cloth: 0x0f766e, pants: 0xf59e0b, boots: 0xd97706, eye: 0x0f766e, w: 0.85, head: [...hair(0x22d3ee), ...[-1, 0, 1].map((i) => [cone(0.07, 0.36, 4), 0x67e8f9, i * 0.12, 0.4, -0.1, -0.5, 0, -i * 0.4] as Piece)], torso: scarf(TEAL), extra: [...wings(0x38bdf8, 0x0e7490, 1.12, 1.15 + tier * 0.3), tail(0x0e7490, 0x67e8f9)] }, tier),
  vampire: (tier) => evolve({ skin: 0xe9e4f0, cloth: 0x3b0a1e, eye: 0xff1744, head: [...hair(tier ? 0xf8fafc : 0x1c1917), ...pair(() => cone(0.025, 0.09, 4), 0xffffff, 0.05, -0.17, 0.27, P)], torso: [...scarf(TEAL), ...cape(0x7f1d1d, 1.05), ...pair(() => cone(0.12, 0.42, 4), 0x7f1d1d, 0.26, 1.36, -0.14, -0.2, 0, -0.5)], weapon: weapons.sword(0xff4d6d, 0.85, DARK), extra: tier ? wings(0x4c0519, 0xe11d48) : [] }, tier),
  "lesser-demon": (tier) => evolve({
    skin: tier >= 2 ? 0x4c3a78 : 0x8b5cf6, cloth: DARK, eye: 0xfde047, h: 1.8, head: [...horns(tier >= 2 ? 0xef4444 : DARK, 0.4 + tier * 0.12, 0.17, 0.55)], torso: scarf(TEAL), weapon: claws(0xfde047), off: claws(0xfde047),
    extra: [tail(0x5b21b6, 0xf43f5e), ...wings(0x312e81, 0xf43f5e, 1.1, 0.85 + tier * 0.25)],
  }, tier),
  "lesser-dragon": dragon,
  spirit: (tier) => wisp([0x67e8f9, 0x818cf8, 0xfbbf24][tier] ?? 0x67e8f9, 0xf0fdff, 1 + tier * 0.25, tier ? [halo(0xfff1a8, 1.85), ...(tier > 1 ? wings(0xfef9c3, GOLD, 1.0, 1.1) : [])] : [part("spin", [[ring(0.42, 0.025), TEAL, 0, 0, 0, P / 2 - 0.3]], [0, 0.9, 0], 0, true)]),
  "black-spider": (tier) => {
    const legs = spider({ body: tier >= 2 ? 0x164e63 : 0x1f2937, mark: TEAL, eye: 0xf472b6, scale: 1 + Math.max(0, tier) * 0.15, spikes: tier >= 2 ? 6 : 0 });
    if (!tier) return legs;
    // Arachne: torso humano sobre el cefalotórax.
    const top = humanoid({ skin: SKIN, cloth: tier >= 2 ? 0x0e7490 : DARK, ears: "point", eye: 0xbe185d, w: 0.8, head: [...ponytail(tier >= 2 ? 0xf8fafc : 0x312e81), ...(tier >= 2 ? crown() : [])], torso: scarf(TEAL), weapon: weapons.spear(tier >= 2 ? GOLD : undefined) });
    const up = top.parts.filter((p) => p.role !== "leg").map((p) => ({ ...p, pieces: p.pieces.map(([g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0]) => [g, c, x, p.role === "body" ? y - 0.1 : y, p.role === "body" ? z + 0.26 : z, rx, ry, rz] as Piece), at: [p.at[0], p.role === "body" ? p.at[1] : p.at[1] - 0.1, p.at[2] + (p.role === "body" ? 0 : 0.26)] as Part["at"] }));
    return { ...legs, parts: [...legs.parts.filter((p) => p.role !== "head"), ...up] };
  },
  naga: (tier) => {
    const c = tier ? 0x7c3aed : 0x0d9488;
    const top = evolve({ skin: 0xd9f0e3, cloth: c, eye: 0xfacc15, w: 0.85, head: [...ponytail(c), ...(tier ? crown() : [])], torso: scarf(TEAL), weapon: weapons.spear(GOLD), extra: nagaTail(c, 0xfde68a) }, tier);
    return { ...top, parts: top.parts.filter((p) => p.role !== "leg") };
  },
};
export const claws = (c: number): Piece[] => [-0.07, 0, 0.07].map((x) => [cone(0.03, 0.2, 4), c, x, -0.66, 0.06, P - 0.5] as Piece);

/** Raza base y número de evoluciones hasta llegar a raceId. */
export const lineage = (raceId: string): { root: string; tier: number } => {
  let root = raceId, tier = 0;
  for (let step; (step = evolutions.find((e) => e.toRaceId === root)) && tier < 6; tier++) root = step.fromRaceId;
  return { root, tier };
};

export const heroDesign = (raceId: string): Design | undefined => {
  const { root, tier } = lineage(raceId);
  return Object.hasOwn(families, root) ? families[root](tier) : undefined;
};
