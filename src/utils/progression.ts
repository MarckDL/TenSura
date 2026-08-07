import type Decimal from "break_eternity.js";
import { racesById } from "../data/races";
import { growthProfiles } from "../data/growthProfiles";
import type { PlayerState, Stats } from "../types/game";
import { decimal } from "./decimal";
import { createStats } from "./stats";

export const experienceToNextLevel = (level: number): Decimal => decimal(100).mul(level).mul(level);

export const statsForLevel = (raceId: string, level: number): Stats => {
  const race = racesById[raceId];
  if (!race) return createStats({});
  const growth = growthProfiles[race.growthProfileId];
  const levelOffset = Math.max(0, level - 1);

  return createStats({
    hp: race.baseStats.hp.mul(1 + growth.hp * levelOffset),
    mp: race.baseStats.mp.mul(1 + growth.mp * levelOffset),
    str: race.baseStats.str.mul(1 + growth.str * levelOffset),
    mag: race.baseStats.mag.mul(1 + growth.mag * levelOffset),
    def: race.baseStats.def.mul(1 + growth.def * levelOffset),
    spd: race.baseStats.spd.mul(1 + growth.spd * levelOffset),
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
      stats: levelUps > 0 ? statsForLevel(player.raceId, level) : player.stats,
    },
    levelUps,
  };
};
