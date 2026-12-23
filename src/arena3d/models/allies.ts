// Aliados e invocaciones. Los aliados llevan un distintivo turquesa (bando de Rimuru) para no confundirse con enemigos.
import { allyDefsById } from "../../data/allies";
import { beast, coat, demon, hinata, knight, lizard, long, mage, man, scythe, snout, trident, vampire } from "./campaign";
import { construct, stormDragon, wisp, wolf } from "./creatures";
import { claws, heroDesign, tail, wings } from "./heroes";
import { beard, hair, horns, hornOne, humanoid, pauldrons, ponytail, scarf, shield, weapons, hood, tusks, helm } from "./humanoids";
import { ball, box, cone, cyl, egg, pair, part, ring, sheet, type Design, type Piece } from "./kit";

const P = Math.PI, TEAL = 0x4fe3d6, GOLD = 0xfbbf24, BONE = 0xf1e6cc, SKIN = 0xf2cba8, DARK = 0x1e1b3a, BLACK = 0x14101c;

const gobta = (tier: number): Design => humanoid({ skin: 0xa6d64a, h: 1.45 + tier * 0.25, headSize: 1.2 - tier * 0.08, cloth: 0x2563eb, head: [[box(0.56, 0.1, 0.58), 0xf59e42, 0, 0.2, 0], ...hair(0x3f6212)], torso: [...scarf(TEAL), ...(tier > 1 ? pauldrons(0x94a3b8, 1) : [])], weapon: tier > 1 ? weapons.sword() : weapons.dagger(0x9fd8ff), off: tier > 1 ? shield(0x1d4ed8) : [] });
const ranga = (tier: number): Design => wolf({
  fur: 0x312e81, light: 0x818cf8, eye: 0x7ef9ff, scale: 1.45 + tier * 0.25, collar: TEAL,
  headExtra: [[cone(0.07, 0.48, 5), 0xc4b5fd, 0, 0.42, 0.24, 0.45], ...(tier > 0 ? pair(() => cone(0.06, 0.38, 5), 0xc4b5fd, 0.24, 0.34, -0.1, -0.8, 0, -0.4) : [])],
  extra: tier ? [
    ...[0.2, -0.1, -0.4].map((z) => [cone(0.09, 0.38, 4), 0x7ef9ff, 0, 1.22, z, -0.5] as Piece),
    ...(tier > 1 ? [...pair(() => sheet([[0, 0], [0.3, 0.55], [0.14, 0.48], [0.02, 0.7]]), GOLD, 0.3, 0.95, 0.15), [ball(0.1), GOLD, 0, 1.3, 0.45] as Piece] : []),
  ] : [],
});

