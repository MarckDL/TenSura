import { describe, expect, it } from "vitest";
import { applyEnemySpecials, decideAlly, decideEnemy, stepWithAi } from "../src/arena/ai";
import { createActor, createArena, dealDamage, stepArena } from "../src/arena/sim";
import { toArenaSkill } from "../src/arena/skills";
import { summonDefs } from "../src/arena/summons";
import { arenaEnemyDefs, createEnemyActor } from "../src/data/arenaEnemies";
import { combatSummary } from "../src/data/skillHelp";
import { skillsById } from "../src/data/skills";
import type { ArenaActor, ArenaEvent, ArenaInput, ArenaState } from "../src/arena/types";

const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const stats = { hp: 1000, mp: 500, str: 10, mag: 10, def: 10, spd: 40 };
const hero = (patch: Partial<ArenaActor> = {}) => createActor({ id: "p", side: "player", defId: "hero", stats, x: 100, ...patch });
const world = (width: number, ...rest: ArenaActor[]): ArenaState => ({ ...createArena({ width, floorY: 400, player: rest[0] }), actors: rest });

describe("heal to allies", () => {
  it("water spirit heals nearby allies but not far ones or enemies", () => {
    const spec = toArenaSkill(skillsById["water-spirit"])!;
    expect(spec.healAllies).toBe(true);
    const caster = hero({ skills: [spec], hp: 500 });
    const near = createActor({ id: "a1", side: "ally", defId: "x", stats, x: 200, hp: 500 });
    const far = createActor({ id: "a2", side: "ally", defId: "x", stats, x: 1500, hp: 500 });
    const foe = createActor({ id: "e", side: "enemy", defId: "x", stats, x: 250, hp: 500 });
    const next = stepArena(world(3000, caster, near, far, foe), { p: { ...none, skillSlot: 0 } }, 16);
    const hp = (id: string) => next.actors.find((a) => a.id === id)!.hp;
    expect(hp("p")).toBeGreaterThan(700);
    expect(hp("a1")).toBeGreaterThan(700);
    expect(hp("a2")).toBe(500);
    expect(hp("e")).toBe(500);
    expect(combatSummary(skillsById["water-spirit"])).toMatch(/aliados/);
  });
});

describe("summons with identity", () => {
  it("Ifrit is a distinct fire-shooting ally that attacks from range", () => {
    const spec = toArenaSkill(skillsById["ifrit-summon"])!;
    const caster = hero({ skills: [spec] });
    const foe = createActor({ id: "e", side: "enemy", defId: "x", stats, x: 500 });
    let state = stepArena(world(3000, caster, foe), { p: { ...none, skillSlot: 0 } }, 16);
    const ifrit = state.actors.find((a) => a.defId === "ifrit-spirit")!;
    expect(ifrit.side).toBe("ally");
    expect(ifrit.stats.mag).toBeCloseTo(stats.mag * summonDefs.ifrit.statFactor);
    expect(decideAlly(ifrit, state).skillSlot).toBe(0);
    state = stepWithAi(state, none, 50);
    expect(state.projectiles.some((shot) => shot.ownerId === ifrit.id && shot.element === "fire")).toBe(true);
  });

  it("construct and default clone keep their own identity", () => {
    const run = (id: string) => stepArena(world(3000, hero({ skills: [toArenaSkill(skillsById[id])!] })), { p: { ...none, skillSlot: 0 } }, 16).actors[1];
    expect(run("creator").defId).toBe("construct");
    expect(run("cloning").defId).toBe("clone");
  });
});

