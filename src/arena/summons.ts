import { SUMMON_STAT_FACTOR } from "./constants";
import type { ArenaSkillSpec } from "./types";

// Invocaciones por summonId: identidad (defId para dibujar), escala de stats del invocador y habilidad propia.
export type SummonDef = { defId: string; statFactor: number; skills?: ArenaSkillSpec[]; shape: { kind: "biped" | "block" | "flame"; color: string; w: number; h: number } };

const fireball: ArenaSkillSpec = { id: "ifrit-spirit-fireball", kind: "projectile", cooldownMs: 1800, mpCost: 0, power: 30, element: "fire", rangePx: 0 };

export const summonDefs: Record<string, SummonDef> = {
  clone: { defId: "clone", statFactor: SUMMON_STAT_FACTOR, shape: { kind: "biped", color: "#a78bfa", w: 38, h: 58 } },
  construct: { defId: "construct", statFactor: 0.7, shape: { kind: "block", color: "#94a3b8", w: 46, h: 54 } },
  ifrit: { defId: "ifrit-spirit", statFactor: 0.8, skills: [fireball], shape: { kind: "flame", color: "#f97316", w: 42, h: 70 } },
};

export const summonShapeByDefId = (defId: string): SummonDef["shape"] | undefined =>
  Object.values(summonDefs).find((summon) => summon.defId === defId)?.shape;
