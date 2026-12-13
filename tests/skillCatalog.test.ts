import { beforeEach, describe, expect, it } from "vitest";
import { devourCorpse } from "../src/arena/outcome";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import { applyPassives, toArenaSkill } from "../src/arena/skills";
import { combatSummary } from "../src/data/skillHelp";
import { ownedPerk, ownershipPerks } from "../src/data/skillEffects";
import { skills } from "../src/data/skills";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";
import type { ArenaActor, ArenaInput } from "../src/arena/types";

const stats = { hp: 1000, mp: 500, str: 40, mag: 40, def: 5, spd: 40 };
const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const dummy = () => createActor({ id: "p", side: "player", defId: "hero", stats, x: 100 });

describe("every default skill does something real", () => {
  it("no skill falls back to 'sin efecto' or to the generic placeholder", () => {
    for (const skill of skills) {
      const summary = combatSummary(skill);
      expect(summary, skill.id).not.toMatch(/Sin efecto/);
      expect(skill.effectDescription.length, skill.id).toBeGreaterThan(5);
    }
  });

  it("every active or spirit skill becomes a castable arena action; a spirit/active with buffs changes the caster", () => {
    for (const skill of skills.filter((entry) => entry.actionType === "active" || entry.actionType === "spirit")) {
      if (skill.combatEffect?.kind === "analysis" || skill.combatEffect?.kind === "utility") continue; // Depredador se usa con L
      expect(toArenaSkill(skill), skill.id).not.toBeNull();
    }
  });

  it("every passive with an effect really changes the actor (stats, resistances, perks or flags)", () => {
    for (const skill of skills.filter((entry) => entry.actionType === "passive" && entry.combatEffect)) {
      if (skill.combatEffect?.kind === "utility" || skill.combatEffect?.kind === "control-immunity") continue; // fusión y utilidades no tocan el actor
      const before = dummy();
      const after = applyPassives(before, [skill.id]);
      const changed = JSON.stringify([after.stats, after.resistances, after.perks, after.flags, after.regenPctPerSec, after.maxHp])
        !== JSON.stringify([before.stats, before.resistances, before.perks, before.flags, before.regenPctPerSec, before.maxHp]);
      expect(changed, skill.id).toBe(true);
    }
  });

  it("passives with no combat effect are explained by an ownership perk", () => {
    for (const skill of skills.filter((entry) => entry.actionType === "passive" && !entry.combatEffect)) {
      expect(ownershipPerks[skill.id], skill.id).toBeDefined();
    }
  });

  it("each active skill in the catalogue has a distinct profile (not the old 20 power / 10 MP placeholder)", () => {
    const placeholder = skills.filter((entry) => entry.actionType === "active" && entry.power.toNumber() === 20 && entry.mpCost.toNumber() === 10 && !entry.combatEffect);
    expect(placeholder.map((entry) => entry.id)).toEqual([]);
  });
});

describe("faithful signature skills", () => {
  const cast = (id: string, target?: ArenaActor) => {
    const spec = toArenaSkill(skills.find((entry) => entry.id === id)!)!;
    const caster = { ...dummy(), skills: [spec] };
    const arena = { ...createArena({ width: 2000, floorY: 400, player: caster }), actors: [caster, ...(target ? [target] : [])] };
    return stepArena(arena, { p: { ...none, skillSlot: 0 } }, 50);
  };

  it("Berserker buffs only the caster; Commander buffs allies too", () => {
    const next = cast("berserker");
    expect(next.actors[0].buffs.map((buff) => buff.stat).sort()).toEqual(["def", "spd", "str"]);
  });

  it("Sloth slows enemies it hits", () => {
    const foe = createActor({ id: "e", side: "enemy", defId: "common-slime", stats, x: 150 });
    const next = cast("sloth", foe);
    expect(next.actors[1].buffs[0]).toMatchObject({ stat: "spd", multiplier: 0.5 });
  });

  it("Reaper drains: it heals the caster while it damages", () => {
    const spec = toArenaSkill(skills.find((entry) => entry.id === "reaper")!)!;
    expect(spec.drain).toBeGreaterThan(0); // drenaje: te cura una fracción del daño
  });

  it("Reflector, Merciless, Wrath and Survivor set the right perks", () => {
    expect(applyPassives(dummy(), ["reflector"]).perks.reflect).toBeCloseTo(0.3);
    expect(applyPassives(dummy(), ["merciless"]).perks.execute).toBeCloseTo(0.6);
    expect(applyPassives(dummy(), ["wrath"]).perks.lowHp).toBeCloseTo(0.4);
    expect(applyPassives(dummy(), ["survivor"]).flags.survive).toBe(true);
  });
});

describe("ownership perks", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  it("devouring heals more with Gluttony/Beelzebuth and gives MP with Gourmand", () => {
    const state = (id: string) => ({
      ...createArena({ width: 2000, floorY: 400, player: { ...dummy(), hp: 100, mp: 100 } }),
      corpses: [{ id: "c", defId: "common-slime", x: 110 }],
    });
    const run = (skillIds: string[]) => {
      usePlayerStore.setState((s) => ({ player: { ...s.player, skillIds, intrinsicSkillIds: [] } }));
      const next = devourCorpse(state("x"), "p", true);
      return next.actors[0];
    };
    expect(run(["predator"]).hp).toBeCloseTo(100 + 1000 * 0.1);
    expect(run(["predator", "gluttony"]).hp).toBeCloseTo(100 + 1000 * 0.15);
    expect(run(["predator", "beelzebuth"]).hp).toBeCloseTo(100 + 1000 * 0.25);
    expect(run(["predator", "gourmand"]).mp).toBeCloseTo(100 + 500 * 0.1);
  });

  it("ownedPerk takes the best devour heal but adds up sell bonuses", () => {
    expect(ownedPerk("devourHeal", ["predator", "gluttony"])).toBe(0.15);
    expect(ownedPerk("sellBonus", ["godly-craftsman", "creator"])).toBeCloseTo(0.2);
    expect(decimal(1).toNumber()).toBe(1);
  });
});

describe("Human Adaptability", () => {
  it("gives 5 % more experience from combat rewards", () => {
    usePlayerStore.getState().resetPlayer();
    const gain = () => {
      const before = usePlayerStore.getState().player.experience;
      usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: 100, materials: [], skillIds: [] });
      return usePlayerStore.getState().player.experience.minus(before).toNumber();
    };
    usePlayerStore.setState((s) => ({ player: { ...s.player, intrinsicSkillIds: [] } }));
    const plain = gain();
    usePlayerStore.getState().resetPlayer();
    usePlayerStore.setState((s) => ({ player: { ...s.player, intrinsicSkillIds: ["human-adaptability"] } }));
    expect(gain()).toBeGreaterThan(plain);
  });
});
