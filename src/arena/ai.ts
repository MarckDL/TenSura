import { arenaEnemyDefs, createEnemyActor } from "../data/arenaEnemies";
import {
  ALLY_AGGRO_RANGE,
  ALLY_CAST_RANGE,
  KITE_MAX_MS,
  KITE_WALL_MARGIN,
  ALLY_ATTACK_COOLDOWN_MS,
  ALLY_ATTACK_RANGE,
  ALLY_FOLLOW_DISTANCE,
  HEAL_ALLY_RANGE,
} from "./constants";
import { advanceCombo, aggroOf, behaviorInput, beginGround, circle, commitBehavior, flankInput, go, patternStep, pickTarget, repositionInput, resolveGround } from "./aiExtras";
import "../data/enemyAiExtras"; // aplica flank/reposition/areaCast/moves/opportunist a las especies
import { dist, zOf } from "./plane";
import { stepArena } from "./sim";
import type { ArenaActor, ArenaInput, ArenaState } from "./types";

const KITE_SPENT = "kite-spent";
const CHARGE_RUN = "charge-run"; // cuenta atrás: aviso (telegraphMs) + carrera (runMs)

const NO_INPUT: ArenaInput = {
  left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false,
};

const alive = (actor: ArenaActor): boolean => actor.hp > 0 && actor.state !== "dead";
const opposing = (a: ArenaActor, b: ArenaActor): boolean => (a.side === "enemy") !== (b.side === "enemy");

const nearest = (actor: ArenaActor, candidates: ArenaActor[]): ArenaActor | undefined =>
  candidates.reduce<ArenaActor | undefined>(
    (best, candidate) => (!best || dist(candidate, actor) < dist(best, actor) ? candidate : best),
    undefined,
  );

const chase = (actor: ArenaActor, target: ArenaActor, attackRange: number, aggroRange: number, surround = false): ArenaInput => {
  const distance = dist(target, actor);
  if (distance > aggroRange) return NO_INPUT;
  const towards = go(actor, target);
  if (distance <= attackRange) {
    const ready = (actor.cooldownsMs.attack ?? 0) <= 0 && actor.state !== "attack";
    // En 3D quien ya está a tiro se planta (apunta solo al atacar); en 2D sigue orientándose hacia el objetivo.
    return ready ? { ...NO_INPUT, ...(actor.z === undefined ? towards : {}), attack: true } : NO_INPUT;
  }
  return { ...NO_INPUT, ...(surround ? circle(actor, towards, distance - attackRange) : towards) };
};

export const decideEnemy = (actor: ArenaActor, state: ArenaState): ArenaInput => {
  const def = arenaEnemyDefs[actor.defId];
  const target = pickTarget(actor, state, def);
  if (!def || !target) return NO_INPUT;
  const distance = dist(target, actor);
  const aggro = aggroOf(actor, def);
  const toward = go(actor, target);

  // Embestida: quieto durante el aviso; después corre hacia el objetivo (golpea al llegar).
  const run = actor.cooldownsMs[CHARGE_RUN] ?? 0;
  if (def.charge && run > def.charge.runMs) return NO_INPUT;
  if (def.charge && run > 0) return chase(actor, target, def.attackRange, Infinity);

  const extra = behaviorInput(actor, target, state, def);
  if (extra) return extra;

  const spec = actor.skills[0];
  if (spec && def.castRangePx && distance <= def.castRangePx && (distance > def.attackRange || def.kite)
    && (actor.cooldownsMs[spec.id] ?? 0) <= 0 && actor.mp >= spec.mpCost) {
    return { ...NO_INPUT, ...toward, skillSlot: 0 };
  }
  // Sin pared a la espalda ni cansancio de retroceso (flag kiteGaveUp): si no, pelea cuerpo a cuerpo.
  const cornered = actor.z === undefined && (toward.left ? actor.x >= state.width - KITE_WALL_MARGIN : actor.x <= KITE_WALL_MARGIN);
  const kiting = def.kite && !actor.flags.kiteGaveUp;
  if (kiting && distance < def.kite!.minPx && !cornered) return { ...NO_INPUT, ...go(actor, target, true, state.depth) };
  if (kiting && distance <= (def.castRangePx ?? 0) && distance >= def.kite!.minPx) return repositionInput(actor, target, state, def) ?? NO_INPUT; // mantiene la distancia (y cambia de posición)
  if (distance <= aggro) {
    const pincer = flankInput(actor, target, state, def);
    if (pincer) return pincer;
  }
  return chase(actor, target, def.attackRange, aggro, true);
};

