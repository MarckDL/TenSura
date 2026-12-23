import type Decimal from "break_eternity.js";
import type { CombatElement, StatKey, Stats } from "../types/game";
import { calculateDamage } from "../utils/combatEngine";
import { decimal } from "../utils/decimal";
import { createStats } from "../utils/stats";
import {
  ATTACK_HIT_AT_MS,
  ATTACK_MS,
  ATTACK_RANGE,
  COMBO_MULTIPLIERS,
  EXECUTE_THRESHOLD,
  COMBO_WINDOW_MS,
  ATTACK_REACH_Y,
  DODGE_COOLDOWN_MS,
  DODGE_INVULN_MS,
  DODGE_MS,
  DODGE_SPEED,
  FLOOR_Y,
  GRAVITY,
  JUMP_VELOCITY,
  BOLT_CHAIN_MS,
  BOLT_CHARGED_MULT,
  BOLT_COOLDOWN_MS,
  BOLT_MP_COST,
  BOLT_POWER,
  MAX_DT_MS,
  MAX_STAT,
  MP_REGEN_PCT_PER_SEC,
  PROJECTILE_HIT_X,
  PROJECTILE_SPEED,
  PROJECTILE_TTL_MS,
  HEAL_ALLY_RANGE,
  moveSpeed,
} from "./constants";
import { floorCapOf, BOSS_DAMAGE_EXTRA, ENEMY_DAMAGE_EXTRA, damageExtra, enemyDamageFloor, effectiveEnemyLevel, healScale, LIFESTEAL_CAP, REGEN_HURT_FACTOR, REGEN_HURT_MS } from "./enemyScale";
import { dist, face, heading, inZone, segDist, zOf, type Zone } from "./plane";
import { summonDefs } from "./summons";
import type {
  Debuff,
  ArenaPart,
  ArenaSkillSpec,
  ActorStats,
  ArenaActor,
  ArenaEvent,
  ArenaInput,
  ArenaState,
  Corpse,
  Field,
  Projectile,
} from "./types";

const NO_INPUT: ArenaInput = {
  left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false,
};

const clampStat = (value: Decimal): number => {
  const n = value.toNumber();
  return Number.isNaN(n) ? 0 : Math.min(MAX_STAT, Math.max(0, n));
};

export const toActorStats = (stats: Stats): ActorStats => ({
  hp: clampStat(stats.hp),
  mp: clampStat(stats.mp),
  str: clampStat(stats.str),
  mag: clampStat(stats.mag),
  def: clampStat(stats.def),
  spd: clampStat(stats.spd),
});

export const damageBetween = (
  att: ActorStats,
  def: ActorStats,
  power: number,
  element: CombatElement,
  resistance = 0,
): number =>
  calculateDamage(createStats(att), createStats(def), { element, power: decimal(power), resistance }).toNumber();

type ActorInit = Partial<ArenaActor> & Pick<ArenaActor, "id" | "side" | "defId" | "stats">;

export const createActor = (init: ActorInit): ArenaActor => ({
  x: 0,
  y: FLOOR_Y,
  vx: 0,
  vy: 0,
  facing: init.side === "enemy" ? -1 : 1,
  hp: init.stats.hp,
  maxHp: init.stats.hp,
  mp: init.stats.mp,
  maxMp: init.stats.mp,
  state: "idle",
  stateMs: 0,
  comboStep: 0,
  comboMs: 0,
  invulnMs: 0,
  cooldownsMs: {},
  resistances: {},
  buffs: [],
  flags: {},
  perks: {},
  skills: [],
  regenPctPerSec: 0,
  ...init,
});

export const createArena = (config: { width: number; floorY: number; player: ArenaActor }): ArenaState => ({
  timeMs: 0,
  floorY: config.floorY,
  width: config.width,
  actors: [config.player],
  projectiles: [],
  corpses: [],
  events: [],
  status: "running",
});

const isDead = (actor: ArenaActor): boolean => actor.state === "dead" || actor.hp <= 0;

const cloneActor = (actor: ArenaActor): ArenaActor => ({
  ...actor,
  cooldownsMs: { ...actor.cooldownsMs },
  resistances: { ...actor.resistances },
  buffs: actor.buffs.map((buff) => ({ ...buff })),
  flags: { ...actor.flags },
  perks: { ...actor.perks },
});

export const effectiveStats = (actor: ArenaActor): ActorStats =>
  actor.buffs.reduce((stats, buff) => ({ ...stats, [buff.stat]: stats[buff.stat] * buff.multiplier }), actor.stats);

