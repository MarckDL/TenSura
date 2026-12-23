// Un diseño por cada enemigo, jefe y élite de los capítulos 1-5 (6-17 en campaign.ts).
import { beetle, bat, ifrit, moth, rabbit, slime, snake, spider, wisp, wolf } from "./creatures";
import { beard, cape, hair, helm, hood, hornOne, horns, humanoid, pauldrons, ponytail, quiver, shield, skeleton, tusks, weapons } from "./humanoids";
import { ball, box, cone, cyl, egg, pair, part, ring, sheet, type Design, type Piece } from "./kit";

const P = Math.PI, GOLD = 0xfbbf24, BONE = 0xf1e6cc;
const spikes = (c: number, n: number, y: number, z: number, step: number, h = 0.34): Piece[] => Array.from({ length: n }, (_, i) => [cone(0.08, h, 4), c, 0, y, z - i * step, -0.45] as Piece);
const mane = (c: number, r = 0.4): Piece[] => Array.from({ length: 9 }, (_, i) => {
  const a = -1.9 + i * 0.475;
  return [cone(0.14, 0.42, 4), c, Math.sin(a) * r, 0.95 + Math.cos(a) * r, 0.42, -0.9, 0, -a] as Piece;
});

const goblin = { skin: 0x9ccc3c, headSize: 1.18, w: 0.95 };
const hob = { skin: 0x5f9440, h: 1.9, w: 1.12, ears: "point" as const };
const ogre = { skin: 0xd97a5b, h: 2.4, w: 1.4, muscle: true, cloth: 0x4a2c2a, eye: 0xffe066 };
const orc = { skin: 0xb98a9a, h: 2.2, w: 1.45, eye: 0xff5533, ears: "point" as const, boots: 0x2f2a2a };
const snout = (): Piece[] => [[egg(0.16, 0.12, 0.1), 0xd9a3ae, 0, -0.05, 0.29], ...pair(() => ball(0.03), 0x4a2233, 0.06, -0.04, 0.38), ...tusks()];

