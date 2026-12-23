// Decorado por capítulo y etapa (1-5): suelo, cielo y piezas instanciadas (una draw call por tipo de pieza).
import * as THREE from "three";
import { merge, rnd, type Part } from "./kit";

type Kind = "pine" | "tree" | "giant" | "rock" | "cliff" | "stalagmite" | "crystal" | "violet" | "mushroom" | "tuft" | "flower" | "pebble" | "hut" | "tent" | "banner" | "torii" | "lantern" | "web" | "barrel" | "pillar" | "ruin" | "fire" | "bone" | "stump" | "house";
type Band = "out" | "edge" | "in"; // fuera del camino, en el borde o sueltas por dentro (decoración baja)
type Theme = { sky: number; ground: [number, number]; path: [number, number]; light: [number, number, number]; props: [Kind, number, Band][]; strip?: number; seal?: boolean };

const cave: Theme = { sky: 0x14121f, ground: [0x3b3650, 0x4a4463], path: [0x5a5272, 0x4d4666], light: [0xd9d4ff, 0x241d3a, 2.2], props: [["cliff", 90, "out"], ["stalagmite", 110, "edge"], ["crystal", 46, "edge"], ["pebble", 200, "in"], ["mushroom", 40, "in"]] };
const forest: Theme = { sky: 0x9fd8d0, ground: [0x3f8f3a, 0x58a83f], path: [0xb98a4e, 0xa17440], light: [0xfff8e8, 0x39603a, 1.9], props: [["pine", 240, "out"], ["rock", 50, "edge"], ["tuft", 380, "in"], ["mushroom", 40, "in"], ["stump", 20, "edge"]] };
const dusk: Theme = { sky: 0x3a3760, ground: [0x2c5a4a, 0x376b50], path: [0x7b6450, 0x6b5542], light: [0xc7d2fe, 0x1e2a3a, 1.9], props: [["pine", 240, "out"], ["rock", 60, "edge"], ["tuft", 260, "in"], ["bone", 30, "in"]] };
const village: [Kind, number, Band][] = [["pine", 150, "out"], ["hut", 22, "edge"], ["lantern", 24, "edge"], ["tuft", 260, "in"]];

