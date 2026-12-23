// Bestias, monstruos y espíritus. Todos miran a +Z con los pies en y = 0. Diseños propios.
import { ball, box, cone, cyl, design, dome, egg, pair, part, ring, shade, sheet, type Design, type Part, type Piece } from "./kit";

const EYE = 0x17132e, P = Math.PI;

export const slime = (c: number, extra: Piece[] = [], scale = 1): Design => design("blob", [part("body", [
  [dome(0.62, 0.6, 14), c, 0, 0.19, 0], [cyl(0.59, 0.5, 0.2, 14), shade(c, 0.72), 0, 0.1, 0],
  [ball(0.13, 1), shade(c, 1.6), -0.24, 0.62, 0.34],
  ...pair(() => egg(0.07, 0.11, 0.05), EYE, 0.19, 0.42, 0.57), [box(0.14, 0.035, 0.04), EYE, 0, 0.27, 0.6],
  ...extra,
])], scale);

export const bat = (fur: number, skin: number): Design => {
  const wing = (s: number) => part("wing", [
    [sheet([[0, 0.12], [s * 0.45, 0.42], [s * 1.05, 0.28], [s * 0.82, -0.02], [s * 0.55, -0.08], [s * 0.38, -0.3], [0, -0.18]]), skin],
    [cyl(0.035, 0.02, 0.58, 4), fur, s * 0.25, 0.28, 0, 0, 0, -s * 1], [cyl(0.025, 0.015, 0.62, 4), fur, s * 0.75, 0.36, 0, 0, 0, s * 1.35],
  ], [s * 0.2, 1.05, -0.05]);
  return design("fly", [
    part("body", [
      [egg(0.27, 0.33, 0.25), fur, 0, 1, 0], [egg(0.17, 0.2, 0.12), shade(fur, 1.6), 0, 0.94, 0.17],
      ...pair(() => cone(0.12, 0.42, 4), fur, 0.17, 1.42, 0, 0, 0, -0.35), ...pair(() => cone(0.06, 0.24, 4), skin, 0.165, 1.4, 0.06, 0, 0, -0.35),
      ...pair(() => ball(0.055), 0xff3b4e, 0.1, 1.12, 0.23), ...pair(() => cone(0.03, 0.12, 4), 0xfff3d6, 0.06, 0.95, 0.27, P),
      ...pair(() => box(0.05, 0.18, 0.05), skin, 0.1, 0.64, 0),
    ]),
    wing(-1), wing(1),
  ]);
};

type SpiderOpts = { body: number; mark: number; eye: number; scale?: number; spikes?: number };
export const spider = ({ body, mark, eye, scale = 1, spikes = 0 }: SpiderOpts): Design => {
  const legs: Part[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = 0.32 - i * 0.22, yaw = -s * (0.55 - i * 0.37);
    const limb: Piece[] = [
      [cyl(0.05, 0.065, 0.55, 5).rotateZ(-s * 1.0).translate(s * 0.22, 0.14, 0), body],
      [ball(0.075).translate(s * 0.45, 0.29, 0), mark],
      [cyl(0.05, 0.012, 0.82, 5).rotateZ(s * 0.4).translate(s * 0.62, -0.1, 0), shade(body, 0.75)],
    ];
    for (const [g] of limb) g.rotateY(yaw);
    legs.push(part("leg", limb, [s * 0.2, 0.48, z], (i + (s > 0 ? 1 : 0)) % 2));
  }
  const spike: Piece[] = [];
  for (let i = 0; i < spikes; i++) spike.push([cone(0.08, 0.42, 4), mark, Math.sin(i * 2.4) * 0.28, 0.98 + Math.cos(i * 1.7) * 0.06, -0.25 - (i % 4) * 0.17, -0.5, 0, -Math.sin(i * 2.4) * 0.6]);
  return design("spider", [
    part("body", [
      [egg(0.34, 0.24, 0.34), body, 0, 0.52, 0.08], [egg(0.46, 0.42, 0.56), body, 0, 0.66, -0.62],
      [cone(0.19, 0.3, 4), mark, 0, 1.04, -0.5, P], [cone(0.19, 0.3, 4), mark, 0, 1.06, -0.78],
      ...spike,
    ]),
    part("head", [
      [egg(0.25, 0.2, 0.22), shade(body, 1.25), 0, 0, 0.08],
      ...pair(() => ball(0.065), eye, 0.08, 0.08, 0.27), ...pair(() => ball(0.038), eye, 0.18, 0.09, 0.22), ...pair(() => ball(0.03), eye, 0.04, 0.17, 0.22),
      ...pair(() => cone(0.05, 0.26, 4), 0xf1e9d8, 0.09, -0.16, 0.24, P - 0.35),
    ], [0, 0.55, 0.36]),
    ...legs,
  ], scale);
};

