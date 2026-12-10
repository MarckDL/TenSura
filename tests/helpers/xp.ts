import { experienceToNextLevel } from "../../src/utils/progression";

// XP total para llegar justo a `level` desde el nivel 1 (la curva puede cambiar de fórmula sin tocar los tests).
export const xpToReach = (level: number): number => {
  let total = 0;
  for (let l = 1; l < level; l++) total += experienceToNextLevel(l).toNumber();
  return total;
};
