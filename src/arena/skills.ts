import { skillsById } from "../data/skills";
import type { SkillDefinition } from "../types/game";
import { MAX_RESISTANCE } from "./constants";
import type { ArenaActor, ArenaPart, ArenaSkillSpec } from "./types";

const TURN_MS = 1500; // equivalencia turno -> milisegundos para reutilizar los datos de habilidades
const AREA_RADIUS = 140;

// Convierte una habilidad del catálogo en una acción en tiempo real (activas y de espíritu). Pasivas y de
// análisis (Depredador se usa con la tecla de devorar) devuelven null.
export const toArenaSkill = (def: SkillDefinition): ArenaSkillSpec | null => {
  if (def.actionType !== "active" && def.actionType !== "spirit") return null;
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
      const debuff = effect?.kind === "damage" && effect.debuff
        ? { stat: effect.debuff.stat, multiplier: 1 + effect.debuff.percent, durationMs: effect.debuff.durationTurns * TURN_MS }
        : undefined;
      const area = (effect?.kind === "damage" && effect.shape ? effect.shape === "area" : element === "physical");
      return area
        ? { ...base, kind: "area", element, power, rangePx: AREA_RADIUS, debuff }
        : { ...base, kind: "projectile", element, power, debuff };
    }
    case "fusion": {
      const [first, ...rest] = effect.parts;
      if (!first) return null;
      const toPart = (part: typeof first): ArenaPart => ({ kind: part.shape, element: part.element, power: part.power, rangePx: part.shape === "area" ? AREA_RADIUS : 0 });
      return { ...base, ...toPart(first), extra: rest.map(toPart) };
    }
    case "heal":
      return { ...base, kind: "heal", power: effect.percentMaxHp };
    case "buffs":
      return { ...base, kind: "buff", buffs: effect.buffs.map((buff) => ({ stat: buff.stat, multiplier: 1 + buff.percent })), buffAllies: effect.allies, durationMs: effect.durationTurns * TURN_MS };
    case "stat-buff":
      return { ...base, kind: "buff", buffStat: effect.stat, buffMultiplier: 1 + effect.percent, durationMs: (effect.durationTurns ?? 3) * TURN_MS };
    case "summon":
      return { ...base, kind: "summon", durationMs: effect.durationTurns * TURN_MS };
    default:
      return null;
  }
};

export const applyPassives = (actor: ArenaActor, passiveSkillIds: string[]): ArenaActor => {
  const next: ArenaActor = { ...actor, flags: { ...actor.flags }, perks: { ...actor.perks }, resistances: { ...actor.resistances }, stats: { ...actor.stats } };
  for (const id of passiveSkillIds) {
    const def = skillsById[id];
    const effect = def?.combatEffect;
    if (!def || def.actionType !== "passive" || !effect) continue;
    for (const single of effect.kind === "multi" ? effect.effects : [effect]) {
      if (single.kind === "resistance") {
        next.resistances[single.element] = Math.min(MAX_RESISTANCE, (next.resistances[single.element] ?? 0) + single.percent);
      } else if (single.kind === "advisor") {
        next.flags = { ...next.flags, analysis: true };
      } else if (single.kind === "regeneration") {
        next.regenPctPerSec += single.percentMaxHp;
      } else if (single.kind === "lifesteal") {
        next.perks.lifesteal = (next.perks.lifesteal ?? 0) + single.percent;
      } else if (single.kind === "reflect") {
        next.perks.reflect = (next.perks.reflect ?? 0) + single.percent;
      } else if (single.kind === "damage-modifier") {
        const key = single.condition === "low-hp" ? "lowHp" : single.condition === "execute" ? "execute" : "damage";
        next.perks[key] = (next.perks[key] ?? 0) + single.percent;
      } else if (single.kind === "survive") {
        next.flags = { ...next.flags, survive: true };
      } else if (single.kind === "stat-buff" && single.durationTurns === undefined) {
        next.stats[single.stat] *= 1 + single.percent;
        if (single.stat === "hp") {
          next.maxHp *= 1 + single.percent;
          next.hp *= 1 + single.percent;
        }
      }
    }
  }
  return next;
};