const AIM_RANGE = 650; // px: apuntado automático (solo 3D); cubre al enemigo que dispara desde más lejos
const SEPARATION = 46; // px: en 3D los actores del mismo bando no se apilan
const BODY_GAP = 36; // px: ni los enemigos se meten dentro del jugador (dentro del alcance del golpe)

// 3D: al atacar o lanzar, mira al rival vivo más cercano.
const autoAim = (actor: ArenaActor, actors: ArenaActor[]): void => {
  if (actor.z === undefined) return;
  let best: ArenaActor | undefined;
  for (const other of actors) if (opposing(actor, other) && !isDead(other) && dist(actor, other) <= AIM_RANGE && (!best || dist(actor, other) < dist(actor, best))) best = other;
  if (best) face(actor, best.x - actor.x, zOf(best) - actor.z);
};

const act = (actor: ArenaActor, input: ArenaInput, state: ArenaState, dt: number, ctx: StepContext): void => {
  const grounded = actor.y >= state.floorY;
  const planar = actor.z !== undefined;

  if (actor.state === "attack") {
    actor.vx = 0;
    if (planar) actor.vz = 0;
  } else if (actor.state !== "dodge") {
    let dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let dirZ = 0;
    if (planar && (input.moveX !== undefined || input.moveZ !== undefined)) {
      dir = input.moveX ?? 0;
      dirZ = input.moveZ ?? 0;
      const len = Math.hypot(dir, dirZ);
      if (len > 1) { dir /= len; dirZ /= len; }
    }
    const moving = dir !== 0 || dirZ !== 0;
    const speed = moveSpeed(effectiveStats(actor).spd);
    actor.vx = dir * speed;
    if (planar) actor.vz = dirZ * speed;
    face(actor, dir, dirZ);

    if (input.dodge && (actor.cooldownsMs.dodge ?? 0) <= 0) {
      actor.state = "dodge";
      actor.stateMs = 0;
      actor.invulnMs = DODGE_INVULN_MS;
      const towards = heading(actor);
      actor.vx = towards.x * DODGE_SPEED;
      if (planar) actor.vz = towards.z * DODGE_SPEED;
      actor.cooldownsMs.dodge = DODGE_COOLDOWN_MS;
    } else {
      if (input.attack || input.skillSlot !== null) autoAim(actor, ctx.actors);
      if (input.skillSlot !== null && tryCast(actor, input.skillSlot, ctx)) {
        actor.state = moving ? "run" : "idle";
      } else if (input.attack && actor.flags.magicBasic && tryBolt(actor, ctx)) {
        actor.state = moving ? "run" : "idle";
      } else if (input.attack) {
        actor.comboStep = actor.comboMs > 0 ? (actor.comboStep + 1) % COMBO_MULTIPLIERS.length : 0;
        actor.comboMs = 0;
        actor.state = "attack";
        actor.stateMs = 0;
        actor.vx = 0;
        if (planar) actor.vz = 0;
      } else {
        actor.state = moving ? "run" : "idle";
      }
    }
    if (input.jump && grounded) actor.vy = JUMP_VELOCITY;
  }

  const seconds = dt / 1000;
  actor.vy += GRAVITY * seconds;
  actor.y += actor.vy * seconds;
  if (actor.y >= state.floorY) {
    actor.y = state.floorY;
    actor.vy = 0;
  }
  actor.x = Math.min(state.maxX ?? state.width, Math.max(0, actor.x + actor.vx * seconds));
  if (planar) actor.z = clampZ(state, actor.z! + (actor.vz ?? 0) * seconds);
};

const clampZ = (state: ArenaState, z: number): number => Math.max(-(state.depth ?? 0), Math.min(state.depth ?? 0, z));

const separate = (state: ArenaState, actors: ArenaActor[]): void => {
  for (let i = 0; i < actors.length; i++) {
    for (let j = i + 1; j < actors.length; j++) {
      const a = actors[i], b = actors[j];
      if (isDead(a) || isDead(b) || a.z === undefined || b.z === undefined) continue;
      const rivals = opposing(a, b);
      if (rivals && (a.state === "dodge" || b.state === "dodge")) continue; // la voltereta atraviesa
      const min = rivals ? BODY_GAP : SEPARATION;
      const gap = dist(a, b);
      if (gap >= min) continue;
      const push = (min - gap) / 4;
      const nx = gap > 0.01 ? (b.x - a.x) / gap : 0, nz = gap > 0.01 ? (b.z - a.z) / gap : 1;
      // entre rivales solo se aparta el enemigo: nadie empuja al jugador ni a sus aliados
      if (!rivals || a.side === "enemy") { a.x = Math.max(0, a.x - nx * push); a.z = clampZ(state, a.z - nz * push); }
      if (!rivals || b.side === "enemy") { b.x = Math.min(state.maxX ?? state.width, b.x + nx * push); b.z = clampZ(state, b.z + nz * push); }
    }
  }
};

