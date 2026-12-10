import { beforeEach, describe, expect, it } from "vitest";
import { devourAll } from "../src/arena/outcome";
import { ABSORB_MS } from "../src/arena/constants";
import { ArenaRunner } from "../src/arena/runner";
import { createActor, createArena } from "../src/arena/sim";
import { vfxForEvents } from "../src/arena/vfx";
import { usePlayerStore } from "../src/store/usePlayerStore";
import type { ArenaInput, ArenaState } from "../src/arena/types";
import type { StageRun } from "../src/arena/stage";

const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const stats = { hp: 100, mp: 100, str: 10, mag: 10, def: 5, spd: 40 };

// Arena ya ganada: un jugador vivo, un enemigo muerto y dos cadáveres, uno lejos del jugador.
const wonState = (): ArenaState => {
  const hero = createActor({ id: "player", side: "player", defId: "slime", stats, x: 100 });
  const dead = createActor({ id: "e1", side: "enemy", defId: "common-slime", stats, x: 900, hp: 0 });
  return { ...createArena({ width: 2000, floorY: 400, player: hero }), actors: [hero, dead], corpses: [{ id: "c1", defId: "common-slime", x: 130 }, { id: "c2", defId: "common-slime", x: 900 }], status: "won" };
};

beforeEach(() => usePlayerStore.getState().resetPlayer());

describe("Predator auto-absorb", () => {
  it("devourAll takes every corpse, near or far, and does nothing without the skill", () => {
    expect(devourAll(wonState(), "player", true).corpses).toEqual([]);
    expect(devourAll(wonState(), "player", false).corpses).toHaveLength(2);
  });

  it("the runner absorbs the leftovers on victory, plays a vortex per corpse and delays the finish", () => {
    const finished: string[] = [];
    const run = { arena: wonState() } as unknown as StageRun;
    const runner = new ArenaRunner(run, (result) => finished.push(result), undefined, (s) => devourAll(s, "player", true));
    runner.tick(16, none);
    expect(runner.state.corpses).toEqual([]);
    expect(runner.events.filter((e) => e.type === "devour")).toHaveLength(2);
    expect(vfxForEvents(runner.state, runner.events).every((v) => v.kind === "vortex")).toBe(true);
    expect(finished).toEqual([]); // aún se ve la animación
    runner.tick(ABSORB_MS + 50, none);
    expect(finished).toEqual(["won"]);
  });

  it("without the skill the fight ends at once and keeps the corpses", () => {
    const finished: string[] = [];
    const runner = new ArenaRunner({ arena: wonState() } as unknown as StageRun, (result) => finished.push(result));
    runner.tick(16, none);
    expect(finished).toEqual(["won"]);
  });
});
