// Decorado por etapa: suelo, cielo y piezas instanciadas (una draw call por tipo de pieza). Los capítulos 6 a 17 están en themesLate.ts.
import * as THREE from "three";
import { merge, rnd } from "./kit";
import { PROPS, type Kind } from "./props";
import { LATE_THEMES } from "./themesLate";

// fuera del camino, en el borde, sueltas por dentro (decoración baja) o en fila regular a ambos lados (muros y gradas)
type Band = "out" | "edge" | "in" | "wall";
export type Theme = {
  sky: number; ground: [number, number]; path: [number, number]; light: [number, number, number]; props: [Kind, number, Band][];
  strip?: number; // río, foso o lava a ambos lados
  seal?: boolean | number; // círculos mágicos al fondo (number: su color)
  tile?: boolean; // suelo de baldosas (salones y plazas)
  carpet?: number; // alfombra central
  sun?: number; // color de la luz direccional
  fog?: [number, number];
  motes?: [color: number, speed: number]; // nieve, pétalos, ascuas...: speed > 0 sube, < 0 cae
  landmark?: [Kind, number]; // pieza grande al fondo del mapa (con su escala)
};

const cave: Theme = { sky: 0x14121f, ground: [0x3b3650, 0x4a4463], path: [0x5a5272, 0x4d4666], light: [0xd9d4ff, 0x241d3a, 2.2], props: [["cliff", 90, "out"], ["stalagmite", 110, "edge"], ["crystal", 46, "edge"], ["pebble", 200, "in"], ["mushroom", 40, "in"]] };
const forest: Theme = { sky: 0x9fd8d0, ground: [0x3f8f3a, 0x58a83f], path: [0xb98a4e, 0xa17440], light: [0xfff8e8, 0x39603a, 1.9], props: [["pine", 240, "out"], ["rock", 50, "edge"], ["tuft", 380, "in"], ["mushroom", 40, "in"], ["stump", 20, "edge"]] };
const dusk: Theme = { sky: 0x3a3760, ground: [0x2c5a4a, 0x376b50], path: [0x7b6450, 0x6b5542], light: [0xc7d2fe, 0x1e2a3a, 1.9], props: [["pine", 240, "out"], ["rock", 60, "edge"], ["tuft", 260, "in"], ["bone", 30, "in"]] };
const village: [Kind, number, Band][] = [["pine", 150, "out"], ["hut", 22, "edge"], ["lantern", 24, "edge"], ["tuft", 260, "in"]];

