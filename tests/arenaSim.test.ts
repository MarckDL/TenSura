import { describe, expect, it } from "vitest";
import { decimal } from "../src/utils/decimal";
import { createStats } from "../src/utils/stats";
import {
  ATTACK_HIT_AT_MS,
  DODGE_INVULN_MS,
  MAX_DT_MS,
  moveSpeed,
} from "../src/arena/constants";
import {
  createActor,
  createArena,
  damageBetween,
  stepArena,
  toActorStats,
} from "../src/arena/sim";
import type { ArenaActor, ArenaInput, ArenaState } from "../src/arena/types";

const stats = { hp: 100, mp: 20, str: 20, mag: 5, def: 5, spd: 40 };
const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const press = (patch: Partial<ArenaInput>): ArenaInput => ({ ...none, ...patch });

const player = (patch: Partial<ArenaActor> = {}) =>
  createActor({ id: "p", side: "player", defId: "hero", stats, x: 100, ...patch });
const enemy = (id: string, patch: Partial<ArenaActor> = {}) =>
  createActor({ id, side: "enemy", defId: "common-slime", stats, ...patch });
const arena = (actors: ArenaActor[]): ArenaState => {
  const [first, ...rest] = actors;
  return { ...createArena({ width: 2000, floorY: 400, player: first }), actors: [first, ...rest] };
};
const find = (state: ArenaState, id: string) => state.actors.find((actor) => actor.id === id)!;

describe("arena simulation core", () => {
  it("moves right at moveSpeed", () => {
    const next = stepArena(arena([player()]), { p: press({ right: true }) }, 100);
    expect(find(next, "p").x).toBeCloseTo(100 + moveSpeed(stats.spd) * 0.1);
  });

  it("clamps dt to 100ms so a long frame cannot tunnel", () => {
    const long = stepArena(arena([player()]), { p: press({ right: true }) }, 5000);
    const capped = stepArena(arena([player()]), { p: press({ right: true }) }, MAX_DT_MS);
    expect(find(long, "p").x).toBeCloseTo(find(capped, "p").x);
    expect(long.timeMs).toBe(MAX_DT_MS);
  });

  it("one attack hits exactly once even across repeated 5000ms frames", () => {
    let next = stepArena(arena([player(), enemy("e", { x: 150 })]), { p: press({ attack: true }) }, 100);
    let hits = next.events.filter((event) => event.type === "hit").length;
    for (let i = 0; i < 6; i += 1) {
      next = stepArena(next, {}, 5000);
      hits += next.events.filter((event) => event.type === "hit").length;
    }
    expect(hits).toBe(1);
  });

  it("a finished arena does not replay events", () => {
    let state = stepArena(arena([player(), enemy("e", { x: 150, hp: 1 })]), { p: press({ attack: true }) }, 100);
    state = stepArena(state, {}, 100);
    expect(state.status).toBe("won");
    expect(state.events.length).toBeGreaterThan(0);
    expect(stepArena(state, {}, 100).events).toEqual([]);
  });

  it("dodge starts a dodge with 220ms of invulnerability", () => {
    const next = stepArena(arena([player()]), { p: press({ dodge: true }) }, 16);
    expect(find(next, "p").state).toBe("dodge");
    expect(find(next, "p").invulnMs).toBeGreaterThan(DODGE_INVULN_MS - 20);
  });

  it("an invulnerable actor takes no damage from a hit that lands, a vulnerable one does", () => {
    const attacker = () => enemy("e", { x: 130, facing: -1, state: "attack", stateMs: ATTACK_HIT_AT_MS - 50 });
    const dodging = player({ state: "dodge", stateMs: 50, invulnMs: 100 });
    const protectedHit = stepArena(arena([dodging, attacker()]), {}, 100);
    expect(find(protectedHit, "p").hp).toBe(100);

    const exposed = stepArena(arena([player(), attacker()]), {}, 100);
    expect(find(exposed, "p").hp).toBeLessThan(100);
  });

  it("attack hits an enemy in front but not one behind", () => {
    const state = arena([player(), enemy("front", { x: 150 }), enemy("behind", { x: 50 })]);
    let next = stepArena(state, { p: press({ attack: true }) }, 100);
    next = stepArena(next, {}, 100);
    const expected = damageBetween(toActorStats(createStats(stats)), toActorStats(createStats(stats)), 0, "physical");
    expect(expected).toBeGreaterThan(0);
    expect(find(next, "front").hp).toBe(100 - expected);
    expect(find(next, "behind").hp).toBe(100);
  });

  it("a kill emits an event and leaves a corpse", () => {
    const state = arena([player(), enemy("e", { x: 150, hp: 1 })]);
    let next = stepArena(state, { p: press({ attack: true }) }, 100);
    next = stepArena(next, {}, 100);
    expect(find(next, "e").state).toBe("dead");
    expect(next.events.some((event) => event.type === "kill" && event.targetId === "e")).toBe(true);
    expect(next.corpses).toHaveLength(1);
    expect(next.corpses[0].defId).toBe("common-slime");
  });

  it("status becomes won when every enemy is dead and lost when the player is dead", () => {
    const won = stepArena(arena([player(), enemy("e", { hp: 0 })]), {}, 16);
    expect(won.status).toBe("won");
    const lost = stepArena(arena([player({ hp: 0 }), enemy("e")]), {}, 16);
    expect(lost.status).toBe("lost");
  });

  it("toActorStats clamps huge Decimal values to 1e9 and never yields NaN", () => {
    const huge = createStats({ hp: decimal("1e400"), str: 5 });
    const actor = toActorStats(huge);
    expect(actor.hp).toBe(1e9);
    expect(actor.str).toBe(5);
    expect(Object.values(actor).every((value) => !Number.isNaN(value))).toBe(true);
  });
});

