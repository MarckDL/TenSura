import type { EnemyDefinition } from "../types/game";
import type { ActorStats } from "./types";

// Jugador de referencia (raza por defecto, sin equipo) para dimensionar el daño de los enemigos.
export const referencePlayer = (level: number): ActorStats => ({
  hp: 90 + 10 * level, mp: 100, str: 18 + 1.4 * level, mag: 30 + 4.2 * level, def: 18 + 1.6 * level, spd: 20 + 2.3 * level,
});

// Escalado por el nivel del jugador: el enemigo sube medio nivel por cada nivel que el jugador supera su nivel recomendado (tope +8).
// Solo vida, daño y ritmo de ataque; la recompensa no cambia. Sin nivel de jugador (undefined) no hay escalado.
export const MAX_LEVEL_BONUS = 8;
export const levelBonus = (recommendedLevel: number, playerLevel?: number): number =>
  playerLevel === undefined ? 0 : Math.min(MAX_LEVEL_BONUS, Math.floor(0.5 * Math.max(0, playerLevel - recommendedLevel)));
export const hpLevelMultiplier = (bonus: number): number => 1.06 ** bonus;
export const cooldownLevelMultiplier = (bonus: number): number => Math.max(0.8, 1 - 0.025 * bonus);

// Fracción de la vida del jugador de referencia que quita un golpe básico (sube con el nivel; los jefes pegan más).
// Normales: 3-5 golpes bajan la mitad de la vida a su nivel (los primeros niveles, con menos nivel, siguen suaves); jefes capados en 0,24.
const biteFraction = (enemy: Pick<EnemyDefinition, "kind" | "recommendedLevel">, bonus: number): number => {
  const level = enemy.recommendedLevel + bonus;
  return enemy.kind === "boss" ? Math.min(0.24, 0.125 + 0.0075 * level) : Math.min(0.135, 0.0675 + 0.0054 * level);
};

// Fuerza y magia del enemigo en tiempo real: 2·str − def del jugador = mordisco. Un jugador de más nivel (más def) recibe menos.
export const arenaEnemyPower = (enemy: Pick<EnemyDefinition, "kind" | "recommendedLevel">, bonus = 0): number => {
  const ref = referencePlayer(enemy.recommendedLevel + bonus);
  return (ref.def + biteFraction(enemy, bonus) * ref.hp) / 2;
};
