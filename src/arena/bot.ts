import { arenaEnemyDefs } from "../data/arenaEnemies";
import type { StageObjective } from "../data/stageObjectives";
import { groundThreat } from "./aiExtras";
import { ATTACK_HIT_AT_MS, ATTACK_RANGE, DODGE_MS } from "./constants";
import type { ArenaActor, ArenaInput, ArenaState } from "./types";

// Bot de "jugador competente" para medir el balance (no se usa en el juego). Determinista y sin estado:
// 1) esquiva (K) cuando un golpe enemigo en rango está a punto de salir o un proyectil se acerca,
//    pero solo acierta una fracción de las veces (DODGE_RELIABILITY): una persona no es perfecta;
// 2) lanza las habilidades equipadas cuando hay MP y objetivo en rango/alineado (curas con vida baja);
// 3) ataca (J) en los huecos entre golpes enemigos y se acerca al enemigo más cercano.
const NONE: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
export const DODGE_RELIABILITY = 0.4;
const HIT_RANGE = ATTACK_RANGE - 6;
const THREAT_RANGE = ATTACK_RANGE + 10;
const PROJECTILE_DODGE_PX = 110;
const CAST_RANGE = 450;

// Hash determinista en [0,1) para decidir si "se reacciona a tiempo" ante un ataque concreto.
const roll = (seed: string): number => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

const alive = (actor: ArenaActor): boolean => actor.hp > 0 && actor.state !== "dead";

// objective: con "escape" el bot corre a la salida (esquivando) en vez de pelear.
export const competentBot = (arena: ArenaState, reliability = DODGE_RELIABILITY, objective?: StageObjective): ArenaInput => {
  const me = arena.actors.find((actor) => actor.side === "player" && alive(actor));
  const foes = arena.actors.filter((actor) => actor.side === "enemy" && alive(actor));
  if (!me || foes.length === 0) return NONE;
  const target = foes.reduce((best, foe) => (Math.abs(foe.x - me.x) < Math.abs(best.x - me.x) ? foe : best));
  const dx = target.x - me.x;
  const move = { left: dx < -4, right: dx > 4 };
  const dodgeReady = (me.cooldownsMs.dodge ?? 0) <= 0 && me.state !== "attack" && me.state !== "dodge";

  if (dodgeReady && me.invulnMs <= 0) {
    const striking = foes.find((foe) => {
      const reach = arenaEnemyDefs[foe.defId]?.attackRange ?? 60;
      return foe.state === "attack" && foe.stateMs < ATTACK_HIT_AT_MS && Math.abs(foe.x - me.x) <= Math.max(reach, THREAT_RANGE) && Math.abs(foe.y - me.y) < 60
        && roll(`${foe.id}@${Math.round((arena.timeMs - foe.stateMs) / 16)}`) < reliability;
    });
    // Golpe en área de jefe con aviso (parpadeo rojo): una persona lo ve venir y rueda justo antes del impacto (más fiable que un golpe normal).
    const slam = foes.find((foe) => foe.flags.slam && (foe.cooldownsMs.slamWind ?? 0) > 0 && (foe.cooldownsMs.slamWind ?? 0) <= DODGE_MS + 40
      && Math.abs(foe.x - me.x) <= (foe.skills.find((spec) => spec.id.endsWith("-slam"))?.rangePx ?? 0) && roll(`${foe.id}#slam@${Math.round(arena.timeMs / 500)}`) < Math.min(0.9, reliability + 0.3));
    const incoming = arena.projectiles.find((shot) => shot.ownerId !== me.id && (shot.vx > 0) === (me.x > shot.x) && Math.abs(shot.x - me.x) <= PROJECTILE_DODGE_PX
      && roll(`${shot.id}`) < reliability);
    // Ataque de zona con aviso (hechizo, barrido, salto): sale de la zona rodando, igual de fiable que el golpe en área.
    const zone = foes.find((foe) => groundThreat(foe, me.x) && roll(`${foe.id}#zone@${Math.round(arena.timeMs / 500)}`) < Math.min(0.9, reliability + 0.3));
    const toward = striking ?? slam ?? target;
    if (zone) return { ...NONE, left: me.x < (zone.perks.gx0 + zone.perks.gx1) / 2, right: me.x >= (zone.perks.gx0 + zone.perks.gx1) / 2, dodge: true };
    if (striking || incoming || slam) return { ...NONE, left: toward.x < me.x, right: toward.x >= me.x, dodge: true };
  }

  if (objective?.type === "escape") return { ...NONE, right: me.x < objective.exitX };

  if (me.state !== "attack" && me.state !== "dodge") {
    for (let slot = 0; slot < me.skills.length; slot++) {
      const spec = me.skills[slot];
      if (me.mp < spec.mpCost || (me.cooldownsMs[spec.id] ?? 0) > 0) continue;
      const inReach = (foe: ArenaActor) => Math.abs(foe.x - me.x) <= (spec.kind === "area" ? spec.rangePx : CAST_RANGE);
      const aligned = (foe: ArenaActor) => (foe.x - me.x) * me.facing >= 0;
      const useful = spec.kind === "heal" ? me.hp / me.maxHp < 0.5
        : spec.kind === "buff" ? foes.some((foe) => Math.abs(foe.x - me.x) <= 300)
        : spec.kind === "summon" ? foes.some((foe) => Math.abs(foe.x - me.x) <= CAST_RANGE)
        : foes.some((foe) => inReach(foe) && (spec.kind === "area" || aligned(foe)));
      if (useful) return { ...NONE, ...move, skillSlot: slot as 0 | 1 | 2 | 3 };
    }
  }

  // Golpea en el hueco: no empieza un golpe de 350 ms si un enemigo cercano está por atacar y la esquiva está lista.
  const bracing = dodgeReady && foes.some((foe) => Math.abs(foe.x - me.x) <= THREAT_RANGE + 10 && (foe.cooldownsMs.attack ?? 0) < 250);
  const facingOk = dx * me.facing >= 0;
  const attack = Math.abs(dx) <= HIT_RANGE && facingOk && !bracing;
  return { ...NONE, ...(Math.abs(dx) > HIT_RANGE - 10 || !facingOk ? move : { left: false, right: false }), attack };
};