type SnakeOpts = { skin: number; belly: number; eye: number; scale?: number; hood?: boolean };
export const snake = ({ skin, belly, eye, scale = 1, hood }: SnakeOpts): Design => {
  // 4 mallas de 2 tramos cada una (menos draw calls, misma silueta).
  const at = (i: number): [number, number, number] => [Math.sin(i * 0.8) * 0.24, (0.23 - i * 0.02) * 0.9, 0.12 - i * 0.22];
  const segs = Array.from({ length: 4 }, (_, j) => {
    const base = at(j * 2);
    return part("seg", [0, 1].flatMap((n) => {
      const i = j * 2 + n, r = 0.23 - i * 0.02, [x, y, z] = at(i).map((v, k) => v - base[k]);
      return [[egg(r, r * 0.9, 0.24), i % 2 ? skin : shade(skin, 1.4), x, y, z] as Piece, [egg(r * 0.7, r * 0.3, 0.2), belly, x, y - r * 0.65, z] as Piece];
    }), base, j * 1.6);
  });
  return design("snake", [
    part("body", [
      [cyl(0.15, 0.2, 0.45), skin, 0, 0.38, 0.18, 0.45], [cyl(0.14, 0.15, 0.45), skin, 0, 0.72, 0.24, -0.15],
      [box(0.14, 0.62, 0.05), belly, 0, 0.55, 0.38, 0.15],
      ...(hood ? [[sheet([[0, -0.3], [0.5, 0.05], [0.42, 0.45], [0, 0.55], [-0.42, 0.45], [-0.5, 0.05]]), shade(skin, 1.3), 0, 0.72, 0.19] as Piece, ...pair(() => ball(0.08), eye, 0.24, 0.88, 0.21)] : []),
    ]),
    part("head", [
      [egg(0.22, 0.16, 0.3), skin, 0, 0, 0.08], [box(0.22, 0.07, 0.28), belly, 0, -0.11, 0.14],
      ...pair(() => ball(0.055), eye, 0.14, 0.06, 0.24),
      ...pair(() => cone(0.03, 0.16, 4), 0xfff8e1, 0.07, -0.18, 0.3, P),
      [box(0.03, 0.02, 0.3), 0xd9304f, 0, -0.08, 0.5],
      ...(hood ? pair(() => cone(0.06, 0.32, 4), 0xe9d8a6, 0.14, 0.22, -0.06, -0.7, 0, -0.3) : []),
    ], [0, 1.02, 0.24]),
    ...segs,
  ], scale);
};

