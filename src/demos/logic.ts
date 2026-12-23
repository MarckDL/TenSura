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

// ───── Etapa 3D "Bosque de Jura": simulación completa sin render. El héroe avanza hacia -z. ─────
export type EnemyKind = "wolf" | "goblin" | "orc" | "boss";
export type SkillId = "ray" | "flame" | "devour";
export const SEGMENT = 18;
export const ROAD_X = 6.5;

export const ENEMY: Record<EnemyKind, { hp: number; speed: number; dmg: number; range: number; r: number; windup: number; cd: number; xp: number }> = {
  wolf: { hp: 85, speed: 4.4, dmg: 12, range: 1.7, r: 0.6, windup: 0.4, cd: 1.6, xp: 30 },
  goblin: { hp: 100, speed: 3.0, dmg: 11, range: 1.5, r: 0.5, windup: 0.5, cd: 1.5, xp: 25 },
  orc: { hp: 260, speed: 2.2, dmg: 26, range: 2.0, r: 0.8, windup: 0.85, cd: 2.2, xp: 70 },
  boss: { hp: 1500, speed: 2.3, dmg: 36, range: 2.8, r: 1.3, windup: 0.8, cd: 2.0, xp: 500 },
};
export const WAVES: EnemyKind[][] = [
  ["wolf", "wolf", "wolf"],
  ["goblin", "goblin", "goblin", "goblin"],
  ["wolf", "wolf", "goblin", "goblin", "goblin"],
  ["orc", "orc", "goblin", "goblin", "wolf"],
  ["boss"],
];
export const SKILLS: Record<SkillId, { name: string; cd: number; mp: number }> = {
  ray: { name: "Rayo Negro", cd: 5, mp: 20 },
  flame: { name: "Aliento de Llamas", cd: 8, mp: 30 },
  devour: { name: "Depredador", cd: 3, mp: 10 },
};
export const DODGE_CD = 1.2;
export const DEVOUR_AT = 0.4; // fracción de vida por debajo de la cual se puede devorar
export const DEVOUR_RANGE = 4.5;
export const SLAM_RADIUS = 4.5;
const LEARN: Record<Exclude<EnemyKind, "boss">, string> = {
  wolf: "Agilidad de lobo: +12 % velocidad",
  goblin: "Astucia goblin: +12 % crítico",
  orc: "Vigor orco: +60 vida máxima",
};

export interface Enemy extends Actor { kind: EnemyKind; windup: number; slam: boolean; slamCd: number; summoned: boolean }
export interface World {
  hero: Actor & { mp: number; maxMp: number };
  enemies: Enemy[];
  wave: number; phase: "advance" | "fight" | "victory" | "defeat";
  time: number; kills: number; xp: number; damageTaken: number; nextId: number;
  comboStep: number; comboT: number;
  cd: Record<SkillId | "dodge", number>;
  flameT: number; flameTick: number; crit: number;
  learned: EnemyKind[];
}
export interface Input { dx: number; dz: number; attack?: boolean; dodge?: boolean; skill?: SkillId }
export type Ev =
  | { t: "hit"; id: number; x: number; z: number; dmg: number; crit: boolean; hero: boolean; by?: number }
  | { t: "swing"; step: number }
  | { t: "shot"; x: number; z: number; tx: number; tz: number }
  | { t: "ray"; pts: { x: number; z: number }[] }
  | { t: "flame" } | { t: "dodge" }
  | { t: "devour"; id: number; x: number; z: number }
  | { t: "die"; id: number; x: number; z: number }
  | { t: "slam"; x: number; z: number }
  | { t: "wave"; n: number } | { t: "clear"; n: number }
  | { t: "msg"; text: string }
  | { t: "end"; win: boolean };

export const createWorld = (): World => ({
  hero: { ...makeActor(0, "hero", 0, 3, { hp: 260, maxHp: 260, speed: 5.2, dmg: 17, range: 2.1, faceX: 0, faceZ: -1 }), mp: 100, maxMp: 100 },
  enemies: [], wave: 0, phase: "advance", time: 0, kills: 0, xp: 0, damageTaken: 0, nextId: 1,
  comboStep: 0, comboT: 0, cd: { ray: 0, flame: 0, devour: 0, dodge: 0 }, flameT: 0, flameTick: 0, crit: 0.18, learned: [],
});

