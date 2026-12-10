// Lógica pura compartida por las demos 2.5D y 3D (plano X/Z, sin render). Z crece hacia la cámara.
export interface Actor {
  id: number; x: number; z: number; r: number; hp: number; maxHp: number; speed: number;
  faceX: number; faceZ: number; // dirección unitaria
  atkCd: number; dodgeT: number; hurtT: number; dmg: number; range: number; kind: string;
}
export interface Bounds { minX: number; maxX: number; minZ: number; maxZ: number }

export const makeActor = (id: number, kind: string, x: number, z: number, o: Partial<Actor> = {}): Actor => ({
  id, kind, x, z, r: 0.5, hp: 50, maxHp: 50, speed: 3, faceX: 1, faceZ: 0, atkCd: 0, dodgeT: 0, hurtT: 0, dmg: 5, range: 1.4, ...o,
});

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Mueve el actor con dirección (dx,dz) arbitraria (se normaliza) y lo mantiene dentro de los límites. */
export const moveActor = (a: Actor, dx: number, dz: number, dt: number, b: Bounds, speedMul = 1): void => {
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) return;
  const nx = dx / len, nz = dz / len;
  a.faceX = nx; a.faceZ = nz;
  a.x = clamp(a.x + nx * a.speed * speedMul * dt, b.minX, b.maxX);
  a.z = clamp(a.z + nz * a.speed * speedMul * dt, b.minZ, b.maxZ);
};

/** Empuja a `a` fuera de `o` si se solapan (colisión círculo-círculo en el suelo). */
export const separate = (a: Actor, o: Actor): boolean => {
  const dx = a.x - o.x, dz = a.z - o.z, min = a.r + o.r, d = Math.hypot(dx, dz);
  if (d >= min) return false;
  const nx = d < 1e-6 ? 1 : dx / d, nz = d < 1e-6 ? 0 : dz / d;
  a.x += nx * (min - d); a.z += nz * (min - d);
  return true;
};

/** ¿Está el objetivo dentro del arco frontal del atacante? arcDeg = apertura total. */
export const inArc = (a: Actor, t: Actor, range: number, arcDeg: number): boolean => {
  const dx = t.x - a.x, dz = t.z - a.z, d = Math.hypot(dx, dz);
  if (d > range + t.r) return false;
  if (d < 1e-6) return true;
  const cos = (dx * a.faceX + dz * a.faceZ) / d;
  return cos >= Math.cos((arcDeg / 2) * Math.PI / 180);
};

/** Aplica daño; durante la esquiva (dodgeT>0) hay invulnerabilidad. Devuelve daño real. */
export const applyDamage = (t: Actor, dmg: number): number => {
  if (t.dodgeT > 0 || t.hp <= 0) return 0;
  const real = Math.min(t.hp, Math.max(1, Math.round(dmg)));
  t.hp -= real; t.hurtT = 0.2;
  return real;
};

export const startDodge = (a: Actor, dx: number, dz: number, dur = 0.3): boolean => {
  if (a.dodgeT > 0 || a.hp <= 0) return false;
  const len = Math.hypot(dx, dz) || 1;
  if (dx || dz) { a.faceX = dx / len; a.faceZ = dz / len; }
  a.dodgeT = dur;
  return true;
};

/** Ataque cuerpo a cuerpo en arco. Devuelve [{id, dmg}] de impactados; respeta enfriamiento. */
export const meleeArc = (a: Actor, targets: Actor[], arcDeg = 120, mult = 1, cd = 0.45): { id: number; dmg: number }[] => {
  if (a.atkCd > 0 || a.dodgeT > 0) return [];
  a.atkCd = cd;
  const hits: { id: number; dmg: number }[] = [];
  for (const t of targets) if (t.id !== a.id && inArc(a, t, a.range, arcDeg)) {
    const dmg = applyDamage(t, a.dmg * mult);
    if (dmg) hits.push({ id: t.id, dmg });
  }
  return hits;
};

/** Daño en área circular alrededor de (cx,cz). */
export const aoe = (cx: number, cz: number, radius: number, dmg: number, targets: Actor[]): { id: number; dmg: number }[] =>
  targets.flatMap((t) => {
    if (Math.hypot(t.x - cx, t.z - cz) > radius + t.r) return [];
    const d = applyDamage(t, dmg);
    return d ? [{ id: t.id, dmg: d }] : [];
  });

export const tickTimers = (a: Actor, dt: number): void => {
  a.atkCd = Math.max(0, a.atkCd - dt); a.dodgeT = Math.max(0, a.dodgeT - dt); a.hurtT = Math.max(0, a.hurtT - dt);
};

/** IA simple: perseguir hasta rango y atacar; el jefe/lobo pueden embestir. Devuelve intención de movimiento y si ataca. */
export const enemyAI = (e: Actor, p: Actor): { dx: number; dz: number; attack: boolean } => {
  if (e.hp <= 0 || p.hp <= 0) return { dx: 0, dz: 0, attack: false };
  const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
  if (d <= e.range * 0.9) return { dx: 0, dz: 0, attack: e.atkCd <= 0 };
  e.faceX = dx / d; e.faceZ = dz / d;
  return { dx, dz, attack: false };
};

/** Un golpe enemigo: daña al jugador si está en rango frontal amplio. */
export const enemyStrike = (e: Actor, p: Actor): number => {
  if (e.atkCd > 0) return 0;
  e.atkCd = 1.1;
  return inArc(e, p, e.range, 140) ? applyDamage(p, e.dmg) : 0;
};

/** Escala de perspectiva 2.5D: z=minZ lejos (0.6), z=maxZ cerca (1.2). */
export const depthScale = (z: number, b: Bounds): number => 0.6 + 0.6 * ((z - b.minZ) / (b.maxZ - b.minZ));
/** Z cuantizada al carril más cercano (para dibujar por filas). */
export const laneOf = (z: number, b: Bounds, lanes: number): number =>
  Math.round(((z - b.minZ) / (b.maxZ - b.minZ)) * (lanes - 1));
