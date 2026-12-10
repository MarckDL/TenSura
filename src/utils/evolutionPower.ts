import { allRacesById } from "../data/allRaces";
import type { StatKey } from "../types/game";

const keys: StatKey[] = ["hp", "mp", "str", "mag", "def", "spd"];

// Media de los cocientes por estadistica (base destino / base origen): 2 => +100 %. El crecimiento por nivel multiplica la base, asi que vale a cualquier nivel.
export const evolutionPowerRatio = (fromRaceId: string, toRaceId: string): number => {
  const from = allRacesById[fromRaceId];
  const to = allRacesById[toRaceId];
  if (!from || !to) return 1;
  return keys.reduce((total, key) => total + to.baseStats[key].div(from.baseStats[key]).toNumber(), 0) / keys.length;
};

export const evolutionPowerGainPercent = (fromRaceId: string, toRaceId: string): number => Math.round((evolutionPowerRatio(fromRaceId, toRaceId) - 1) * 100);