export const rabbit = (fur: number, horn: number, scale = 1, extra: Piece[] = []): Design => {
  const belly = shade(fur, 1.5);
  return design("quad", [
    part("body", [[egg(0.34, 0.33, 0.44), fur, 0, 0.48, -0.08], [egg(0.22, 0.24, 0.2), belly, 0, 0.43, 0.22], ...extra]),
    part("head", [
      [egg(0.27, 0.25, 0.26), fur, 0, 0.04, 0.04], [egg(0.14, 0.1, 0.1), belly, 0, -0.06, 0.26], [ball(0.035), 0xe35d7a, 0, -0.02, 0.36],
      ...pair(() => egg(0.075, 0.36, 0.05), fur, 0.15, 0.48, -0.1, -0.35, 0, -0.2), ...pair(() => egg(0.035, 0.26, 0.02), 0xf3a6b5, 0.15, 0.48, -0.055, -0.35, 0, -0.2),
      ...pair(() => ball(0.05), 0xc21d3d, 0.14, 0.09, 0.24),
      [cone(0.075, 0.5, 6), horn, 0, 0.3, 0.38, 0.85], [ring(0.052, 0.014), shade(horn, 0.6), 0, 0.27, 0.34, -0.72],
    ], [0, 0.76, 0.28]),
    ...[[-0.2, 0.2, 0], [0.2, 0.2, 1], [-0.24, -0.3, 1], [0.24, -0.3, 0]].map(([x, z, ph]) => part("leg", [[egg(0.1, 0.17, z < 0 ? 0.18 : 0.1), fur, 0, -0.14, 0], [egg(0.09, 0.06, 0.17), belly, 0, -0.27, 0.07]], [x, 0.33, z], ph)),
    part("tail", [[ball(0.15, 1), belly, 0, 0, -0.08]], [0, 0.55, -0.48]),
  ], scale);
};

type WolfOpts = { fur: number; light: number; eye: number; scale?: number; lean?: number; extra?: Piece[]; headExtra?: Piece[]; collar?: number };
export const wolf = ({ fur, light, eye, scale = 1, lean = 1, extra = [], headExtra = [], collar }: WolfOpts): Design => design("quad", [
  part("body", [
    [box(0.55 * lean, 0.55, 0.75), fur, 0, 0.82, 0.2], [box(0.45 * lean, 0.4, 0.72), fur, 0, 0.78, -0.45], [box(0.58 * lean, 0.34, 0.34), light, 0, 0.72, 0.45],
    [box(0.3 * lean, 0.14, 1.1), shade(fur, 0.65), 0, 1.06, -0.2],
    ...(collar === undefined ? [] : [[box(0.62 * lean, 0.16, 0.2), collar, 0, 1.02, 0.55, 0.3] as Piece, [cone(0.09, 0.24, 4), collar, 0, 0.82, 0.68, P] as Piece]),
    ...extra,
  ]),
  part("head", [
    [box(0.42, 0.38, 0.4), fur, 0, 0.06, 0.08], [box(0.22, 0.18, 0.36), light, 0, -0.04, 0.4], [box(0.1, 0.07, 0.07), EYE, 0, 0.02, 0.6],
    [box(0.2, 0.06, 0.3), shade(light, 0.8), 0, -0.17, 0.34],
    ...pair(() => cone(0.11, 0.32, 4), fur, 0.15, 0.38, 0.02, -0.1, 0, -0.15),
    ...pair(() => box(0.09, 0.055, 0.03), eye, 0.11, 0.12, 0.29, 0, 0, 0.25),
    ...pair(() => cone(0.025, 0.1, 4), 0xfff8e1, 0.07, -0.14, 0.52, P),
    ...headExtra,
  ], [0, 1.08, 0.64]),
  ...[[-0.2, 0.4, 0], [0.2, 0.4, 1], [-0.19, -0.64, 1], [0.19, -0.64, 0]].map(([x, z, ph]) =>
    part("leg", [[box(0.17, 0.36, 0.22), fur, 0, -0.13, 0], [box(0.13, 0.32, 0.15), shade(fur, 0.8), 0, -0.45, -0.02], [box(0.18, 0.1, 0.25), light, 0, -0.63, 0.04]], [x, 0.68, z], ph)),
  part("tail", [[cone(0.17, 0.8, 5), fur, 0, 0.04, -0.38, -P / 2 - 0.2], [cone(0.09, 0.3, 5), light, 0, 0.13, -0.75, -P / 2 - 0.2]], [0, 0.9, -0.78]),
], scale);

