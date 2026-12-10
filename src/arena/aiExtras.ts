import { arenaEnemyDefs, type ArenaEnemyDef } from "../data/arenaEnemies";
import { ATTACK_MS } from "./constants";
import type { ArenaActor, ArenaInput, ArenaState } from "./types";

// Comportamientos opcionales de la IA enemiga (cada uno es un campo de ArenaEnemyDef). Todo determinista: el azar sale de roll().
// Estado de cada enemigo: cooldownsMs (cuentas atrás), flags (winding, slam, comboPending) y perks (hurt, step).
const NO_INPUT: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const COMBO_GAP_MS = ATTACK_MS + 50; // el 2.º golpe entra dentro de la ventana de combo (450 ms tras acabar el 1.º)
const EVADE_WINDOW_PX = 190; // un proyectil a esta distancia llega en ~0,3 s: tiempo justo para saltar
const RETREAT_ROLL_MS = 80;

export const roll = (seed: string): number => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

const cd = (actor: ArenaActor, key: string): number => actor.cooldownsMs[key] ?? 0;

export const patternStep = (actor: ArenaActor, def: ArenaEnemyDef): "fast" | "heavy" | "summon" | undefined => {
  const steps = def.pattern?.steps;
  return steps?.length ? steps[(actor.perks.step ?? 0) % steps.length] : undefined;
};

export const heavySlot = (actor: ArenaActor): number => actor.skills.findIndex((spec) => spec.id.endsWith("-slam"));

const strikeReady = (actor: ArenaActor, target: ArenaActor, def: ArenaEnemyDef): boolean =>
  Math.abs(target.x - actor.x) <= def.attackRange && cd(actor, "attack") <= 0 && actor.state !== "attack";

// ¿Empieza ahora el ataque cargado en área del jefe? (paso "heavy" del patrón, objetivo a distancia de golpe, sin otro aviso en curso)
const startsSlam = (actor: ArenaActor, target: ArenaActor, def: ArenaEnemyDef): boolean =>
  patternStep(actor, def) === "heavy" && !!def.pattern?.heavy && !actor.flags.slam && cd(actor, "attack") <= 0 && actor.state !== "attack"
  && Math.abs(target.x - actor.x) <= def.pattern.heavy.radiusPx * 0.85;

// ¿Empieza el aviso de un ataque normal? (no en mitad de un combo, ni mientras ya avisa)
const startsWindup = (actor: ArenaActor, target: ArenaActor, def: ArenaEnemyDef): boolean =>
  !!def.windup && !actor.flags.winding && !actor.flags.slam && !actor.flags.comboPending && patternStep(actor, def) !== "heavy" && strikeReady(actor, target, def);

const incomingShot = (actor: ArenaActor, state: ArenaState) =>
  state.projectiles.find((shot) => {
    const owner = state.actors.find((candidate) => candidate.id === shot.ownerId);
    const dx = Math.abs(shot.x - actor.x);
    return owner && (owner.side === "enemy") !== (actor.side === "enemy") && (shot.vx > 0) === (actor.x > shot.x) && dx <= EVADE_WINDOW_PX && dx >= 30;
  });

// Decisiones que anulan la persecución normal; null si no hay ninguna (decideEnemy sigue con su lógica de siempre).
export const behaviorInput = (actor: ArenaActor, target: ArenaActor, state: ArenaState, def: ArenaEnemyDef): ArenaInput | null => {
  const away = { left: target.x > actor.x, right: target.x < actor.x };
  const toward = { left: target.x < actor.x, right: target.x > actor.x };

  if (def.retreat && cd(actor, "retreat") > 0) {
    const cornered = actor.x <= 80 || actor.x >= state.width - 80;
    // Primero una voltereta hacia atrás (invulnerable) y luego se aleja caminando.
    if (cd(actor, "retreat") > def.retreat.backMs - RETREAT_ROLL_MS && cd(actor, "dodge") <= 0) return { ...NO_INPUT, ...away, dodge: true };
    return cornered ? NO_INPUT : { ...NO_INPUT, ...away };
  }

  if (def.pattern?.heavy) {
    if (cd(actor, "slamWind") > 0) return NO_INPUT; // quieto: es el aviso
    if (actor.flags.slam) return { ...NO_INPUT, ...toward, skillSlot: heavySlot(actor) as ArenaInput["skillSlot"] };
    if (startsSlam(actor, target, def)) return NO_INPUT;
  }

  if (actor.flags.winding) return cd(actor, "windup") > 0 ? NO_INPUT : { ...NO_INPUT, ...toward, attack: true };
  if (startsWindup(actor, target, def)) return NO_INPUT;

  if (def.evade && cd(actor, "evade") <= 0 && actor.y >= state.floorY && actor.state !== "attack" && actor.state !== "dodge") {
    const shot = incomingShot(actor, state);
    if (shot && roll(`${actor.id}|${shot.id}`) < def.evade.chance) {
      // saltar: el proyectil pasa por debajo; voltereta: lo esquiva con invulnerabilidad; flank: voltereta hacia el objetivo (acaba a su espalda)
      if (def.evade.mode === "jump") return { ...NO_INPUT, ...toward, jump: true };
      if (cd(actor, "dodge") <= 0) return { ...NO_INPUT, ...(def.evade.mode === "flank" ? toward : away), dodge: true };
    }
  }
  return null;
};

