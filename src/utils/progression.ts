import type Decimal from "break_eternity.js";
import { allRacesById } from "../data/allRaces";
import { growthProfiles } from "../data/growthProfiles";
import type { AttributeBonuses, PlayerState, StatInput, StatKey, Stats } from "../types/game";
import { decimal } from "./decimal";
import { createStats } from "./stats";

// Ajuste de dificultad pedido tras pruebas: subir de nivel cuesta un 30 % más (1.ª-3.ª ronda) y otro x1,2 en la 4.ª.
export const XP_DIFFICULTY = 1.3 * 1.2;
export const experienceToNextLevel = (level: number): Decimal => decimal(XP_DIFFICULTY * 100 * level ** 2);

export const createAttributeBonuses = (): AttributeBonuses => ({
  hp: 0,
  mp: 0,
  str: 0,
  mag: 0,
  def: 0,
  spd: 0,
});

export const statsForLevel = (
  raceId: string,
  level: number,
  attributeBonuses: Partial<Record<StatKey, number>> = {},
  equipmentBonuses: StatInput = {},
): Stats => {
  const race = allRacesById[raceId];
  if (!race) return createStats({});
  const growth = growthProfiles[race.growthProfileId];
  const levelOffset = Math.max(0, level - 1);

  return createStats({
    hp: race.baseStats.hp.mul(1 + growth.hp * levelOffset).plus(attributeBonuses.hp ?? 0).plus(equipmentBonuses.hp ?? 0),
    mp: race.baseStats.mp.mul(1 + growth.mp * levelOffset).plus(attributeBonuses.mp ?? 0).plus(equipmentBonuses.mp ?? 0),
    str: race.baseStats.str.mul(1 + growth.str * levelOffset).plus(attributeBonuses.str ?? 0).plus(equipmentBonuses.str ?? 0),
    mag: race.baseStats.mag.mul(1 + growth.mag * levelOffset).plus(attributeBonuses.mag ?? 0).plus(equipmentBonuses.mag ?? 0),
    def: race.baseStats.def.mul(1 + growth.def * levelOffset).plus(attributeBonuses.def ?? 0).plus(equipmentBonuses.def ?? 0),
    spd: race.baseStats.spd.mul(1 + growth.spd * levelOffset).plus(attributeBonuses.spd ?? 0).plus(equipmentBonuses.spd ?? 0),
  });
};

export type ExperienceResult = {
  player: PlayerState;
  levelUps: number;
};

export const applyExperience = (player: PlayerState, amount: Decimal): ExperienceResult => {
  let level = player.level;
  let experience = player.experience.plus(amount);
  let levelUps = 0;

  while (experience.gte(experienceToNextLevel(level))) {
    experience = experience.minus(experienceToNextLevel(level));
    level += 1;
    levelUps += 1;
  }

  return {
    player: {
      ...player,
      level,
      experience,
      attributePoints: player.attributePoints + levelUps * 2,
      stats: levelUps > 0 ? statsForLevel(player.raceId, level, player.attributeBonuses) : player.stats,
    },
    levelUps,
  };
};
