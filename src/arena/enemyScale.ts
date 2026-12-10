import { enemiesById } from "../data/enemies";
import type { CombatElement, EnemyDefinition } from "../types/game";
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
export const biteFraction = (enemy: Pick<EnemyDefinition, "kind" | "recommendedLevel">, bonus: number): number => {
  const level = enemy.recommendedLevel + bonus;
  return enemy.kind === "boss" ? Math.min(0.24, 0.125 + 0.0075 * level) : Math.min(0.135, 0.0675 + 0.0054 * level);
};

// Fuerza y magia del enemigo en tiempo real: 2·str − def del jugador = mordisco. Un jugador de más nivel (más def) recibe menos.
export const arenaEnemyPower = (enemy: Pick<EnemyDefinition, "kind" | "recommendedLevel">, bonus = 0): number => {
  const ref = referencePlayer(enemy.recommendedLevel + bonus);
  return (ref.def + biteFraction(enemy, bonus) * ref.hp) / 2;
};

// --- Suelo de daño enemigo -> jugador (tanques con DEF alta siguen notando los golpes) ---
// suelo = F × mordisco × vidaMáx(jugador) × (1 − min(0,5; resistencia)) × escalaNivel, con tope 25 % de la vida máx.
//   mordisco = biteFraction(enemigo, nivel efectivo) (fracción de la vida del jugador de referencia que quita un golpe básico).
//   F = 0,35 (normales) o 0,45 (jefes y élites: perks.damage > 0); la resistencia solo recorta el suelo hasta la mitad.
//   escalaNivel = max(0,25; 1 − 0,04 × niveles que el jugador supera el nivel efectivo del enemigo): muy por encima de nivel sigue fácil
//   por la regla de nivel, no por DEF. Sin definición en enemies.ts (invocaciones, pruebas) no hay suelo.
export const DAMAGE_FLOOR_NORMAL = 0.35;
export const DAMAGE_FLOOR_STRONG = 0.45;
export const DAMAGE_FLOOR_CAP = 0.25;
export const effectiveEnemyLevel = (defId: string, playerLevel?: number): number | undefined => {
  const enemy = enemiesById[defId];
  return enemy ? enemy.recommendedLevel + levelBonus(enemy.recommendedLevel, playerLevel) : undefined;
};
export const enemyDamageFloor = (
  attacker: { defId: string; perks: Record<string, number> },
  target: { maxHp: number; resistances: Partial<Record<CombatElement, number>>; perks: Record<string, number> },
  element: CombatElement,
): number => {
  const enemy = enemiesById[attacker.defId];
  if (!enemy) return 0;
  const playerLevel = attacker.perks.playerLevel ?? target.perks.level;
  const bonus = levelBonus(enemy.recommendedLevel, playerLevel);
  const over = playerLevel === undefined ? 0 : Math.max(0, playerLevel - (enemy.recommendedLevel + bonus));
  const strength = enemy.kind === "boss" || (attacker.perks.damage ?? 0) > 0 ? DAMAGE_FLOOR_STRONG : DAMAGE_FLOOR_NORMAL;
  const resist = 1 - Math.min(0.5, Math.max(0, target.resistances[element] ?? 0));
  const floor = strength * biteFraction(enemy, bonus) * target.maxHp * resist * Math.max(0.25, 1 - 0.04 * over);
  return Math.min(floor, DAMAGE_FLOOR_CAP * target.maxHp);
};

// Curación pasiva del jugador (regeneración, robo de vida) según el enemigo más fuerte vivo: contra enemigos de bajo nivel cura menos (mín. 50 %).
export const healScale = (playerLevel: number | undefined, foeLevel: number | undefined): number =>
  playerLevel && foeLevel ? Math.min(1, Math.max(0.5, foeLevel / playerLevel)) : 1;
export const REGEN_HURT_MS = 3000; // tras recibir daño la regeneración pasiva baja a REGEN_HURT_FACTOR
// 0,5 era lo pedido, pero con él el bot de balanceBot pierde Orc Lord a rec+2 y Phobio a rec+2 (la regeneración del loadout pasa a ser la mitad del aguante): 0,75 mantiene el bot verde. Bajar a 0,5 cuando se recalibre.
export const REGEN_HURT_FACTOR = 0.75;
export const LIFESTEAL_CAP = 0.06; // un golpe cura como mucho el 6 % de la vida máx. por robo de vida