const THEMES: Record<string, Theme> = {
  "jura-cave": cave,
  "jura-bat-nest": { ...cave, sky: 0x0f1620, ground: [0x2f3a4a, 0x3c4a5c], path: [0x46566a, 0x3a485a] },
  "jura-spider-den": { ...cave, props: [["cliff", 90, "out"], ["web", 50, "edge"], ["stalagmite", 80, "edge"], ["pebble", 200, "in"]] },
  "jura-snake-pit": { ...cave, sky: 0x0e1a17, ground: [0x22443c, 0x2d564a], path: [0x3d6656, 0x335548], strip: 0x3fae7a },
  "jura-veldora-seal": { ...cave, sky: 0x1b1036, props: [["cliff", 90, "out"], ["violet", 110, "edge"], ["pillar", 24, "edge"], ["pebble", 160, "in"]], seal: true },
  "jura-spider-boss": { ...cave, sky: 0x1c0d18, ground: [0x3a2740, 0x4a3050], props: [["cliff", 90, "out"], ["web", 90, "edge"], ["bone", 90, "in"], ["stalagmite", 60, "edge"]] },
  "jura-forest": forest,
  "jura-moth-glade": { ...forest, sky: 0xc9d8f4, props: [["tree", 190, "out"], ["flower", 320, "in"], ["tuft", 220, "in"], ["mushroom", 60, "edge"]] },
  "jura-horn-hunt": { ...forest, ground: [0x5a9a35, 0x7cb846], props: [["tree", 160, "out"], ["rock", 30, "edge"], ["tuft", 480, "in"], ["flower", 100, "in"]] },
  "jura-goblin-village": { ...forest, props: village },
  "jura-goblin-rescue": { ...forest, sky: 0xe8a878, light: [0xffd9b0, 0x4a3020, 2], props: [...village, ["fire", 20, "edge"]] },
  "jura-wolf-pack": dusk,
  "jura-wolf-tracks": { ...dusk, sky: 0x6a5a86, props: [["pine", 240, "out"], ["rock", 60, "edge"], ["bone", 70, "in"], ["tuft", 240, "in"]] },
  "jura-wolf-night": { ...dusk, sky: 0x0d1130, light: [0x9fb4ff, 0x10142a, 1.8], props: [...village, ["fire", 26, "edge"]] },
  "jura-wolf-ridge": { ...dusk, ground: [0x5a5c66, 0x6d6f78], path: [0x857a6c, 0x756a5c], props: [["cliff", 70, "out"], ["rock", 110, "edge"], ["pine", 60, "out"], ["pebble", 240, "in"]] },
  "jura-wolf-lair": { ...dusk, sky: 0x15102b, light: [0xaab8ff, 0x120e24, 1.8], props: [["cliff", 80, "out"], ["bone", 130, "in"], ["rock", 60, "edge"], ["violet", 20, "edge"]] },
  "jura-dwargon-road": { ...forest, sky: 0xbfe0f2, path: [0xc9b58c, 0xb39e74], props: [["tree", 130, "out"], ["cliff", 40, "out"], ["rock", 60, "edge"], ["lantern", 30, "edge"], ["tuft", 300, "in"]] },
  "dwargon-brawl": { sky: 0x241710, ground: [0x6b4a30, 0x7a5636], path: [0x8a6440, 0x7d5938], light: [0xffe2b8, 0x2a1a10, 2.1], props: [["house", 30, "out"], ["barrel", 70, "edge"], ["pillar", 30, "edge"], ["lantern", 36, "edge"], ["pebble", 60, "in"]] },
  "dwargon-tunnels": { ...cave, sky: 0x17120e, ground: [0x4a3d32, 0x58493b], path: [0x6b5a48, 0x5d4e3e], light: [0xffe0b0, 0x241a12, 2], props: [["cliff", 100, "out"], ["pillar", 30, "edge"], ["lantern", 40, "edge"], ["pebble", 260, "in"], ["crystal", 20, "edge"]] },
  "jura-scorched-ruins": { sky: 0x5a3228, ground: [0x3d302c, 0x4d3b33], path: [0x5f4a3e, 0x524036], light: [0xffc9a0, 0x2a1410, 2], props: [["ruin", 80, "out"], ["stump", 60, "edge"], ["fire", 30, "edge"], ["pebble", 220, "in"], ["bone", 40, "in"]] },
  "shizu-flames": { sky: 0x3a0f0a, ground: [0x3a1d18, 0x4a241c], path: [0x6a3020, 0x58281c], light: [0xffb080, 0x300a05, 2.2], props: [["ruin", 50, "out"], ["fire", 120, "edge"], ["pebble", 140, "in"]] },
  "jura-ifrit-cavern": { ...cave, sky: 0x200806, ground: [0x3a2420, 0x452a24], path: [0x55302a, 0x4a2a24], light: [0xffb890, 0x3a0f08, 2.2], props: [["cliff", 90, "out"], ["stalagmite", 90, "edge"], ["fire", 60, "edge"], ["pebble", 160, "in"]], strip: 0xff5a14 },
  "jura-ogre-village": { ...forest, sky: 0xf0c9a0, props: [["tree", 120, "out"], ["house", 24, "edge"], ["torii", 8, "edge"], ["lantern", 26, "edge"], ["tuft", 260, "in"]] },
  "jura-ogre-raid": { ...forest, sky: 0xc8704c, light: [0xffc9a0, 0x3a2418, 2], props: [...village, ["fire", 36, "edge"], ["banner", 16, "edge"]] },
  "jura-ogre-shrine": { ...dusk, sky: 0x4a3c6e, props: [["pine", 180, "out"], ["torii", 16, "edge"], ["lantern", 50, "edge"], ["pillar", 20, "edge"], ["tuft", 220, "in"]] },
  "jura-orc-scouts": { ...forest, sky: 0xb0a890, ground: [0x5a7a35, 0x6c8a3e], props: [["pine", 150, "out"], ["banner", 30, "edge"], ["tent", 14, "edge"], ["stump", 40, "edge"], ["tuft", 260, "in"]] },
  "jura-orc-ambush": { ...forest, sky: 0x9ab4c0, props: [["pine", 170, "out"], ["rock", 90, "edge"], ["banner", 20, "edge"], ["tuft", 300, "in"]], strip: 0x3f8fd0 },
  "jura-treyni-grove": { ...forest, sky: 0xb8efd8, ground: [0x35955a, 0x4fb56a], light: [0xf4fff0, 0x2a6a4a, 2], props: [["giant", 46, "out"], ["tree", 90, "out"], ["flower", 280, "in"], ["mushroom", 70, "edge"], ["banner", 8, "edge"]] },
};

