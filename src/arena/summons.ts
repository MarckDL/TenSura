import { SUMMON_STAT_FACTOR } from "./constants";
import type { ArenaSkillSpec } from "./types";

// Invocaciones por summonId: identidad (defId para dibujar), escala de stats del invocador y habilidad propia.
export type SummonDef = { defId: string; statFactor: number; skills?: ArenaSkillSpec[]; shape: { kind: "biped" | "block" | "flame"; color: string; w: number; h: number } };

const fireball: ArenaSkillSpec = { id: "ifrit-spirit-fireball", kind: "projectile", cooldownMs: 1800, mpCost: 0, power: 30, element: "fire", rangePx: 0, blastPx: 90, blastMult: 0.5 }; // la bola de Ifrit explota al impactar

const stormBreath: ArenaSkillSpec = { id: "veldora-storm-breath", kind: "area", cooldownMs: 2200, mpCost: 0, power: 160, element: "magic", rangePx: 260, debuff: { stat: "def", multiplier: 0.7, durationMs: 4000 } };
const stoneFist: ArenaSkillSpec = { id: "colossus-slam", kind: "area", cooldownMs: 2400, mpCost: 0, power: 290, element: "magic", rangePx: 150, debuff: { stat: "spd", multiplier: 0.7, durationMs: 2000, stunMs: 600 } }; // el coloso aturde al golpear el suelo

const turretBolt: ArenaSkillSpec = { id: "construct-bolt", kind: "projectile", cooldownMs: 2500, mpCost: 0, power: 14, element: "magic", rangePx: 0 }; // el constructo dispara: no es otro clon cuerpo a cuerpo

export const summonDefs: Record<string, SummonDef> = {
  clone: { defId: "clone", statFactor: SUMMON_STAT_FACTOR, shape: { kind: "biped", color: "#a78bfa", w: 38, h: 58 } },
  construct: { defId: "construct", statFactor: 0.7, skills: [turretBolt], shape: { kind: "block", color: "#94a3b8", w: 46, h: 54 } },
  colossus: { defId: "colossus", statFactor: 1.5, skills: [stoneFist], shape: { kind: "block", color: "#78716c", w: 60, h: 80 } },
  veldora: { defId: "veldora-storm", statFactor: 1.5, skills: [stormBreath], shape: { kind: "flame", color: "#38bdf8", w: 70, h: 110 } },
  ifrit: { defId: "ifrit-spirit", statFactor: 0.8, skills: [fireball], shape: { kind: "flame", color: "#f97316", w: 42, h: 70 } },
};

export const summonShapeByDefId = (defId: string): SummonDef["shape"] | undefined =>
  Object.values(summonDefs).find((summon) => summon.defId === defId)?.shape;
