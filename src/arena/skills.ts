import { HEAL_ALLY_RANGE } from "./constants";
import { DEFINITIVE_ECHO, SURVIVE_REGEN_PER_RANK, clampRank, summonCountForRank, rankAreaMult, rankCooldownMult, rankDurationMult, rankMpMult, rankPassiveMult, rankPowerMult } from "../data/skillRanks";
import { skillsById } from "../data/skills";
import { skillMechanics } from "../data/skillMechanics";
import { SKILL_STAT_SCALE } from "./sim";
import type { SkillDefinition } from "../types/game";
import { MAX_RESISTANCE } from "./constants";
import type { ArenaActor, ArenaBurst, ArenaPart, ArenaSkillSpec } from "./types";
import { summonDefs } from "./summons";

const TURN_MS = 1500; // equivalencia turno -> milisegundos para reutilizar los datos de habilidades
const AREA_RADIUS = 140;
const URIEL_REFLECT = 0.6; // la Barrera de los Votos devuelve el 60 % del daño recibido (el rango lo sube)
// Al romperse la barrera (expirar) cada portador libera una onda sagrada: poder por stat de magia, como una definitiva de daño.
const URIEL_BURST: ArenaBurst = { power: 1800, element: "magic", rangePx: 450 };
const STUN_RANK3_MS = 500; // rango 3: los debuffs aturden este rato extra

// Convierte una habilidad del catálogo en una acción en tiempo real (activas y de espíritu). Pasivas y de
// análisis (Depredador se usa con la tecla de devorar) devuelven null.
export const toArenaSkill = (def: SkillDefinition, rank = 0): ArenaSkillSpec | null => {
  const spec = baseArenaSkill(def);
  return spec && rank > 0 ? applyRank(spec, clampRank(rank)) : spec;
};

// Rango (se compara con el 0): poder ×2, recarga −12 %, área +25 % por rango y buffs/debuffs más fuertes y largos. Cada mecánica gana
// además lo suyo (más perforación, proyectiles, saltos, drenaje, duración del campo); el rango 3 añade un extra propio:
// aturdimiento en cada golpe directo, campos que laten un 20 % más rápido y, salvo en campos, un eco del 50 % del poder.
const scalePart = <T extends ArenaPart>(part: T, rank: number): T => {
  const area = rankAreaMult(rank);
  const step = (from: number) => (rank >= from ? 1 : 0);
  // Rango 3: todo golpe directo aturde un rato extra (si no tenía debuff, ralentiza y aturde).
  const stuns = rank >= 3 && !part.field && (part.kind === "projectile" || part.kind === "area");
  const debuff = stuns ? { ...scaleDebuff(part.debuff ?? { stat: "spd", multiplier: 0.8, durationMs: 2000 }, rank), stunMs: (part.debuff?.stunMs ?? 0) + STUN_RANK3_MS } : part.debuff && scaleDebuff(part.debuff, rank);
  return {
    ...part,
    power: part.power * rankPowerMult(rank),
    debuff,
    rangePx: part.rangePx * area,
    ...(part.blastPx ? { blastPx: part.blastPx * area } : {}),
    ...(part.chainRangePx ? { chainRangePx: part.chainRangePx * area } : {}),
    ...(part.dashPx ? { dashPx: part.dashPx * area } : {}),
    ...(part.pierce && part.pierce < 99 ? { pierce: part.pierce + rank } : {}),
    ...(part.count ? { count: part.count + step(2) + step(3) } : {}),
    ...(part.chain !== undefined ? { chain: part.chain + step(2) + step(3) } : {}),
    ...(part.drain ? { drain: Math.min(1, part.drain + 0.05 * rank) } : {}),
    ...(part.field ? { field: { ...part.field, durationMs: part.field.durationMs * (1 + 0.1 * rank), tickMs: part.field.tickMs * (rank >= 3 ? 0.8 : 1) } } : {}),
  };
};