export const enemyDesigns: Record<string, () => Design> = {
  // --- Cap. 1: cueva ---
  "common-slime": () => slime(0x74c947, [[cone(0.06, 0.2, 5), 0x2f7d32, 0.05, 0.86, 0, 0, 0, -0.5], [egg(0.14, 0.04, 0.08), 0x3fa34d, 0.18, 0.9, 0, 0, 0, 0.3]]),
  "giant-bat": () => bat(0x5a3a6e, 0x9d5a8f),
  "black-spider": () => spider({ body: 0x2b2440, mark: 0x8b5cf6, eye: 0xff3b4e }),
  "black-snake": () => snake({ skin: 0x26243a, belly: 0x8d7bbd, eye: 0xffd60a }),
  "black-serpent": () => snake({ skin: 0x1e1b4b, belly: 0x2dd4bf, eye: 0xff5d8f, hood: true, scale: 1.55 }),
  "giant-black-spider": () => spider({ body: 0x1f1a2e, mark: 0xe11d48, eye: 0xffb000, scale: 2.4, spikes: 10 }),

  // --- Cap. 2: bosque ---
  "goblin-scout": () => humanoid({ ...goblin, h: 1.45, cloth: 0x8a5a2b, head: [...hood(0x4d6b32)], weapon: weapons.dagger(), torso: [[box(0.1, 0.72, 0.62), 0x4d3319, 0, 0.92, 0, 0, 0, 0.6]] }),
  "horn-rabbit": () => rabbit(0xd9c7a7, 0xfff3d6),
  "horn-rabbit-alpha": () => rabbit(0x8d5524, GOLD, 1.5, [...spikes(0x5c3317, 3, 0.82, 0.1, 0.18, 0.3), [box(0.04, 0.3, 0.05), 0xf2cfc0, 0.33, 0.55, 0.05, 0.7]]),
  "hell-moth": () => moth(0x6b1d3a, 0xf97350, 0xffd166),
  "armored-beetle": () => beetle(0x23695f, 0x14332f),
  hobgoblin: () => humanoid({ ...hob, cloth: 0x7a4a21, head: [...ponytail(0x1f2a1a), ...tusks()], torso: pauldrons(0x6b7280, 1.12), weapon: weapons.sword(), off: shield(0x7c3f1d) }),

  // --- Cap. 3: lobos ---
  "forest-wolf": () => wolf({ fur: 0x55607a, light: 0x9aa3b8, eye: 0xffa033 }),
  "wolf-stalker": () => wolf({ fur: 0x1f3d3a, light: 0x4f7a6d, eye: 0xb6ff3b, lean: 0.75, extra: [0.35, 0.0, -0.35, -0.68].flatMap((z) => pair(() => box(0.03, 0.34, 0.09), 0x0c1c1a, 0.235, 0.86, z, 0.3)) }),
  "wolf-howler": () => wolf({ fur: 0x4f46a5, light: 0xc7c9ff, eye: 0x7ef9ff, scale: 1.1, extra: mane(0xc7c9ff), headExtra: [[ring(0.16, 0.035), 0x7ef9ff, 0, -0.02, 0.66]] }),
  "direwolf-alpha": () => wolf({ fur: 0x3b4254, light: 0x7b8499, eye: 0xff5533, scale: 1.45, extra: [...spikes(BONE, 5, 1.2, 0.3, 0.26), ...pair(() => egg(0.1, 0.2, 0.25, 0), BONE, 0.32, 0.95, 0.3)], headExtra: [[box(0.3, 0.07, 0.3), BONE, 0, 0.27, 0.12, 0.15]] }),
  "leader-wolf": () => wolf({
    fur: 0x20202e, light: 0xd8dbe8, eye: 0x57d9ff, scale: 2.1,
    extra: [...mane(0xe8ebf5, 0.46), ...spikes(0x57d9ff, 4, 1.18, -0.05, 0.24, 0.42), ...pair(() => egg(0.12, 0.26, 0.3, 0), 0x4a4a66, 0.32, 0.9, 0.25)],
    headExtra: [...pair(() => cone(0.08, 0.52, 5), 0xd8dbe8, 0.24, 0.4, -0.08, -0.7, 0, -0.35), [ball(0.07), 0x57d9ff, 0, 0.25, 0.27, 0, 0, P / 4], ...pair(() => cone(0.04, 0.2, 4), 0xfff8e1, 0.1, -0.2, 0.5, P)],
  }),

  // --- Cap. 4: Dwargon, ruinas, fuego ---
  "dwargon-ruffian": () => humanoid({ skin: 0xe0a47c, h: 1.55, w: 1.35, headSize: 1.1, ears: "none", cloth: 0x57534e, trim: 0x292524, head: [...beard(0xc2571a), [egg(0.09, 0.08, 0.08), 0xc96f5a, 0, -0.02, 0.31], [box(0.62, 0.08, 0.1), 0x991b1b, 0, 0.17, 0.22]], weapon: weapons.club(), off: [[cyl(0.14, 0.12, 0.28), 0x8a5a2b, 0.04, -0.6, 0.14], [ball(0.13), 0xfff7df, 0.04, -0.45, 0.14]] }),
  "skeleton-soldier": () => skeleton(0x7f1d1d),
  "flame-wisp": () => wisp(0xf97316, 0xffd166),
  ifrit,

  // --- Cap. 5: ogros y orcos ---
  ogre: () => humanoid({ ...ogre, head: [...horns(BONE), ...hair(0x2b1a16), ...tusks()], weapon: weapons.club(0x52341f), torso: [[box(0.55, 0.4, 0.1), 0xc2934f, 0, 0.45, 0.4]] }),
  "ogre-elite": () => humanoid({ ...ogre, h: 2.75, skin: 0xb8433a, cloth: 0x231f3d, muscle: false, trim: GOLD, head: [...horns(GOLD, 0.55), ...ponytail(0xf1f5f9), ...tusks()], torso: [...pauldrons(GOLD, 1.4), ...cape(0x7f1d1d, 1.4)], weapon: weapons.sword(0xdbeafe, 1.3) }),
  "ogre-brute": () => humanoid({ ...ogre, h: 2.75, w: 1.75, skin: 0x9a4a2c, cloth: 0x2f2a2a, headSize: 0.9, head: [...hornOne(BONE, 0.5), ...beard(0x1c1412), ...tusks()], torso: [[egg(0.42, 0.3, 0.3), 0xb8613c, 0, 0.82, 0.22], ...pauldrons(0x57534e, 1.75)], weapon: weapons.maul() }),
  "ogre-shaman": () => humanoid({
    ...ogre, h: 2.3, w: 1.15, muscle: false, robe: true, cloth: 0xb45309, trim: 0xfde68a, skin: 0xc96a50,
    head: [...horns(BONE, 0.3), [box(0.42, 0.5, 0.06), BONE, 0, -0.02, 0.3], ...pair(() => box(0.11, 0.05, 0.03), 0x2dd4bf, 0.1, 0.05, 0.34, 0, 0, 0.3), [box(0.05, 0.3, 0.03), 0x991b1b, 0, -0.1, 0.34],
      ...[-2, -1, 0, 1, 2].map((i) => [sheet([[-0.07, 0], [0, 0.5], [0.07, 0]]), i % 2 ? 0x0d9488 : 0xdc2626, i * 0.12, 0.24, -0.08, -0.25, 0, -i * 0.3] as Piece)],
    weapon: weapons.staff(0xff8c42),
    glow: [part("spin", [0, 1, 2].map((i) => [ball(0.09), 0xffa03a, Math.cos((i * P * 2) / 3) * 0.8, i * 0.12, Math.sin((i * P * 2) / 3) * 0.8] as Piece), [0, 1.1, 0], 0, true)],
  }),
  "orc-soldier": () => humanoid({ ...orc, cloth: 0x4b5563, head: [...snout(), ...helm(0x6b7280, 0x3f3f46)], torso: [[box(0.62, 0.5, 0.1), 0x6b7280, 0, 0.93, 0.4]], weapon: weapons.spear(0x9ca3af, 0x7f1d1d), off: shield(0x4b3621) }),
  "orc-berserker": () => humanoid({ ...orc, h: 2.4, skin: 0xa8505a, muscle: true, cloth: 0x3f1d1d, eye: 0xffd60a, head: [...snout(), ...[0, 1, 2, 3].map((i) => [cone(0.08, 0.3, 4), 0xf97316, 0, 0.36 - i * 0.03, 0.12 - i * 0.13, -0.3 - i * 0.2] as Piece), ...pair(() => box(0.04, 0.2, 0.04), 0xf8fafc, 0.2, -0.02, 0.24, 0, 0, 0.5)], weapon: weapons.axe(), off: weapons.axe(), torso: pauldrons(0x1f2937, 1.45) }),
  "orc-archer": () => humanoid({ ...orc, h: 2.05, w: 1.2, skin: 0x9aa06a, cloth: 0x4d7c0f, head: [...snout(), ...hood(0x2f4a12)], torso: quiver(), weapon: weapons.bow() }),
};

