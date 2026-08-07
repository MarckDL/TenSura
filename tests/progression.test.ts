import { beforeEach, describe, expect, it } from "vitest";
import { racesById } from "../src/data/races";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { applyExperience, experienceToNextLevel, statsForLevel } from "../src/utils/progression";

describe("player progression", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  it("uses quadratic experience thresholds and preserves the remainder", () => {
    expect(experienceToNextLevel(1).toNumber()).toBe(100);
    expect(experienceToNextLevel(3).toNumber()).toBe(900);

    const player = usePlayerStore.getState().player;
    const result = applyExperience(player, experienceToNextLevel(1).plus(25));
    expect(result.player.level).toBe(2);
    expect(result.player.experience.toNumber()).toBe(25);
    expect(result.levelUps).toBe(1);
  });

  it("processes several level-ups from a single reward", () => {
    const player = usePlayerStore.getState().player;
    const result = applyExperience(player, 14000);
    expect(result.player.level).toBe(8);
    expect(result.player.experience.toNumber()).toBe(0);
    expect(result.levelUps).toBe(7);
  });

  it("applies the selected racial profile and recalculates EP after leveling", () => {
    const initial = usePlayerStore.getState().player;
    const baseHp = initial.stats.hp;
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: 100, materials: [], skillIds: [] });
    const leveled = usePlayerStore.getState().player;

    expect(leveled.level).toBe(2);
    expect(leveled.stats.hp.gt(baseHp)).toBe(true);
    expect(leveled.ep.gt(initial.ep)).toBe(true);
    expect(statsForLevel("slime", 2).hp.eq(leveled.stats.hp)).toBe(true);
  });

  it("defines a valid growth profile for all sixteen races", () => {
    expect(Object.keys(racesById)).toHaveLength(16);
    for (const race of Object.values(racesById)) {
      expect(race.growthProfileId).toBeTruthy();
      expect(Object.values(race.baseStats).every((value) => value.gt(0))).toBe(true);
    }
  });
});
