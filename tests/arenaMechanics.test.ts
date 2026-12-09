import { describe, expect, it } from "vitest";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import { applyPassives, toArenaSkill } from "../src/arena/skills";
import type { ArenaActor, ArenaInput, ArenaState } from "../src/arena/types";
import { skillsById } from "../src/data/skills";
import type { SkillDefinition } from "../src/types/game";
import { decimal } from "../src/utils/decimal";

const stats = { hp: 1000, mp: 100, str: 50, mag: 50, def: 5, spd: 40 };
const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const press = (patch: Partial<ArenaInput>): ArenaInput => ({ ...none, ...patch });
const hero = (patch: Partial<ArenaActor> = {}) => createActor({ id: "p", side: "player", defId: "hero", stats, x: 100, ...patch });
const foe = (patch: Partial<ArenaActor> = {}) => createActor({ id: "e", side: "enemy", defId: "common-slime", stats: { ...stats, def: 0 }, x: 150, ...patch });
const world = (...actors: ArenaActor[]): ArenaState => ({ ...createArena({ width: 2000, floorY: 400, player: actors[0] }), actors });
const get = (state: ArenaState, id: string) => state.actors.find((actor) => actor.id === id)!;
const withEffect = (patch: Partial<SkillDefinition>): SkillDefinition => ({ ...skillsById["black-ray"], id: "test-skill", ...patch });
const strike = (state: ArenaState, input: ArenaInput = press({ attack: true }), steps = 4) => {
  for (let i = 0; i < steps; i += 1) state = stepArena(state, { p: input }, 50);
  return state;
};

describe("passive perks in the arena", () => {
  it("lifesteal heals the attacker for a share of the damage it deals", () => {
    const wounded = applyPassives(hero({ hp: 500 }), []);
    wounded.perks.lifesteal = 0.5;
    const state = strike(world(wounded, foe()));
    const dealt = 1000 - get(state, "e").hp;
    expect(dealt).toBeGreaterThan(0);
    expect(get(state, "p").hp).toBeCloseTo(500 + dealt * 0.5, 0);
  });

  it("flat damage bonus and low-hp bonus scale outgoing damage", () => {
    const plain = get(strike(world(hero(), foe())), "e").hp;
    const flat = hero(); flat.perks.damage = 0.5;
    const boosted = get(strike(world(flat, foe())), "e").hp;
    expect(1000 - boosted).toBeGreaterThan((1000 - plain) * 1.4);
    const rage = hero({ hp: 100 }); rage.perks.lowHp = 1; // casi sin vida => casi el doble
    expect(1000 - get(strike(world(rage, foe())), "e").hp).toBeGreaterThan((1000 - plain) * 1.7);
  });

  it("execute bonus only applies to targets under 30 % health", () => {
    const killer = hero(); killer.perks.execute = 1;
    const healthy = 1000 - get(strike(world(killer, foe())), "e").hp;
    const weak = foe({ hp: 290 });
    const hit = 290 - get(strike(world(killer, weak)), "e").hp;
    expect(hit).toBeGreaterThan(healthy * 1.8);
  });

  it("reflect returns a share of the damage to the attacker", () => {
    const thorns = foe(); thorns.perks.reflect = 0.5;
    const state = strike(world(hero(), thorns));
    expect(1000 - get(state, "p").hp).toBeGreaterThan(0);
  });

  it("survive keeps you at 1 hp once, then you can die", () => {
    const tough = hero({ hp: 1 }); tough.flags = { survive: true };
    let state = world(tough, foe());
    state = stepArena(state, { e: press({ attack: true }), p: none }, 100);
    state = stepArena(state, { e: press({ attack: true }), p: none }, 50);
    expect(get(state, "p").hp).toBe(1);
    expect(get(state, "p").flags.survive).toBe(false);
    for (let i = 0; i < 10; i += 1) state = stepArena(state, { e: press({ attack: true }), p: none }, 100);
    expect(get(state, "p").state).toBe("dead");
  });
});

describe("active skill mechanics", () => {
  it("a multi-stat buff applies every stat and can target allies too", () => {
    const spec = toArenaSkill(withEffect({ combatEffect: { kind: "buffs", buffs: [{ stat: "str", percent: 0.5 }, { stat: "def", percent: -0.2 }], durationTurns: 3, allies: true } }))!;
    const buffed = hero({ skills: [spec], mp: 100 });
    const mate = createActor({ id: "m", side: "ally", defId: "goblin", stats, x: 120 });
    const next = stepArena(world(buffed, mate, foe({ x: 1500 })), { p: press({ skillSlot: 0 }) }, 50);
    for (const id of ["p", "m"]) {
      expect(get(next, id).buffs.map((buff) => buff.stat).sort()).toEqual(["def", "str"]);
    }
    expect(get(next, "e").buffs).toHaveLength(0);
  });

  it("a debuff slows the target (its movement uses the effective speed)", () => {
    const spec = toArenaSkill(withEffect({ combatEffect: { kind: "damage", element: "magic", power: 10, shape: "area", debuff: { stat: "spd", percent: -0.5, durationTurns: 2 } } }))!;
    let state = world(hero({ skills: [spec] }), foe({ x: 160 }));
    state = stepArena(state, { p: press({ skillSlot: 0 }) }, 50);
    expect(get(state, "e").buffs[0]).toMatchObject({ stat: "spd", multiplier: 0.5 });
    const before = get(state, "e").x;
    state = stepArena(state, { e: press({ right: true }) }, 100);
    const slowed = get(state, "e").x - before;
    const free = get(stepArena(world(foe({ x: 160 })), { e: press({ right: true }) }, 100), "e").x - 160;
    expect(slowed).toBeLessThan(free);
  });

  it("projectile debuffs apply when the shot lands", () => {
    const spec = toArenaSkill(withEffect({ combatEffect: { kind: "damage", element: "dark", power: 10, shape: "projectile", debuff: { stat: "str", percent: -0.3, durationTurns: 2 } } }))!;
    let state = world(hero({ skills: [spec] }), foe({ x: 160 }));
    for (let i = 0; i < 6; i += 1) state = stepArena(state, { p: press({ skillSlot: i === 0 ? 0 : null }) }, 50);
    expect(get(state, "e").buffs.some((buff) => buff.stat === "str" && buff.multiplier === 0.7)).toBe(true);
  });
});
