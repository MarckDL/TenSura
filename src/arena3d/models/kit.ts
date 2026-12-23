// Primitivas low-poly: cada modelo es una lista de partes móviles; cada parte se fusiona en una sola geometría con color por vértice.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Piece = [geo: THREE.BufferGeometry, color: number, x?: number, y?: number, z?: number, rx?: number, ry?: number, rz?: number];
/** Cómo se mueve una parte (ver animate.ts). "alt" solo se ve al esquivar. */
export type Role = "body" | "head" | "leg" | "arm" | "tail" | "wing" | "seg" | "spin" | "alt";
export type Part = { role: Role; at: [number, number, number]; pieces: Piece[]; ph: number; glow: boolean };
export type Style = "biped" | "quad" | "blob" | "fly" | "snake" | "spider" | "float";
export type Design = { style: Style; scale: number; parts: Part[] };

export const part = (role: Role, pieces: Piece[], at: [number, number, number] = [0, 0, 0], ph = 0, glow = false): Part => ({ role, at, pieces, ph, glow });
/** Funde las partes que se mueven igual (cuerpo, órbitas y patas de araña del mismo lado y fase): una draw call por grupo. */
export const compact = ({ style, parts }: Design): Part[] => {
  const groups = new Map<string, Part[]>();
  parts.forEach((p, i) => {
    const key = p.role === "body" ? `body${p.glow}` : p.role === "spin" ? `spin${p.glow}${p.ph}${p.at}`
      : p.role === "leg" && style === "spider" ? `leg${p.glow}${p.ph}${Math.sign(p.at[0])}` : `${i}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  });
  return [...groups.values()].map((list) => {
    if (list.length === 1) return list[0];
    const at = [0, 1, 2].map((k) => list.reduce((sum, p) => sum + p.at[k], 0) / list.length) as Part["at"];
    const pieces = list.flatMap((p) => p.pieces.map(([g, c, x = 0, y = 0, z = 0, rx, ry, rz]): Piece => [g, c, x + p.at[0] - at[0], y + p.at[1] - at[1], z + p.at[2] - at[2], rx, ry, rz]));
    return { ...list[0], at, pieces };
  });
};

export const design = (style: Style, parts: Part[], scale = 1): Design => ({ style, parts, scale });

export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const ball = (r: number, detail = 0) => new THREE.IcosahedronGeometry(r, detail);
export const cone = (r: number, h: number, s = 6) => new THREE.ConeGeometry(r, h, s);
export const cyl = (a: number, b: number, h: number, s = 7) => new THREE.CylinderGeometry(a, b, h, s);
export const dome = (r: number, cover = 0.52, s = 10) => new THREE.SphereGeometry(r, s, 6, 0, Math.PI * 2, 0, Math.PI * cover);
export const ring = (r: number, t: number) => new THREE.TorusGeometry(r, t, 4, 12);
/** Elipsoide facetado. */
export const egg = (sx: number, sy: number, sz: number, detail = 1) => new THREE.IcosahedronGeometry(1, detail).scale(sx, sy, sz);
/** Membrana/aleta plana de dos caras a partir de puntos [x, y] (abanico desde el primero). */
export const sheet = (pts: [number, number][]) => {
  const v: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const tri = [pts[0], pts[i], pts[i + 1]];
    for (const [x, y] of [...tri, tri[0], tri[2], tri[1]]) v.push(x, y, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
};

/** Par simétrico en x (refleja también los giros y/z). */
export const pair = (geo: () => THREE.BufferGeometry, color: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): Piece[] =>
  [[geo(), color, -x, y, z, rx, -ry, -rz], [geo(), color, x, y, z, rx, ry, rz]];

export const shade = (color: number, f: number): number => new THREE.Color(color).multiplyScalar(f).getHex();

export const merge = (pieces: Piece[]): THREE.BufferGeometry => {
  const list = pieces.map(([g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0]) => {
    const n = g.index ? g.toNonIndexed() : g.clone();
    g.dispose();
    n.deleteAttribute("uv");
    n.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    const c = new THREE.Color(color), a = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
    n.setAttribute("color", new THREE.BufferAttribute(a, 3));
    return n;
  });
  const out = mergeGeometries(list);
  list.forEach((g) => g.dispose());
  return out;
};
