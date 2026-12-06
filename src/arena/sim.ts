import type Decimal from "break_eternity.js";
import type { CombatElement, Stats } from "../types/game";
import { calculateDamage } from "../utils/combatEngine";
import { decimal } from "../utils/decimal";
import { createStats } from "../utils/stats";
import {
  ATTACK_HIT_AT_MS,
  ATTACK_MS,
  ATTACK_RANGE,
  ATTACK_REACH_Y,
  DODGE_COOLDOWN_MS,
  DODGE_INVULN_MS,
  DODGE_MS,
  DODGE_SPEED,
  FLOOR_Y,
  GRAVITY,
  JUMP_VELOCITY,
  MAX_DT_MS,
  MAX_STAT,
  moveSpeed,
} from "./constants";
import type {
  ActorStats,
  ArenaActor,
  ArenaEvent,
  ArenaInput,
  ArenaState,
  Corpse,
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
  invulnMs: 0,
  cooldownsMs: {},
  resistances: {},
  buffs: [],
  flags: {},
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
});

export const effectiveStats = (actor: ArenaActor): ActorStats =>
  actor.buffs.reduce((stats, buff) => ({ ...stats, [buff.stat]: stats[buff.stat] * buff.multiplier }), actor.stats);

const act = (actor: ArenaActor, input: ArenaInput, state: ArenaState, dt: number): void => {
  const grounded = actor.y >= state.floorY;

  if (actor.state === "attack") {
    actor.vx = 0;
  } else if (actor.state !== "dodge") {
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    actor.vx = dir * moveSpeed(actor.stats.spd);
    if (dir !== 0) actor.facing = dir > 0 ? 1 : -1;

    if (input.dodge && (actor.cooldownsMs.dodge ?? 0) <= 0) {
      actor.state = "dodge";
      actor.stateMs = 0;
      actor.invulnMs = DODGE_INVULN_MS;
      actor.vx = actor.facing * DODGE_SPEED;
      actor.cooldownsMs.dodge = DODGE_COOLDOWN_MS;
    } else if (input.attack) {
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

const resolveMelee = (attacker: ArenaActor, actors: ArenaActor[], events: ArenaEvent[], corpses: Corpse[]): void => {
  for (const target of actors) {
    if (!opposing(attacker, target) || isDead(target) || target.invulnMs > 0) continue;
    const ahead = (target.x - attacker.x) * attacker.facing;
    if (ahead < 0 || ahead > ATTACK_RANGE || Math.abs(target.y - attacker.y) > ATTACK_REACH_Y) continue;

    const amount = damageBetween(effectiveStats(attacker), effectiveStats(target), 0, "physical", target.resistances.physical);
    target.hp = Math.max(0, target.hp - amount);
    events.push({ type: "hit", actorId: attacker.id, targetId: target.id, amount });

    if (target.hp <= 0) {
      target.state = "dead";
      events.push({ type: "kill", actorId: attacker.id, targetId: target.id });
      if (target.side === "enemy") {
        corpses.push({ id: `corpse-${target.id}`, defId: target.defId, x: target.x });
        events.push({ type: "corpse", actorId: target.id });
      }
    }
  }
};

export const stepArena = (state: ArenaState, inputs: Record<string, ArenaInput>, rawDt: number): ArenaState => {
  if (state.status !== "running") return { ...state, events: [] };

  const dt = Math.min(Math.max(rawDt, 0), MAX_DT_MS);
  const actors = state.actors.map(cloneActor);
  const events: ArenaEvent[] = [];
  const corpses = [...state.corpses];

  for (const actor of actors) {
    if (!isDead(actor)) act(actor, inputs[actor.id] ?? NO_INPUT, state, dt);
  }

  for (const actor of actors) {
    const hits = actor.stateMs < ATTACK_HIT_AT_MS && actor.stateMs + dt >= ATTACK_HIT_AT_MS;
    if (actor.state === "attack" && !isDead(actor) && hits) resolveMelee(actor, actors, events, corpses);
  }

  for (const actor of actors) {
    actor.stateMs += dt;
    actor.invulnMs = Math.max(0, actor.invulnMs - dt);
    for (const key of Object.keys(actor.cooldownsMs)) {
      actor.cooldownsMs[key] = Math.max(0, actor.cooldownsMs[key] - dt);
    }
    actor.buffs = actor.buffs
      .map((buff) => ({ ...buff, remainingMs: buff.remainingMs - dt }))
      .filter((buff) => buff.remainingMs > 0);
    if (actor.hp <= 0) actor.state = "dead";
    if (actor.state === "attack" && actor.stateMs >= ATTACK_MS) actor.state = "idle";
    if (actor.state === "dodge" && actor.stateMs >= DODGE_MS) {
      actor.state = "idle";
      actor.vx = 0;
    }
  }

  const players = actors.filter((actor) => actor.side === "player");
  const enemies = actors.filter((actor) => actor.side === "enemy");
  const status = players.length > 0 && players.every(isDead)
    ? "lost"
    : enemies.length > 0 && enemies.every(isDead)
      ? "won"
      : "running";

  return { ...state, timeMs: state.timeMs + dt, actors, corpses, events, status };
};
