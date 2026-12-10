import { toActorStats } from "../arena/sim";
import { allyDefsById, type AllyDef } from "./allies";
import { enemiesById } from "./enemies";
import { createStats } from "../utils/stats";

export const ALLY_MAX_LEVEL = 60;
export const ALLY_SOFT_CAP = 20; // hasta aquí +8 % de fuerza por nivel; después el crecimiento se frena
export const ALLY_POWER_PER_LEVEL = 0.08;
export const ALLY_POWER_PER_LEVEL_LATE = 0.05; // niveles 21-60: x4,5 de fuerza total en el nivel 60, no x5,7
export const MAX_COMPANIONS = 5; // 3 por edificio + 2 por nivel del jugador (ver useAllyStore.companionSlots)
export const COMPANION_XP_SHARE = 0.5; // fracción de la experiencia de la etapa que gana un compañero
export const WORKER_XP_PER_MINUTE = 2;

// Nivel 1-20: 100 + 50 por nivel; a partir del 21 cada nivel cuesta 100 XP más (nivel 59 -> 6900).
export const allyXpToNext = (level: number): number => 100 + 50 * (level - 1) + 100 * Math.max(0, level - ALLY_SOFT_CAP);
export const allyPowerFactor = (level: number): number => {
  const capped = Math.min(ALLY_MAX_LEVEL, Math.max(1, level));
  return 1 + ALLY_POWER_PER_LEVEL * (Math.min(capped, ALLY_SOFT_CAP) - 1) + ALLY_POWER_PER_LEVEL_LATE * Math.max(0, capped - ALLY_SOFT_CAP);
};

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
  const base = toActorStats(def.baseStats ? createStats(def.baseStats) : enemiesById[def.sourceEnemyId ?? ""].baseStats);
  const factor = def.statMultiplier * allyPowerFactor(level) * (1 + powerBonus);
  return { hp: base.hp * factor, mp: base.mp * factor, str: base.str * factor, mag: base.mag * factor, def: base.def * factor, spd: base.spd };
};
