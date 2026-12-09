import type { EnemyDefinition } from "../types/game";
import type { ActorStats } from "./types";

// Jugador de referencia (raza por defecto, sin equipo) para dimensionar el daño de los enemigos.
export const referencePlayer = (level: number): ActorStats => ({
  hp: 90 + 10 * level, mp: 100, str: 18 + 1.4 * level, mag: 30 + 4.2 * level, def: 18 + 1.6 * level, spd: 20 + 2.3 * level,
});

// Fracción de la vida del jugador de referencia que quita un golpe básico (sube con el nivel; los jefes pegan más).
const biteFraction = (enemy: Pick<EnemyDefinition, "kind" | "recommendedLevel">): number =>
  enemy.kind === "boss" ? Math.min(0.15, 0.1 + 0.002 * enemy.recommendedLevel) : Math.min(0.1, 0.05 + 0.004 * enemy.recommendedLevel);

// Fuerza y magia del enemigo en tiempo real: 2·str − def del jugador = mordisco. Un jugador de más nivel (más def) recibe menos.
export const arenaEnemyPower = (enemy: Pick<EnemyDefinition, "kind" | "recommendedLevel">): number => {
  const ref = referencePlayer(enemy.recommendedLevel);
  return (ref.def + biteFraction(enemy) * ref.hp) / 2;
};