export const moth = (body: number, wingC: number, spot: number): Design => {
  const wing = (s: number) => part("wing", [
    [sheet([[0, 0], [s * 0.3, 0.62], [s * 0.95, 0.72], [s * 1.05, 0.26], [s * 0.7, 0.02]]), wingC],
    [sheet([[0, 0], [s * 0.68, -0.05], [s * 0.72, -0.45], [s * 0.34, -0.6]]), shade(wingC, 0.7)],
    ...[[0.66, 0.42, 0.15], [0.48, -0.3, 0.09]].flatMap(([x, y, r]) => [-0.02, 0.02].flatMap((z) => [
      [ball(r), spot, s * x, y, z] as Piece, [ball(r * 0.5), EYE, s * x, y, z * (1 + r * 6)] as Piece,
    ])),
  ], [s * 0.1, 1.1, -0.05]);
  return design("fly", [
    part("body", [
      [egg(0.17, 0.18, 0.18), body, 0, 1.12, 0.04], [egg(0.14, 0.34, 0.14), shade(body, 0.7), 0, 0.72, -0.08],
      [ring(0.12, 0.03), spot, 0, 0.72, -0.07, P / 2], [egg(0.15, 0.14, 0.14), body, 0, 1.38, 0.12],
      ...pair(() => ball(0.07), 0xfff04d, 0.09, 1.4, 0.24),
      ...pair(() => cyl(0.012, 0.012, 0.45, 4), body, 0.17, 1.68, 0.1, 0, 0, -0.55), ...pair(() => ball(0.05), spot, 0.3, 1.87, 0.1),
    ]),
    wing(-1), wing(1),
  ]);
};

export const beetle = (shell: number, plate: number): Design => design("spider", [
  part("body", [
    [dome(0.55, 0.5, 9).scale(1, 0.95, 1.35), shell, 0, 0.36, -0.18], [cyl(0.52, 0.45, 0.14, 9).scale(1, 1, 1.35), plate, 0, 0.3, -0.18],
    [box(0.04, 0.04, 1.3), plate, 0, 0.89, -0.18],
    ...pair(() => cone(0.08, 0.24, 4), plate, 0.3, 0.84, -0.32, 0, 0, -0.45), ...pair(() => cone(0.07, 0.2, 4), plate, 0.26, 0.82, -0.66, -0.3, 0, -0.45),
  ]),
  part("head", [
    [box(0.4, 0.28, 0.3), plate, 0, 0, 0.1], [cone(0.09, 0.55, 5), 0xe9d8a6, 0, 0.26, 0.3, 0.65], [cone(0.05, 0.25, 4), 0xe9d8a6, 0, 0.4, 0.3, -0.3],
    ...pair(() => ball(0.055), 0xffb703, 0.17, 0.06, 0.25), ...pair(() => cone(0.045, 0.28, 4), shell, 0.13, -0.08, 0.34, P / 2, 0, 0.5),
  ], [0, 0.45, 0.55]),
  ...[-1, 1].flatMap((s) => [0.28, -0.15, -0.58].map((z, i) => part("leg", [
    [box(0.36, 0.11, 0.12), plate, s * 0.14, 0.02, 0, 0, 0, -s * 0.2], [box(0.1, 0.34, 0.1), shell, s * 0.34, -0.15, 0, 0, 0, s * 0.2],
  ], [s * 0.4, 0.31, z], (i + (s > 0 ? 1 : 0)) % 2))),
]);

/** Fuego vivo sin piernas: núcleo brillante, lenguas y ascuas que orbitan. */
export const wisp = (hot: number, core: number, scale = 1, extra: Part[] = []): Design => design("float", [
  part("body", [
    [ball(0.3, 1), core, 0, 0.9, 0], [cone(0.24, 0.62, 6), hot, 0, 1.33, -0.04, -0.15],
    [cone(0.3, 0.6, 6), hot, 0, 0.46, -0.04, P],
    ...pair(() => cone(0.11, 0.42, 4), hot, 0.27, 1.13, -0.05, 0, 0, -0.55),
    ...pair(() => egg(0.05, 0.1, 0.04), EYE, 0.11, 0.93, 0.29),
  ], [0, 0, 0], 0, true),
  part("spin", [0, 1, 2].map((i) => [ball(0.085), hot, Math.cos((i * P * 2) / 3) * 0.55, (i - 1) * 0.16, Math.sin((i * P * 2) / 3) * 0.55] as Piece), [0, 0.9, 0], 0, true),
  ...extra,
], scale);