// Compañeros: curan al herido (jugador o aliado) con su habilidad de curación, protegen al líder herido atacando a quien lo acecha
// y, si no, pelean contra el enemigo más cercano.
export const decideAlly = (actor: ArenaActor, state: ArenaState): ArenaInput => {
  const friends = state.actors.filter((other) => alive(other) && other.side !== "enemy");
  const healSlot = actor.skills.findIndex((spec) => spec.kind === "heal" || spec.extra?.some((part) => part.kind === "heal"));
  const healSpec = actor.skills[healSlot];
  const hurt = friends.filter((other) => other.hp / other.maxHp < 0.5 && dist(other, actor) <= Math.max(HEAL_ALLY_RANGE, healSpec?.healRangePx ?? 0))
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (healSpec && hurt && (actor.cooldownsMs[healSpec.id] ?? 0) <= 0 && actor.mp >= healSpec.mpCost && (healSpec.kind === "heal" ? healSpec.healAllies || hurt === actor : true)) {
    return { ...NO_INPUT, skillSlot: healSlot as ArenaInput["skillSlot"] };
  }
  const leader = state.actors.find((other) => other.side === "player" && alive(other));
  const foes = state.actors.filter((other) => alive(other) && opposing(actor, other));
  // Con el líder herido, el aliado va a por quien lo amenaza (el enemigo más cercano al líder), no al más cercano a sí mismo.
  const foe = leader && leader.hp / leader.maxHp < 0.5 ? nearest(leader, foes) : nearest(actor, foes);
  if (foe && dist(foe, actor) <= ALLY_AGGRO_RANGE) {
    // Primera habilidad (que no sea la de curar) lista para lanzar: así rotan las que aprende el aliado al subir de nivel.
    // Un área solo hiere dentro de su radio (más el recorrido de la embestida): no se malgasta desde lejos, el aliado se acerca.
    const reach = (candidate: ArenaActor["skills"][number]) => (candidate.kind === "area" ? Math.min(ALLY_CAST_RANGE, candidate.rangePx + (candidate.dashPx ?? 0) - 10) : ALLY_CAST_RANGE);
    const spec = actor.skills.find((candidate, index) => index !== healSlot && (actor.cooldownsMs[candidate.id] ?? 0) <= 0 && actor.mp >= candidate.mpCost && dist(foe, actor) <= reach(candidate));
    const slot = spec ? actor.skills.indexOf(spec) : -1;
    if (spec && dist(foe, actor) <= ALLY_CAST_RANGE && (actor.cooldownsMs[spec.id] ?? 0) <= 0 && actor.mp >= spec.mpCost) {
      return { ...NO_INPUT, ...go(actor, foe), skillSlot: slot as ArenaInput["skillSlot"] };
    }
    return chase(actor, foe, ALLY_ATTACK_RANGE, ALLY_AGGRO_RANGE);
  }
  if (leader && dist(leader, actor) > ALLY_FOLLOW_DISTANCE) {
    return { ...NO_INPUT, ...go(actor, leader) };
  }
  return NO_INPUT;
};

const mapActors = (state: ArenaState, update: (actor: ArenaActor) => ArenaActor): ArenaState => ({
  ...state,
  actors: state.actors.map(update),
});

// 3D: los refuerzos aparecen a los lados de quien los llama.
const near = (caller: ArenaActor, spawned: ArenaActor, index: number): ArenaActor =>
  caller.z === undefined ? spawned : { ...spawned, z: zOf(caller) + (index % 2 ? 1 : -1) * 70 * (1 + Math.floor(index / 2)), faceX: -1, faceZ: 0 };