const opposing = (a: ArenaActor, b: ArenaActor): boolean => (a.side === "enemy") !== (b.side === "enemy");

const canHit = (attacker: ArenaActor, target: ArenaActor): boolean =>
  opposing(attacker, target) && !isDead(target) && target.invulnMs <= 0;

const STUN_MAX_MS = 1500;
const STUN_IMMUNE_MS = 1500;
const DRAIN_CAP = 0.1; // un golpe con drenaje cura como mucho el 10 % de la vida máx.

type StepContext = {
  actors: ArenaActor[];
  projectiles: Projectile[];
  fields?: Field[];
  events: ArenaEvent[];
  corpses: Corpse[];
  spawned: ArenaActor[];
  timeMs: number;
  depth?: number; // 3D: límites para embestidas
  maxX?: number;
};

// Camino único de daño: golpes, proyectiles y áreas generan los mismos eventos de impacto y muerte.
export const dealDamage = (
  attacker: ArenaActor,
  target: ArenaActor,
  power: number,
  element: CombatElement,
  ctx: StepContext,
  multiplier = 1,
  combo?: number,
  debuff?: Debuff,
  capFraction?: number, // tope de este golpe como fracción de la vida máx. del objetivo (ataques de zona de la IA)
): void => {
  const raw = damageBetween(effectiveStats(attacker), effectiveStats(target), power, element, target.resistances[element]);
  const perks = attacker.perks;
  const bonus = 1 + (perks.damage ?? 0) + (perks.lowHp ?? 0) * (1 - attacker.hp / attacker.maxHp)
    + (target.hp / target.maxHp < EXECUTE_THRESHOLD ? perks.execute ?? 0 : 0);
  const total = multiplier * bonus * (attacker.side === "enemy" && target.side === "player" ? ENEMY_DAMAGE_BASE * damageExtra(attacker.defId) : 1);
  const base = total === 1 ? raw : Math.max(1, Math.floor(raw * total));
  const floored = attacker.side === "enemy" && target.side === "player" ? Math.max(base, Math.floor(enemyDamageFloor(attacker, target, element))) : base;
  // Ningún golpe enemigo mata de un solo impacto con la vida llena (los multiplicadores de dificultad x2,3 en jefes lo permitirían con las habilidades letales).
  const capped = attacker.side === "enemy" && target.side === "player" ? Math.min(floored, Math.floor(target.maxHp * ENEMY_HIT_CAP)) : floored;
  const amount = capFraction === undefined ? capped : Math.max(1, Math.min(capped, Math.floor(target.maxHp * capFraction)));
  if (target.side === "player") target.cooldownsMs.hurt = REGEN_HURT_MS;
  target.hp = Math.max(0, target.hp - amount);
  if (target.hp <= 0 && target.flags.survive) {
    target.hp = 1;
    target.flags.survive = false;
  }
  if (perks.lifesteal && attacker.hp > 0) {
    const heal = amount * perks.lifesteal * healScale(attacker.perks.level, effectiveEnemyLevel(target.defId, attacker.perks.level));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.min(heal, attacker.maxHp * LIFESTEAL_CAP));
  }
  const reflect = (target.perks.reflect ?? 0) + target.buffs.reduce((sum, buff) => sum + (buff.reflect ?? 0), 0);
  if (reflect && attacker !== target && attacker.hp > 0) attacker.hp = Math.max(0, attacker.hp - Math.floor(amount * reflect));
  if (debuff && target.hp > 0) target.buffs.push({ stat: debuff.stat, multiplier: debuff.multiplier, remainingMs: debuff.durationMs });
  if (debuff?.stunMs && target.hp > 0 && (target.cooldownsMs.stun ?? 0) <= 0 && (target.cooldownsMs.stunImmune ?? 0) <= 0) {
    target.cooldownsMs.stun = Math.min(debuff.stunMs, STUN_MAX_MS); // aturdido: no actúa; luego es inmune un rato (sin aturdimiento perpetuo)
    target.cooldownsMs.stunImmune = target.cooldownsMs.stun + STUN_IMMUNE_MS;
    if (target.state === "attack") target.state = "idle";
  }
  ctx.events.push({ type: "hit", actorId: attacker.id, targetId: target.id, amount, element, ...(combo === undefined ? {} : { combo }) });

  if (target.hp <= 0) {
    target.state = "dead";
    ctx.events.push({ type: "kill", actorId: attacker.id, targetId: target.id });
    if (target.side === "enemy") {
      ctx.corpses.push({ id: `corpse-${target.id}`, defId: target.defId, x: target.x, ...(target.z ? { z: target.z } : {}) });
      ctx.events.push({ type: "corpse", actorId: target.id });
    }
  }
};