/** Jefe de caps. 1-4: coloso de roca volcánica con corazón de fuego, sin piernas. */
export const ifrit = (): Design => {
  const rock = 0x33191c, crust = 0x57231c, fire = 0xff7b1c, gold = 0xffd23f;
  const arm = (s: number, ph: number) => part("arm", [
    [egg(0.26, 0.24, 0.26, 0), crust, s * 0.08, 0.02, 0], [cyl(0.14, 0.11, 0.5), rock, s * 0.14, -0.28, 0, 0, 0, s * 0.25],
    [cyl(0.24, 0.17, 0.55, 6), crust, s * 0.22, -0.72, 0.04], [ball(0.2), rock, s * 0.23, -1.08, 0.07],
    [ring(0.2, 0.045), fire, s * 0.22, -0.55, 0.03, P / 2], ...[-0.1, 0, 0.1].map((x) => [cone(0.045, 0.24, 4), gold, s * 0.23 + x, -1.28, 0.14, P] as Piece),
    [cone(0.11, 0.4, 4), fire, s * 0.18, 0.34, -0.04, 0, 0, -s * 0.5],
  ], [s * 0.68, 2.32, 0], ph);
  return design("float", [
    part("body", [
      [cyl(0.6, 0.34, 0.85, 7), rock, 0, 2.0, 0], [cyl(0.32, 0.26, 0.4, 6), crust, 0, 1.45, 0], [egg(0.66, 0.22, 0.36, 0), crust, 0, 2.38, -0.02],
      [cone(0.34, 0.7, 6), fire, 0, 0.92, 0, P], [cone(0.2, 0.55, 5), gold, 0, 0.55, -0.1, P + 0.25],
    ]),
    part("body", [
      [ball(0.19), gold, 0, 2.06, 0.43], [ring(0.27, 0.035), fire, 0, 2.06, 0.44],
      ...pair(() => box(0.05, 0.42, 0.04), fire, 0.24, 1.78, 0.42, -0.12, 0, 0.5), [box(0.05, 0.4, 0.04), fire, 0, 1.55, 0.32],
    ], [0, 0, 0], 0, true),
    part("head", [
      [egg(0.3, 0.33, 0.28, 0), rock, 0, 0, 0], [box(0.34, 0.14, 0.14), crust, 0, -0.2, 0.2],
      ...pair(() => cyl(0.08, 0.12, 0.42, 5), crust, 0.36, 0.17, 0, 0, 0, -1.05), ...pair(() => cone(0.08, 0.55, 5), 0x1c0e10, 0.55, 0.5, 0, 0, 0, -0.15),
    ], [0, 2.82, 0.12]),
    part("body", [
      ...pair(() => box(0.11, 0.055, 0.04), gold, 0.12, 2.87, 0.4, 0, 0, 0.3), [box(0.2, 0.035, 0.04), fire, 0, 2.69, 0.42],
      ...[-2, -1, 0, 1, 2].map((i) => [cone(0.15, 0.85 - Math.abs(i) * 0.14, 5), i % 2 ? gold : fire, i * 0.15, 3.36 - Math.abs(i) * 0.13, -0.1, -0.35, 0, -i * 0.22] as Piece),
    ], [0, 0, 0], 0, true),
    arm(-1, 1), arm(1, 0),
    part("spin", [0, 1, 2, 3].map((i) => [ball(0.14), i % 2 ? gold : fire, Math.cos((i * P) / 2) * 1.45, (i % 2) * 0.35, Math.sin((i * P) / 2) * 1.45] as Piece), [0, 1.6, 0], 0, true),
  ]);
};