describe("periodic summoner", () => {
  it("spider boss summons every interval, never above the cap", () => {
    const def = arenaEnemyDefs["giant-black-spider"];
    expect(def.summonEveryMs).toBeGreaterThan(0);
    const boss = createEnemyActor("giant-black-spider", "b", 400);
    let state = world(3000, hero(), boss);
    const minions = () => state.actors.filter((a) => a.id.startsWith("b-") && a.defId === def.summonDefId && a.hp > 0).length;
    state = applyEnemySpecials(state);
    expect(minions()).toBe(1);
    state = applyEnemySpecials(state);
    expect(minions()).toBe(1); // aún en recarga
    for (let i = 0; i < def.summonCap! + 2; i++) {
      state = { ...state, timeMs: state.timeMs + def.summonEveryMs!, actors: state.actors.map((a) => ({ ...a, cooldownsMs: { ...a.cooldownsMs, summon: 0 } })) };
      state = applyEnemySpecials(state);
    }
    expect(minions()).toBe(def.summonCap);
  });

  it("the cooldown is driven by sim time", () => {
    const boss = createEnemyActor("giant-black-spider", "b", 400);
    let state = applyEnemySpecials(world(3000, hero(), boss));
    const before = state.actors.find((a) => a.id === "b")!.cooldownsMs.summon;
    state = stepArena(state, {}, 100);
    expect(state.actors.find((a) => a.id === "b")!.cooldownsMs.summon).toBeCloseTo(before - 100);
  });
});

describe("kite limits", () => {
  it("does not back into the wall margin and gives up after kiteMaxMs of retreating", () => {
    const near = { ...createEnemyActor("hell-moth", "m", 2950), cooldownsMs: { "moth-dust": 1000 } }; // cerca del borde derecho, jugador a la izquierda
    const s = world(3000, hero({ x: 2900 }), near);
    expect(decideEnemy(near, s).attack).toBe(true);

    const moth = createEnemyActor("hell-moth", "m", 1300);
    let state = world(30000, hero({ x: 1250 }), moth);
    let gaveUp = false;
    for (let i = 0; i < 400 && !gaveUp; i++) {
      state = stepWithAi(state, none, 50);
      state.actors[0].x = state.actors.find((a) => a.id === "m")!.x - 50; // el jugador sigue pegado
      gaveUp = Boolean(state.actors.find((a) => a.id === "m")!.flags.kiteGaveUp);
    }
    expect(gaveUp).toBe(true);
    expect(state.timeMs).toBeGreaterThanOrEqual(arenaEnemyDefs["hell-moth"].kiteMaxMs ?? 4000);
    const m = state.actors.find((a) => a.id === "m")!;
    expect(decideEnemy(m, state).right).toBe(false); // ya no huye
  });
});

describe("barrera de Uriel", () => {
  it("devuelve el 30 % del daño al atacante mientras dura, también a los aliados, y deja de hacerlo al expirar", () => {
    const spec = toArenaSkill(skillsById.uriel)!;
    expect(spec.reflect).toBe(0.3);
    const caster = hero({ skills: [spec], mp: 500 });
    const ally = createActor({ id: "a1", side: "ally", defId: "x", stats, x: 150 });
    const foe = createActor({ id: "e", side: "enemy", defId: "x", stats: { ...stats, str: 100 }, x: 300 });
    const up = stepArena(world(3000, caster, ally, foe), { p: { ...none, skillSlot: 0 } }, 16);
    for (const id of ["p", "a1"]) expect(up.actors.find((a) => a.id === id)!.buffs.some((b) => b.reflect === 0.3), id).toBe(true);
    const hitBy = (state: ArenaState, targetId: string) => {
      const attacker = { ...state.actors.find((a) => a.id === "e")!, hp: 100000, maxHp: 100000 };
      const target = { ...state.actors.find((a) => a.id === targetId)!, hp: 100000, maxHp: 100000 };
      const events: ArenaEvent[] = [];
      dealDamage(attacker, target, 50, "physical", { events } as never);
      return { amount: events[0].amount!, reflected: 100000 - attacker.hp };
    };
    const during = hitBy(up, "a1");
    expect(during.reflected).toBe(Math.floor(during.amount * 0.3));
    const expired = { ...up, actors: up.actors.map((a) => ({ ...a, buffs: [] })) };
    expect(hitBy(expired, "a1").reflected).toBe(0);
  });
});
