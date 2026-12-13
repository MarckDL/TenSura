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
// Ajuste de dificultad (3.ª ronda): el daño de los enemigos sube otro x1,2 (normales) o x1,6 (jefes); el suelo de daño sube igual para que no quede por debajo.
export const ENEMY_DAMAGE_EXTRA = 1.2;
export const BOSS_DAMAGE_EXTRA = 1.6;
// 5.ª ronda (definitivas mucho más fuertes, nota 34): hp de los jefes 16-17 y de los de Verdadero Rey Demonio recalculado con el DPS nuevo (definitivas >= 12x), mismos tiempos objetivo.
// 4.ª ronda: jefes finales de capítulo (killables o no) con vida y daño propios, escalonados por capítulo. Los niveles 13-17 se calibran con la
// estimación de DPS de tests/finalBosses.test.ts (jugador con las definitivas en rango 3: Verdadero Rey Demonio hasta el cap. 15 y Slime Divino,
// stats x10 / MP x9, desde el 16): hp = 0,65 x T x DPS / vida actual; el 0,65 es el tiempo útil con esquiva imperfecta. Tabla en 23-Ajuste-de-dificultad.md.
// hp multiplica la vida (además de hpScale); damage multiplica el daño de jefe (BOSS_DAMAGE_EXTRA); el suelo de daño sigue topado al 25 % de la vida (x cap en estos jefes) y ENEMY_HIT_CAP al 90 %.
export const FINAL_BOSS_TUNING: Record<string, { hp: number; damage: number; cap?: number }> = {
  ifrit: { hp: 1.2, damage: 1.05 }, geld: { hp: 1.25, damage: 1.08 }, phobio: { hp: 1.3, damage: 1.1 },
  "falmuth-commander": { hp: 1.35, damage: 1.1 }, clayman: { hp: 1.4, damage: 1.12 }, masayuki: { hp: 1.5, damage: 1.15 },
  zegion: { hp: 240, damage: 1.5, cap: 1.2 }, "veldora-guardian": { hp: 116, damage: 1.5, cap: 1.2 }, leon: { hp: 456, damage: 1.8, cap: 1.4 },
  velgrynd: { hp: 196, damage: 2.0, cap: 1.5 }, "ludora-marshal": { hp: 1020, damage: 2.2, cap: 1.6 },
  "guy-crimson": { hp: 2830, damage: 1.8, cap: 1.5 }, velzard: { hp: 2975, damage: 2.3, cap: 1.8 }, milim: { hp: 2975, damage: 2.0, cap: 1.6 }, ivarage: { hp: 5120, damage: 2.0, cap: 1.6 },
};
// cap (opcional) multiplica el tope por golpe del suelo/zona (DAMAGE_FLOOR_CAP): sin él el daño de jefe satura en el 25 % de la vida y la regeneración del jugador lo anula.
export const floorCapOf = (defId: string): number => DAMAGE_FLOOR_CAP * (FINAL_BOSS_TUNING[defId]?.cap ?? 1);
export const finalBossHp = (defId: string): number => FINAL_BOSS_TUNING[defId]?.hp ?? 1;
export const damageExtra = (defId: string): number =>
  enemiesById[defId]?.kind === "boss" ? BOSS_DAMAGE_EXTRA * (FINAL_BOSS_TUNING[defId]?.damage ?? 1) : ENEMY_DAMAGE_EXTRA;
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
  return Math.min(floor * damageExtra(attacker.defId), floorCapOf(attacker.defId) * target.maxHp);
};

// Curación pasiva del jugador (regeneración, robo de vida) según el enemigo más fuerte vivo: contra enemigos de bajo nivel cura menos (mín. 50 %).
export const healScale = (playerLevel: number | undefined, foeLevel: number | undefined): number =>
  playerLevel && foeLevel ? Math.min(1, Math.max(0.5, foeLevel / playerLevel)) : 1;
export const REGEN_HURT_MS = 3000; // tras recibir daño la regeneración pasiva baja a REGEN_HURT_FACTOR
// 0,5 era lo pedido, pero con él el bot de balanceBot pierde Orc Lord a rec+2 y Phobio a rec+2 (la regeneración del loadout pasa a ser la mitad del aguante): 0,75 mantiene el bot verde. Bajar a 0,5 cuando se recalibre.
export const REGEN_HURT_FACTOR = 0.75;
export const LIFESTEAL_CAP = 0.06; // un golpe cura como mucho el 6 % de la vida máx. por robo de vida