/** Invocación: dragón de tormenta serpentino. */
export const stormDragon = (scale = 1): Design => {
  const hide = 0x1d4e89, pale = 0x8ecae6, bolt = 0x9ef7ff;
  const wing = (s: number) => part("wing", [
    [sheet([[0, 0], [s * 0.55, 0.85], [s * 1.55, 0.7], [s * 1.2, 0.2], [s * 1.0, 0.28], [s * 0.72, -0.14], [s * 0.45, 0.02], [s * 0.18, -0.35]]), 0x3a7bd5],
    [cyl(0.06, 0.04, 1.0, 4), hide, s * 0.28, 0.43, 0, 0, 0, -s * 0.58], [cyl(0.04, 0.02, 1.0, 4), hide, s * 1.05, 0.79, 0, 0, 0, s * 1.72],
  ], [s * 0.25, 1.65, -0.1]);
  return design("fly", [
    part("body", [
      [egg(0.36, 0.5, 0.36), hide, 0, 1.4, 0], [egg(0.22, 0.4, 0.16), pale, 0, 1.36, 0.26],
      [cyl(0.15, 0.22, 0.55), hide, 0, 1.95, 0.14, 0.4], [cone(0.26, 0.8, 6), hide, 0, 0.7, -0.14, P - 0.2], [cone(0.14, 0.6, 5), pale, 0, 0.3, -0.34, P + 0.65],
      ...[0, 1, 2].map((i) => [cone(0.07, 0.3, 4), bolt, 0, 1.95 - i * 0.35, -0.24 - i * 0.06, -0.9] as Piece),
    ]),
    part("head", [
      [egg(0.24, 0.2, 0.3), hide, 0, 0, 0.08], [box(0.22, 0.14, 0.32), pale, 0, -0.06, 0.36],
      ...pair(() => cone(0.07, 0.5, 4), bolt, 0.17, 0.25, -0.12, -0.8, 0, -0.35), ...pair(() => ball(0.055), 0xfff04d, 0.14, 0.07, 0.27),
    ], [0, 2.25, 0.3]),
    wing(-1), wing(1),
    part("spin", [0, 1, 2, 3].map((i) => [box(0.05, 0.35, 0.05), bolt, Math.cos((i * P) / 2) * 0.9, (i % 2) * 0.4, Math.sin((i * P) / 2) * 0.9, 0, 0, 0.6] as Piece), [0, 1.2, 0], 0, true),
  ], scale);
};

/** Invocación: torreta flotante de placas. */
export const construct = (): Design => design("float", [
  part("body", [
    [box(0.6, 0.5, 0.5), 0x8d99ae, 0, 0.9, 0], [box(0.66, 0.1, 0.56), 0x3d465c, 0, 1.14, 0], [box(0.66, 0.1, 0.56), 0x3d465c, 0, 0.66, 0],
    [cone(0.3, 0.34, 4), 0x3d465c, 0, 0.42, 0, P], [cyl(0.19, 0.19, 0.14, 8), 0x2b2d42, 0, 0.9, 0.29, P / 2],
    ...pair(() => box(0.16, 0.3, 0.32), 0x5c677d, 0.45, 0.9, 0),
  ]),
  part("body", [[ball(0.12, 1), 0x5ef2e0, 0, 0.9, 0.37], [cone(0.06, 0.24, 4), 0x5ef2e0, 0, 1.36, 0]], [0, 0, 0], 0, true),
  part("spin", [0, 1, 2, 3].map((i) => [box(0.12, 0.12, 0.12), 0x5ef2e0, Math.cos((i * P) / 2) * 0.72, 0, Math.sin((i * P) / 2) * 0.72, 0.7, 0.7, 0] as Piece), [0, 0.9, 0], 0, true),
]);

/** Modelo de reserva para ids sin diseño propio. */
export const generic = (c: number): Design => design("biped", [
  part("body", [[egg(0.34, 0.45, 0.28), c, 0, 0.95, 0]]),
  part("head", [[ball(0.27), shade(c, 1.35), 0, 0, 0], ...pair(() => box(0.08, 0.08, 0.04), EYE, 0.1, 0.02, 0.24)], [0, 1.6, 0]),
  ...[-1, 1].map((s) => part("leg", [[cyl(0.1, 0.09, 0.6), shade(c, 0.6), 0, -0.3, 0]], [s * 0.17, 0.6, 0], s > 0 ? 1 : 0)),
  ...[-1, 1].map((s) => part("arm", [[cyl(0.09, 0.08, 0.55), c, 0, -0.26, 0], [ball(0.11), shade(c, 1.35), 0, -0.55, 0]], [s * 0.43, 1.22, 0], s > 0 ? 0 : 1)),
]);
