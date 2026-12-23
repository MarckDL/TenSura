import { describe, expect, it } from "vitest";
import { createActor, createArena } from "../arena/sim";
import type { ArenaSkillSpec } from "../arena/types";
import { devourBlock, potionBlock, skillBlock } from "./reasons";

const player = () => createActor({ id: "player", side: "player", defId: "slime", x: 0, z: 0, stats: { hp: 100, mp: 10, str: 1, mag: 1, def: 1, spd: 1 } });
const spec: ArenaSkillSpec = { id: "s", kind: "area", cooldownMs: 1000, mpCost: 20, power: 1, element: "magic", rangePx: 10 };

describe("motivos de botón apagado", () => {
  it("habilidad: vacío, recarga, sin MP o disponible", () => {
    const actor = player();
    expect(skillBlock(actor, undefined)).toBe("vacío");
    expect(skillBlock(actor, spec)).toBe("sin MP");
    expect(skillBlock({ ...actor, mp: 20 }, spec)).toBe("");
    expect(skillBlock({ ...actor, mp: 20, cooldownsMs: { s: 5 } }, spec)).toBe("recarga");
    expect(skillBlock({ ...actor, mp: 20, cooldownsMs: { stun: 5 } }, spec)).toBe("aturdido");
  });

  it("devorar: sin restos, lejos o listo (distancia en el plano)", () => {
    const state = createArena({ width: 100, floorY: 400, player: player() });
    expect(devourBlock(state)).toBe("sin restos");
    expect(devourBlock({ ...state, corpses: [{ id: "c", defId: "x", x: 0, z: 200 }] })).toBe("acércate");
    expect(devourBlock({ ...state, corpses: [{ id: "c", defId: "x", x: 0, z: 40 }] })).toBe("");
  });

  it("pociones", () => {
    const actor = player();
    expect(potionBlock(actor, "hp", 0)).toBe("no tienes");
    expect(potionBlock(actor, "hp", 1)).toBe("vida llena");
    expect(potionBlock({ ...actor, hp: 1 }, "hp", 1)).toBe("");
    expect(potionBlock({ ...actor, hp: 1, perks: { potionsUsed: 99 } }, "hp", 1)).toBe("límite");
    expect(potionBlock(actor, "cure", 1)).toBe("sin efectos");
  });
});
