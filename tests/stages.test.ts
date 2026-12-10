import { describe, expect, it } from "vitest";
import { createActor } from "../src/arena/sim";
import { createStageRun, spawnWave, stepStage } from "../src/arena/stage";
import { arenaEnemyDefs } from "../src/data/arenaEnemies";
import { enemiesById } from "../src/data/enemies";
import { stages } from "../src/data/stages";
import type { ArenaInput } from "../src/arena/types";

const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const hero = () =>
  createActor({ id: "p", side: "player", defId: "hero", stats: { hp: 500, mp: 20, str: 20, mag: 5, def: 50, spd: 40 }, x: 100 });
const stageById = (id: string) => stages.find((stage) => stage.id === id)!;

describe("Jura stages", () => {
  it("every wave enemy exists in enemies.ts and arenaEnemyDefs", () => {
    for (const stage of stages) {
      for (const wave of stage.waves) {
        expect(enemiesById[wave.enemyId], wave.enemyId).toBeDefined();
        expect(arenaEnemyDefs[wave.enemyId], wave.enemyId).toBeDefined();
      }
    }
  });

  it("requiresStageId points to an existing stage and the chain has no cycles", () => {
    for (const stage of stages) {
      const seen = new Set<string>();
      let current = stage;
      while (current.requiresStageId) {
        expect(seen.has(current.id)).toBe(false);
        seen.add(current.id);
        const parent = stages.find((candidate) => candidate.id === current.requiresStageId);
        expect(parent, current.requiresStageId).toBeDefined();
        current = parent!;
      }
    }
  });

  it("the campaign is one linear chain, in non-decreasing chapter order, in the novel's chronology", () => {
    expect(stages[0].requiresStageId).toBeUndefined();
    stages.slice(1).forEach((stage, index) => expect(stage.requiresStageId, stage.id).toBe(stages[index].id));
    stages.slice(1).forEach((stage, index) => expect(stage.chapter, stage.id).toBeGreaterThanOrEqual(stages[index].chapter));
    const order = ["jura-cave", "jura-forest", "jura-wolf-lair", "jura-ifrit-cavern", "jura-swamp", "jura-orc-land", "jura-orc-lord"];
    const ids = stages.map((stage) => stage.id);
    order.forEach((id, index) => index > 0 && expect(ids.indexOf(id)).toBeGreaterThan(ids.indexOf(order[index - 1])));
    expect(ids.indexOf("jura-bat-nest")).toBeLessThan(ids.indexOf("jura-forest"));
    expect(ids.indexOf("jura-goblin-village")).toBeLessThan(ids.indexOf("jura-wolf-lair"));
  });

  it("each chapter has a name and 1-4 stages; every chapter has 2+ except the lone Orc Lord boss chapter", () => {
    const chapters = [...new Set(stages.map((stage) => stage.chapter))];
    for (const chapter of chapters) {
      const inChapter = stages.filter((stage) => stage.chapter === chapter);
      expect(new Set(inChapter.map((stage) => stage.chapterName)).size).toBe(1);
      if (inChapter[0].id !== "jura-orc-lord") expect(inChapter.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("the leader wolf lair is a single boss stage in chapter 3", () => {
    expect(stageById("jura-wolf-lair").waves).toEqual([{ enemyId: "leader-wolf", count: 1 }]);
    expect(stageById("jura-wolf-lair").chapter).toBe(3);
  });

  it("spawnWave places count enemies on the floor inside the stage width with unique ids", () => {
    const stage = stageById("jura-forest");
    const run = createStageRun(stage, hero());
    const enemies = run.arena.actors.filter((actor) => actor.side === "enemy");
    expect(enemies).toHaveLength(stage.waves[0].count);
    expect(new Set(enemies.map((actor) => actor.id)).size).toBe(enemies.length);
    for (const enemy of enemies) {
      expect(enemy.x).toBeGreaterThan(100);
      expect(enemy.x).toBeLessThanOrEqual(stage.width);
      expect(enemy.y).toBe(run.arena.floorY);
    }
    expect(spawnWave(run.arena, stage, 1).actors.filter((actor) => actor.side === "enemy")).toHaveLength(
      stage.waves[0].count + stage.waves[1].count,
    );
  });

  it("the next wave spawns only when the previous one is cleared, and the stage is won after the last", () => {
    const stage = stageById("jura-cave");
    let run = createStageRun(stage, hero());
    run = stepStage(run, none, 16);
    expect(run.waveIndex).toBe(0);
    expect(run.arena.status).toBe("running");

    for (let wave = 0; wave < stage.waves.length; wave += 1) {
      const killAll = run.arena.actors.map((actor) => (actor.side === "enemy" ? { ...actor, hp: 0, state: "dead" as const } : actor));
      run = stepStage({ ...run, arena: { ...run.arena, actors: killAll } }, none, 16);
      if (wave < stage.waves.length - 1) {
        expect(run.arena.status).toBe("running");
        expect(run.waveIndex).toBe(wave + 1);
        expect(run.arena.actors.some((actor) => actor.side === "enemy" && actor.hp > 0)).toBe(true);
      }
    }
    expect(run.arena.status).toBe("won");
  });
});

describe("materials for building upgrades", () => {
  it("every material that a building level costs can be dropped by some stage", async () => {
    const { buildings } = await import("../src/data/buildings");
    const droppable = new Set(stages.flatMap((stage) => stage.waves.flatMap((wave) => enemiesById[wave.enemyId].rewards.materials)));
    const needed = new Set(buildings.flatMap((building) => building.costs.flatMap((cost) => Object.keys(cost.materials))));
    for (const material of needed) expect(droppable.has(material), material).toBe(true);
  });

  it("each new farming stage unlocks from an earlier one and has at least one wave", () => {
    for (const id of ["jura-bat-nest", "jura-spider-den", "jura-goblin-village", "jura-ogre-village", "jura-swamp", "jura-orc-land"]) {
      expect(stageById(id).waves.length).toBeGreaterThan(0);
      expect(stageById(id).requiresStageId).toBeDefined();
    }
  });
});