describe("melee combo", () => {
  const hero = () => player({ stats: { ...stats, str: 100, spd: 40 }, x: 100 });
  const dummy = () => enemy("e", { x: 150, stats: { ...stats, hp: 1_000_000, def: 0 } });

  // Mantiene J pulsado y devuelve el daño de cada golpe en orden.
  const holdAttack = (steps: number, stepMs = 50) => {
    let state = arena([hero(), dummy()]);
    const amounts: number[] = [];
    for (let i = 0; i < steps; i += 1) {
      state = stepArena(state, { p: press({ attack: true }) }, stepMs);
      amounts.push(...state.events.filter((event) => event.type === "hit").map((event) => event.amount!));
    }
    return amounts;
  };

  it("chained attacks hit for x1, x1.15 and x1.6, and the fourth starts over", () => {
    const [first, second, third, fourth] = holdAttack(32); // ~4 ataques de 350 ms
    expect(second).toBe(Math.floor(first * 1.15));
    expect(third).toBe(Math.floor(first * 1.6));
    expect(fourth).toBe(first);
  });

  it("waiting longer than the combo window resets it", () => {
    let state = arena([hero(), dummy()]);
    const hits: number[] = [];
    const run = (input: ArenaInput, steps: number) => {
      for (let i = 0; i < steps; i += 1) {
        state = stepArena(state, { p: input }, 50);
        hits.push(...state.events.filter((event) => event.type === "hit").map((event) => event.amount!));
      }
    };
    run(press({ attack: true }), 7); // un solo ataque completo (350 ms)
    run(none, 20); // 1000 ms quieto: la ventana (450 ms) caduca
    run(press({ attack: true }), 7);
    expect(hits).toHaveLength(2);
    expect(hits[1]).toBe(hits[0]);
  });

  it("hit events say which combo step they were", () => {
    let state = arena([hero(), dummy()]);
    const steps: (number | undefined)[] = [];
    for (let i = 0; i < 22; i += 1) {
      state = stepArena(state, { p: press({ attack: true }) }, 50);
      steps.push(...state.events.filter((event) => event.type === "hit").map((event) => event.combo));
    }
    expect(steps).toEqual([0, 1, 2]);
  });

  it("enemies with a slow attack cooldown never combo", () => {
    let state = arena([player({ x: 300 }), enemy("e", { x: 260, stats: { ...stats, str: 100 }, facing: 1 as const })]);
    const hits: number[] = [];
    for (let i = 0; i < 40; i += 1) {
      const attack = i % 20 === 0; // un golpe cada segundo
      state = stepArena(state, { e: press({ attack }) }, 50);
      hits.push(...state.events.filter((event) => event.type === "hit" && event.actorId === "e").map((event) => event.amount!));
    }
    expect(new Set(hits).size).toBe(1);
  });
});
