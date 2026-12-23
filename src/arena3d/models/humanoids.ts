// Humanoides parametrizados: goblins, ogros, orcos, esqueletos, aliados y razas del héroe. Diseños propios.
import { ball, box, cone, cyl, design, dome, egg, pair, part, ring, shade, sheet, type Design, type Part, type Piece } from "./kit";

const P = Math.PI, EYE = 0x17132e, STEEL = 0xc3cad6, WOOD = 0x6b4423, GOLD = 0xfbbf24, BONE = 0xf1e6cc;

// Armas: se dibujan en el espacio del brazo (hombro en el origen, mano en y = -0.55).
export const weapons = {
  sword: (blade = STEEL, len = 0.9, grip = WOOD): Piece[] => [
    [cyl(0.035, 0.035, 0.24), grip, 0, -0.57, 0.06, 1.25], [box(0.3, 0.06, 0.07), GOLD, 0, -0.53, 0.18, 1.25],
    [box(0.1, len, 0.035), blade, 0, -0.53 + len * 0.17, 0.2 + len * 0.48, 1.25], [cone(0.052, 0.18, 4), blade, 0, -0.53 + len * 0.34, 0.2 + len * 0.99, 1.25],
  ],
  dagger: (blade = STEEL): Piece[] => [[cyl(0.035, 0.035, 0.18), WOOD, 0, -0.56, 0.05, 1.3], [cone(0.07, 0.4, 4), blade, 0, -0.48, 0.32, 1.3]],
  club: (head = WOOD): Piece[] => [[cyl(0.06, 0.05, 0.75), WOOD, 0, -0.46, 0.28, 1.25], [cyl(0.17, 0.1, 0.48, 6), head, 0, -0.27, 0.86, 1.25], ...[0, 1, 2].map((i) => [cone(0.045, 0.18, 4), STEEL, Math.sin(i * 2.1) * 0.17, -0.25 + Math.cos(i * 2.1) * 0.16, 0.9, 0, 0, -i * 2.1] as Piece)],
  axe: (blade = STEEL): Piece[] => [[cyl(0.045, 0.045, 1.0), WOOD, 0, -0.44, 0.32, 1.25], [box(0.07, 0.48, 0.36), blade, 0, -0.14, 0.72, 1.25], [cyl(0.24, 0.24, 0.07, 6), blade, 0, -0.06, 0.74, 0, 0, P / 2]],
  maul: (head = 0x78716c): Piece[] => [[cyl(0.06, 0.06, 1.1), WOOD, 0, -0.43, 0.36, 1.25], [box(0.5, 0.34, 0.34), head, 0, -0.24, 0.9, 1.25], [box(0.54, 0.1, 0.38), shade(head, 0.6), 0, -0.24, 0.9, 1.25]],
  spear: (tip = STEEL, flag?: number): Piece[] => [
    [cyl(0.03, 0.03, 1.7), WOOD, 0, -0.2, 0.2, 0.35], [cone(0.09, 0.34, 4), tip, 0, 0.73, 0.54, 0.35],
    ...(flag === undefined ? [] : [[sheet([[0, 0], [0, -0.22], [0.34, -0.08]]), flag, 0.02, 0.52, 0.47, 0.35] as Piece]),
  ],
  bow: (wood = WOOD): Piece[] => [
    [cyl(0.03, 0.045, 0.55, 5), wood, 0, -0.32, 0.16, 0.45], [cyl(0.045, 0.03, 0.55, 5), wood, 0, -0.78, 0.16, -0.45],
    [cyl(0.008, 0.008, 1.0, 3), 0xf1f5f9, 0, -0.55, 0.04], [cyl(0.012, 0.012, 0.6, 3), STEEL, 0, -0.55, 0.3, P / 2],
  ],
  staff: (orb: number, wood = WOOD): Piece[] => [
    [cyl(0.035, 0.045, 1.6), wood, 0, -0.35, 0.14], [ring(0.13, 0.03), GOLD, 0, 0.6, 0.14], [ball(0.11, 1), orb, 0, 0.6, 0.14],
  ],
};
export const shield = (c: number, rim = STEEL): Piece[] => [[cyl(0.3, 0.3, 0.08, 8), c, 0.06, -0.45, 0.16, P / 2], [ring(0.3, 0.035), rim, 0.06, -0.45, 0.19], [ball(0.08), rim, 0.06, -0.45, 0.22]];