// Golpe en zona del suelo (ataques con aviso de la IA): daña a los rivales del atacante con x en [x0, x1] (en 3D, dentro de `zone`) que estén a ras de suelo (saltar lo evita).
// Ningún golpe de zona pasa del 25 % de la vida máx. del objetivo (DAMAGE_FLOOR_CAP; floorCapOf lo sube en los jefes finales de 4.ª ronda).
export const strikeZone = (state: ArenaState, attackerId: string, x0: number, x1: number, power: number, element: CombatElement, multiplier = 1, zone?: Zone): ArenaState => {
  const actors = state.actors.map(cloneActor);
  const attacker = actors.find((actor) => actor.id === attackerId);
  if (!attacker || isDead(attacker)) return state;
  const ctx: StepContext = { actors, projectiles: [], events: [], corpses: [...state.corpses], spawned: [], timeMs: state.timeMs };
  for (const target of actors) {
    if (canHit(attacker, target) && (zone ? inZone(target, zone) : target.x >= x0 && target.x <= x1) && Math.abs(target.y - state.floorY) <= ATTACK_REACH_Y) {
      dealDamage(attacker, target, power, element, ctx, multiplier, undefined, undefined, floorCapOf(attacker.defId));
    }
  }
  return { ...state, actors, corpses: ctx.corpses, events: [...state.events, ...ctx.events] };
};

const resolveMelee = (attacker: ArenaActor, ctx: StepContext): void => {
  const dir = heading(attacker);
  for (const target of ctx.actors) {
    if (!canHit(attacker, target)) continue;
    const ahead = (target.x - attacker.x) * dir.x + (zOf(target) - zOf(attacker)) * dir.z;
    const gap = dist(attacker, target);
    if (ahead < 0 || gap > ATTACK_RANGE || ahead < gap * 0.34 || Math.abs(target.y - attacker.y) > ATTACK_REACH_Y) continue;
    dealDamage(attacker, target, 0, "physical", ctx, COMBO_MULTIPLIERS[attacker.comboStep] ?? 1, attacker.comboStep);
  }
};

const scaleStats = (stats: ActorStats, factor: number): ActorStats => ({
  hp: stats.hp * factor, mp: stats.mp * factor, str: stats.str * factor,
  mag: stats.mag * factor, def: stats.def * factor, spd: stats.spd,
});

// El poder de una habilidad del jugador/aliados se SUMABA a 2×stat y quedaba irrelevante con stats altos (definitivas ≈ un golpe normal).
// Ahora escala con el stat del elemento: poder × (1 + stat × SKILL_STAT_SCALE). [A]
// Ajuste de dificultad pedido tras pruebas: los enemigos golpean un 20 % más fuerte (1.ª ronda) y otro 20 % (2.ª): 1,2 × 1,2.
// 3.ª ronda: normales x1,2 más (ENEMY_DAMAGE_MULT = 1,44 x 1,2) y jefes x1,6 más (BOSS_DAMAGE_MULT = 1,44 x 1,6).
export const ENEMY_HIT_CAP = 0.9;
export const ENEMY_DAMAGE_BASE = 1.2 * 1.2;
export const ENEMY_DAMAGE_MULT = ENEMY_DAMAGE_BASE * ENEMY_DAMAGE_EXTRA;
export const BOSS_DAMAGE_MULT = ENEMY_DAMAGE_BASE * BOSS_DAMAGE_EXTRA;
export const SKILL_STAT_SCALE = 0.04;
export const skillPower = (actor: ArenaActor, power: number, element: CombatElement): number => {
  if (actor.side === "ally" && power > 0 && actor.perks.allyPower) return power * (1 + actor.perks.allyPower); // compañeros: ver allySkillBoost (escala con el líder, el nivel y el rango del aliado)
  if (actor.side !== "player" || power <= 0) return power;
  const stats = effectiveStats(actor);
  return power * (1 + (element === "physical" ? stats.str : stats.mag) * SKILL_STAT_SCALE);
};

