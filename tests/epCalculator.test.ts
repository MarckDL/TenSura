import Decimal from "break_eternity.js";
import { describe, expect, it } from "vitest";
import { calculateEp, calculateStatsEp } from "../src/utils/epCalculator";
import { racesById } from "../src/data/races";

describe("cálculo de Puntos de Existencia", () => {
  it("calcula 1,805 EP para el Slime inicial", () => {
    expect(calculateStatsEp(racesById.slime.baseStats).eq(1805)).toBe(true);
  });

  it("suma los bonos de equipo, pasivas y habilidades", () => {
    const ep = calculateEp(racesById.slime.baseStats, {
      equipmentEp: 100,
      passiveEp: 25,
      skillEp: 75,
    });

    expect(ep.eq(2005)).toBe(true);
  });

  it("mantiene precisión con números grandes", () => {
    const hugeStats = {
      hp: new Decimal("1e100"),
      mp: new Decimal("2e100"),
      str: new Decimal("3e100"),
      mag: new Decimal("4e100"),
      def: new Decimal("5e100"),
      spd: new Decimal("6e100"),
    };

    expect(calculateStatsEp(hugeStats).gt(0)).toBe(true);
    expect(calculateStatsEp(hugeStats).toString()).toContain("e");
  });
});