// Adornos de cabeza (origen en el centro de la cabeza, radio 0.3).
export const horns = (c: number, len = 0.34, x = 0.15, tilt = 0.4): Piece[] => pair(() => cone(0.065, len, 5), c, x, 0.28 + len * 0.3, 0.06, 0.1, 0, -tilt);
export const hornOne = (c: number, len = 0.42): Piece[] => [[cone(0.07, len, 5), c, 0, 0.3 + len * 0.3, 0.14, 0.3]];
export const hair = (c: number): Piece[] => [[dome(0.335, 0.5), c, 0, 0.04, -0.02, -0.3], [egg(0.29, 0.3, 0.17), c, 0, -0.04, -0.14]];
export const ponytail = (c: number): Piece[] => [...hair(c), [ball(0.1), GOLD, 0, 0.28, -0.22], [cone(0.16, 0.85, 5), c, 0, -0.05, -0.5, P + 0.5]];
export const hood = (c: number): Piece[] => [[dome(0.37, 0.58), c, 0, 0.03, -0.03, -0.45], [cone(0.2, 0.45, 6), c, 0, 0.12, -0.34, -1.9]];
export const tusks = (): Piece[] => pair(() => cone(0.05, 0.19, 4), BONE, 0.13, -0.11, 0.3, 0, 0, -0.2);
export const beard = (c: number): Piece[] => [[cone(0.23, 0.48, 6), c, 0, -0.34, 0.18, P - 0.2], [box(0.3, 0.09, 0.1), c, 0, -0.1, 0.3]];
export const crown = (c = GOLD): Piece[] => [[cyl(0.24, 0.22, 0.1, 8), c, 0, 0.31, 0], ...[0, 1, 2, 3, 4].map((i) => [cone(0.05, 0.16, 4), c, Math.sin(i * 1.257) * 0.2, 0.43, Math.cos(i * 1.257) * 0.2] as Piece)];
export const helm = (c: number, crest: number): Piece[] => [[dome(0.35, 0.45), c, 0, 0.05, 0], [box(0.08, 0.26, 0.5), crest, 0, 0.38, -0.04], [box(0.07, 0.2, 0.06), c, 0, 0.02, 0.33]];
export const animalEars = (c: number): Piece[] => [...pair(() => cone(0.12, 0.3, 4), c, 0.2, 0.34, 0, 0, 0, -0.35), ...pair(() => cone(0.06, 0.18, 4), 0xf3a6b5, 0.2, 0.32, 0.06, 0, 0, -0.35)];

// Adornos de torso (hombros a y = 1.15·altura de pierna base).
export const pauldrons = (c: number, w: number): Piece[] => [...pair(() => dome(0.21, 0.5, 7), c, 0.42 * w, 1.15, 0, 0, 0, -0.35), ...pair(() => cone(0.06, 0.2, 4), BONE, 0.48 * w, 1.36, 0, 0, 0, -0.55)];
export const cape = (c: number, w: number): Piece[] => [[box(0.72 * w, 1.0, 0.06), c, 0, 0.74, -0.34 * w, 0.17], [box(0.62 * w, 0.14, 0.34 * w), shade(c, 0.7), 0, 1.22, -0.12]];
export const scarf = (c: number): Piece[] => [[cyl(0.24, 0.3, 0.15, 8), c, 0, 1.22, 0], [box(0.14, 0.45, 0.05), c, 0.14, 1.0, -0.33, 0.35]];
export const quiver = (): Piece[] => [[cyl(0.1, 0.1, 0.62), WOOD, 0.14, 1.0, -0.36, 0, 0, -0.45], ...[-0.06, 0, 0.06].map((x) => [cone(0.04, 0.2, 4), 0xe63946, 0.34 + x, 1.34 + x, -0.36, 0, 0, -0.45] as Piece)];

export type Humanoid = {
  skin: number; cloth: number; pants?: number; boots?: number; trim?: number;
  h?: number; w?: number; headSize?: number; ears?: "point" | "none" | "long"; eye?: number;
  head?: Piece[]; torso?: Piece[]; weapon?: Piece[]; off?: Piece[]; robe?: boolean; muscle?: boolean;
  extra?: Part[]; glow?: Part[];
};