export const THEMES: Record<string, Theme> = {
  ...LATE_THEMES,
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

const themeOf = (stageId: string): Theme => THEMES[stageId] ?? forest;

const GLOW = new Set<Kind>(["beam", "ward", "orb"]); // luz: translúcida, sin iluminación

/**
 * Suelo y decorado de un mapa de `length` x `2*half` unidades; el jugador avanza hacia -z. `lit` = material con color por vértice.
 * `tick` mueve las partículas de ambiente; `setLow` (calidad baja) las oculta y quita la mitad del decorado suelto.
 */
export const buildScenery = (scene: THREE.Scene, stageId: string, length: number, half: number, lit: THREE.Material) => {
  const theme = themeOf(stageId);
  const sides = 14, len = length + 44, width = (half + sides) * 2;
  let ground: THREE.BufferGeometry = new THREE.PlaneGeometry(width, len, Math.ceil(width), Math.ceil(len));
  ground.rotateX(-Math.PI / 2); ground.translate(0, 0, -len / 2 + 22);
  const flat = theme.tile || theme.carpet !== undefined; // baldosas y alfombra: color por cara, sin difuminar
  if (flat) ground = ground.toNonIndexed();
  const pos = ground.attributes.position, colors = new Float32Array(pos.count * 3), c = new THREE.Color(), road = new THREE.Color();
  const [g1, g2] = theme.ground.map((v) => new THREE.Color(v)), [p1, p2] = theme.path.map((v) => new THREE.Color(v)), carpet = new THREE.Color(theme.carpet ?? 0);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), z = pos.getZ(i), seed = i;
    if (flat) { // centro de la celda (6 vértices por cara)
      const j = i - (i % 6);
      x = (pos.getX(j) + pos.getX(j + 1)) / 2; z = (pos.getZ(j) + pos.getZ(j + 1)) / 2; seed = j;
    }
    const n = 0.5 + 0.25 * Math.sin(x * 0.7 + z * 0.23) * Math.cos(z * 0.41) + 0.25 * (rnd(seed) - 0.5);
    const inside = THREE.MathUtils.clamp((half + (theme.tile ? 0 : Math.sin(z * 0.19) * 0.7) - Math.abs(x)) / 2.2, 0, 1);
    c.copy(g1).lerp(g2, n).lerp(road.copy(p1).lerp(p2, theme.tile ? (Math.floor(x / 2) + Math.floor(z / 2)) & 1 : n), theme.tile ? Math.ceil(inside) : inside);
    if (theme.carpet !== undefined && Math.abs(x) < 2.6) c.copy(carpet).multiplyScalar(Math.abs(x) > 2 ? 1.5 : 1);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  ground.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  ground.deleteAttribute("uv");
  scene.add(new THREE.Mesh(ground, lit));

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  const loose: THREE.InstancedMesh[] = [];
  const glow = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending });
  theme.props.forEach(([kind, total, band], n) => {
    const count = Math.max(1, Math.round(total * (len / 110))); // densidad pensada para ~110 u de largo
    const inst = new THREE.InstancedMesh(merge(PROPS[kind]()), GLOW.has(kind) ? glow() : kind === "cloud" ? new THREE.MeshBasicMaterial({ vertexColors: true }) : lit, count);
    for (let i = 0; i < count; i++) {
      const k = n * 977 + i * 1.7, side = i % 2 ? 1 : -1;
      let x = band === "in" ? (rnd(k) - 0.5) * half * 2 : side * (half + (band === "edge" ? 1.1 + rnd(k) * 2 : 3.6 + rnd(k) * (sides - 5)));
      let z = 20 - ((i + rnd(k + 0.7)) / count) * len;
      let size = (band === "in" ? 0.55 : 0.75) + rnd(k + 0.3) * 0.5;
      const front = kind === "house" || kind === "torii" || kind === "web" || kind === "stall"; // piezas con frente: poca rotación
      let turn = front ? (rnd(k + 0.5) - 0.5) * 0.5 - side * 0.35 : rnd(k + 0.5) * 6.28;
      if (band === "wall") { x = side * (half + 2.2); z = 20 - (Math.floor(i / 2) + 0.5) * (len / Math.ceil(count / 2)); size = 1; turn = (-side * Math.PI) / 2; }
      inst.setMatrixAt(i, m.compose(p.set(x, 0, z), q.setFromAxisAngle(up, turn), s.setScalar(size)));
    }
    if (band === "in") loose.push(inst);
    scene.add(inst);
  });

  if (theme.landmark) {
    const [kind, size] = theme.landmark;
    const big = new THREE.Mesh(merge(PROPS[kind]()), lit);
    big.position.set(0, 0, -length - 4); big.scale.setScalar(size);
    scene.add(big);
  }
  if (theme.strip !== undefined) { // río, foso o lava a ambos lados
    const water = new THREE.MeshBasicMaterial({ color: theme.strip, transparent: true, opacity: 0.75, depthWrite: false });
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.6, len), water);
      strip.rotation.x = -Math.PI / 2; strip.position.set(side * (half + 0.9), 0.04, -len / 2 + 22);
      scene.add(strip);
    }
  }
  if (theme.seal !== undefined) { // círculos mágicos al fondo de la cámara (el sello de Veldora, barreras...)
    const seal = new THREE.MeshBasicMaterial({ color: theme.seal === true ? 0x9d7bff : Number(theme.seal), transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    for (const r of [3, 5, 6.5]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.18, 6 + Math.round(r) * 2), seal);
      ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.05, -length + 6);
      scene.add(ring);
    }
  }

  // Ambiente: dos copias apiladas de la misma nube de puntos que se desplazan en bloque (una draw call, sin tocar vértices).
  let motes: THREE.Points | undefined;
  const H = 9;
  if (theme.motes) {
    const points = new Float32Array(260 * 3);
    for (let i = 0; i < 130; i++) {
      const x = (rnd(i + 0.1) - 0.5) * 30, y = rnd(i + 0.2) * H, z = (rnd(i + 0.3) - 0.5) * 34;
      points.set([x, y, z], i * 3); points.set([x, y + H, z], (i + 130) * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(points, 3));
    motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: theme.motes[0], size: 0.13, transparent: true, opacity: 0.85, depthWrite: false }));
    motes.frustumCulled = false;
    scene.add(motes);
  }

  return {
    theme,
    /** `t` en segundos; `camZ` para que la nube acompañe a la cámara. */
    tick: (t: number, camZ: number) => {
      if (!motes) return;
      const offset = (t * theme.motes![1]) % H;
      motes.position.set(0, offset > 0 ? offset - H : offset, camZ - 16);
    },
    setLow: (low: boolean) => {
      for (const inst of loose) inst.count = low ? Math.ceil(inst.instanceMatrix.count / 2) : inst.instanceMatrix.count;
      if (motes) motes.visible = !low;
    },
  };
};
