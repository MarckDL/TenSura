import { describe, expect, it } from "vitest";
import { buildPlayerActor } from "../src/arena/fromPlayer";
import { readKeyboard } from "../src/arena/input";
import { ArenaRunner, STEP_MS } from "../src/arena/runner";
import { createActor } from "../src/arena/sim";
import { createStageRun } from "../src/arena/stage";
import { stages } from "../src/data/stages";
import { toActorStats } from "../src/arena/sim";
import { usePlayerStore } from "../src/store/usePlayerStore";
import type { ArenaInput } from "../src/arena/types";

const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false, potionHp: false, potionMp: false, potionCure: false };
const stage = (id: string) => stages.find((candidate) => candidate.id === id)!;
const hero = (hp = 500) =>
  createActor({ id: "player", side: "player", defId: "hero", stats: { hp, mp: 20, str: 20, mag: 5, def: 50, spd: 40 }, x: 100 });

describe("arena runner", () => {
  it("advances whole fixed steps and keeps the remainder", () => {
    const runner = new ArenaRunner(createStageRun(stage("jura-cave"), hero()), () => undefined);
    runner.tick(55, none); // 3 pasos de 16,67 ms y sobran ~5 ms
    expect(runner.state.timeMs).toBeCloseTo(3 * STEP_MS, 5);
    runner.tick(12, none); // 5 + 12 = 17 ms -> un paso más
    expect(runner.state.timeMs).toBeCloseTo(4 * STEP_MS, 5);
  });

  it("calls onFinish once when the fight ends", () => {
    const results: string[] = [];
    const runner = new ArenaRunner(createStageRun(stage("jura-cave"), hero(0)), (result) => results.push(result));
    runner.tick(50, none);
    runner.tick(50, none);
    expect(results).toEqual(["lost"]);
  });

  it("enemies act: they approach the player and the leader wolf howls", () => {
    const cave = new ArenaRunner(createStageRun(stage("jura-cave"), hero()), () => undefined);
    const before = cave.state.actors.find((actor) => actor.side === "enemy")!.x;
    for (let i = 0; i < 120; i += 1) cave.tick(STEP_MS, { ...none, right: true }); // el jugador se acerca hasta entrar en su rango
    expect(cave.state.actors.find((actor) => actor.side === "enemy")!.x).toBeLessThan(before);

    const lair = new ArenaRunner(createStageRun(stage("jura-wolf-lair"), hero()), () => undefined);
    lair.tick(STEP_MS, none);
    expect(lair.state.actors.find((actor) => actor.side === "player")!.buffs.length).toBe(1);
  });

  it("devour fires once per key press, not once per frame", () => {
    let calls = 0;
    const runner = new ArenaRunner(createStageRun(stage("jura-cave"), hero()), () => undefined, (state) => {
      calls += 1;
      return state;
    });
    for (let i = 0; i < 5; i += 1) runner.tick(STEP_MS, { ...none, devour: true });
    runner.tick(STEP_MS, none);
    runner.tick(STEP_MS, { ...none, devour: true });
    expect(calls).toBe(2);
  });

  it("a huge frame is capped instead of running thousands of steps", () => {
    const runner = new ArenaRunner(createStageRun(stage("jura-cave"), hero()), () => undefined);
    runner.tick(60_000, none);
    expect(runner.state.timeMs).toBeLessThanOrEqual(300);
  });
});

describe("keyboard input", () => {
  const keys = (...down: string[]) => readKeyboard((name) => down.includes(name));
  it("maps keys to the arena input", () => {
    expect(keys("A").left).toBe(true);
    expect(keys("LEFT").left).toBe(true);
    expect(keys("D").right).toBe(true);
    expect(keys("W").jump).toBe(true);
    expect(keys("SPACE").jump).toBe(true);
    expect(keys("J").attack).toBe(true);
    expect(keys("K").dodge).toBe(true);
    expect(keys("L").devour).toBe(true);
    expect(keys("ONE").skillSlot).toBe(0);
    expect(keys("FOUR").skillSlot).toBe(3);
    expect(keys()).toEqual(none);
  });
});

describe("player to arena actor", () => {
  it("copies the player stats, builds the skill slots and applies passives", () => {
    const player = usePlayerStore.getState().player;
    const actor = buildPlayerActor(player);
    expect(actor.side).toBe("player");
    expect(actor.stats).toEqual(toActorStats(player.stats));
    expect(actor.skills.length).toBeLessThanOrEqual(4);
  });
});
