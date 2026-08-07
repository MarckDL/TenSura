import Decimal from "break_eternity.js";
import type { StatInput, Stats } from "../types/game";
import { decimal } from "./decimal";

export const createStats = (values: StatInput): Stats => ({
  hp: decimal(values.hp ?? 0),
  mp: decimal(values.mp ?? 0),
  str: decimal(values.str ?? 0),
  mag: decimal(values.mag ?? 0),
  def: decimal(values.def ?? 0),
  spd: decimal(values.spd ?? 0),
});

export const cloneStats = (stats: Stats): Stats => createStats(stats);

export const mergeStats = (stats: Stats, updates: StatInput): Stats =>
  createStats({
    hp: updates.hp ?? stats.hp,
    mp: updates.mp ?? stats.mp,
    str: updates.str ?? stats.str,
    mag: updates.mag ?? stats.mag,
    def: updates.def ?? stats.def,
    spd: updates.spd ?? stats.spd,
  });
