// Geometría del plano de combate. En 2D nadie tiene `z` (vale 0) y todo se reduce a distancias sobre x.
export type Planar = { x: number; z?: number };
// Zona de un ataque con aviso en 3D: cápsula del segmento a-b con radio r (a = b: círculo).
export type Zone = { ax: number; az: number; bx: number; bz: number; r: number };

export const zOf = (p: Planar): number => p.z ?? 0;
export const dist = (a: Planar, b: Planar): number => Math.hypot(a.x - b.x, zOf(a) - zOf(b));

export const segDist = (p: Planar, ax: number, az: number, bx: number, bz: number): number => {
  const dx = bx - ax, dz = bz - az, len = dx * dx + dz * dz;
  const t = len ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (zOf(p) - az) * dz) / len)) : 0;
  return Math.hypot(p.x - ax - dx * t, zOf(p) - az - dz * t);
};

export const inZone = (p: Planar, zone: Zone): boolean => segDist(p, zone.ax, zone.az, zone.bx, zone.bz) <= zone.r;

// Hacia dónde mira: en 2D, izquierda o derecha; en 3D, el vector faceX/faceZ.
export const heading = (actor: { facing: 1 | -1; faceX?: number; faceZ?: number }): { x: number; z: number } =>
  actor.faceZ === undefined ? { x: actor.facing, z: 0 } : { x: actor.faceX ?? actor.facing, z: actor.faceZ };

export const face = (actor: { z?: number; facing: 1 | -1; faceX?: number; faceZ?: number }, dx: number, dz = 0): void => {
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) return;
  if (dx !== 0) actor.facing = dx > 0 ? 1 : -1;
  if (actor.z !== undefined) { actor.faceX = dx / len; actor.faceZ = dz / len; }
};