const byId: Record<string, () => Design> = {
  "goblin-clan": () => humanoid({ skin: 0x8fd17a, h: 1.45, headSize: 1.18, cloth: 0x78716c, head: hair(0x3f2a14), torso: scarf(TEAL), weapon: weapons.spear() }),
  "hobgoblin-clan": () => humanoid({ skin: 0x4f8a5b, h: 1.9, w: 1.12, cloth: 0x1e3a5f, head: [...ponytail(0x1f2a1a), ...tusks()], torso: [...scarf(TEAL), ...pauldrons(0x94a3b8, 1.12)], weapon: weapons.sword(), off: shield(0x1d4ed8) }),
  "goblin-champion": () => humanoid({ skin: 0x3f7a4a, h: 2.15, w: 1.3, cloth: 0x1e3a5f, trim: GOLD, head: [...ponytail(DARK), ...tusks()], torso: [...scarf(TEAL), ...pauldrons(GOLD, 1.3)], weapon: weapons.maul(0x94a3b8) }),
  "wolf-pack": () => wolf({ fur: 0x64748b, light: 0xe2e8f0, eye: 0xffc14d, collar: TEAL }),
  "storm-wolf": () => wolf({ fur: 0x4c4f8f, light: 0xc7d2fe, eye: 0x7ef9ff, scale: 1.2, collar: TEAL, headExtra: [[cone(0.06, 0.34, 5), 0xc4b5fd, 0, 0.38, 0.24, 0.45]] }),
  "tempest-star-wolf": () => ranga(1),
  gobta: () => gobta(0), "gobta-hobgoblin": () => gobta(1), "gobta-champion": () => gobta(2),
  ranga: () => ranga(0), "ranga-star": () => ranga(1), "ranga-divine": () => ranga(2),
  // Los ogros con nombre: diseños propios de guerreros oni.
  benimaru: () => humanoid({ skin: SKIN, h: 2.05, w: 1.05, cloth: 0x9f1239, pants: DARK, trim: GOLD, ears: "none", eye: 0xea580c, head: [...ponytail(0x1c1917), ...horns(0xdc2626, 0.42, 0.12, 0.2)], torso: [...scarf(TEAL), [box(0.62, 0.46, 0.1), 0x450a0a, 0, 0.98, 0.29], ...pair(() => box(0.34, 0.08, 0.4), 0x7f1d1d, 0.48, 1.22, 0, 0, 0, -0.35)], weapon: weapons.sword(0xff7849, 1.15, DARK), off: [[cyl(0.05, 0.05, 0.9), 0x450a0a, 0, -0.5, -0.1, 1.9]] }),
  shuna: () => humanoid({ skin: SKIN, h: 1.7, w: 0.85, robe: true, cloth: 0xfaf5ff, trim: 0x8b5cf6, ears: "none", eye: 0x7c3aed, head: [...hair(0xb4a7f5), ...pair(() => cone(0.11, 0.6, 5), 0xb4a7f5, 0.3, -0.24, -0.04, P), ...horns(0xf9a8d4, 0.2, 0.1, 0.15), ...pair(() => ball(0.07), 0xf472b6, 0.29, 0.14, 0.08)], torso: [...scarf(TEAL), [box(0.56, 0.18, 0.56), 0x8b5cf6, 0, 0.68, 0]], weapon: weapons.staff(0xf9a8d4, 0xf1e6cc), extra: [part("spin", [0, 1, 2].map((i) => [ball(0.06), 0xfbcfe8, Math.cos((i * P * 2) / 3) * 0.7, i * 0.2, Math.sin((i * P * 2) / 3) * 0.7] as Piece), [0, 0.8, 0], 0, true)] }),
  shion: () => humanoid({ skin: SKIN, h: 2.2, w: 1.15, cloth: 0x134e4a, pants: DARK, trim: 0xe2e8f0, ears: "none", eye: 0x0d9488, head: [...hair(0x0f3d3a), [cone(0.2, 0.95, 5), 0x0f3d3a, 0, -0.2, -0.3, P + 0.2], ...hornOne(BONE, 0.5)], torso: [...scarf(TEAL), ...pauldrons(0x94a3b8, 1.15)], weapon: [...weapons.sword(0xcbd5e1, 1.45, DARK), [box(0.22, 0.7, 0.05), 0x94a3b8, 0, -0.06, 0.96, 1.25]] }),
  souei: () => humanoid({ skin: 0xd9a98c, h: 1.95, w: 0.9, cloth: 0x1f2937, pants: 0x111827, trim: 0x475569, ears: "none", eye: 0x38bdf8, head: [...hood(0x111827), ...hornOne(0x94a3b8, 0.3), [box(0.46, 0.18, 0.1), 0x334155, 0, -0.16, 0.25]], torso: [...scarf(TEAL), [box(0.08, 0.82, 0.56), 0x475569, 0, 0.92, 0, 0, 0, 0.6]], weapon: weapons.dagger(0x7dd3fc), off: weapons.dagger(0x7dd3fc) }),
  "ogre-kin": () => humanoid({ skin: 0xe08a62, h: 2.3, w: 1.35, muscle: true, cloth: 0x1e3a5f, eye: DARK, head: [...horns(BONE), ...hair(0x7c2d12)], torso: scarf(TEAL), weapon: weapons.club(0x52341f) }),
  "orc-guardian": () => humanoid({ skin: 0xb5a07a, h: 2.2, w: 1.55, cloth: 0x1e3a5f, head: [[egg(0.16, 0.12, 0.1), 0xd9a3ae, 0, -0.05, 0.29], ...tusks(), ...helm(0x94a3b8, TEAL)], torso: [...scarf(TEAL), ...pauldrons(0x94a3b8, 1.55)], weapon: weapons.axe(), off: [...shield(0x1d4ed8, GOLD), [box(0.5, 0.75, 0.07), 0x1d4ed8, 0.06, -0.45, 0.2]] }),
  hakurou: () => humanoid({ skin: 0xd9a98c, h: 1.8, w: 0.9, robe: true, cloth: 0x475569, ears: "none", head: [...horns(BONE, 0.24), ...ponytail(0xf8fafc), ...beard(0xf1f5f9)], torso: scarf(TEAL), weapon: weapons.sword(0xe0f2fe, 1.1, DARK) }),
  kurobe: () => humanoid({ skin: 0xc9825c, h: 2, w: 1.35, muscle: true, cloth: 0x57534e, eye: DARK, head: [...horns(BONE, 0.24), ...beard(0x292524), [box(0.62, 0.1, 0.12), 0xf5f5f4, 0, 0.18, 0.2]], torso: [...scarf(TEAL), [box(0.46, 0.62, 0.08), 0x7c2d12, 0, 0.7, 0.42]], weapon: weapons.maul(0x44403c) }),
  // --- Aliados de los capítulos 6 en adelante ---
  "lizardman-guard": () => lizard(0x5eead4, { h: 1.85, torso: scarf(TEAL), weapon: weapons.spear(), off: shield(0x0f766e, GOLD) }),
  "lizardman-warrior": () => lizard(0x0f766e, { h: 2, w: 1.25, torso: [...scarf(TEAL), ...pauldrons(0x94a3b8, 1.25)], weapon: trident(0x1d4ed8), off: shield(0x1d4ed8) }),
  "dragonewt-guard": () => lizard(0x2dd4bf, { h: 2.2, w: 1.15, crest: GOLD, head: horns(BONE, 0.3, 0.2, 0.7), torso: [...scarf(TEAL), ...pauldrons(GOLD, 1.15)], weapon: weapons.spear(GOLD), extra: wings(0x0f766e, BONE) }),
  gabil: () => lizard(0x0d9488, { h: 2.35, w: 1.25, crest: 0x7c3aed, head: horns(BONE, 0.3, 0.2, 0.7), torso: [...scarf(TEAL), ...pauldrons(GOLD, 1.25)], weapon: trident(0x7c3aed, GOLD), extra: wings(0x134e4a, BONE, 1.15, 0.9) }),
  rigur: () => lizard(0x22d3ee, { h: 2, torso: [...scarf(TEAL), [box(0.08, 0.8, 0.6), 0x6b4423, 0, 0.93, 0, 0, 0, 0.6]], weapon: weapons.sword(), off: shield(0x1d4ed8) }),
  "high-orc": () => man({ skin: 0x8fbf4a, h: 2.55, w: 1.6, cloth: 0x1e3a5f, ears: "point", head: [...snout(), ...helm(0x94a3b8, TEAL)], torso: [...scarf(TEAL), ...pauldrons(0x94a3b8, 1.6)], weapon: weapons.maul(0x94a3b8), off: shield(0x1d4ed8, GOLD) }),
  "oni-kin": () => man({ skin: SKIN, h: 2.2, w: 1.1, cloth: 0xc2410c, pants: DARK, head: [...hair(0x1c1917), ...horns(0xf97316, 0.36, 0.13, 0.2)], torso: scarf(TEAL), weapon: weapons.sword(0xdbeafe, 1.15, DARK) }),
  "beastman-kin": () => beast(0xd9a320, 0xfde68a, { torso: scarf(TEAL) }),
  "beast-champion": () => beast(0xf59e0b, 0xfef3c7, { h: 2.4, w: 1.45, torso: [...scarf(TEAL), ...pauldrons(GOLD, 1.45)] }),
  diablo: () => demon(SKIN, 0x1c1917, { h: 2.3, w: 0.95, eye: 0xfacc15, cloth: BLACK, head: long(0x1c1917).concat([[box(0.06, 0.3, 0.05), 0xdc2626, 0.14, 0.14, 0.29, 0, 0, -0.4]]), torso: [...coat(BLACK), ...scarf(TEAL), ...pair(() => box(0.14, 0.7, 0.05), BLACK, 0.14, 0.35, -0.34, 0.25)], weapon: claws(0x7c3aed), off: claws(0x7c3aed), extra: [tail(0x2e1065, 0x7c3aed)] }),
  testarossa: () => vampire(0x991b1b, 0xf8fafc, { h: 2.05, w: 0.88, robe: true, cloth: 0xe2e8f0, torso: scarf(TEAL), weapon: weapons.sword(0xf8fafc, 1.1, DARK) }),
  ultima: () => mage(0x6b21a8, 0xf0abfc, 0xe879f9, { h: 1.75, ears: "point", head: [...long(0xc084fc), ...pair(() => cone(0.12, 0.55, 5), 0xc084fc, 0.36, -0.2, -0.08, P), ...horns(DARK, 0.22, 0.2, 0.7)], torso: scarf(TEAL) }),
  carrera: () => demon(SKIN, 0xfacc15, { h: 2.1, w: 0.92, ears: "none", cloth: 0x713f12, head: long(0xfde047), torso: [...coat(0x1c1917, 0.92), ...scarf(TEAL)], weapon: [[box(0.1, 0.18, 0.1), 0x6b4423, 0, -0.55, 0.06], [box(0.16, 0.2, 0.7), 0xeab308, 0, -0.45, 0.38], [cyl(0.07, 0.07, 0.3), BLACK, 0, -0.45, 0.85, P / 2]], off: [] }),
  hinata: () => { const d = hinata(false); return { ...d, parts: d.parts.map((p) => (p.role === "body" && !p.glow ? { ...p, pieces: [...p.pieces, ...scarf(TEAL)] } : p)) }; },
};