const applyRank = (spec: ArenaSkillSpec, rank: number): ArenaSkillSpec => {
  const scaled = scalePart(spec as ArenaPart, rank);
  const extra = spec.extra?.map((part) => scalePart(part, rank));
  const damaging = spec.kind === "projectile" || spec.kind === "area";
  const echo: ArenaPart[] = rank >= 3 && damaging && !spec.field ? [{ ...scaled, power: scaled.power * DEFINITIVE_ECHO, kind: spec.kind as ArenaPart["kind"] }] : [];
  return {
    ...spec,
    ...scaled,
    id: spec.id,
    kind: spec.kind,
    power: spec.kind === "heal" ? Math.min(1, scaled.power) : spec.kind === "buff" || spec.kind === "summon" ? spec.power : scaled.power,
    cooldownMs: spec.cooldownMs * rankCooldownMult(rank),
    mpCost: Math.round(spec.mpCost * rankMpMult(rank)),
    ...(extra || echo.length ? { extra: [...(extra ?? []), ...echo] } : {}),
    ...(spec.kind === "heal" && spec.healAllies ? { healRangePx: HEAL_ALLY_RANGE * (1 + 0.25 * rank) } : {}),
    ...(spec.kind === "summon" ? { summonCount: summonCountForRank(rank) } : {}),
    ...(spec.durationMs ? { durationMs: spec.durationMs * rankDurationMult(rank) } : {}),
    ...(spec.buffs ? { buffs: spec.buffs.map((buff) => ({ ...buff, multiplier: 1 + (buff.multiplier - 1) * rankPassiveMult(rank) })) } : {}),
    ...(spec.buffMultiplier ? { buffMultiplier: 1 + (spec.buffMultiplier - 1) * rankPassiveMult(rank) } : {}),
    ...(spec.reflect ? { reflect: Math.min(0.9, spec.reflect * rankPassiveMult(rank)) } : {}),
    ...(spec.burst ? { burst: { ...spec.burst, power: spec.burst.power * rankPowerMult(rank), rangePx: spec.burst.rangePx * rankAreaMult(rank) } } : {}),
  };
};

const scaleDebuff = (debuff: NonNullable<ArenaPart["debuff"]>, rank: number) => ({ ...debuff, multiplier: 1 + (debuff.multiplier - 1) * rankPassiveMult(rank) });

// Daño total esperado sobre UN objetivo con tus stats (sin defensa): ráfagas, ticks de campo y partes extra incluidos.
export const expectedDamage = (spec: ArenaSkillSpec, stats: { str: number; mag: number }): number =>
  [spec as ArenaPart, ...(spec.extra ?? [])].reduce((sum, part) => {
    if (part.kind === "heal") return sum;
    const ticks = part.field ? Math.max(1, Math.ceil(part.field.durationMs / part.field.tickMs)) : 1;
    return sum + part.power * (1 + (part.element === "physical" ? stats.str : stats.mag) * SKILL_STAT_SCALE) * (part.count ?? 1) * ticks;
  }, 0);

// Daño total esperado de UN lanzamiento sobre un objetivo: lo directo (expectedDamage) + la explosión al romperse la barrera + lo que hacen
// las invocaciones con habilidad propia durante su vida (casteos = duración / recarga; sus stats son los tuyos × statFactor).
export const expectedTotalDamage = (spec: ArenaSkillSpec, stats: { str: number; mag: number }): number => {
  const burst = spec.burst ? spec.burst.power * (1 + stats.mag * SKILL_STAT_SCALE) : 0;
  const summon = spec.kind === "summon" ? summonDefs[spec.summonId ?? "clone"] : undefined;
  const summoned = (summon?.skills ?? []).reduce((sum, skill) =>
    sum + Math.floor((spec.durationMs ?? 10000) / skill.cooldownMs) * (spec.summonCount ?? 1) * expectedDamage(skill, { str: stats.str * summon!.statFactor, mag: stats.mag * summon!.statFactor }), 0);
  return expectedDamage(spec, stats) + burst + summoned;
};

const baseArenaSkill = (def: SkillDefinition): ArenaSkillSpec | null => {
  if (def.actionType !== "active" && def.actionType !== "spirit") return null;
  const effect = def.combatEffect;
  const tuning = skillMechanics[def.id];
  const base = {
    id: def.id,
    cooldownMs: Math.max(TURN_MS, def.cooldownTurns * TURN_MS),
    mpCost: def.mpCost.toNumber(),
    power: def.power.toNumber(),
    element: def.element ?? ("physical" as const),
    rangePx: 0,
  };

  if (tuning) return { ...base, ...tuning.spec, ...(effect?.kind === "summon" ? { summonId: effect.summonId, durationMs: effect.durationTurns * TURN_MS } : {}) };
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
      return { ...base, kind: "heal", power: effect.percentMaxHp, ...(effect.allies ? { healAllies: true } : {}), ...(effect.buffs ? { buffs: effect.buffs.map((buff) => ({ stat: buff.stat, multiplier: 1 + buff.percent })), buffAllies: effect.allies, durationMs: (effect.durationTurns ?? 4) * TURN_MS } : {}) };
    case "buffs":
      return { ...base, kind: "buff", buffs: effect.buffs.map((buff) => ({ stat: buff.stat, multiplier: 1 + buff.percent })), buffAllies: effect.allies, durationMs: effect.durationTurns * TURN_MS, ...(def.id === "uriel" ? { reflect: URIEL_REFLECT } : {}), ...(def.id === "uriel" ? { burst: URIEL_BURST } : {}) };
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
        if (single.stat === "mp") {
          next.maxMp *= gain;
          next.mp *= gain;
        }
      }
    }
  }
  return next;
};
