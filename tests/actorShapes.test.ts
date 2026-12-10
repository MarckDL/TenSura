import { describe, expect, it } from "vitest";
import { allRaces } from "../src/data/allRaces";
import { allyShape, playerShape } from "../src/arena/actorShapes";

describe("actor shapes", () => {
  it("the player's silhouette follows the race and is always sky blue", () => {
    expect(playerShape("slime").kind).toBe("slime");
    expect(playerShape("high-orc").kind).toBe("orc");
    expect(playerShape("human").kind).toBe("hero");
    for (const race of allRaces) expect(playerShape(race.id).color).toBe("#38bdf8");
  });
  it("allies get their own silhouette", () => {
    expect(allyShape("storm-wolf")?.kind).toBe("wolf");
    expect(allyShape("nope")).toBeUndefined();
  });
});

describe("Phobio", () => {
  it("usa la silueta de hombre-pantera negro", async () => {
    const { arenaEnemyDefs } = await import("../src/data/arenaEnemies");
    expect(arenaEnemyDefs.phobio.shape).toMatchObject({ kind: "panther", color: "#0f172a" });
  });
});