/** Z de la barrera que cierra el tramo `i`. */
export const barrierZ = (i: number) => -(i + 1) * SEGMENT;
export const heroBounds = (w: World): Bounds => ({
  minX: -ROAD_X, maxX: ROAD_X,
  minZ: barrierZ(w.wave) + 0.8,
  maxZ: w.phase === "advance" ? -(w.wave - 1) * SEGMENT + 5 : -w.wave * SEGMENT + 3,
});

const spawnEnemy = (w: World, kind: EnemyKind, x: number, z: number): void => {
  const d = ENEMY[kind];
  w.enemies.push({
    ...makeActor(w.nextId++, kind, x, z, { hp: d.hp, maxHp: d.hp, speed: d.speed, dmg: d.dmg, range: d.range, r: d.r, faceX: 0, faceZ: 1 }),
    kind, atkCd: 0.8, windup: 0, slam: false, slamCd: 5, summoned: false,
  });
};

const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
export const nearest = <T extends Actor>(from: { x: number; z: number }, list: T[], max = Infinity): T | undefined =>
  list.filter((e) => e.hp > 0 && dist(from, e) <= max).sort((a, b) => dist(from, a) - dist(from, b))[0];
const face = (a: Actor, t: { x: number; z: number }) => {
  const d = dist(a, t);
  if (d > 1e-6) { a.faceX = (t.x - a.x) / d; a.faceZ = (t.z - a.z) / d; }
};

/** Golpe del héroe a un enemigo, con tirada de crítico (x2) y empuje opcional que interrumpe el ataque. */
const heroHit = (w: World, e: Enemy, base: number, rng: () => number, ev: Ev[], push = 0): void => {
  const crit = rng() < w.crit;
  const dmg = applyDamage(e, base * (0.9 + rng() * 0.2) * (crit ? 2 : 1));
  if (!dmg) return;
  ev.push({ t: "hit", id: e.id, x: e.x, z: e.z, dmg, crit, hero: false });
  if (push && e.kind !== "boss") {
    const d = dist(w.hero, e) || 1;
    e.x = clamp(e.x + ((e.x - w.hero.x) / d) * push, -ROAD_X, ROAD_X);
    e.z += ((e.z - w.hero.z) / d) * push;
    e.windup = 0;
  }
};

/** Combo cuerpo a cuerpo de 3 golpes si hay alguien cerca; si no, cuchilla de agua a distancia. */
const attack = (w: World, rng: () => number, ev: Ev[]): void => {
  const h = w.hero;
  if (h.atkCd > 0 || h.dodgeT > 0) return;
  const target = nearest(h, w.enemies, 9);
  if (target) face(h, target);
  if (target && dist(h, target) > h.range + target.r + 0.4) {
    h.atkCd = 0.5; w.comboStep = 0;
    ev.push({ t: "shot", x: h.x, z: h.z, tx: target.x, tz: target.z });
    heroHit(w, target, h.dmg * 0.7, rng, ev);
    return;
  }
  const step = w.comboT > 0 ? (w.comboStep + 1) % 3 : 0;
  w.comboStep = step; w.comboT = 0.9;
  h.atkCd = step === 2 ? 0.55 : 0.3;
  ev.push({ t: "swing", step });
  for (const e of w.enemies) if (inArc(h, e, h.range, step === 2 ? 180 : 130)) {
    heroHit(w, e, h.dmg * [1, 1.15, 1.9][step], rng, ev, step === 2 ? 1.2 : 0.15);
    h.mp = Math.min(h.maxMp, h.mp + 2);
  }
};

const kill = (w: World, e: Enemy, ev: Ev[]): void => {
  w.kills++; w.xp += ENEMY[e.kind].xp;
  ev.push({ t: "die", id: e.id, x: e.x, z: e.z });
};