// Golpe de habilidad: daño y, si hay drenaje, cura una fracción del daño causado (con tope).
const hitWith = (actor: ArenaActor, target: ArenaActor, power: number, part: { element: CombatElement; debuff?: Debuff; drain?: number }, ctx: StepContext, multiplier = 1): void => {
  const before = target.hp;
  dealDamage(actor, target, power, part.element, ctx, multiplier, undefined, part.debuff);
  if (part.drain && actor.hp > 0) actor.hp = Math.min(actor.maxHp, actor.hp + Math.min((before - target.hp) * part.drain, actor.maxHp * DRAIN_CAP));
};

const reachable = (actor: ArenaActor, target: ArenaActor, y = actor.y): boolean => canHit(actor, target) && Math.abs(target.y - y) <= ATTACK_REACH_Y;

// Salida de un proyectil hacia donde mira el lanzador.
const launch = (actor: ArenaActor, speed: number): { x: number; vx: number; z?: number; vz?: number } => {
  const dir = heading(actor);
  return { x: actor.x + dir.x * 20, vx: dir.x * speed, ...(actor.z === undefined ? {} : { z: actor.z + dir.z * 20, vz: dir.z * speed }) };
};

const applyPart = (actor: ArenaActor, part: ArenaPart, tag: string, ctx: StepContext): void => {
  if (part.kind === "projectile") {
    for (let i = 0; i < (part.count ?? 1); i += 1) {
      ctx.projectiles.push({
        id: `${actor.id}-${tag}-${ctx.timeMs}${i ? `-${i}` : ""}`, // el bot esquiva según un hash del id: el primero conserva el id de siempre
        ownerId: actor.id,
        y: actor.y,
        ...launch(actor, PROJECTILE_SPEED * (1 - 0.07 * i)), // la ráfaga llega escalonada
        damage: skillPower(actor, part.power, part.element),
        element: part.element,
        ttlMs: PROJECTILE_TTL_MS,
        debuff: part.debuff,
        ...(part.rangePx ? { hitPx: PROJECTILE_HIT_X + part.rangePx } : {}),
        ...(part.pierce ? { pierce: part.pierce } : {}),
        ...(part.blastPx ? { blastPx: part.blastPx, blastMult: part.blastMult ?? 0.5 } : {}),
        ...(part.drain ? { drain: part.drain } : {}),
      });
    }
  } else if (part.kind === "area") {
    const power = skillPower(actor, part.power, part.element);
    if (part.field) {
      (ctx.fields ??= []).push({
        id: `${actor.id}-${tag}-${ctx.timeMs}`, ownerId: actor.id, x: part.field.follow ? actor.x : actor.x + heading(actor).x * (part.field.aheadPx ?? 0),
        ...(actor.z === undefined ? {} : { z: part.field.follow ? actor.z : actor.z + heading(actor).z * (part.field.aheadPx ?? 0) }),
        rangePx: part.rangePx, power, element: part.element, tickMs: part.field.tickMs, nextTickMs: 0, remainingMs: part.field.durationMs,
        follow: part.field.follow, debuff: part.debuff, drain: part.drain,
      });
    } else if (part.chain !== undefined) {
      // Cadena: golpea al más cercano y salta al más próximo aún sin golpear, con un 80 % del daño en cada salto.
      const nearestTo = (from: ArenaActor, within: number, skip: ArenaActor[]) => ctx.actors
        .filter((t) => reachable(actor, t) && !skip.includes(t) && dist(t, from) <= within)
        .sort((a, b) => dist(a, from) - dist(b, from))[0];
      const hit: ArenaActor[] = [];
      let current = nearestTo(actor, part.rangePx, hit);
      for (let jump = 0; current && jump <= part.chain; jump += 1) {
        hitWith(actor, current, power, part, ctx, jump === 0 ? 1 : 0.8 ** jump);
        hit.push(current);
        current = nearestTo(current, part.chainRangePx ?? 160, hit);
      }
    } else if (part.dashPx) {
      const from = actor.x, fromZ = zOf(actor);
      const dir = heading(actor);
      actor.x = Math.max(0, actor.x + dir.x * part.dashPx);
      if (actor.z !== undefined) { actor.x = Math.min(actor.x, ctx.maxX!); actor.z = Math.max(-ctx.depth!, Math.min(ctx.depth!, actor.z + dir.z * part.dashPx)); }
      actor.invulnMs = Math.max(actor.invulnMs, 250);
      for (const target of ctx.actors) if (reachable(actor, target) && segDist(target, from, fromZ, actor.x, zOf(actor)) <= part.rangePx) hitWith(actor, target, power, part, ctx);
    } else {
      for (const target of ctx.actors) {
        const dir = heading(actor);
        const ahead = (target.x - actor.x) * dir.x + (zOf(target) - zOf(actor)) * dir.z;
        const gap = dist(actor, target);
        const inside = part.arc === "front" ? ahead >= -20 && gap <= part.rangePx && (gap <= 30 || ahead >= gap * 0.5) : gap <= part.rangePx;
        if (inside && reachable(actor, target)) hitWith(actor, target, power, part, ctx);
      }
    }
  } else {
    // La sanación escala con la magia: +0.2 % del porcentaje base por punto de mag (tope +50 %).
    const factor = part.power * (1 + Math.min(0.5, actor.stats.mag * 0.002));
    const sameCamp = (other: ArenaActor) => (other.side === "enemy") === (actor.side === "enemy");
    const targets = part.healAllies
      ? ctx.actors.filter((other) => other === actor || (sameCamp(other) && !isDead(other) && dist(other, actor) <= Math.max(HEAL_ALLY_RANGE, part.healRangePx ?? 0)))
      : [actor];
    for (const target of targets) target.hp = Math.min(target.maxHp, target.hp + target.maxHp * factor);
  }
};

