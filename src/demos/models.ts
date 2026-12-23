// Modelos low-poly originales generados por código, con animación procedural. Sin assets externos.
import * as THREE from "three";
import { merge, type Part } from "../arena3d/kit";
import type { EnemyKind } from "./logic";

export { merge, type Part };

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const ball = (r: number, detail = 0) => new THREE.IcosahedronGeometry(r, detail);
const cone = (r: number, h: number, s = 6) => new THREE.ConeGeometry(r, h, s);
const cyl = (a: number, b: number, h: number, s = 7) => new THREE.CylinderGeometry(a, b, h, s);

export interface Rig {
  root: THREE.Group; body: THREE.Group; mat: THREE.MeshLambertMaterial; height: number;
  limbs: THREE.Object3D[]; // [piernaI, piernaD, brazoI, brazoD] o 4 patas + cola
  blob?: THREE.Mesh;
}

const rig = (height: number) => {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const limbs: THREE.Object3D[] = [];
  const add = (parts: Part[], x = 0, y = 0, z = 0, limb = false) => {
    const m = new THREE.Mesh(merge(parts), mat);
    m.position.set(x, y, z);
    body.add(m);
    if (limb) limbs.push(m);
    return m;
  };
  return { r: { root, body, mat, height, limbs } as Rig, add };
};

/** Héroe: forma humana de un slime. Capucha-gota turquesa, túnica índigo y fajín naranja. */
const hero = (): Rig => {
  const { r, add } = rig(2);
  const skin = 0xf7d9c4, slime = 0x4fe3d6, coat = 0x343a8f, trim = 0xf59e42, dark = 0x1e1b3a;
  add([
    [cyl(0.24, 0.42, 0.72), coat, 0, 0.93, 0],
    [cyl(0.3, 0.3, 0.12), trim, 0, 0.8, 0],
    [box(0.12, 0.45, 0.05), trim, 0.1, 0.55, -0.34, 0.25],
    [cyl(0.3, 0.2, 0.14), 0xe8f7ff, 0, 1.33, 0],
  ]);
  add([
    [ball(0.33, 1), skin, 0, 1.66, 0.03],
    [new THREE.SphereGeometry(0.39, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52), slime, 0, 1.73, -0.02, -0.35],
    [ball(0.3, 1), slime, 0, 1.6, -0.14],
    [cone(0.12, 0.42, 6), slime, 0, 2.14, -0.12, -0.55],
    [ball(0.07), 0xc9fff8, 0, 2.3, -0.24],
    [box(0.07, 0.11, 0.03), dark, -0.12, 1.66, 0.34],
    [box(0.07, 0.11, 0.03), dark, 0.12, 1.66, 0.34],
  ]);
  for (const s of [-1, 1]) add([[cyl(0.11, 0.09, 0.56), dark, 0, -0.27, 0], [box(0.2, 0.12, 0.3), 0x3b2f5c, 0, -0.56, 0.05]], s * 0.17, 0.62, 0, true);
  for (const s of [-1, 1]) add([[cyl(0.1, 0.13, 0.5), coat, 0, -0.22, 0], [ball(0.13, 1), slime, 0, -0.54, 0]], s * 0.38, 1.24, 0, true);
  // forma slime, visible al esquivar
  const blob = new THREE.Mesh(merge([
    [new THREE.SphereGeometry(0.6, 12, 8), slime, 0, 0.42, 0],
    [box(0.09, 0.15, 0.04), dark, -0.18, 0.5, 0.57], [box(0.09, 0.15, 0.04), dark, 0.18, 0.5, 0.57],
  ]), r.mat);
  blob.scale.y = 0.75; blob.visible = false; r.root.add(blob); r.blob = blob;
  return r;
};

const wolf = (): Rig => {
  const { r, add } = rig(1.4);
  const fur = 0x4b5268, light = 0x8b93a8;
  add([
    [box(0.55, 0.55, 0.75), fur, 0, 0.75, 0.2],
    [box(0.45, 0.42, 0.7), fur, 0, 0.72, -0.42],
    [box(0.6, 0.35, 0.3), light, 0, 0.92, 0.45],
  ]);
  add([
    [box(0.42, 0.38, 0.42), fur, 0, 1.05, 0.75],
    [box(0.24, 0.2, 0.34), light, 0, 0.96, 1.08],
    [cone(0.1, 0.28, 4), fur, -0.15, 1.34, 0.68], [cone(0.1, 0.28, 4), fur, 0.15, 1.34, 0.68],
    [box(0.08, 0.06, 0.03), 0xff5533, -0.11, 1.11, 0.97], [box(0.08, 0.06, 0.03), 0xff5533, 0.11, 1.11, 0.97],
  ]);
  for (const [x, z] of [[-0.2, 0.4], [0.2, 0.4], [-0.2, -0.6], [0.2, -0.6]]) add([[box(0.16, 0.58, 0.18), fur, 0, -0.27, 0], [box(0.18, 0.1, 0.24), light, 0, -0.55, 0.03]], x, 0.6, z, true);
  add([[cone(0.16, 0.75, 5), light, 0, 0, -0.36, -Math.PI / 2]], 0, 0.9, -0.72, true);
  return r;
};