// Evoluciones: el diseño de su forma base, más grande y con aro y orbes del color de la nueva forma.
const EVOLVED = /-(kijin|oni|dragonewt|dragonoid|noir|primal|ascended)$/;
const ascend = (base: Design, color: number, step: number): Design => ({ ...base, scale: base.scale * step, parts: [...base.parts,
  part("spin", [[ring(0.3, 0.028), color, 0, 0, 0, P / 2], ...(step > 1.15 ? [0, 1, 2].map((i) => [ball(0.07), color, Math.cos((i * P * 2) / 3) * 0.75, -0.5, Math.sin((i * P * 2) / 3) * 0.75] as Piece) : [])], [0, 2.35, 0], 0, true)] });

export const allyDesign = (defId: string): Design | undefined => {
  if (Object.hasOwn(byId, defId)) return byId[defId]();
  const root = defId.replace(EVOLVED, "");
  if (root !== defId && Object.hasOwn(byId, root) && Object.hasOwn(allyDefsById, defId)) return ascend(byId[root](), parseInt(allyDefsById[defId].shape.color.slice(1), 16), defId.endsWith("-oni") ? 1.2 : 1.1);
  const def = Object.hasOwn(allyDefsById, defId) ? allyDefsById[defId] : undefined;
  if (!def) return undefined;
  // Resto de aliados (capítulos posteriores): arquetipo según su silueta y color propios.
  const color = parseInt(def.shape.color.slice(1), 16), kind = def.shape.kind, h = def.shape.h / 36;
  if (kind === "wolf" || kind === "panther" || kind === "lycan") return wolf({ fur: color, light: 0xe2e8f0, eye: 0xffd166, scale: def.shape.w / 56, collar: TEAL });
  if (kind === "goblin") return humanoid({ skin: color, h, cloth: 0x1e3a5f, head: hair(DARK), torso: scarf(TEAL), weapon: weapons.sword() });
  if (kind === "lizard" || kind === "dragonoid" || kind === "wyvern") return heroDesign(kind === "lizard" ? "lizardman" : "dragonewt");
  const demon = kind === "demon" || kind === "vampire";
  return humanoid({ skin: kind === "orc" ? 0xc9825c : SKIN, h, w: kind === "orc" ? 1.35 : 1, cloth: color, ears: demon ? "point" : "none", robe: kind === "mage", head: [...ponytail(demon ? DARK : 0x44403c), ...(demon ? horns(color, 0.36) : kind === "knight" ? helm(color, GOLD) : hornOne(BONE, 0.3))], torso: [...scarf(TEAL), ...(demon ? [[box(0.7, 1, 0.06), color, 0, 0.74, -0.34, 0.17] as Piece] : [])], weapon: kind === "mage" ? weapons.staff(color) : weapons.sword(0xdbeafe, 1) });
};