// Ataque básico mágico: sin MP devuelve false y el golpe cae a puño; en enfriamiento no hace nada (no cae a puño).
const tryBolt = (actor: ArenaActor, ctx: StepContext): boolean => {
  if (actor.mp < BOLT_MP_COST) return false;
  if ((actor.cooldownsMs.basic ?? 0) > 0) return true;
  actor.mp -= BOLT_MP_COST;
  actor.cooldownsMs.basic = BOLT_COOLDOWN_MS;
  actor.comboStep = actor.comboMs > 0 ? (actor.comboStep + 1) % COMBO_MULTIPLIERS.length : 0;
  actor.comboMs = BOLT_CHAIN_MS;
  ctx.events.push({ type: "cast", actorId: actor.id, skillId: "basic-bolt" });
  ctx.projectiles.push({
    id: `${actor.id}-bolt-${ctx.timeMs}`,
    ownerId: actor.id,
    y: actor.y,
    ...launch(actor, PROJECTILE_SPEED),
    damage: BOLT_POWER,
    element: "magic",
    ttlMs: PROJECTILE_TTL_MS,
    ...(actor.comboStep === 2 ? { multiplier: BOLT_CHARGED_MULT } : {}),
  });
  return true;
};

const applyBuffs = (actor: ArenaActor, spec: ArenaSkillSpec, list: { stat: StatKey; multiplier: number }[], ctx: StepContext): void => {
  const sameCamp = (other: ArenaActor) => (other.side === "enemy") === (actor.side === "enemy");
  for (const target of spec.buffAllies ? ctx.actors.filter((other) => sameCamp(other) && !isDead(other)) : [actor]) {
    for (const buff of list) target.buffs.push({ stat: buff.stat, multiplier: buff.multiplier, remainingMs: spec.durationMs ?? 5000 });
    if (spec.reflect || spec.burst) target.buffs.push({ stat: "def", multiplier: 1, remainingMs: spec.durationMs ?? 5000, ...(spec.reflect ? { reflect: spec.reflect } : {}), ...(spec.burst ? { burst: { ...spec.burst, power: skillPower(actor, spec.burst.power, spec.burst.element) } } : {}) });
  }
};