export const humanoid = (o: Humanoid): Design => {
  const { skin, cloth, pants = shade(cloth, 0.6), boots = 0x3b2a22, trim = 0x8a5a2b, h = 1.75, w = 1, headSize = 1, ears = "point", eye = EYE, robe, muscle } = o;
  const face: Piece[] = [
    [ball(0.3, 1), skin], [box(0.34, 0.035, 0.05), shade(skin, 0.7), 0, 0.1, 0.27],
    ...pair(() => box(0.075, 0.075, 0.04), eye, 0.11, 0.02, 0.285), [box(0.1, 0.025, 0.03), shade(skin, 0.45), 0, -0.13, 0.275],
    ...(ears === "none" ? [] : pair(() => cone(0.08, ears === "long" ? 0.5 : 0.24, 4), skin, ears === "long" ? 0.45 : 0.35, 0.05, -0.02, 0, 0, ears === "long" ? -1.35 : -1.2)),
    ...(o.head ?? []),
  ];
  for (const [g, , x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of face) {
    g.rotateZ(rz).rotateY(ry).rotateX(rx).translate(x, y, z).scale(headSize, headSize, headSize);
  }
  const headPieces = face.map(([g, c]) => [g, c] as Piece);
  return design("biped", [
    part("body", [
      [cyl(0.31 * w, 0.27 * w, 0.6), muscle ? skin : cloth, 0, 0.9, 0], [cyl(0.29 * w, 0.31 * w, 0.12), trim, 0, 0.66, 0],
      [box(0.11, 0.1, 0.05), GOLD, 0, 0.66, 0.29 * w],
      ...(robe ? [[cyl(0.3 * w, 0.48 * w, 0.55, 8), cloth, 0, 0.39, 0] as Piece, [cyl(0.485 * w, 0.49 * w, 0.06, 8), trim, 0, 0.15, 0] as Piece]
        : [[cyl(0.3 * w, 0.37 * w, 0.22), pants, 0, 0.53, 0] as Piece]),
      ...(muscle ? [...pair(() => box(0.22 * w, 0.18, 0.1), skin, 0.12 * w, 1.04, 0.24 * w), [box(0.07, 0.75, 0.06), cloth, 0, 0.93, 0.31 * w, 0, 0, 0.7] as Piece] : []),
      ...(o.torso ?? []),
    ]),
    part("head", headPieces, [0, 1.2 + 0.3 * headSize, 0.02]),
    ...[-1, 1].map((s) => part("leg", [[cyl(0.12 * w, 0.09 * w, 0.46), pants, 0, -0.23, 0], [box(0.2 * w, 0.16, 0.32), boots, 0, -0.52, 0.05]], [s * 0.17 * w, 0.6, 0], s > 0 ? 1 : 0)),
    // ph 1 = brazo del arma (derecho del personaje: -x)
    ...[-1, 1].map((s) => part("arm", [
      [ball(0.13 * w), muscle ? skin : cloth], [cyl(0.1 * w, 0.08 * w, 0.46), muscle ? skin : cloth, 0, -0.23, 0],
      [cyl(0.1 * w, 0.095 * w, 0.14), trim, 0, -0.42, 0], [ball(0.11 * w), skin, 0, -0.55, 0],
      ...((s < 0 ? o.weapon : o.off) ?? []),
    ], [s * 0.42 * w, 1.13, 0], s < 0 ? 1 : 0)),
    ...(o.extra ?? []), ...(o.glow ?? []),
  ], h / 1.75);
};

/** Esqueleto: huesos a la vista, sin piel. */
export const skeleton = (accent: number, extra: Piece[] = [], scale = 1): Design => design("biped", [
  part("body", [
    [cyl(0.05, 0.05, 0.65), BONE, 0, 0.93, -0.05],
    ...[0.86, 1.0, 1.14].map((y, i) => [ring(0.17 + i * 0.035, 0.035), BONE, 0, y, 0, P / 2] as Piece),
    [box(0.36, 0.14, 0.2), BONE, 0, 0.62, 0], [box(0.14, 0.34, 0.05), accent, 0, 0.45, 0.13], [box(0.66, 0.08, 0.1), BONE, 0, 1.2, 0],
    ...pair(() => dome(0.16, 0.5, 6), accent, 0.36, 1.2, 0), ...extra,
  ]),
  part("head", [
    [ball(0.27, 1), BONE, 0, 0.02, 0], [box(0.28, 0.14, 0.2), shade(BONE, 0.85), 0, -0.22, 0.08],
    ...pair(() => ball(0.075), 0x14101c, 0.1, 0.02, 0.22), ...pair(() => ball(0.028), 0xff4d4d, 0.1, 0.02, 0.29),
    [dome(0.31, 0.42), 0x6b7280, 0, 0.09, -0.02, -0.2], [box(0.05, 0.14, 0.42), accent, 0, 0.4, -0.04],
  ], [0, 1.5, 0]),
  ...[-1, 1].map((s) => part("leg", [[cyl(0.055, 0.045, 0.52), BONE, 0, -0.27, 0], [ball(0.075), BONE, 0, -0.29, 0], [box(0.16, 0.08, 0.28), BONE, 0, -0.56, 0.06]], [s * 0.14, 0.6, 0], s > 0 ? 1 : 0)),
  ...[-1, 1].map((s) => part("arm", [
    [cyl(0.05, 0.04, 0.52), BONE, 0, -0.26, 0], [ball(0.09), BONE, 0, -0.55, 0],
    ...(s < 0 ? weapons.sword(0xa8765a, 0.75) : shield(0x5b4636, 0x8d99ae)),
  ], [s * 0.4, 1.17, 0], s < 0 ? 1 : 0)),
], scale);
