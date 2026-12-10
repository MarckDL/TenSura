import { describe, expect, it } from "vitest";
import { createActor, createArena } from "../src/arena/sim";
import { toArenaSkill } from "../src/arena/skills";
import { elementColor, vfxForEvents } from "../src/arena/vfx";
import { arenaEnemyDefs } from "../src/data/arenaEnemies";
import { skillsById } from "../src/data/skills";

const stats = { hp: 100, mp: 100, str: 10, mag: 10, def: 5, spd: 40 };
const cast = (skillId: string) => {
  const spec = toArenaSkill(skillsById[skillId])!;
  const actor = createActor({ id: "p", side: "player", defId: "hero", stats, x: 200, skills: [spec] });
  const state = { ...createArena({ width: 2000, floorY: 400, player: actor }), actors: [actor] };
  return vfxForEvents(state, [{ type: "cast", actorId: "p", skillId: spec.id }]);
};

describe("skill vfx", () => {
  it("each kind of skill gets its own effect and element color", () => {
    expect(cast("flame-breath")[0]).toMatchObject({ kind: "burst", color: elementColor("fire") });
    expect(cast("healer").map((v) => v.kind)).toContain("column");
    expect(cast("healer").map((v) => v.kind)).toContain("ring"); // Healer cura aliados: muestra su radio
    expect(cast("cloning")[0].kind).toBe("ring");
    expect(cast("wind-transform")[0].kind).toBe("aura");
    expect(elementColor("fire")).not.toBe(elementColor("dark"));
  });
  it("ignores casts of unknown skills", () => {
    const actor = createActor({ id: "p", side: "player", defId: "hero", stats, x: 0 });
    const state = { ...createArena({ width: 2000, floorY: 400, player: actor }), actors: [actor] };
    expect(vfxForEvents(state, [{ type: "cast", actorId: "p", skillId: "nope" }])).toEqual([]);
  });
});

describe("every mob has its own silhouette", () => {
  it("no enemy falls back to the generic biped/beast box", () => {
    for (const [id, def] of Object.entries(arenaEnemyDefs)) expect(["biped", "beast", "hero", "blob", "block"], id).not.toContain(def.shape.kind);
  });
});