const tryCast = (actor: ArenaActor, slot: number, ctx: StepContext): boolean => {
  const spec = actor.skills[slot];
  if (!spec || actor.mp < spec.mpCost || (actor.cooldownsMs[spec.id] ?? 0) > 0) return false;

  actor.mp -= spec.mpCost;
  actor.cooldownsMs[spec.id] = spec.cooldownMs;
  ctx.events.push({ type: "cast", actorId: actor.id, skillId: spec.id });

  if (spec.kind === "projectile" || spec.kind === "area" || spec.kind === "heal") {
    applyPart(actor, spec as ArenaPart, `${spec.id}-0`, ctx);
    (spec.extra ?? []).forEach((part, index) => applyPart(actor, part, `${spec.id}-${index + 1}`, ctx));
    if (spec.kind === "heal" && spec.buffs) applyBuffs(actor, spec, spec.buffs, ctx);
  } else if (spec.kind === "buff" && (spec.buffs || spec.buffStat)) {
    const list = spec.buffs ?? [{ stat: spec.buffStat!, multiplier: spec.buffMultiplier ?? 1 }];
    applyBuffs(actor, spec, list, ctx);
  } else if (spec.kind === "summon") {
    const summon = summonDefs[spec.summonId ?? "clone"] ?? summonDefs.clone;
    const stats = scaleStats(actor.stats, summon.statFactor);
    for (let i = 0; i < (spec.summonCount ?? 1); i++) {
      ctx.spawned.push(createActor({
        id: `${actor.id}-${spec.summonId ?? "clone"}-${ctx.timeMs}-${i}`,
        side: actor.side === "enemy" ? "enemy" : "ally",
        defId: summon.defId,
        stats: summon.skills ? { ...stats, mp: Math.max(stats.mp, 100) } : stats,
        skills: summon.skills ?? [],
        x: actor.x - heading(actor).x * (40 + 30 * i),
        ...(actor.z === undefined ? {} : { z: actor.z - heading(actor).z * (40 + 30 * i) + (i % 2 ? 30 : -30) }),
        lifetimeMs: spec.durationMs ?? 10000,
      }));
    }
    (spec.extra ?? []).forEach((part, index) => applyPart(actor, part, `${spec.id}-${index + 1}`, ctx)); // p. ej. la tormenta de Veldora
  }
  return true;
};

// La regeneración del jugador escala con el nivel del enemigo vivo más fuerte (ver healScale).
const regenFoeScale = (actor: ArenaActor, actors: ArenaActor[]): number => {
  if (actor.side !== "player") return 1;
  const levels = actors.filter((other) => other.side === "enemy" && !isDead(other)).map((other) => effectiveEnemyLevel(other.defId, actor.perks.level) ?? 0);
  return healScale(actor.perks.level, levels.length > 0 ? Math.max(...levels) : undefined);
};

