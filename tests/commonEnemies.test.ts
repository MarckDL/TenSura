import { describe, expect, it } from "vitest";
import { enemies } from "../src/data/enemies";

describe("common hunting catalog", () => {
  it("contains the eight common enemies in the intended order", () => {
    // Los 16 primeros son la caza base; después vienen los capítulos 8-10 y las élites (lateEnemies.ts).
    const common = enemies.filter((enemy) => enemy.kind === "common").slice(0, 16);
    expect(common.map((enemy) => enemy.id)).toEqual([
      "common-slime",
      "goblin-scout",
      "horn-rabbit",
      "giant-bat",
      "forest-wolf",
      "skeleton-soldier",
      "lizardman-scout",
      "orc-soldier",
      "black-spider",
      "black-snake",
      "hell-moth",
      "armored-beetle",
      "hobgoblin",
      "ogre",
      "lizardman-warrior",
      "orc-officer",
    ]);
    expect(common.every((enemy) => enemy.repeatable && enemy.canFlee)).toBe(true);
    expect(common.every((enemy) => Object.values(enemy.baseStats).every((value) => value.gt(0)))).toBe(true);
  });

  it("connects the final common hunt to the Leader Wolf", () => {
    expect(enemies.find((enemy) => enemy.id === "orc-soldier")?.nextEnemyId).toBe("leader-wolf");
    expect(enemies.find((enemy) => enemy.id === "leader-wolf")?.recommendedLevel).toBe(8);
  });

  it("uses the Sprint 8 experience rewards", () => {
    expect(enemies.filter((enemy) => enemy.kind === "common").map((enemy) => enemy.rewards.experience).slice(0, 8)).toEqual([
      50, 65, 90, 110, 135, 165, 210, 270,
    ]);
  });
});
