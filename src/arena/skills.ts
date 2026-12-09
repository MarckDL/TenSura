import { skillsById } from "../data/skills";
import type { SkillDefinition } from "../types/game";
import { MAX_RESISTANCE } from "./constants";
import type { ArenaActor, ArenaSkillSpec } from "./types";

const TURN_MS = 1500; // equivalencia turno -> milisegundos para reutilizar los datos de habilidades
const AREA_RADIUS = 140;

// Convierte una habilidad del catálogo en una acción en tiempo real. Pasivas, de espíritu y de
// análisis (Depredador se usa con la tecla de devorar) devuelven null.
export const toArenaSkill = (def: SkillDefinition): ArenaSkillSpec | null => {
  if (def.actionType !== "active") return null;
  const effect = def.combatEffect;
  const base = {
    id: def.id,
    cooldownMs: Math.max(TURN_MS, def.cooldownTurns * TURN_MS),
    mpCost: def.mpCost.toNumber(),
    power: def.power.toNumber(),
    element: def.element ?? ("physical" as const),
    rangePx: 0,
  };

  switch (effect?.kind) {
    case undefined:
    case "damage":
    case "status": {
      // Las activas sin efecto explícito reciben potencia y elemento por defecto en skills.ts.
      const element = effect?.kind === "damage" ? effect.element : base.element;
      const power = effect?.kind === "damage" ? effect.power : base.power;
      return element === "physical"
        ? { ...base, kind: "area", element, power, rangePx: AREA_RADIUS }
        : { ...base, kind: "projectile", element, power };
    }
    case "heal":
      return { ...base, kind: "heal", power: effect.percentMaxHp };
    case "stat-buff":
      return { ...base, kind: "buff", buffStat: effect.stat, buffMultiplier: 1 + effect.percent, durationMs: (effect.durationTurns ?? 3) * TURN_MS };
    case "summon":
      return { ...base, kind: "summon", durationMs: effect.durationTurns * TURN_MS };
    default:
      return null;
  }
};

export const applyPassives = (actor: ArenaActor, passiveSkillIds: string[]): ArenaActor => {
  const next: ArenaActor = { ...actor, flags: { ...actor.flags }, resistances: { ...actor.resistances }, stats: { ...actor.stats } };
  for (const id of passiveSkillIds) {
    const def = skillsById[id];
    const effect = def?.combatEffect;
    if (!def || def.actionType !== "passive" || !effect) continue;
    if (effect.kind === "resistance") {
      next.resistances[effect.element] = Math.min(MAX_RESISTANCE, (next.resistances[effect.element] ?? 0) + effect.percent);
    } else if (effect.kind === "advisor") {
      next.flags = { ...next.flags, analysis: true };
    } else if (effect.kind === "regeneration") {
      next.regenPctPerSec += effect.percentMaxHp;
    } else if (effect.kind === "stat-buff" && effect.durationTurns === undefined) {
      next.stats[effect.stat] *= 1 + effect.percent;
      if (effect.stat === "hp") {
        next.maxHp *= 1 + effect.percent;
        next.hp *= 1 + effect.percent;
      }
    }
  }
  return next;
};