const humanoid = (o: { skin: number; cloth: number; h: number; w: number; weapon: Part[]; extra?: Part[] }): Rig => {
  const { r, add } = rig(o.h);
  const { skin, cloth, w } = o;
  add([
    [cyl(0.3 * w, 0.34 * w, 0.62), cloth, 0, 0.86, 0],
    [cyl(0.36 * w, 0.4 * w, 0.2), 0x5b3a22, 0, 0.55, 0],
  ]);
  add([
    [ball(0.32, 0), skin, 0, 1.45, 0.04],
    [cone(0.09, 0.4, 4), skin, -0.38, 1.5, 0, 0, 0, 1.3], [cone(0.09, 0.4, 4), skin, 0.38, 1.5, 0, 0, 0, -1.3],
    [box(0.08, 0.06, 0.03), 0xffd84d, -0.11, 1.5, 0.34], [box(0.08, 0.06, 0.03), 0xffd84d, 0.11, 1.5, 0.34],
    ...(o.extra ?? []),
  ]);
  for (const s of [-1, 1]) add([[box(0.17 * w, 0.5, 0.2), skin, 0, -0.24, 0]], s * 0.16 * w, 0.5, 0, true);
  for (const s of [-1, 1]) add([[box(0.15 * w, 0.55, 0.17), skin, 0, -0.23, 0], ...(s > 0 ? o.weapon : [])], s * 0.42 * w, 1.12, 0, true);
  r.body.scale.setScalar(o.h / 1.75);
  return r;
};

export const buildHero = hero;
export const buildEnemy = (kind: EnemyKind): Rig => {
  if (kind === "wolf") return wolf();
  if (kind === "goblin") return humanoid({ skin: 0xb5d63a, cloth: 0x9c4a24, h: 1.85, w: 1.15, weapon: [[cyl(0.11, 0.05, 0.6), 0x6b4423, 0, -0.55, 0.25, 1.3]] });
  if (kind === "orc") return humanoid({
    skin: 0xc4876b, cloth: 0x52525b, h: 2.3, w: 1.45,
    weapon: [[cyl(0.06, 0.06, 1.0), 0x57402c, 0, -0.55, 0.3, 1.2], [box(0.08, 0.5, 0.42), 0xb8bec9, 0, -0.38, 0.8, 1.2]],
    extra: [[cone(0.06, 0.2, 4), 0xfff3d6, -0.14, 1.36, 0.34], [cone(0.06, 0.2, 4), 0xfff3d6, 0.14, 1.36, 0.34], [box(0.3, 0.16, 0.12), 0xd69a80, 0, 1.4, 0.32]],
  });
  return humanoid({
    skin: 0x9a5a7a, cloth: 0x3f2a2a, h: 3.6, w: 1.65,
    weapon: [[cyl(0.08, 0.08, 1.5), 0x3b2a1c, 0, -0.55, 0.45, 1.2], [box(0.12, 0.85, 0.65), 0x9ca3af, 0, -0.3, 1.2, 1.2]],
    extra: [
      [ball(0.27), 0x8b8f99, -0.62, 1.22, 0], [ball(0.27), 0x8b8f99, 0.62, 1.22, 0],
      [cyl(0.34, 0.34, 0.12), 0xfbbf24, 0, 1.72, 0.02],
      [cone(0.1, 0.34, 4), 0xf5e9d0, -0.25, 1.9, 0.02, 0, 0, 0.5], [cone(0.1, 0.34, 4), 0xf5e9d0, 0.25, 1.9, 0.02, 0, 0, -0.5],
      [box(0.8, 0.9, 0.08), 0x7f1d1d, 0, 0.75, -0.36, 0.15],
    ],
  });
};

export interface Pose { walk: number; moving: boolean; swing: number; step: number; windup: number; dodge: boolean; die: number }

/** Pose procedural: andar, atacar, preparar golpe, esquivar (héroe en forma slime) y morir. */
export const animate = (r: Rig, kind: "hero" | EnemyKind, p: Pose): void => {
  const s = p.moving ? Math.sin(p.walk) : 0;
  const L = r.limbs, b = r.body;
  if (kind === "wolf") {
    L[0].rotation.x = s * 0.8; L[1].rotation.x = -s * 0.8; L[2].rotation.x = -s * 0.8; L[3].rotation.x = s * 0.8;
    L[4].rotation.y = Math.sin(p.walk * 0.5) * 0.35;
    b.rotation.x = p.windup > 0 ? -0.35 * p.windup : 0;
    b.position.z = p.swing > 0 ? Math.sin(p.swing * Math.PI) * 0.8 : 0;
  } else {
    L[0].rotation.x = s * 0.7; L[1].rotation.x = -s * 0.7;
    L[2].rotation.set(-s * 0.5, 0, -0.12); L[3].rotation.set(s * 0.5, 0, 0.12);
    b.rotation.set(0, 0, 0);
    if (p.windup > 0) { L[3].rotation.x = -2.6 * p.windup; b.rotation.x = -0.18 * p.windup; }
    if (p.swing > 0) {
      const k = 1 - p.swing; // 0 → 1
      if (p.step === 2) { L[2].rotation.x = L[3].rotation.x = -2.8 + k * 3.4; b.rotation.x = -0.2 + k * 0.6; }
      else { const arm = L[p.step === 1 ? 2 : 3]; arm.rotation.x = -2 + k * 1.2; b.rotation.y = (p.step === 1 ? -1 : 1) * (0.6 - k * 1.2); }
    }
  }
  b.position.y = p.moving ? Math.abs(Math.cos(p.walk)) * 0.07 : Math.sin(p.walk * 0.3) * 0.02;
  if (r.blob) {
    r.blob.visible = p.dodge; b.visible = !p.dodge;
    r.blob.scale.set(1, 0.75 + Math.sin(p.walk * 2) * 0.1, 1.25);
  }
  if (p.die > 0) { // cae de lado y se hunde
    b.rotation.z = Math.min(1, p.die * 2.5) * 1.5;
    r.root.position.y -= Math.max(0, p.die - 0.55) * 1.6;
  }
};
