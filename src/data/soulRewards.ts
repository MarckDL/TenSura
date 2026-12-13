/*
 * Almas de los jefes difíciles [A]. Antes un jefe final daba ~4·L² (≈11-14 mil) y el Slime Divino (1,5 M) pedía ~15 rondas de todos los finales.
 * Ahora souls = max(base, K · T^0,75), con T = tiempo objetivo de victoria en segundos (el de tests/finalBosses.test.ts, que ya sale de la vida
 * y del daño del jefe: vida/DPS). Así escala con la dificultad real y no con un número que otro ajuste pueda mover. Nunca baja la base.
 * Solo jefes de capítulo 7+ listados aquí; los comunes y los jefes tempranos (Ifrit, Geld, Gazel...) no cambian.
 */
export const HARD_BOSS_SECONDS: Record<string, number> = {
  phobio: 10, "falmuth-commander": 14, "hinata-ambush": 16, adalmann: 18, clayman: 20, "roy-substitute": 24, "milim-walpurgis": 28,
  hinata: 30, luminus: 32, masayuki: 36, zegion: 40, "veldora-guardian": 45, leon: 55, velgrynd: 70, "ludora-marshal": 70,
  "guy-crimson": 100, velzard: 110, milim: 140, ivarage: 170,
};
export const SOUL_SCALE = 1172; // 586 × 2 (pedido del usuario)
export const SOUL_EXPONENT = 0.75;
export const hardBossSouls = (enemyId: string, base: number): number => {
  const seconds = HARD_BOSS_SECONDS[enemyId];
  return seconds === undefined ? base : Math.max(base, Math.round((SOUL_SCALE * seconds ** SOUL_EXPONENT) / 10) * 10);
};

// Una «ronda» = derrotar una vez a los 9 jefes finales de los caps. 13-17 (la ruta de farmeo del Slime Divino).
export const FINAL_ROUND_BOSSES = ["zegion", "veldora-guardian", "leon", "velgrynd", "ludora-marshal", "guy-crimson", "velzard", "milim", "ivarage"];
export const roundsToAfford = (cost: number, soulsPerRound: number): number => Math.ceil(cost / soulsPerRound);
// Minutos por ronda: el tiempo de victoria de cada jefe + 1 min de desplazamiento/carga/recoger.
export const roundMinutes = (): number => FINAL_ROUND_BOSSES.reduce((sum, id) => sum + HARD_BOSS_SECONDS[id] / 60 + 1, 0);

// 6.ª ronda de dificultad: almas base de los enemigos NO jefes (comunes y élites) x1,3; los jefes siguen con su tabla.
export const NORMAL_SOUL_MULT = 1.3;
export const normalSouls = (kind: string, base: number): number => (kind === "boss" ? base : Math.round(base * NORMAL_SOUL_MULT));
// Multiplicador GLOBAL de las almas entregadas al ganar una etapa (arena/outcome.ts, una sola vez). No toca misiones ni costes.
export const SOUL_REWARD_MULT = 1.6;
export const deliveredSouls = (souls: number): number => Math.round(souls * SOUL_REWARD_MULT);
