import { describe, expect, it } from "vitest";
import { enemiesById } from "../src/data/enemies";
import { buildLoadout, calculateDamage, getEnemyPatternAction, rewardAfterDefeat } from "../src/utils/combatEngine";
import { createStats } from "../src/utils/stats";
import { decimal } from "../src/utils/decimal";

describe("combat engine", () => {
  it("calculates physical and magical damage with a minimum of one", () => {
    const attacker = createStats({ hp: 100, mp: 100, str: 30, mag: 40, def: 10, spd: 10 });
    const defender = createStats({ hp: 100, mp: 100, str: 10, mag: 10, def: 20, spd: 10 });

    expect(calculateDamage(attacker, defender, { element: "physical" }).toNumber()).toBe(40);
    expect(calculateDamage(attacker, defender, { element: "magic", power: decimal(10) }).toNumber()).toBe(70);
    expect(calculateDamage(attacker, defender, { element: "physical", power: decimal(0), immune: true }).toNumber()).toBe(0);
    expect(calculateDamage(attacker, defender, { element: "physical", power: decimal(0), defending: true }).toNumber()).toBe(20);
    expect(calculateDamage(attacker, defender, { element: "physical", power: decimal(0), critical: true }).toNumber()).toBe(60);
    expect(calculateDamage(attacker, { ...defender, def: decimal(9999) }, { element: "physical" }).toNumber()).toBe(1);
  });

  it("builds the automatic 4/4/1 loadout and preserves scalable values", () => {
    const loadout = buildLoadout(["predator", "great-sage", "pain-nullification", "physical-resistance", "fire-resistance"], []);
    expect(loadout.activeSkillIds).toEqual(["predator"]);
    expect(loadout.passiveSkillIds).toEqual(["great-sage", "pain-nullification", "physical-resistance", "fire-resistance"]);
    expect(loadout.spiritSkillId).toBeNull();
    const large = decimal("1e100").times(2);
    expect(large.gt(decimal("1e100"))).toBe(true);
    expect(large.lt(decimal("3e100"))).toBe(true);
  });

  it("uses deterministic patterns and exact defeat penalty", () => {
    expect(getEnemyPatternAction(enemiesById["leader-wolf"], 1)).toBe("howl");
    expect(getEnemyPatternAction(enemiesById["leader-wolf"], 99)).toBe("wolf-strike");
    expect(rewardAfterDefeat({ souls: 101, experience: 100, marker: "kept" })).toEqual({ souls: 90, experience: 90, marker: "kept" });
  });
});
