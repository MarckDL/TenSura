import { xpToReach } from "./helpers/xp";
import { beforeEach, describe, expect, it } from "vitest";
import { racesById } from "../src/data/races";
import { usePlayerStore } from "../src/store/usePlayerStore";
import type { StatKey } from "../src/types/game";
import { applyExperience, experienceToNextLevel, statsForLevel, XP_DIFFICULTY } from "../src/utils/progression";

describe("player progression", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  it("uses a power-curve experience thresholds and preserves the remainder", () => {
    expect(experienceToNextLevel(1).toNumber()).toBe(XP_DIFFICULTY * 100);
    expect(experienceToNextLevel(3).toNumber()).toBe(XP_DIFFICULTY * 900);

    const player = usePlayerStore.getState().player;
    const result = applyExperience(player, experienceToNextLevel(1).plus(25));
    expect(result.player.level).toBe(2);
    expect(result.player.experience.toNumber()).toBe(25);
    expect(result.levelUps).toBe(1);
  });

  it("processes several level-ups from a single reward", () => {
    const player = usePlayerStore.getState().player;
    const result = applyExperience(player, xpToReach(8));
    expect(result.player.level).toBe(8);
    expect(result.player.experience.toNumber()).toBe(0);
    expect(result.levelUps).toBe(7);
    expect(result.player.attributePoints).toBe(14);
  });

  it("applies the selected racial profile and recalculates EP after leveling", () => {
    const initial = usePlayerStore.getState().player;
    const baseHp = initial.stats.hp;
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: experienceToNextLevel(1).toNumber(), materials: [], skillIds: [] });
    const leveled = usePlayerStore.getState().player;

    expect(leveled.level).toBe(2);
    expect(leveled.stats.hp.gt(baseHp)).toBe(true);
    expect(leveled.ep.gt(initial.ep)).toBe(true);
    expect(statsForLevel("slime", 2).hp.eq(leveled.stats.hp)).toBe(true);
    expect(leveled.attributePoints).toBe(2);
  });

  it("adds two points per level and preserves unspent points across later levels", () => {
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: experienceToNextLevel(1).toNumber(), materials: [], skillIds: [] });
    usePlayerStore.getState().allocateAttribute("hp");
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: experienceToNextLevel(2).toNumber(), materials: [], skillIds: [] });

    const player = usePlayerStore.getState().player;
    expect(player.level).toBe(3);
    expect(player.attributePoints).toBe(3);
    expect(player.attributeBonuses.hp).toBe(1);
    expect(player.stats.hp.eq(statsForLevel("slime", 3, { hp: 1 }).hp)).toBe(true);
  });

  it("adds exactly one point to the selected stat and applies the correct EP weight", () => {
    const cases: Array<{ stat: StatKey; ep: number }> = [
      { stat: "hp", ep: 2 },
      { stat: "mp", ep: 3 },
      { stat: "str", ep: 10 },
      { stat: "mag", ep: 12 },
      { stat: "def", ep: 8 },
      { stat: "spd", ep: 15 },
    ];

    for (const { stat, ep } of cases) {
      usePlayerStore.getState().resetPlayer();
      usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: experienceToNextLevel(1).toNumber(), materials: [], skillIds: [] });
      const before = usePlayerStore.getState().player;

      usePlayerStore.getState().allocateAttribute(stat);
      const after = usePlayerStore.getState().player;

      expect(after.attributeBonuses[stat]).toBe(1);
      expect(after.stats[stat].eq(before.stats[stat].plus(1))).toBe(true);
      expect(after.ep.minus(before.ep).eq(ep)).toBe(true);
    }
  });

  it("rejects invalid or unaffordable allocations", () => {
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: experienceToNextLevel(1).toNumber(), materials: [], skillIds: [] });

    usePlayerStore.getState().allocateAttribute("hp", 3);
    usePlayerStore.getState().allocateAttribute("hp", 0);
    usePlayerStore.getState().allocateAttribute("hp", -1);
    expect(usePlayerStore.getState().player.attributePoints).toBe(2);
    expect(usePlayerStore.getState().player.attributeBonuses.hp).toBe(0);

    usePlayerStore.getState().allocateAttribute("hp", 2);
    usePlayerStore.getState().allocateAttribute("hp");
    expect(usePlayerStore.getState().player.attributePoints).toBe(0);
    expect(usePlayerStore.getState().player.attributeBonuses.hp).toBe(2);
  });

  it("keeps scalable numeric precision in high-level calculations", () => {
    const stats = statsForLevel("slime", 1_000_000, { hp: 2 });
    expect(stats.hp.gt(100)).toBe(true);
    expect(stats.hp.minus(2).div(100).toNumber()).toBeCloseTo(100_000.9, 5);
  });

  it("defines a valid growth profile for all sixteen races", () => {
    expect(Object.keys(racesById)).toHaveLength(18);
    for (const race of Object.values(racesById)) {
      expect(race.growthProfileId).toBeTruthy();
      expect(Object.values(race.baseStats).every((value) => value.gt(0))).toBe(true);
    }
  });
});
