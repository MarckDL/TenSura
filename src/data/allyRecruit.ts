import { allyDefForEnemy, MAX_ALLY_NAME } from "./allies";
import { enemiesById } from "./enemies";

export const MAX_ALLIES = 40;

// Un enemigo es reclutable si su especie tiene ficha de aliado y no es un jefe.
export const isRecruitable = (enemyId: string): boolean => Boolean(allyDefForEnemy(enemyId)) && enemiesById[enemyId.replace(/-elite$/, "")]?.kind === "common";

// Coste en almas del intento (se paga aunque falle, como el ritual de nombrar).
// Escala con el rango de la especie: x1 hasta el nivel 10 y +10 % por nivel por encima (nivel 40: x4), porque los reclutas fuertes llegan lejos (antes costaban lo mismo por nivel).
export const recruitCost = (enemyId: string): number => {
  const level = enemiesById[enemyId.replace(/-elite$/, "")]?.recommendedLevel ?? 1;
  return Math.round((30 + 15 * level + (enemyId.endsWith("-elite") ? 40 : 0)) * (1 + Math.max(0, level - 10) / 10));
};

// Probabilidad: 55 % + 2 % por nivel del jugador por encima del enemigo; entre 25 % y 90 %. Los élite son más esquivos (-10 %).
export const recruitChance = (enemyId: string, playerLevel: number): number => {
  const level = enemiesById[enemyId.replace(/-elite$/, "")]?.recommendedLevel ?? 1;
  return Math.min(0.9, Math.max(0.25, 0.55 + 0.02 * (playerLevel - level) - (enemyId.endsWith("-elite") ? 0.1 : 0)));
};

// Nombre válido: 1-24 caracteres visibles, sin saltos ni caracteres de control.
export const cleanAllyName = (raw: string): string | null => {
  const name = raw.replace(/\s+/g, " ").trim();
  // eslint-disable-next-line no-control-regex
  return name.length >= 1 && name.length <= MAX_ALLY_NAME && !/[\u0000-\u001f\u007f]/.test(name) ? name : null;
};

// Tirada determinista 0..1 (FNV-1a): sin Math.random, así los tests y el guardado son reproducibles.
export const recruitRoll = (seed: string): number => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};
