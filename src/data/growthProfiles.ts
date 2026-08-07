import type { GrowthProfileId, StatKey } from "../types/game";

export type GrowthProfile = Record<StatKey, number>;

export const growthProfiles: Record<GrowthProfileId, GrowthProfile> = {
  balanced: { hp: 0.1, mp: 0.1, str: 0.1, mag: 0.1, def: 0.1, spd: 0.08 },
  amorphous: { hp: 0.1, mp: 0.15, str: 0.07, mag: 0.12, def: 0.08, spd: 0.09 },
  physical: { hp: 0.12, mp: 0.05, str: 0.14, mag: 0.04, def: 0.11, spd: 0.08 },
  undead: { hp: 0.11, mp: 0.06, str: 0.12, mag: 0.06, def: 0.15, spd: 0.04 },
  beast: { hp: 0.12, mp: 0.05, str: 0.13, mag: 0.04, def: 0.1, spd: 0.16 },
  reptile: { hp: 0.14, mp: 0.07, str: 0.14, mag: 0.06, def: 0.14, spd: 0.07 },
  tank: { hp: 0.15, mp: 0.06, str: 0.12, mag: 0.04, def: 0.15, spd: 0.04 },
  magic: { hp: 0.08, mp: 0.14, str: 0.05, mag: 0.15, def: 0.07, spd: 0.08 },
  agile: { hp: 0.09, mp: 0.06, str: 0.1, mag: 0.05, def: 0.07, spd: 0.15 },
  hybrid: { hp: 0.11, mp: 0.11, str: 0.1, mag: 0.11, def: 0.1, spd: 0.1 },
  dragon: { hp: 0.2, mp: 0.12, str: 0.18, mag: 0.14, def: 0.2, spd: 0.1 },
  spirit: { hp: 0.07, mp: 0.16, str: 0.04, mag: 0.18, def: 0.05, spd: 0.1 },
};
