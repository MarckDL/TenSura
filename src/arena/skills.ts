import { HEAL_ALLY_RANGE } from "./constants";
import { DEFINITIVE_ECHO, SURVIVE_REGEN_PER_RANK, clampRank, summonCountForRank, rankCooldownMult, rankDurationMult, rankMpMult, rankPassiveMult, rankPowerMult } from "../data/skillRanks";
import { skillsById } from "../data/skills";
import type { SkillDefinition } from "../types/game";
import { MAX_RESISTANCE } from "./constants";
import type { ArenaActor, ArenaPart, ArenaSkillSpec } from "./types";

const TURN_MS = 1500; // equivalencia turno -> milisegundos para reutilizar los datos de habilidades
const AREA_RADIUS = 140;
const URIEL_REFLECT = 0.3; // la Barrera de los Votos devuelve el 30 % del daño recibido

// Convierte una habilidad del catálogo en una acción en tiempo real (activas y de espíritu). Pasivas y de
// análisis (Depredador se usa con la tecla de devorar) devuelven null.
export const toArenaSkill = (def: SkillDefinition, rank = 0): ArenaSkillSpec | null => {
  const spec = baseArenaSkill(def);
  return spec && rank > 0 ? applyRank(spec, clampRank(rank)) : spec;
};

// Rango: +25 % poder y -8 % recarga por rango; buffs/debuffs más fuertes y largos; el rango 3 añade un eco.
const applyRank = (spec: ArenaSkillSpec, rank: number): ArenaSkillSpec => {
  const power = rankPowerMult(rank);
  const scalePart = <T extends ArenaPart>(part: T): T => ({ ...part, power: part.power * power, debuff: part.debuff && scaleDebuff(part.debuff, rank) });
  const scaled = scalePart(spec as ArenaPart);
  const extra = spec.extra?.map(scalePart);
  const damaging = spec.kind === "projectile" || spec.kind === "area";
  const echo: ArenaPart[] = rank >= 3 && damaging ? [{ kind: spec.kind as ArenaPart["kind"], element: spec.element, rangePx: spec.rangePx, power: scaled.power * DEFINITIVE_ECHO, debuff: scaled.debuff }] : [];
  return {
    ...spec,
    power: spec.kind === "heal" ? Math.min(1, scaled.power) : spec.kind === "buff" || spec.kind === "summon" ? spec.power : scaled.power,
    debuff: scaled.debuff,
    cooldownMs: spec.cooldownMs * rankCooldownMult(rank),
    mpCost: Math.round(spec.mpCost * rankMpMult(rank)),
    ...(extra || echo.length ? { extra: [...(extra ?? []), ...echo] } : {}),
    ...(spec.kind === "heal" && spec.healAllies ? { healRangePx: HEAL_ALLY_RANGE * (1 + 0.25 * rank) } : {}),
    ...(spec.kind === "summon" ? { summonCount: summonCountForRank(rank) } : {}),
    ...(spec.durationMs ? { durationMs: spec.durationMs * rankDurationMult(rank) } : {}),
    ...(spec.buffs ? { buffs: spec.buffs.map((buff) => ({ ...buff, multiplier: 1 + (buff.multiplier - 1) * rankPassiveMult(rank) })) } : {}),
    ...(spec.buffMultiplier ? { buffMultiplier: 1 + (spec.buffMultiplier - 1) * rankPassiveMult(rank) } : {}),
  };
};

const scaleDebuff = (debuff: NonNullable<ArenaPart["debuff"]>, rank: number) => ({ ...debuff, multiplier: 1 + (debuff.multiplier - 1) * rankPassiveMult(rank) });

const baseArenaSkill = (def: SkillDefinition): ArenaSkillSpec | null => {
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
      return { ...base, kind: "heal", power: effect.percentMaxHp, ...(effect.allies ? { healAllies: true } : {}) };
    case "buffs":
      return { ...base, kind: "buff", buffs: effect.buffs.map((buff) => ({ stat: buff.stat, multiplier: 1 + buff.percent })), buffAllies: effect.allies, durationMs: effect.durationTurns * TURN_MS, ...(def.id === "uriel" ? { reflect: URIEL_REFLECT } : {}) };
    case "stat-buff":
      return { ...base, kind: "buff", buffStat: effect.stat, buffMultiplier: 1 + effect.percent, durationMs: (effect.durationTurns ?? 3) * TURN_MS };
    case "summon":
      return { ...base, kind: "summon", summonId: effect.summonId, durationMs: effect.durationTurns * TURN_MS };
    default:
      return null;
  }
};

export const applyPassives = (actor: ArenaActor, passiveSkillIds: string[], ranks: Record<string, number> = {}): ArenaActor => {
  const next: ArenaActor = { ...actor, flags: { ...actor.flags }, perks: { ...actor.perks }, resistances: { ...actor.resistances }, stats: { ...actor.stats } };
  for (const id of passiveSkillIds) {
    const def = skillsById[id];
    const effect = def?.combatEffect;
    if (!def || def.actionType !== "passive" || !effect) continue;
    const m = rankPassiveMult(ranks[id] ?? 0);
    for (const single of effect.kind === "multi" ? effect.effects : [effect]) {
      if (single.kind === "resistance") {
        next.resistances[single.element] = Math.min(MAX_RESISTANCE, (next.resistances[single.element] ?? 0) + single.percent * m);
      } else if (single.kind === "advisor") {
        next.flags = { ...next.flags, analysis: true };
        next.perks.analysis = Math.max(next.perks.analysis ?? 0, clampRank(ranks[id]));
      } else if (single.kind === "regeneration") {
        next.regenPctPerSec += single.percentMaxHp * m;
      } else if (single.kind === "lifesteal") {
        next.perks.lifesteal = (next.perks.lifesteal ?? 0) + single.percent * m;
      } else if (single.kind === "reflect") {
        next.perks.reflect = (next.perks.reflect ?? 0) + single.percent * m;
      } else if (single.kind === "damage-modifier") {
        const key = single.condition === "low-hp" ? "lowHp" : single.condition === "execute" ? "execute" : "damage";
        next.perks[key] = (next.perks[key] ?? 0) + single.percent * m;
      } else if (single.kind === "survive") {
        next.flags = { ...next.flags, survive: true };
        next.regenPctPerSec += SURVIVE_REGEN_PER_RANK * clampRank(ranks[id]);
      } else if (single.kind === "stat-buff" && single.durationTurns === undefined) {
        const gain = 1 + single.percent * m;
        next.stats[single.stat] *= gain;
        if (single.stat === "hp") {
          next.maxHp *= gain;
          next.hp *= gain;
        }
      }
    }
  }
  return next;
};