const cone = (r: number, h: number, s = 7) => new THREE.ConeGeometry(r, h, s);
const cyl = (a: number, b: number, h: number, s = 7) => new THREE.CylinderGeometry(a, b, h, s);
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const gem = (r: number) => new THREE.IcosahedronGeometry(r, 0);

const PROPS: Record<Kind, () => Part[]> = {
  pine: () => [[cyl(0.22, 0.32, 1.2, 6), 0x6b4a2b, 0, 0.6], [cone(1.5, 1.8), 0x1f6b3a, 0, 1.9], [cone(1.2, 1.7), 0x2a8044, 0, 2.8], [cone(0.8, 1.4), 0x379550, 0, 3.6]],
  tree: () => [[cyl(0.2, 0.35, 1.8, 6), 0x7a5636, 0, 0.9], [gem(1.3), 0x4aa04a, 0, 2.6], [gem(0.9), 0x63bb52, 0.7, 3.3], [gem(0.8), 0x3d8a44, -0.8, 2.9]],
  giant: () => [[cyl(0.7, 1.2, 4, 8), 0x6d4c30, 0, 2], [gem(3), 0x2f9a58, 0, 5.4], [gem(2), 0x52c06a, 1.8, 6.4], [gem(1.8), 0x7fd882, -1.8, 5]],
  rock: () => [[gem(0.6), 0x6f7580, 0, 0.25]],
  cliff: () => [[gem(2.2), 0x2c2838, 0, 0.8], [gem(1.5), 0x38334a, 0.6, 2.6], [gem(1), 0x453e58, -0.4, 3.9]],
  stalagmite: () => [[cone(0.55, 2.2, 6), 0x565070, 0, 1.1], [cone(0.3, 1.2, 6), 0x6a6388, 0.55, 0.6, 0.2]],
  crystal: () => [[cone(0.22, 1.3, 5), 0x5ff0ff, 0, 0.65], [cone(0.15, 0.85, 5), 0x9ff8ff, 0.3, 0.4, 0.1, 0, 0, -0.5], [gem(0.35), 0x2c2838, 0, 0.05]],
  violet: () => [[cone(0.3, 1.8, 5), 0xb78bff, 0, 0.9], [cone(0.18, 1.1, 5), 0xe0c8ff, 0.35, 0.5, 0.1, 0, 0, -0.5], [cone(0.16, 0.9, 5), 0x8b5cf6, -0.32, 0.4, 0, 0, 0, 0.5]],
  mushroom: () => [[cyl(0.06, 0.08, 0.3, 5), 0xf1e7d0, 0, 0.15], [cone(0.24, 0.22), 0x8b5cf6, 0, 0.4]],
  tuft: () => [0, 1, 2, 3, 4].map((i): Part => [cone(0.09, 0.6, 4), 0x74bd45, Math.cos(i * 1.3) * 0.18, 0.25, Math.sin(i * 1.3) * 0.18, Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4]),
  flower: () => [[cyl(0.02, 0.02, 0.3, 4), 0x3d8a44, 0, 0.15], [gem(0.1), 0xffc4e1, 0, 0.34], [gem(0.05), 0xffe45c, 0, 0.42]],
  pebble: () => [[gem(0.16), 0x77708c, 0, 0.05], [gem(0.1), 0x605a74, 0.22, 0.03, 0.1]],
  hut: () => [[cyl(1.3, 1.4, 1.4, 8), 0xb08a58, 0, 0.7], [cone(1.9, 1.4, 8), 0x8a5a30, 0, 2.1], [box(0.6, 0.9, 0.2), 0x3a2414, 0, 0.45, 1.35]],
  house: () => [[box(2.4, 1.6, 2), 0xd8c3a0, 0, 0.8], [cone(2.2, 1.2, 4), 0x7a2f2a, 0, 2.2, 0, 0, Math.PI / 4], [box(0.6, 1, 0.1), 0x3a2414, 0, 0.5, 1.02], [box(0.4, 0.4, 0.1), 0xffd27a, 0.7, 1, 1.02]],
  tent: () => [[cone(1.5, 1.9, 4), 0x7d6a45, 0, 0.95, 0, 0, Math.PI / 4], [box(0.1, 0.6, 0.1), 0x3a2414, 0, 2.1]],
  banner: () => [[cyl(0.06, 0.08, 2.8, 5), 0x4a3320, 0, 1.4], [box(0.9, 1.2, 0.05), 0x9a2f2a, 0.48, 2.1], [box(0.35, 0.35, 0.08), 0x1f1a14, 0.48, 2.1, 0, 0, 0, Math.PI / 4]],
  torii: () => [[cyl(0.14, 0.18, 2.6, 6), 0xc0392b, -1, 1.3], [cyl(0.14, 0.18, 2.6, 6), 0xc0392b, 1, 1.3], [box(3, 0.22, 0.3), 0xc0392b, 0, 2.65], [box(2.4, 0.16, 0.2), 0x8a241c, 0, 2.2]],
  lantern: () => [[cyl(0.07, 0.09, 1.3, 5), 0x5a5a60, 0, 0.65], [box(0.35, 0.35, 0.35), 0xffd27a, 0, 1.45], [cone(0.34, 0.25, 4), 0x44444a, 0, 1.75, 0, 0, Math.PI / 4]],
  web: () => [0, 1, 2, 3].map((i): Part => [box(2.4, 0.035, 0.035), 0xdcdce8, 0, 1.3, 0, 0, 0, (i * Math.PI) / 4]).concat([0.45, 0.9].map((r): Part => [new THREE.TorusGeometry(r, 0.018, 3, 8), 0xc8c8da, 0, 1.3])),
  barrel: () => [[cyl(0.38, 0.38, 0.9, 9), 0x8a5a30, 0, 0.45], [cyl(0.41, 0.41, 0.08, 9), 0x3a3a40, 0, 0.2], [cyl(0.41, 0.41, 0.08, 9), 0x3a3a40, 0, 0.7]],
  pillar: () => [[cyl(0.32, 0.4, 3, 8), 0x8d8798, 0, 1.5], [box(0.95, 0.25, 0.95), 0xa29cb0, 0, 3.05], [box(1, 0.3, 1), 0x6f6a7c, 0, 0.15]],
  ruin: () => [[box(1.6, 1.4, 0.4), 0x5b4a42, 0, 0.7], [box(0.5, 2.6, 0.5), 0x6a564c, -0.8, 1.3], [box(0.7, 0.4, 0.5), 0x4a3b34, 0.9, 0.2, 0.4, 0, 0.5]],
  fire: () => [[box(0.8, 0.14, 0.18), 0x2a1a10, 0, 0.1, 0, 0, 0.8], [box(0.8, 0.14, 0.18), 0x2a1a10, 0, 0.1, 0, 0, -0.8], [cone(0.3, 0.9, 5), 0xff6a14, 0, 0.55], [cone(0.18, 0.6, 5), 0xffd23f, 0.12, 0.45, 0.1], [cone(0.14, 0.45, 5), 0xffb020, -0.18, 0.4, -0.05]],
  bone: () => [[cyl(0.05, 0.05, 0.7, 5), 0xe8e0cc, 0, 0.06, 0, 0, 0, Math.PI / 2], [gem(0.09), 0xe8e0cc, 0.35, 0.07], [gem(0.09), 0xe8e0cc, -0.35, 0.07], [gem(0.18), 0xddd3bc, 0.2, 0.14, 0.35]],
  stump: () => [[cyl(0.45, 0.55, 0.55, 8), 0x5a3e28, 0, 0.27], [cyl(0.44, 0.44, 0.04, 8), 0xc9a06c, 0, 0.56]],
};

