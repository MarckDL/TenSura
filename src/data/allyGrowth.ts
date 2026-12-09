import { toActorStats } from "../arena/sim";
import { allyDefsById, type AllyDef } from "./allies";
import { enemiesById } from "./enemies";

export const ALLY_MAX_LEVEL = 20;
export const ALLY_POWER_PER_LEVEL = 0.08; // +8 % de fuerza por nivel
export const COMPANION_XP_SHARE = 0.5; // fracción de la experiencia de la etapa que gana un compañero
export const WORKER_XP_PER_MINUTE = 2;

export const allyXpToNext = (level: number): number => 100 + 50 * (level - 1);
export const allyPowerFactor = (level: number): number => 1 + ALLY_POWER_PER_LEVEL * (Math.max(1, level) - 1);

// Suma experiencia y sube de nivel las veces que haga falta. Una cantidad no positiva no cambia nada.
export const addAllyXp = (state: { level: number; xp: number }, amount: number): { level: number; xp: number } => {
  if (!(amount > 0)) return { level: state.level, xp: state.xp };
  let { level, xp } = state;
  xp += amount;
  while (level < ALLY_MAX_LEVEL && xp >= allyXpToNext(level)) {
    xp -= allyXpToNext(level);
    level += 1;
  }
  return level >= ALLY_MAX_LEVEL ? { level: ALLY_MAX_LEVEL, xp: 0 } : { level, xp };
};

// Estadísticas de un aliado: enemigo base x multiplicador de especie x nivel x bono de la Sala del Consejo.
export const allyStats = (defId: AllyDef["id"], level: number, powerBonus = 0) => {
  const def = allyDefsById[defId];
  const base = toActorStats(enemiesById[def.sourceEnemyId].baseStats);
  const factor = def.statMultiplier * allyPowerFactor(level) * (1 + powerBonus);
  return { hp: base.hp * factor, mp: base.mp * factor, str: base.str * factor, mag: base.mag * factor, def: base.def * factor, spd: base.spd };
};