/** Invocaciones: por summonId o por el defId del actor. */
export const summonDesigns: Record<string, () => Design> = {
  clone: () => humanoid({ skin: 0xc4b5fd, cloth: 0x6d28d9, pants: 0x4c1d95, boots: 0x3b0764, trim: 0xddd6fe, ears: "none", eye: 0xffffff, head: [...hair(0xa78bfa), [cone(0.12, 0.4, 6), 0xa78bfa, 0, 0.45, -0.1, -0.55]], weapon: weapons.sword(0xddd6fe, 0.75, DARK) }),
  construct,
  colossus: () => humanoid({ skin: 0x8a817c, cloth: 0x6f6762, pants: 0x57534e, boots: 0x44403c, trim: 0x5ef2e0, h: 3, w: 1.75, ears: "none", eye: 0x5ef2e0, headSize: 0.8, head: [[box(0.56, 0.2, 0.5), 0x57534e, 0, 0.24, 0]], torso: [[egg(0.56, 0.36, 0.4, 0), 0x8a817c, 0, 1.06, 0], [ring(0.16, 0.04), 0x5ef2e0, 0, 1.04, 0.42], ...pair(() => egg(0.3, 0.26, 0.3, 0), 0x78716c, 0.74, 1.24, 0), ...pair(() => cone(0.09, 0.3, 4), 0x5ef2e0, 0.78, 1.52, 0)], weapon: [[egg(0.26, 0.25, 0.28, 0), 0x78716c, 0, -0.6, 0]], off: [[egg(0.26, 0.25, 0.28, 0), 0x78716c, 0, -0.6, 0]] }),
  veldora: () => stormDragon(1.35),
  ifrit: () => wisp(0xff6b1a, 0xffc24b, 0.95, [part("spin", pair(() => cone(0.07, 0.3, 4), 0xffd23f, 0.19, 1.38, 0.05, 0, 0, -0.5), [0, 0, 0], 0, true)]),
};
summonDesigns["veldora-storm"] = summonDesigns.veldora;
summonDesigns["ifrit-spirit"] = summonDesigns.ifrit;