export const themeOf = (stageId: string): Theme => THEMES[stageId] ?? forest;

/** Suelo y decorado de un mapa de `length` x `2*half` unidades; el jugador avanza hacia -z. `lit` = material con color por vértice. */
export const buildScenery = (scene: THREE.Scene, stageId: string, length: number, half: number, lit: THREE.Material): Theme => {
  const theme = themeOf(stageId);
  const sides = 14, len = length + 44, width = (half + sides) * 2;
  const ground = new THREE.PlaneGeometry(width, len, Math.ceil(width), Math.ceil(len));
  ground.rotateX(-Math.PI / 2); ground.translate(0, 0, -len / 2 + 22);
  const pos = ground.attributes.position, colors = new Float32Array(pos.count * 3), c = new THREE.Color(), road = new THREE.Color();
  const [g1, g2] = theme.ground.map((v) => new THREE.Color(v)), [p1, p2] = theme.path.map((v) => new THREE.Color(v));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const n = 0.5 + 0.25 * Math.sin(x * 0.7 + z * 0.23) * Math.cos(z * 0.41) + 0.25 * (rnd(i) - 0.5);
    const inside = THREE.MathUtils.clamp((half + Math.sin(z * 0.19) * 0.7 - Math.abs(x)) / 2.2, 0, 1);
    c.copy(g1).lerp(g2, n).lerp(road.copy(p1).lerp(p2, n), inside);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  ground.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  ground.deleteAttribute("uv");
  scene.add(new THREE.Mesh(ground, lit));

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  theme.props.forEach(([kind, total, band], n) => {
    const count = Math.max(1, Math.round(total * (len / 110))); // densidad pensada para ~110 u de largo
    const inst = new THREE.InstancedMesh(merge(PROPS[kind]()), lit, count);
    for (let i = 0; i < count; i++) {
      const k = n * 977 + i * 1.7, side = i % 2 ? 1 : -1;
      const x = band === "in" ? (rnd(k) - 0.5) * half * 2 : side * (half + (band === "edge" ? 1.1 + rnd(k) * 2 : 3.6 + rnd(k) * (sides - 5)));
      const z = 20 - ((i + rnd(k + 0.7)) / count) * len;
      const size = (band === "in" ? 0.55 : 0.75) + rnd(k + 0.3) * 0.5;
      const flat = kind === "house" || kind === "torii" || kind === "web"; // piezas con frente: poca rotación
      inst.setMatrixAt(i, m.compose(p.set(x, 0, z), q.setFromAxisAngle(up, flat ? (rnd(k + 0.5) - 0.5) * 0.5 - side * 0.35 : rnd(k + 0.5) * 6.28), s.setScalar(size)));
    }
    scene.add(inst);
  });

  if (theme.strip !== undefined) { // río, foso o lava a ambos lados
    const water = new THREE.MeshBasicMaterial({ color: theme.strip, transparent: true, opacity: 0.75, depthWrite: false });
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.6, len), water);
      strip.rotation.x = -Math.PI / 2; strip.position.set(side * (half + 0.9), 0.04, -len / 2 + 22);
      scene.add(strip);
    }
  }
  if (theme.seal) { // el sello de Veldora, al fondo de la cámara
    const seal = new THREE.MeshBasicMaterial({ color: 0x9d7bff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    for (const r of [3, 5, 6.5]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.18, 6 + Math.round(r) * 2), seal);
      ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.05, -length + 6);
      scene.add(ring);
    }
  }
  return theme;
};