// Efectos de la decisión sobre el estado del enemigo (cuentas atrás, flags, paso del patrón). Se llama antes de simular el paso.
export const commitBehavior = (actor: ArenaActor, input: ArenaInput, state: ArenaState, target: ArenaActor | undefined): ArenaActor => {
  const def = arenaEnemyDefs[actor.defId];
  if (!def) return actor;
  const next: ArenaActor = { ...actor, flags: { ...actor.flags }, perks: { ...actor.perks }, cooldownsMs: { ...actor.cooldownsMs }, buffs: [...actor.buffs] };
  const haste = actor.perks.haste ?? 1;

  // Golpes recibidos (eventos del paso anterior) -> repliegue tras N golpes seguidos.
  const hurt = state.events.filter((event) => event.type === "hit" && event.targetId === actor.id).length;
  if (def.retreat && hurt > 0) {
    if (cd(next, "hurtWindow") <= 0) next.perks.hurt = 0;
    next.perks.hurt = (next.perks.hurt ?? 0) + hurt;
    next.cooldownsMs.hurtWindow = def.retreat.windowMs;
    if (next.perks.hurt >= def.retreat.hits && cd(next, "retreatCd") <= 0) {
      next.perks.hurt = 0;
      next.cooldownsMs.retreat = def.retreat.backMs;
      next.cooldownsMs.retreatCd = def.retreat.cooldownMs;
      next.flags.winding = false;
    }
  }

  if (target && !next.flags.winding && !next.flags.slam) {
    if (startsSlam(next, target, def)) {
      const heavy = def.pattern!.heavy!;
      next.flags.slam = true;
      next.cooldownsMs.slamWind = heavy.telegraphMs;
      next.buffs.push({ stat: "str", multiplier: heavy.damageMult, remainingMs: heavy.telegraphMs + 250 });
    } else if (startsWindup(next, target, def)) {
      const { minMs, maxMs } = def.windup!;
      next.flags.winding = true;
      next.cooldownsMs.windup = minMs + (maxMs - minMs) * roll(`${actor.id}@${Math.floor(state.timeMs / 50)}`);
    }
  }

  if (input.skillSlot !== null && input.skillSlot === heavySlot(next) && next.flags.slam) {
    next.flags.slam = false;
    next.perks.step = (next.perks.step ?? 0) + 1;
    next.cooldownsMs.attack = def.attackCooldownMs * haste;
  }
  if ((input.jump || input.dodge) && def.evade && !(cd(next, "retreat") > 0)) next.cooldownsMs.evade = def.evade.cooldownMs;

  if (input.attack) {
    next.flags.winding = false;
    const step = patternStep(next, def);
    let cooldown = def.attackCooldownMs * haste;
    if (def.combo && !next.flags.comboPending) {
      next.flags.comboPending = true;
      cooldown = COMBO_GAP_MS;
    } else {
      next.flags.comboPending = false;
      if (step === "fast") cooldown *= def.pattern!.fastCooldownMult;
      if (step === "fast") next.perks.step = (next.perks.step ?? 0) + 1;
    }
    next.cooldownsMs.attack = cooldown;
  }
  return next;
};