const cast = (w: World, id: SkillId, rng: () => number, ev: Ev[]): void => {
  const h = w.hero, s = SKILLS[id];
  if (w.cd[id] > 0 || h.dodgeT > 0) return;
  if (h.mp < s.mp) { ev.push({ t: "msg", text: "Sin magículas suficientes" }); return; }
  if (id === "devour") {
    const prey = nearest(h, w.enemies.filter((e) => e.kind !== "boss" && e.hp <= e.maxHp * DEVOUR_AT), DEVOUR_RANGE);
    if (!prey) { ev.push({ t: "msg", text: "Depredador: debilita a una presa y acércate" }); return; }
    face(h, prey);
    prey.hp = 0;
    ev.push({ t: "devour", id: prey.id, x: prey.x, z: prey.z });
    kill(w, prey, ev);
    h.hp = Math.min(h.maxHp, h.hp + 35);
    h.mp = Math.min(h.maxMp, h.mp + 30);
    if (!w.learned.includes(prey.kind)) {
      w.learned.push(prey.kind);
      if (prey.kind === "wolf") h.speed *= 1.12;
      else if (prey.kind === "goblin") w.crit += 0.12;
      else { h.maxHp += 60; h.hp += 60; }
      ev.push({ t: "msg", text: LEARN[prey.kind as keyof typeof LEARN] });
    }
  } else if (id === "ray") {
    const first = nearest(h, w.enemies, 11);
    if (first) face(h, first);
    const pts = [{ x: h.x, z: h.z }];
    let cur: Enemy | undefined = first;
    const done: Enemy[] = [];
    while (cur && done.length < 3) {
      done.push(cur); pts.push({ x: cur.x, z: cur.z });
      heroHit(w, cur, h.dmg * (done.length === 1 ? 3.6 : 2.2), rng, ev, 0.6);
      cur = nearest(cur, w.enemies.filter((e) => !done.includes(e)), 5);
    }
    if (!first) pts.push({ x: h.x + h.faceX * 8, z: h.z + h.faceZ * 8 });
    ev.push({ t: "ray", pts });
  } else {
    const t = nearest(h, w.enemies, 7);
    if (t) face(h, t);
    w.flameT = 0.9; w.flameTick = 0;
    ev.push({ t: "flame" });
  }
  w.cd[id] = s.cd; h.mp -= s.mp;
};

const enemyTurn = (w: World, e: Enemy, dt: number, rng: () => number, ev: Ev[]): void => {
  const h = w.hero, d = ENEMY[e.kind];
  tickTimers(e, dt);
  e.slamCd -= dt;
  if (e.kind === "boss" && !e.summoned && e.hp < e.maxHp / 2) {
    e.summoned = true;
    spawnEnemy(w, "goblin", -4, e.z - 1); spawnEnemy(w, "goblin", 4, e.z - 1);
    ev.push({ t: "msg", text: "¡El jefe llama refuerzos!" });
  }
  if (e.windup > 0) {
    e.windup -= dt;
    if (e.windup > 0) return;
    e.atkCd = d.cd * (0.85 + rng() * 0.3);
    if (e.slam) ev.push({ t: "slam", x: e.x, z: e.z });
    const lands = e.slam ? dist(e, h) <= SLAM_RADIUS + h.r : inArc(e, h, e.range + 0.2, 120);
    e.slam = false;
    const dmg = lands ? applyDamage(h, d.dmg) : 0;
    if (dmg) { w.damageTaken += dmg; ev.push({ t: "hit", id: h.id, x: h.x, z: h.z, dmg, crit: false, hero: true, by: e.id }); }
    return;
  }
  if (e.hurtT > 0.12 && e.kind !== "boss") return;
  const gap = dist(e, h);
  if (e.kind === "boss" && e.slamCd <= 0 && gap < SLAM_RADIUS) { e.slam = true; e.windup = 1.3; e.slamCd = 8; return; }
  if (gap <= e.range * 0.85 + h.r) {
    face(e, h);
    if (e.atkCd <= 0) e.windup = d.windup;
    return;
  }
  moveActor(e, h.x - e.x, h.z - e.z, dt, { minX: -ROAD_X, maxX: ROAD_X, minZ: barrierZ(w.wave) + 0.8, maxZ: -w.wave * SEGMENT + 6 });
};