export const stepArena = (state: ArenaState, inputs: Record<string, ArenaInput>, rawDt: number): ArenaState => {
  if (state.status !== "running") return { ...state, events: [] };

  const dt = Math.min(Math.max(rawDt, 0), MAX_DT_MS);
  const actors = state.actors.map(cloneActor);
  const ctx: StepContext = {
    actors, projectiles: [], events: [], corpses: [...state.corpses], spawned: [], timeMs: state.timeMs,
    depth: state.depth, maxX: state.maxX ?? state.width,
  };

  for (const actor of actors) {
    if (!isDead(actor)) act(actor, (actor.cooldownsMs.stun ?? 0) > 0 ? NO_INPUT : inputs[actor.id] ?? NO_INPUT, state, dt, ctx);
  }
  if (state.depth !== undefined) separate(state, actors);

  for (const actor of actors) {
    const hits = actor.stateMs < ATTACK_HIT_AT_MS && actor.stateMs + dt >= ATTACK_HIT_AT_MS;
    if (actor.state === "attack" && !isDead(actor) && hits) resolveMelee(actor, ctx);
  }

  const projectiles: Projectile[] = [];
  for (const projectile of [...state.projectiles, ...ctx.projectiles]) {
    const owner = actors.find((actor) => actor.id === projectile.ownerId);
    const to = projectile.x + (projectile.vx * dt) / 1000;
    const fromZ = zOf(projectile);
    const toZ = fromZ + ((projectile.vz ?? 0) * dt) / 1000;
    const hitX = projectile.hitPx ?? PROJECTILE_HIT_X;
    const victims = owner ? actors.filter((target) =>
      canHit(owner, target) && segDist(target, projectile.x, fromZ, to, toZ) <= hitX
      && Math.abs(target.y - projectile.y) <= ATTACK_REACH_Y && !projectile.hit?.includes(target.id)) : [];
    let pierce = projectile.pierce ?? 0;
    const hit = [...(projectile.hit ?? [])];
    let spent = false;
    if (owner && victims.length > 0) {
      const ordered = pierce > 0 ? victims.sort((a, b) => dist(a, projectile) - dist(b, projectile)) : victims.slice(0, 1);
      for (const victim of ordered) {
        hitWith(owner, victim, projectile.damage, projectile, ctx, projectile.multiplier ?? 1);
        hit.push(victim.id);
        if (projectile.blastPx) {
          for (const other of actors) {
            if (other !== victim && canHit(owner, other) && dist(other, victim) <= projectile.blastPx && Math.abs(other.y - victim.y) <= ATTACK_REACH_Y) {
              dealDamage(owner, other, projectile.damage, projectile.element, ctx, projectile.blastMult ?? 0.5);
            }
          }
        }
        if (pierce <= 0) { spent = true; break; }
        pierce -= 1;
      }
    }
    if (spent) continue;
    const ttlMs = projectile.ttlMs - dt;
    if (ttlMs > 0 && to >= 0 && to <= state.width && Math.abs(toZ) <= (state.depth ?? 0)) projectiles.push({ ...projectile, x: to, ...(projectile.z === undefined ? {} : { z: toZ }), ttlMs, ...(projectile.pierce ? { pierce, hit } : {}) });
  }

  // Campos persistentes y auras: pulsan cada tickMs sobre los rivales dentro de su radio.
  const fields: Field[] = [];
  for (const field of [...(state.fields ?? []), ...(ctx.fields ?? [])]) {
    const owner = actors.find((actor) => actor.id === field.ownerId);
    if (!owner || (field.follow && isDead(owner))) continue;
    const x = field.follow ? owner.x : field.x;
    const z = field.follow ? owner.z : field.z;
    let next = field.nextTickMs;
    while (next <= 0 && field.remainingMs > 0) {
      for (const target of actors) if (canHit(owner, target) && dist(target, { x, z }) <= field.rangePx && Math.abs(target.y - owner.y) <= ATTACK_REACH_Y) hitWith(owner, target, field.power, field, ctx);
      next += field.tickMs;
    }
    const remainingMs = field.remainingMs - dt;
    if (remainingMs > 0) fields.push({ ...field, x, ...(z === undefined ? {} : { z }), nextTickMs: next - dt, remainingMs });
  }

  for (const actor of actors) {
    actor.stateMs += dt;
    actor.invulnMs = Math.max(0, actor.invulnMs - dt);
    actor.comboMs = Math.max(0, actor.comboMs - dt);
    for (const key of Object.keys(actor.cooldownsMs)) {
      actor.cooldownsMs[key] = Math.max(0, actor.cooldownsMs[key] - dt);
    }
    actor.buffs = actor.buffs
      .map((buff) => ({ ...buff, remainingMs: buff.remainingMs - dt }))
      .filter((buff) => {
        if (buff.remainingMs > 0) return true;
        // La barrera se rompe: estalla en un área sagrada alrededor de quien la llevaba.
        if (buff.burst && !isDead(actor)) for (const target of actors) if (reachable(actor, target) && dist(target, actor) <= buff.burst.rangePx) hitWith(actor, target, buff.burst.power, { element: buff.burst.element }, ctx);
        return false;
      });
    if (!isDead(actor)) {
      actor.mp = Math.min(actor.maxMp, actor.mp + (actor.maxMp * MP_REGEN_PCT_PER_SEC * dt) / 1000);
      const regen = actor.side === "player" ? (actor.cooldownsMs.hurt ?? 0) > 0 ? REGEN_HURT_FACTOR : 1 : 1;
      actor.hp = Math.min(actor.maxHp, actor.hp + (actor.maxHp * actor.regenPctPerSec * regen * regenFoeScale(actor, actors) * dt) / 1000);
    }
    if (actor.lifetimeMs !== undefined) {
      actor.lifetimeMs -= dt;
      if (actor.lifetimeMs <= 0) actor.hp = 0;
    }
    if (actor.hp <= 0) actor.state = "dead";
    if (actor.state === "attack" && actor.stateMs >= ATTACK_MS) {
      actor.state = "idle";
      actor.comboMs = COMBO_WINDOW_MS;
    }
    if (actor.state === "dodge" && actor.stateMs >= DODGE_MS) {
      actor.state = "idle";
      actor.vx = 0;
    }
  }

  actors.push(...ctx.spawned);

  const players = actors.filter((actor) => actor.side === "player");
  const enemies = actors.filter((actor) => actor.side === "enemy");
  const status = players.length > 0 && players.every(isDead)
    ? "lost"
    : enemies.length > 0 && enemies.every(isDead)
      ? "won"
      : "running";

  return { ...state, timeMs: state.timeMs + dt, actors, projectiles, corpses: ctx.corpses, fields, events: ctx.events, status };
};
