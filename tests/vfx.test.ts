import { describe, expect, it } from "vitest";
import { createActor, createArena } from "../src/arena/sim";
import { toArenaSkill } from "../src/arena/skills";
import { POTION_HP_COLOR, POTION_MP_COLOR, elementColor, vfxForEvents } from "../src/arena/vfx";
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
  it("each mechanic has its own shape: cone, beam for piercing/dash/chain, bigger burst for explosions, ring for novas", () => {
    expect(cast("sniper").map((v) => v.kind)).toContain("beam"); // perforante
    expect(cast("black-ray")[0]).toMatchObject({ kind: "beam", color: elementColor("dark") });
    expect(cast("shadow-striker")[0].kind).toBe("beam"); // embestida: estela
    expect(cast("severer")[0].kind).toBe("cone"); // línea frontal
    expect(cast("musician")[0].kind).toBe("ring"); // nova
    const blast = cast("reverser")[0];
    expect(blast.kind).toBe("burst");
    expect(blast.radius).toBeGreaterThan(22); // la explosión se ve mayor que un proyectil simple
    expect(cast("beelzebuth").map((v) => v.kind)).toEqual(expect.arrayContaining(["ring", "column"])); // devoración: onda y cura
    expect(cast("veldora-storm").map((v) => v.kind)).toEqual(expect.arrayContaining(["ring"]));
  });
  it("a chain skill draws a beam to the nearest enemy", () => {
    const spec = toArenaSkill(skillsById.envy)!;
    const actor = createActor({ id: "p", side: "player", defId: "hero", stats, x: 200, skills: [spec] });
    const enemy = createActor({ id: "e", side: "enemy", defId: "common-slime", stats, x: 400 });
    const state = { ...createArena({ width: 2000, floorY: 400, player: actor }), actors: [actor, enemy] };
    const beam = vfxForEvents(state, [{ type: "cast", actorId: "p", skillId: spec.id }]).find((v) => v.kind === "beam")!;
    expect(beam).toMatchObject({ x: 200, tx: 400 });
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
  it("humans, vampires, beastmen and dragonoids are humanoid silhouettes, not animals", () => {
    const kind = (id: string) => arenaEnemyDefs[id].shape.kind;
    expect(["lycan", "werewolf"]).toContain(kind("beastman-warrior"));
    expect(kind("phobio")).toBe("panther");
    expect(kind("forest-wolf")).toBe("wolf");
    expect(kind("luminus")).toBe("vampire");
    expect(kind("clayman-puppet")).toBe("puppet");
    expect(kind("dragonoid-soldier")).toBe("dragonoid");
  });
});

import { slashFor, slashPoints } from "../src/arena/vfx";

describe("every skill has an effect", () => {
  it("every castable skill produces at least one visual effect", () => {
    const castable = Object.values(skillsById).filter((skill) => (skill.actionType === "active" || skill.actionType === "spirit") && toArenaSkill(skill));
    expect(castable.length).toBeGreaterThan(20);
    for (const skill of castable) expect(cast(skill.id).length, skill.id).toBeGreaterThan(0);
  });
});

describe("basic attack slash", () => {
  it("is a curved trail that grows with time, differs per combo step and mirrors with facing", () => {
    const early = slashPoints(slashFor(0), 40, 1, 100, 300);
    const late = slashPoints(slashFor(0), 300, 1, 100, 300);
    const span = (pts: { x: number; y: number }[]) => Math.abs(pts[pts.length - 1].y - pts[0].y);
    expect(span(late)).toBeGreaterThan(span(early));
    expect(slashFor(2).radius).toBeGreaterThan(slashFor(0).radius);
    expect(slashFor(1).fromDeg).toBeGreaterThan(slashFor(1).toDeg); // el segundo tajo va al revés
    expect(slashPoints(slashFor(0), 300, -1, 100, 300)[4].x).toBeLessThan(100);
    expect(slashPoints(slashFor(0), 300, 1, 100, 300)[4].x).toBeGreaterThan(100);
    expect(new Set(slashPoints(slashFor(0), 300, 1, 100, 300).map((p) => Math.round(p.y))).size).toBeGreaterThan(3); // no es una línea recta horizontal
  });
});

describe("potion vfx", () => {
  const drink = (potionId: string) => {
    const actor = createActor({ id: "p", side: "player", defId: "hero", stats, x: 200 });
    const state = { ...createArena({ width: 2000, floorY: 400, player: actor }), actors: [actor] };
    return vfxForEvents(state, [{ type: "potion", actorId: "p", skillId: potionId }]);
  };
  it("life potions glow green and mana potions blue, with rising bubbles", () => {
    expect(drink("potion-hp-low").map((v) => v.kind)).toEqual(["aura", "bubbles"]);
    expect(drink("potion-hp-low")[1].color).toBe(POTION_HP_COLOR);
    expect(drink("potion-mp")[1].color).toBe(POTION_MP_COLOR);
    expect(POTION_HP_COLOR).not.toBe(POTION_MP_COLOR);
  });
});