/** Motivo visible por el que una habilidad no se puede usar ahora ("" si se puede). */
export const blockedReason = (w: World, id: SkillId): string => {
  if (w.cd[id] > 0) return "recarga";
  if (w.hero.mp < SKILLS[id].mp) return "sin MP";
  if (id !== "devour") return "";
  const weak = w.enemies.filter((e) => e.kind !== "boss" && e.hp <= e.maxHp * DEVOUR_AT);
  if (!weak.length) return "debilita";
  return nearest(w.hero, weak, DEVOUR_RANGE) ? "" : "acércate";
};

/** Avanza la simulación `dt` segundos y devuelve lo ocurrido para que el render lo muestre. */
export const step = (w: World, input: Input, dt: number, rng: () => number = Math.random): Ev[] => {
  const ev: Ev[] = [];
  if (w.phase === "victory" || w.phase === "defeat") return ev;
  const h = w.hero;
  w.time += dt;
  tickTimers(h, dt);
  w.comboT = Math.max(0, w.comboT - dt);
  for (const k of Object.keys(w.cd) as (keyof World["cd"])[]) w.cd[k] = Math.max(0, w.cd[k] - dt);
  h.mp = Math.min(h.maxMp, h.mp + 4 * dt);

  if (input.dodge && w.cd.dodge <= 0 && startDodge(h, input.dx, input.dz, 0.35)) { w.cd.dodge = DODGE_CD; w.flameT = 0; ev.push({ t: "dodge" }); }
  if (h.dodgeT > 0) moveActor(h, h.faceX, h.faceZ, dt, heroBounds(w), 2.6);
  else moveActor(h, input.dx, input.dz, dt, heroBounds(w), h.atkCd > 0.15 || w.flameT > 0 ? 0.35 : 1);
  if (input.skill) cast(w, input.skill, rng, ev);
  else if (input.attack && w.flameT <= 0) attack(w, rng, ev);

  if (w.flameT > 0) {
    w.flameT -= dt; w.flameTick -= dt;
    if (w.flameTick <= 0) {
      w.flameTick = 0.22;
      for (const e of w.enemies) if (inArc(h, e, 6, 70)) heroHit(w, e, h.dmg * 0.75, rng, ev);
    }
  }

  if (w.phase === "advance" && (h.z < -w.wave * SEGMENT - 1 || (w.wave === 0 && w.time > 1.2))) {
    w.phase = "fight";
    const kinds = WAVES[w.wave], far = barrierZ(w.wave) + 3;
    kinds.forEach((k, i) => spawnEnemy(w, k, kinds.length === 1 ? 0 : -4.5 + (9 * i) / (kinds.length - 1), far + (i % 2) * 2.5));
    ev.push({ t: "wave", n: w.wave });
  }

  for (const e of [...w.enemies]) if (e.hp > 0) enemyTurn(w, e, dt, rng, ev);
  for (const e of w.enemies) {
    for (const o of w.enemies) if (o !== e && e.hp > 0 && o.hp > 0) separate(e, o);
    if (e.hp > 0 && h.dodgeT <= 0 && h.hp > 0) separate(e, h);
  }
  for (const e of w.enemies) if (e.hp <= 0 && !ev.some((x) => x.t === "die" && x.id === e.id)) kill(w, e, ev);
  w.enemies = w.enemies.filter((e) => e.hp > 0);

  if (h.hp <= 0) { w.phase = "defeat"; ev.push({ t: "end", win: false }); }
  else if (w.phase === "fight" && !w.enemies.length) {
    ev.push({ t: "clear", n: w.wave });
    if (w.wave === WAVES.length - 1) { w.phase = "victory"; ev.push({ t: "end", win: true }); }
    else { w.wave++; w.phase = "advance"; h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.2)); }
  }
  return ev;
};

/** 0 si se pierde; 1 por ganar, +1 por acabar en menos de 3 min, +1 por terminar con media vida o más. */
export const stars = (w: World): number =>
  w.phase !== "victory" ? 0 : 1 + (w.time < 180 ? 1 : 0) + (w.hero.hp >= w.hero.maxHp / 2 ? 1 : 0);
