import { describe, expect, it } from "vitest";
import { applyPassives, toArenaSkill } from "../src/arena/skills";
import { createActor } from "../src/arena/sim";
import { combatSummary } from "../src/data/skillHelp";
import { perksAt } from "../src/data/skillEffects";
import { skills } from "../src/data/skills";
import type { SkillDefinition } from "../src/types/game";

const stats = { hp: 100, mp: 50, str: 20, mag: 30, def: 5, spd: 40 };

// Todo lo que un rango puede cambiar de verdad: spec de arena, actor tras pasivas y ventajas por poseerla.
const effects = (def: SkillDefinition, rank: number): string => {
  const actor = applyPassives(createActor({ id: "p", side: "player", defId: "slime", stats, x: 0 }), [def.id], { [def.id]: rank });
  const { resistances, perks, flags, regenPctPerSec, maxHp, stats: s } = actor;
  return JSON.stringify({ spec: toArenaSkill(def, rank), actor: { resistances, perks, flags, regenPctPerSec, maxHp, s }, own: perksAt(def.id, rank) });
};
const text = (def: SkillDefinition, rank: number) => combatSummary(def, rank).replace(/\s*\[[^\]]*\]/, "");

describe("auditoría de rangos: ninguna habilidad solo cambia la etiqueta", () => {
  it.each(skills.map((def) => [def.id, def] as const))("%s mejora de verdad y su texto cambia en cada rango", (_id, def) => {
    for (const rank of [1, 2, 3]) {
      expect(effects(def, rank), `${def.id} efecto real rango ${rank}`).not.toBe(effects(def, rank - 1));
      expect(text(def, rank), `${def.id} texto rango ${rank}`).not.toBe(text(def, rank - 1));
    }
  });
});