// Fases de jefe: el aullido del Líder Lobo (reduce DEF) y las fases por datos (ArenaEnemyDef.phases).
export const applyBossPhases = (state: ArenaState): ArenaState => {
  let next = state;
  for (const boss of state.actors.filter((actor) => actor.defId === "leader-wolf" && alive(actor))) {
    const def = arenaEnemyDefs[boss.defId];
    const target = nearest(boss, next.actors.filter((other) => alive(other) && opposing(boss, other)));

    if (!boss.flags.howled && target && dist(target, boss) <= def.aggroRange) {
      next = mapActors(next, (actor) => {
        if (actor.id === boss.id) return { ...actor, flags: { ...actor.flags, howled: true } };
        if (actor.side === "enemy") return actor;
        return { ...actor, buffs: [...actor.buffs, { stat: "def", multiplier: 0.8, remainingMs: 4000 }] };
      });
      next = { ...next, events: [...next.events, { type: "howl", actorId: boss.id }] };
    }
  }
  for (const boss of state.actors.filter((actor) => arenaEnemyDefs[actor.defId]?.phases && alive(actor))) {
    for (const phase of arenaEnemyDefs[boss.defId].phases!) {
      const current = next.actors.find((actor) => actor.id === boss.id)!;
      if (current.flags[phase.flag] || current.hp > current.maxHp * phase.hpBelow) continue;
      next = mapActors(next, (actor) => actor.id === boss.id
        ? { ...actor, flags: { ...actor.flags, [phase.flag]: true }, buffs: [...actor.buffs, ...(phase.buffs ?? []).map((buff) => ({ ...buff, remainingMs: 600_000 }))] }
        : actor);
      if (phase.summon) {
        const { enemyId, count } = phase.summon;
        const minions = Array.from({ length: count }, (_, index) =>
          near(boss, createEnemyActor(enemyId, `${boss.id}-${enemyId}-${index + 1}`, Math.min(next.width, Math.max(0, boss.x + (index % 2 ? 1 : -1) * 80 * (1 + Math.floor(index / 2)))), boss.perks.playerLevel), index));
        next = { ...next, actors: [...next.actors, ...minions], events: [...next.events, { type: "summon", actorId: boss.id }] };
      }
    }
  }
  return next;
};

// Habilidades de comportamiento de los enemigos: inicio de embestida (con aviso), grito/cura de soporte y debuff al golpear.
export const applyEnemySpecials = (state: ArenaState): ArenaState => {
  const events = [...state.events];
  const hits = state.events.filter((event) => event.type === "hit" && event.combo !== undefined);
  const actors = state.actors.map((actor) => ({ ...actor, buffs: [...actor.buffs], cooldownsMs: { ...actor.cooldownsMs }, flags: { ...actor.flags }, perks: { ...actor.perks } }));
  const byId = new Map(actors.map((actor) => [actor.id, actor]));

  for (const hit of hits) {
    const debuff = arenaEnemyDefs[byId.get(hit.actorId)?.defId ?? ""]?.onHitDebuff;
    const victim = byId.get(hit.targetId ?? "");
    if (debuff && victim && alive(victim) && victim.side !== "enemy") {
      victim.buffs.push({ stat: debuff.stat, multiplier: debuff.multiplier, remainingMs: debuff.durationMs });
    }
  }

  for (const actor of actors.filter((candidate) => candidate.side === "enemy" && alive(candidate))) {
    const def = arenaEnemyDefs[actor.defId];
    const target = pickTarget(actor, { ...state, actors }, def);
    if (!def || !target) continue;
    const distance = dist(target, actor);
    const { charge, rally } = def;
    advanceCombo(actor, target, def);
    if (!actor.flags.comboRun) beginGround(actor, target, def); // en pleno combo no se mezclan los movimientos de jefe

    if (charge && (actor.cooldownsMs.charge ?? 0) <= 0 && (actor.cooldownsMs[CHARGE_RUN] ?? 0) <= 0 && distance >= charge.minPx && distance <= charge.rangePx) {
      const remainingMs = charge.telegraphMs + charge.runMs;
      actor.cooldownsMs.charge = charge.cooldownMs;
      actor.cooldownsMs[CHARGE_RUN] = remainingMs;
      actor.buffs.push({ stat: "spd", multiplier: charge.speedMult, remainingMs }, { stat: "str", multiplier: charge.strMult, remainingMs });
    }

    if (def.summonEveryMs && def.summonDefId && (actor.cooldownsMs.summon ?? 0) <= 0 && distance <= def.aggroRange) {
      const living = actors.filter((other) => other.id.startsWith(`${actor.id}-`) && other.defId === def.summonDefId && alive(other)).length;
      if (living < (def.summonCap ?? 1)) {
        actor.cooldownsMs.summon = def.summonEveryMs;
        actors.push(near(actor, createEnemyActor(def.summonDefId, `${actor.id}-${def.summonDefId}-t${Math.round(state.timeMs)}`, Math.min(state.width, Math.max(0, actor.x - 60)), actor.perks.playerLevel), 0));
        events.push({ type: "summon", actorId: actor.id });
      }
    }

    // Paso "summon" del patrón de jefe: invoca (hasta el tope de vivos) y pasa al siguiente paso.
    if (def.pattern?.summon && patternStep(actor, def) === "summon" && distance <= def.aggroRange) {
      const { enemyId, count, cap } = def.pattern.summon;
      const living = actors.filter((other) => other.id.startsWith(`${actor.id}-p`) && other.defId === enemyId && alive(other)).length;
      for (let index = 0; index < Math.min(count, cap - living); index++) {
        actors.push(near(actor, createEnemyActor(enemyId, `${actor.id}-p${Math.round(state.timeMs)}-${index}`, Math.min(state.width, Math.max(0, actor.x + (index % 2 ? 1 : -1) * 90 * (1 + Math.floor(index / 2)))), actor.perks.playerLevel), index));
        events.push({ type: "summon", actorId: actor.id });
      }
      actor.perks = { ...actor.perks, step: (actor.perks.step ?? 0) + 1 };
    }

    if (rally && (actor.cooldownsMs.rally ?? 0) <= 0 && distance <= def.aggroRange) {
      actor.cooldownsMs.rally = rally.cooldownMs;
      for (const ally of actors.filter((other) => other.side === "enemy" && alive(other) && dist(other, actor) <= rally.rangePx
        && (!rally.allyDefIds || rally.allyDefIds.includes(other.defId)))) {
        for (const buff of rally.buffs) ally.buffs.push({ ...buff, remainingMs: rally.durationMs });
        if (rally.healPct && ally.id !== actor.id) ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * rally.healPct);
      }
      events.push({ type: "cast", actorId: actor.id, skillId: "rally" });
    }
  }
  return { ...state, actors, events };
};

