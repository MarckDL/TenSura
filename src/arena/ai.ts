import { arenaEnemyDefs, createEnemyActor } from "../data/arenaEnemies";
import {
  ALLY_AGGRO_RANGE,
  ALLY_ATTACK_COOLDOWN_MS,
  ALLY_ATTACK_RANGE,
  ALLY_FOLLOW_DISTANCE,
} from "./constants";
import { stepArena } from "./sim";
import type { ArenaActor, ArenaInput, ArenaState } from "./types";

const NO_INPUT: ArenaInput = {
  left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false,
};

const alive = (actor: ArenaActor): boolean => actor.hp > 0 && actor.state !== "dead";
const opposing = (a: ArenaActor, b: ArenaActor): boolean => (a.side === "enemy") !== (b.side === "enemy");

const nearest = (actor: ArenaActor, candidates: ArenaActor[]): ArenaActor | undefined =>
  candidates.reduce<ArenaActor | undefined>(
    (best, candidate) => (!best || Math.abs(candidate.x - actor.x) < Math.abs(best.x - actor.x) ? candidate : best),
    undefined,
  );

const chase = (actor: ArenaActor, target: ArenaActor, attackRange: number, aggroRange: number): ArenaInput => {
  const dx = target.x - actor.x;
  const distance = Math.abs(dx);
  if (distance > aggroRange) return NO_INPUT;
  const towards = { left: dx < 0, right: dx > 0 };
  if (distance <= attackRange) {
    const ready = (actor.cooldownsMs.attack ?? 0) <= 0 && actor.state !== "attack";
    return ready ? { ...NO_INPUT, ...towards, attack: true } : NO_INPUT;
  }
  return { ...NO_INPUT, ...towards };
};

export const decideEnemy = (actor: ArenaActor, state: ArenaState): ArenaInput => {
  const def = arenaEnemyDefs[actor.defId];
  const target = nearest(actor, state.actors.filter((other) => alive(other) && opposing(actor, other)));
  if (!def || !target) return NO_INPUT;
  const distance = Math.abs(target.x - actor.x);
  const spec = actor.skills[0];
  if (spec && def.castRangePx && distance <= def.castRangePx && distance > def.attackRange
    && (actor.cooldownsMs[spec.id] ?? 0) <= 0 && actor.mp >= spec.mpCost) {
    return { ...NO_INPUT, left: target.x < actor.x, right: target.x > actor.x, skillSlot: 0 };
  }
  return chase(actor, target, def.attackRange, def.aggroRange);
};

export const decideAlly = (actor: ArenaActor, state: ArenaState): ArenaInput => {
  const foe = nearest(actor, state.actors.filter((other) => alive(other) && opposing(actor, other)));
  if (foe && Math.abs(foe.x - actor.x) <= ALLY_AGGRO_RANGE) {
    return chase(actor, foe, ALLY_ATTACK_RANGE, ALLY_AGGRO_RANGE);
  }
  const leader = state.actors.find((other) => other.side === "player" && alive(other));
  if (leader && Math.abs(leader.x - actor.x) > ALLY_FOLLOW_DISTANCE) {
    return { ...NO_INPUT, left: leader.x < actor.x, right: leader.x > actor.x };
  }
  return NO_INPUT;
};

const mapActors = (state: ArenaState, update: (actor: ArenaActor) => ArenaActor): ArenaState => ({
  ...state,
  actors: state.actors.map(update),
});

// Fases del Líder Lobo (GDD: Aullido reduce DEF; al quedar a media vida invoca lobos).
export const applyBossPhases = (state: ArenaState): ArenaState => {
  let next = state;
  for (const boss of state.actors.filter((actor) => actor.defId === "leader-wolf" && alive(actor))) {
    const def = arenaEnemyDefs[boss.defId];
    const target = nearest(boss, next.actors.filter((other) => alive(other) && opposing(boss, other)));

    if (!boss.flags.howled && target && Math.abs(target.x - boss.x) <= def.aggroRange) {
      next = mapActors(next, (actor) => {
        if (actor.id === boss.id) return { ...actor, flags: { ...actor.flags, howled: true } };
        if (actor.side === "enemy") return actor;
        return { ...actor, buffs: [...actor.buffs, { stat: "def", multiplier: 0.8, remainingMs: 4000 }] };
      });
      next = { ...next, events: [...next.events, { type: "howl", actorId: boss.id }] };
    }

    if (!boss.flags.summoned && boss.hp <= boss.maxHp / 2) {
      const wolves = [-80, 80].map((offset, index) =>
        createEnemyActor("forest-wolf", `${boss.id}-wolf-${index + 1}`, Math.min(next.width, Math.max(0, boss.x + offset))),
      );
      next = mapActors(next, (actor) => (actor.id === boss.id ? { ...actor, flags: { ...actor.flags, summoned: true } } : actor));
      next = { ...next, actors: [...next.actors, ...wolves], events: [...next.events, { type: "summon", actorId: boss.id }] };
    }
  }
  // Ifrit y Geld se enfurecen una vez al quedar a media vida (más fuerza y velocidad).
  const rage: Record<string, { stat: "str" | "spd"; multiplier: number }[]> = {
    ifrit: [{ stat: "str", multiplier: 1.4 }],
    geld: [{ stat: "str", multiplier: 1.3 }, { stat: "spd", multiplier: 1.4 }],
  };
  for (const boss of next.actors.filter((actor) => rage[actor.defId] && alive(actor) && !actor.flags.enraged && actor.hp <= actor.maxHp / 2)) {
    next = mapActors(next, (actor) => actor.id === boss.id
      ? { ...actor, flags: { ...actor.flags, enraged: true }, buffs: [...actor.buffs, ...rage[boss.defId].map((buff) => ({ ...buff, remainingMs: 600_000 }))] }
      : actor);
  }
  return next;
};

// Un paso completo: decide enemigos y aliados, avanza la simulación y aplica las fases del jefe.
export const stepWithAi = (state: ArenaState, playerInput: ArenaInput, dt: number): ArenaState => {
  const inputs: Record<string, ArenaInput> = {};
  const actors = state.actors.map((actor) => {
    if (!alive(actor)) return actor;
    if (actor.side === "player") {
      inputs[actor.id] = playerInput;
      return actor;
    }
    const input = actor.side === "ally" ? decideAlly(actor, state) : decideEnemy(actor, state);
    inputs[actor.id] = input;
    if (!input.attack) return actor;
    const cooldown = actor.side === "ally" ? ALLY_ATTACK_COOLDOWN_MS : (arenaEnemyDefs[actor.defId]?.attackCooldownMs ?? 1000);
    return { ...actor, cooldownsMs: { ...actor.cooldownsMs, attack: cooldown } };
  });
  const next = stepArena({ ...state, actors }, inputs, dt);
  return next.status === "running" ? applyBossPhases(next) : next;
};
