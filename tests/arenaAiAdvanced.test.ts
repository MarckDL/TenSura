import { describe, expect, it } from "vitest";
import { createActor, createArena } from "../src/arena/sim";
import { decideAlly, decideEnemy, stepWithAi } from "../src/arena/ai";
import { aggroOf, groundThreat, isWounded } from "../src/arena/aiExtras";
import { competentBot } from "../src/arena/bot";
import { buildCompanions } from "../src/arena/companions";
import { arenaEnemyDefs, createEnemyActor, type ArenaEnemyDef } from "../src/data/arenaEnemies";
import type { ArenaActor, ArenaInput, ArenaState } from "../src/arena/types";

const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const hero = (patch: Partial<ArenaActor> = {}) =>
  createActor({ id: "p", side: "player", defId: "hero", stats: { hp: 5000, mp: 20, str: 20, mag: 5, def: 50, spd: 40 }, x: 100, ...patch });
const world = (...actors: ArenaActor[]): ArenaState => ({ ...createArena({ width: 3000, floorY: 400, player: hero() }), actors: [hero(), ...actors] });
const find = (state: ArenaState, id: string) => state.actors.find((actor) => actor.id === id)!;
const withDef = (id: string, patch: Partial<ArenaEnemyDef>) => {
  arenaEnemyDefs[id] = { ...arenaEnemyDefs["goblin-scout"], retreat: undefined, evade: undefined, flank: undefined, opportunist: undefined, combos: undefined, enemyId: id, ...patch };
  return id;
};
const spawn = (defId: string, id: string, x: number, patch: Partial<ArenaActor> = {}): ArenaActor => ({ ...createEnemyActor("goblin-scout", id, x), defId, ...patch });
const run = (state: ArenaState, ms: number, input = none): ArenaState => { for (let t = 0; t < ms; t += 16) state = stepWithAi(state, input, 16); return state; };

describe("pincer: grouped flankers take both sides of the player", () => {
  const pair = (def: string) => run(world(spawn(def, "a", 450), spawn(def, "b", 500)), 3000);
  it("one ends on each side", () => {
    const state = pair(withDef("t-pincer", { flank: true }));
    const xs = [find(state, "a").x, find(state, "b").x];
    expect(Math.min(...xs)).toBeLessThan(100);
    expect(Math.max(...xs)).toBeGreaterThan(100);
  });
  it("without the field both stay on the same side", () => {
    const state = pair(withDef("t-nopincer", {}));
    expect(Math.min(find(state, "a").x, find(state, "b").x)).toBeGreaterThan(100);
  });
  it("a lone flanker just charges", () => {
    const state = run(world(spawn(withDef("t-solo", { flank: true }), "a", 600)), 3000);
    expect(find(state, "a").x).toBeGreaterThan(100);
  });
});

describe("ranged repositioning", () => {
  const archer = withDef("t-archer", { kite: { minPx: 170 }, castRangePx: 460, reposition: { everyMs: 2000 }, skills: [{ id: "t-arrow", kind: "projectile", cooldownMs: 99999, mpCost: 0, power: 5, element: "physical", rangePx: 0 }] });
  const at = (timeMs: number) => {
    const foe = spawn(archer, "r", 500, { cooldownsMs: { "t-arrow": 5000 } });
    return decideEnemy(foe, { ...world(foe), timeMs });
  };
  it("holds the far band in even periods and closes in during odd ones", () => {
    expect(at(0)).toMatchObject({ left: false, right: false });
    expect(at(2500)).toMatchObject({ left: true }); // acerca a la banda cercana
  });
});