// Un paso completo: decide enemigos y aliados, avanza la simulación y aplica fases de jefe y habilidades de comportamiento.
export const stepWithAi = (state: ArenaState, playerInput: ArenaInput, dt: number): ArenaState => {
  const inputs: Record<string, ArenaInput> = {};
  const actors = state.actors.map((original) => {
    let actor = original;
    if (!alive(actor)) return actor;
    if (actor.side === "player") {
      inputs[actor.id] = playerInput;
      return actor;
    }
    const input = actor.side === "ally" ? decideAlly(actor, state) : decideEnemy(actor, state);
    inputs[actor.id] = input;
    if (actor.side === "enemy" && arenaEnemyDefs[actor.defId]?.kite) {
      const foe = nearest(actor, state.actors.filter((other) => alive(other) && opposing(actor, other)));
      const away = foe && (actor.z === undefined ? (input.left && foe.x > actor.x) || (input.right && foe.x < actor.x)
        : (input.moveX ?? 0) * (foe.x - actor.x) + (input.moveZ ?? 0) * (zOf(foe) - actor.z) < 0);
      // Acumula tiempo retrocediendo (el contador decae solo en la sim, por eso 2 x dt); al pasar el tope, deja de huir.
      const spent = (actor.cooldownsMs[KITE_SPENT] ?? 0) + (away ? 2 * dt : 0);
      const gaveUp = actor.flags.kiteGaveUp || spent >= (arenaEnemyDefs[actor.defId].kiteMaxMs ?? KITE_MAX_MS);
      actor = { ...actor, flags: { ...actor.flags, kiteGaveUp: gaveUp }, cooldownsMs: { ...actor.cooldownsMs, [KITE_SPENT]: spent } };
    }
    if (actor.side === "enemy") {
      const foe = pickTarget(actor, state, arenaEnemyDefs[actor.defId]);
      const committed = commitBehavior(actor, input, state, foe);
      return input.attack && !arenaEnemyDefs[actor.defId] ? { ...committed, cooldownsMs: { ...committed.cooldownsMs, attack: 1000 } } : committed;
    }
    if (!input.attack) return actor;
    return { ...actor, cooldownsMs: { ...actor.cooldownsMs, attack: ALLY_ATTACK_COOLDOWN_MS } };
  });
  const next = stepArena({ ...state, actors }, inputs, dt);
  return next.status === "running" ? applyEnemySpecials(resolveGround(applyBossPhases(next))) : next;
};
