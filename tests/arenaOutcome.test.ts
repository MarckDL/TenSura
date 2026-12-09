import { beforeEach, describe, expect, it } from "vitest";
import { canDevour, devourCorpse, resolveStage } from "../src/arena/outcome";
import { createActor, createArena } from "../src/arena/sim";
import { createEnemyActor } from "../src/data/arenaEnemies";
import { stages } from "../src/data/stages";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import type { ArenaActor, ArenaState } from "../src/arena/types";

const cave = stages.find((stage) => stage.id === "jura-cave")!;
const stats = { hp: 100, mp: 20, str: 20, mag: 5, def: 5, spd: 40 };
const player = (patch: Partial<ArenaActor> = {}) => createActor({ id: "player", side: "player", defId: "slime", stats, x: 100, ...patch });
const deadEnemy = (enemyId: string, id: string) => ({ ...createEnemyActor(enemyId, id, 400), hp: 0, state: "dead" as const });
const arena = (actors: ArenaActor[], patch: Partial<ArenaState> = {}): ArenaState => ({
  ...createArena({ width: 1800, floorY: 400, player: actors[0] }),
  actors,
  ...patch,
});

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useGameStore.getState().resetProgress();
});

describe("stage outcome", () => {
  it("a won stage grants the summed rewards and records the clear", () => {
    const soulsBefore = usePlayerStore.getState().player.souls.toNumber();
    const state = arena([player(), deadEnemy("common-slime", "a"), deadEnemy("common-slime", "b"), deadEnemy("giant-bat", "c")], { status: "won" });
    const { rewards } = resolveStage(state, cave);
    expect(rewards).toMatchObject({ souls: 5 + 5 + 12, experience: 50 + 50 + 110 });
    expect(rewards?.materials).toEqual(["Gel de Slime", "Gel de Slime", "Membrana de Ala"]);
    expect(usePlayerStore.getState().player.souls.toNumber()).toBe(soulsBefore + 22);
    expect(useGameStore.getState().clearedStageIds).toEqual(["jura-cave"]);
  });

  it("a won stage adds magicules equal to twice each killed enemy's recommended level", () => {
    const state = arena([player(), deadEnemy("common-slime", "a"), deadEnemy("common-slime", "b"), deadEnemy("giant-bat", "c")], { status: "won" });
    resolveStage(state, cave);
    expect(useCityStore.getState().magicules).toBe(1 * 2 + 1 * 2 + 2 * 2);
  });

  it("a lost stage grants nothing and records nothing", () => {
    const soulsBefore = usePlayerStore.getState().player.souls.toNumber();
    const state = arena([player({ hp: 0 }), deadEnemy("common-slime", "a")], { status: "lost" });
    expect(resolveStage(state, cave).rewards).toBeNull();
    expect(usePlayerStore.getState().player.souls.toNumber()).toBe(soulsBefore);
    expect(useGameStore.getState().clearedStageIds).toEqual([]);
    expect(useCityStore.getState().magicules).toBe(0);
  });
});

describe("devour", () => {
  const withCorpse = (x: number, hp = 50) =>
    arena([player({ hp })], { corpses: [{ id: "corpse-a", defId: "common-slime", x }] });

  it("with Predator it removes the corpse, grants practice and heals 10%", () => {
    const next = devourCorpse(withCorpse(150), "player", true);
    expect(next.corpses).toHaveLength(0);
    expect(next.actors[0].hp).toBe(60);
    expect(usePlayerStore.getState().player.skillPractice["hunger"]).toBe(1);
  });

  it("without Predator the corpse stays and nothing is granted", () => {
    const next = devourCorpse(withCorpse(150), "player", false);
    expect(next.corpses).toHaveLength(1);
    expect(next.actors[0].hp).toBe(50);
    expect(usePlayerStore.getState().player.skillPractice["hunger"]).toBeUndefined();
  });

  it("a corpse farther than 90px is ignored", () => {
    const next = devourCorpse(withCorpse(100 + 91), "player", true);
    expect(next.corpses).toHaveLength(1);
    expect(next.actors[0].hp).toBe(50);
  });

  it.each(["predator", "gluttony", "beelzebuth"])("%s allows devouring, a plain skill does not", (skillId) => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, skillIds: [skillId] } }));
    expect(canDevour()).toBe(true);
    usePlayerStore.setState((state) => ({ player: { ...state.player, skillIds: ["fighter"] } }));
    expect(canDevour()).toBe(false);
  });
});

describe("kill counts", () => {
  it("a won stage adds each killed enemy to the lifetime kill counts", () => {
    const state = arena([player(), deadEnemy("common-slime", "a"), deadEnemy("common-slime", "b"), deadEnemy("giant-bat", "c")], { status: "won" });
    resolveStage(state, cave);
    expect(useGameStore.getState().killCounts).toEqual({ "common-slime": 2, "giant-bat": 1 });
    resolveStage(state, cave);
    expect(useGameStore.getState().killCounts["common-slime"]).toBe(4);
  });

  it("a lost or running stage adds no kills", () => {
    for (const status of ["lost", "running"] as const) {
      resolveStage(arena([player(), deadEnemy("common-slime", "a")], { status }), cave);
    }
    expect(useGameStore.getState().killCounts).toEqual({});
  });
});
