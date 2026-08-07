import { describe, expect, it } from "vitest";
import { races } from "../src/data/races";

const validTiers = new Set(["common", "uncommon", "rare", "exceptional", "mythic"]);

describe("catálogo de razas", () => {
  it("registra las 16 razas base", () => {
    expect(races).toHaveLength(16);
  });

  it("mantiene estadísticas positivas y tiers válidos", () => {
    for (const race of races) {
      expect(validTiers.has(race.tier)).toBe(true);
      expect(race.baseWeight).toBeGreaterThan(0);
      for (const value of Object.values(race.baseStats)) {
        expect(value.gt(0)).toBe(true);
      }
    }
  });
});
