import Decimal from "break_eternity.js";
import type { EpBonuses, Stats } from "../types/game";
import { decimal } from "./decimal";

export const calculateStatsEp = (stats: Stats): Decimal =>
  stats.hp
    .times(2)
    .plus(stats.mp.times(3))
    .plus(stats.str.times(10))
    .plus(stats.mag.times(12))
    .plus(stats.def.times(8))
    .plus(stats.spd.times(15));

export const calculateEp = (stats: Stats, bonuses: EpBonuses = {}): Decimal =>
  calculateStatsEp(stats)
    .plus(decimal(bonuses.equipmentEp ?? 0))
    .plus(decimal(bonuses.passiveEp ?? 0))
    .plus(decimal(bonuses.skillEp ?? 0));