describe("ground telegraphs (mage spell, boss sweep/leap/barrier)", () => {
  const mage = withDef("t-mage", { areaCast: { rangePx: 900, radiusPx: 80, telegraphMs: 800, cooldownMs: 9000, power: 20, element: "magic" } });
  const dmgAfter = (patch: Partial<ArenaActor>, afterWarningInput: ArenaInput = none) => {
    let state = world(spawn(mage, "m", 800, { stats: { ...createEnemyActor("goblin-scout", "z", 0).stats, str: 200, mag: 200 } }));
    state = { ...state, actors: state.actors.map((a) => (a.id === "p" ? { ...a, ...patch } : a)) };
    state = run(state, 300);
    expect(find(state, "m").flags.gWinding).toBe(true); // el aviso ya está en el suelo
    const mid = run(state, 200, afterWarningInput);
    expect(find(mid, "p").hp).toBe(5000); // durante el aviso no hay daño
    return 5000 - find(run(mid, 900, afterWarningInput), "p").hp;
  };
  it("hurts a player who stays in the zone, not one who walks out or jumps over it", () => {
    expect(dmgAfter({})).toBeGreaterThan(0);
    expect(dmgAfter({}, { ...none, right: true })).toBe(0);
    expect(dmgAfter({ y: -5000 })).toBe(0);
  });
  it("the warning zone is fixed when it starts (it does not follow the player)", () => {
    let state = run(world(spawn(mage, "m", 400)), 100);
    const { gx0, gx1 } = find(state, "m").perks;
    state = run(state, 300, { ...none, right: true });
    expect([find(state, "m").perks.gx0, find(state, "m").perks.gx1]).toEqual([gx0, gx1]);
    expect(groundThreat({ ...find(state, "m"), cooldownsMs: { gWind: 100 } }, (gx0 + gx1) / 2)).toBe(true);
    expect(groundThreat({ ...find(state, "m"), cooldownsMs: { gWind: 2000 } }, (gx0 + gx1) / 2)).toBe(false);
  });

  const boss = (moves: ArenaEnemyDef["moves"], hpRatio: number) => {
    const id = withDef("t-boss", { moves, aggroRange: 700 });
    const foe = spawn(id, "b", 330);
    return { ...world({ ...foe, hp: foe.maxHp * hpRatio }) };
  };
  const sweep = { kind: "sweep" as const, hpBelow: 0.6, cooldownMs: 5000, telegraphMs: 500, lengthPx: 300, damageMult: 1 };
  it("moves only unlock below their hpBelow (life phases)", () => {
    expect(find(run(boss([sweep], 1), 100), "b").flags.gWinding).toBeFalsy();
    expect(find(run(boss([sweep], 0.5), 100), "b").flags.gWinding).toBe(true);
  });
  it("sweep hits a line in front of the boss and respects its cooldown", () => {
    let state = run(boss([sweep], 0.5), 1000);
    expect(find(state, "p").hp).toBeLessThan(5000);
    expect(find(state, "b").cooldownsMs.mv0).toBeGreaterThan(0);
    state = run(state, 300);
    expect(find(state, "b").flags.gWinding).toBeFalsy();
  });
  it("leap lands on the player's spot and its shockwave hits", () => {
    const leap = { kind: "leap" as const, hpBelow: 1, cooldownMs: 9000, telegraphMs: 400, radiusPx: 90, damageMult: 1, minPx: 100, rangePx: 600 };
    const state = run(boss([leap], 1), 600);
    expect(Math.abs(find(state, "b").x - 100)).toBeLessThan(60);
    expect(find(state, "p").hp).toBeLessThan(5000);
  });
  it("barrier raises the boss's DEF for a while", () => {
    const barrier = { kind: "barrier" as const, hpBelow: 0.5, cooldownMs: 9000, durationMs: 3000, defMult: 1.5 };
    const state = run(boss([barrier], 0.4), 100);
    expect(find(state, "b").buffs.some((b) => b.stat === "def" && b.multiplier === 1.5)).toBe(true);
    expect(run(boss([barrier], 0.9), 100).actors.find((a) => a.id === "b")!.buffs.some((b) => b.stat === "def")).toBe(false);
  });
  it("the competent bot rolls out of a zone about to land", () => {
    const state = run(world(spawn(mage, "m", 400)), 450); // quedan ~350 ms
    const late = run(state, 100);
    let dodged = 0;
    for (let i = 0; i < 12; i++) if (competentBot({ ...late, timeMs: late.timeMs + i * 500 }, 1).dodge) dodged++;
    expect(dodged).toBeGreaterThan(0);
  });
});

describe("opportunists, aggression and companions", () => {
  const hunter = withDef("t-hunter", { opportunist: true, aggroRange: 700, attackRange: 55 });
  const ally = (x: number, hp = 1) => createActor({ id: "ally", side: "ally", defId: "goblin-clan", stats: { hp: 500, mp: 0, str: 5, mag: 0, def: 0, spd: 10 }, x, hp: 500 * hp });

  it("knows who is wounded: low life, or a potion just drunk without being healthy", () => {
    expect(isWounded(hero({ hp: 1000 }))).toBe(true);
    expect(isWounded(hero({ hp: 3000, cooldownsMs: { potion: 5000 } }))).toBe(true);
    expect(isWounded(hero({ hp: 4000 }))).toBe(false);
  });

  it("the picked target differs between opportunist and plain when the player is hurt and the ally is closer", () => {
    // jugador herido a la izquierda (x=0), aliado sano a la derecha del enemigo (x=560): el oportunista va a la izquierda, el normal a la derecha.
    const setup = (def: string) => {
      const foe = spawn(def, "f", 500);
      return decideEnemy(foe, { ...world(), actors: [hero({ hp: 1000, x: 0 }), ally(560), foe] });
    };
    expect(setup(hunter).left).toBe(true);
    expect(setup(withDef("t-plain2", { aggroRange: 700 })).right).toBe(true);
  });

  it("attacks wounded targets faster", () => {
    const delay = (hp: number) => {
      const foe = spawn(hunter, "f", 130);
      let state = { ...world(foe), actors: [hero({ hp }), foe] };
      state = stepWithAi(state, none, 16);
      return find(state, "f").cooldownsMs.attack;
    };
    expect(delay(1000)).toBeLessThan(delay(5000) * 0.9);
  });

  it("aggression grows with the player's level over the enemy's", () => {
    const def = arenaEnemyDefs["goblin-scout"];
    expect(aggroOf(createEnemyActor("goblin-scout", "a", 0), def)).toBe(def.aggroRange);
    expect(aggroOf(createEnemyActor("goblin-scout", "a", 0, 25), def)).toBeGreaterThan(def.aggroRange * 1.1);
  });

  it("a healer companion heals the hurt player and does not waste the spell when everyone is fine", () => {
    const [goblin] = buildCompanions([{ id: "g", defId: "goblin-clan", role: "companion", level: 1 } as never]);
    expect(goblin.skills.some((s) => s.kind === "heal")).toBe(true);
    const near = { ...goblin, x: 150 };
    expect(decideAlly(near, { ...world(near), actors: [hero({ hp: 1000 }), near] }).skillSlot).toBe(0);
    expect(decideAlly(near, { ...world(near), actors: [hero({ hp: 5000 }), near] }).skillSlot).toBeNull();
  });

  it("with the leader hurt, the ally engages whoever threatens the leader", () => {
    const guard = ally(300);
    const nearAlly = spawn(withDef("t-x", {}), "x", 340);
    const nearLeader = spawn(withDef("t-x", {}), "y", 110);
    const state = (hp: number) => ({ ...world(), actors: [hero({ hp }), guard, nearAlly, nearLeader] });
    expect(decideAlly(guard, state(5000)).right).toBe(true); // sano: el más cercano a él
    expect(decideAlly(guard, state(1000)).left).toBe(true); // herido: el que acecha al líder
  });
});
