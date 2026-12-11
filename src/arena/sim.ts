import type Decimal from "break_eternity.js";
import type { CombatElement, Stats } from "../types/game";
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
import { DAMAGE_FLOOR_CAP, enemyDamageFloor, effectiveEnemyLevel, healScale, LIFESTEAL_CAP, REGEN_HURT_FACTOR, REGEN_HURT_MS } from "./enemyScale";
import { summonDefs } from "./summons";
import type {
  Debuff,
  ArenaPart,
  ActorStats,
  ArenaActor,
  ArenaEvent,
  ArenaInput,
  ArenaState,
  Corpse,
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

const act = (actor: ArenaActor, input: ArenaInput, state: ArenaState, dt: number, ctx: StepContext): void => {
  const grounded = actor.y >= state.floorY;

  if (actor.state === "attack") {
    actor.vx = 0;
  } else if (actor.state !== "dodge") {
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    actor.vx = dir * moveSpeed(effectiveStats(actor).spd);
    if (dir !== 0) actor.facing = dir > 0 ? 1 : -1;

    if (input.dodge && (actor.cooldownsMs.dodge ?? 0) <= 0) {
      actor.state = "dodge";
      actor.stateMs = 0;
      actor.invulnMs = DODGE_INVULN_MS;
      actor.vx = actor.facing * DODGE_SPEED;
      actor.cooldownsMs.dodge = DODGE_COOLDOWN_MS;
    } else if (input.skillSlot !== null && tryCast(actor, input.skillSlot, ctx)) {
      actor.state = dir !== 0 ? "run" : "idle";
    } else if (input.attack && actor.flags.magicBasic && tryBolt(actor, ctx)) {
      actor.state = dir !== 0 ? "run" : "idle";
    } else if (input.attack) {
      actor.comboStep = actor.comboMs > 0 ? (actor.comboStep + 1) % COMBO_MULTIPLIERS.length : 0;
      actor.comboMs = 0;
      actor.state = "attack";
      actor.stateMs = 0;
      actor.vx = 0;
    } else {
      actor.state = dir !== 0 ? "run" : "idle";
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
  actor.x = Math.min(state.width, Math.max(0, actor.x + actor.vx * seconds));
};

const opposing = (a: ArenaActor, b: ArenaActor): boolean => (a.side === "enemy") !== (b.side === "enemy");

const canHit = (attacker: ArenaActor, target: ArenaActor): boolean =>
  opposing(attacker, target) && !isDead(target) && target.invulnMs <= 0;

type StepContext = {
  actors: ArenaActor[];
  projectiles: Projectile[];
  events: ArenaEvent[];
  corpses: Corpse[];
  spawned: ArenaActor[];
  timeMs: number;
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
  const total = multiplier * bonus * (attacker.side === "enemy" && target.side === "player" ? ENEMY_DAMAGE_MULT : 1);
  const base = total === 1 ? raw : Math.max(1, Math.floor(raw * total));
  const floored = attacker.side === "enemy" && target.side === "player" ? Math.max(base, Math.floor(enemyDamageFloor(attacker, target, element))) : base;
  const amount = capFraction === undefined ? floored : Math.max(1, Math.min(floored, Math.floor(target.maxHp * capFraction)));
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
  ctx.events.push({ type: "hit", actorId: attacker.id, targetId: target.id, amount, element, ...(combo === undefined ? {} : { combo }) });

  if (target.hp <= 0) {
    target.state = "dead";
    ctx.events.push({ type: "kill", actorId: attacker.id, targetId: target.id });
    if (target.side === "enemy") {
      ctx.corpses.push({ id: `corpse-${target.id}`, defId: target.defId, x: target.x });
      ctx.events.push({ type: "corpse", actorId: target.id });
    }
  }
};

// Golpe en zona del suelo (ataques con aviso de la IA): daña a los rivales del atacante con x en [x0, x1] que estén a ras de suelo (saltar lo evita).
// Ningún golpe de zona pasa del 25 % de la vida máx. del objetivo (DAMAGE_FLOOR_CAP).
export const strikeZone = (state: ArenaState, attackerId: string, x0: number, x1: number, power: number, element: CombatElement, multiplier = 1): ArenaState => {
  const actors = state.actors.map(cloneActor);
  const attacker = actors.find((actor) => actor.id === attackerId);
  if (!attacker || isDead(attacker)) return state;
  const ctx: StepContext = { actors, projectiles: [], events: [], corpses: [...state.corpses], spawned: [], timeMs: state.timeMs };
  for (const target of actors) {
    if (canHit(attacker, target) && target.x >= x0 && target.x <= x1 && Math.abs(target.y - state.floorY) <= ATTACK_REACH_Y) {
      dealDamage(attacker, target, power, element, ctx, multiplier, undefined, undefined, DAMAGE_FLOOR_CAP);
    }
  }
  return { ...state, actors, corpses: ctx.corpses, events: [...state.events, ...ctx.events] };
};

const resolveMelee = (attacker: ArenaActor, ctx: StepContext): void => {
  for (const target of ctx.actors) {
    if (!canHit(attacker, target)) continue;
    const ahead = (target.x - attacker.x) * attacker.facing;
    if (ahead < 0 || ahead > ATTACK_RANGE || Math.abs(target.y - attacker.y) > ATTACK_REACH_Y) continue;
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
export const ENEMY_DAMAGE_MULT = 1.2 * 1.2;
export const SKILL_STAT_SCALE = 0.04;
export const skillPower = (actor: ArenaActor, power: number, element: CombatElement): number => {
  if (actor.side !== "player" || power <= 0) return power;
  const stats = effectiveStats(actor);
  return power * (1 + (element === "physical" ? stats.str : stats.mag) * SKILL_STAT_SCALE);
};

const applyPart = (actor: ArenaActor, part: ArenaPart, tag: string, ctx: StepContext): void => {
  if (part.kind === "projectile") {
    ctx.projectiles.push({
      id: `${actor.id}-${tag}-${ctx.timeMs}`,
      ownerId: actor.id,
      x: actor.x + actor.facing * 20,
      y: actor.y,
      vx: actor.facing * PROJECTILE_SPEED,
      damage: skillPower(actor, part.power, part.element),
      element: part.element,
      ttlMs: PROJECTILE_TTL_MS,
      debuff: part.debuff,
    });
  } else if (part.kind === "area") {
    for (const target of ctx.actors) {
      if (canHit(actor, target) && Math.abs(target.x - actor.x) <= part.rangePx && Math.abs(target.y - actor.y) <= ATTACK_REACH_Y) {
        dealDamage(actor, target, skillPower(actor, part.power, part.element), part.element, ctx, 1, undefined, part.debuff);
      }
    }
  } else {
    // La sanación escala con la magia: +0.2 % del porcentaje base por punto de mag (tope +50 %).
    const factor = part.power * (1 + Math.min(0.5, actor.stats.mag * 0.002));
    const sameCamp = (other: ArenaActor) => (other.side === "enemy") === (actor.side === "enemy");
    const targets = part.healAllies
      ? ctx.actors.filter((other) => other === actor || (sameCamp(other) && !isDead(other) && Math.abs(other.x - actor.x) <= Math.max(HEAL_ALLY_RANGE, part.healRangePx ?? 0)))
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
    x: actor.x + actor.facing * 20,
    y: actor.y,
    vx: actor.facing * PROJECTILE_SPEED,
    damage: BOLT_POWER,
    element: "magic",
    ttlMs: PROJECTILE_TTL_MS,
    ...(actor.comboStep === 2 ? { multiplier: BOLT_CHARGED_MULT } : {}),
  });
  return true;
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
  } else if (spec.kind === "buff" && (spec.buffs || spec.buffStat)) {
    const list = spec.buffs ?? [{ stat: spec.buffStat!, multiplier: spec.buffMultiplier ?? 1 }];
    const sameCamp = (other: ArenaActor) => (other.side === "enemy") === (actor.side === "enemy");
    for (const target of spec.buffAllies ? ctx.actors.filter((other) => sameCamp(other) && !isDead(other)) : [actor]) {
      for (const buff of list) target.buffs.push({ stat: buff.stat, multiplier: buff.multiplier, remainingMs: spec.durationMs ?? 5000 });
      if (spec.reflect) target.buffs.push({ stat: "def", multiplier: 1, remainingMs: spec.durationMs ?? 5000, reflect: spec.reflect });
    }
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
        x: actor.x - actor.facing * (40 + 30 * i),
        lifetimeMs: spec.durationMs ?? 10000,
      }));
    }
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
  };

  for (const actor of actors) {
    if (!isDead(actor)) act(actor, inputs[actor.id] ?? NO_INPUT, state, dt, ctx);
  }

  for (const actor of actors) {
    const hits = actor.stateMs < ATTACK_HIT_AT_MS && actor.stateMs + dt >= ATTACK_HIT_AT_MS;
    if (actor.state === "attack" && !isDead(actor) && hits) resolveMelee(actor, ctx);
  }

  const projectiles: Projectile[] = [];
  for (const projectile of [...state.projectiles, ...ctx.projectiles]) {
    const owner = actors.find((actor) => actor.id === projectile.ownerId);
    const to = projectile.x + (projectile.vx * dt) / 1000;
    const lo = Math.min(projectile.x, to);
    const hi = Math.max(projectile.x, to);
    const victim = owner && actors.find((target) =>
      canHit(owner, target) && lo <= target.x + PROJECTILE_HIT_X && hi >= target.x - PROJECTILE_HIT_X
      && Math.abs(target.y - projectile.y) <= ATTACK_REACH_Y);
    if (owner && victim) {
      dealDamage(owner, victim, projectile.damage, projectile.element, ctx, projectile.multiplier ?? 1, undefined, projectile.debuff);
      continue;
    }
    const ttlMs = projectile.ttlMs - dt;
    if (ttlMs > 0 && to >= 0 && to <= state.width) projectiles.push({ ...projectile, x: to, ttlMs });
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
      .filter((buff) => buff.remainingMs > 0);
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

  return { ...state, timeMs: state.timeMs + dt, actors, projectiles, corpses: ctx.corpses, events: ctx.events, status };
};
