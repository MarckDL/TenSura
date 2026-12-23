import { expectedDamage, expectedTotalDamage, toArenaSkill } from "../arena/skills";
import type { ArenaPart, ArenaSkillSpec } from "../arena/types";
import { skillMechanics } from "./skillMechanics";
import { SKILL_STAT_SCALE } from "../arena/sim";
import { RANK_NAMES, SURVIVE_REGEN_PER_RANK, clampRank, rankDurationMult, rankPassiveMult, rankPowerMult, summonCountForRank } from "./skillRanks";
import { perksAt } from "./skillEffects";
import type { CombatEffectDefinition, FusionPart, SkillDefinition } from "../types/game";

const pct = (value: number) => `${Math.round(value * 1000) / 10} %`;

const debuffText = (debuff?: { stat: string; multiplier: number; durationMs: number; stunMs?: number }): string =>
  debuff ? `, y el objetivo pierde ${Math.round((1 - debuff.multiplier) * 100)} % de ${statNames[debuff.stat]} ${Math.round(debuff.durationMs / 1000)} s${debuff.stunMs ? ` y queda aturdido ${Math.round(debuff.stunMs / 100) / 10} s` : ""}` : "";

const round1 = (value: number) => Math.round(value * 10) / 10;

// Una parte de habilidad con su mecánica y números ya escalados por rango (poder, alcance, saltos, duración, drenaje...).
const mechPartText = (part: ArenaPart): string => {
  if (part.kind === "heal") return `curas ${pct(part.power)} de tu vida`;
  const power = Math.round(part.power * 10) / 10;
  const drain = part.drain ? ` y te curas ${pct(part.drain)} del daño` : "";
  const ticks = part.field ? Math.max(1, Math.ceil(part.field.durationMs / part.field.tickMs)) : 0;
  const body = part.kind === "projectile"
    ? `${part.count && part.count > 1 ? `${part.count} proyectiles` : "proyectil"} de ${part.element} de poder ${power}${part.pierce ? part.pierce >= 99 ? ", atraviesa a todos" : `, atraviesa a ${part.pierce}` : ""}${part.blastPx ? `, explota en ${Math.round(part.blastPx)} px` : ""}${part.rangePx ? `, ancho ${Math.round(part.rangePx)} px` : ""}`
    : part.field
      ? `${part.field.follow ? "aura" : "campo"} de ${part.element} de ${round1(part.field.durationMs / 1000)} s (poder ${power} por pulso, ${ticks} pulsos), radio ${Math.round(part.rangePx)} px`
      : part.dashPx
        ? `embestida de ${Math.round(part.dashPx)} px de ${part.element} de poder ${power} que hiere a todo el recorrido`
        : part.chain !== undefined
          ? `cadena de ${part.chain + 1} objetivos de ${part.element} de poder ${power} (alcance ${Math.round(part.rangePx)} px, salto ${Math.round(part.chainRangePx ?? 160)} px)`
          : part.arc === "front" ? `golpe frontal de ${part.element} de poder ${power}, alcance ${Math.round(part.rangePx)} px` : `golpe en área de ${part.element} de poder ${power}, radio ${Math.round(part.rangePx)} px`;
  return `${body}${drain}${debuffText(part.debuff)}`;
};

const mechanicSummary = (spec: ArenaSkillSpec, text: string, stats?: { str: number; mag: number }): string => {
  const parts = [...(spec.kind === "summon" ? [] : [spec as ArenaPart]), ...(spec.extra ?? [])].map(mechPartText).join("; luego ");
  const total = stats ? `: daño total ≈${Math.round(expectedTotalDamage(spec, stats))} sobre un objetivo con tus stats` : "";
  return `${text} [${parts}] (${spec.mpCost} MP, recarga ${round1(spec.cooldownMs / 1000)} s; el poder escala con tu ${spec.element === "physical" ? "fuerza" : "magia"}${total}).`;
};

// Aplica el multiplicador de rango a los porcentajes de una pasiva solo para mostrarlos.
const scalePassive = (effect: CombatEffectDefinition, m: number): CombatEffectDefinition => {
  if (m === 1) return effect;
  if ("percent" in effect) return { ...effect, percent: effect.percent * m };
  if (effect.kind === "regeneration") return { ...effect, percentMaxHp: effect.percentMaxHp * m };
  return effect;
};

const partText = (part: FusionPart): string =>
  part.shape === "heal" ? `cura ${pct(part.power)} de tu vida` : part.shape === "area" ? `golpe en área ${part.element} ${part.power}` : `proyectil de ${part.element} ${part.power}`;

const passiveText = (raw: CombatEffectDefinition, m = 1, rank = 0): string | null => {
  const effect = scalePassive(raw, m);
  if (effect.kind === "resistance") return `${pct(Math.min(0.9, effect.percent))} menos daño ${effect.element}`;
  if (effect.kind === "regeneration") return `regenera ${pct(effect.percentMaxHp)} de la vida por segundo`;
  if (effect.kind === "advisor") return `muestra nombre y vida de los enemigos${rank >= 1 ? ", su nivel" : ""}${rank >= 2 ? ", inmunidades y resistencias" : ""}${rank >= 3 ? " y avisa cuando va a atacar" : ""}`;
  if (effect.kind === "stat-buff" && effect.durationTurns === undefined) return `${effect.stat} +${pct(effect.percent)}`;
  if (effect.kind === "lifesteal") return `recuperas ${pct(effect.percent)} del daño que infliges`;
  if (effect.kind === "reflect") return `devuelves ${pct(effect.percent)} del daño recibido`;
  if (effect.kind === "survive") return `sobrevives con 1 de vida a un golpe mortal (una vez por combate)${rank > 0 ? `, y regeneras ${pct(SURVIVE_REGEN_PER_RANK * rank)} de la vida por segundo` : ""}`;
  if (effect.kind === "damage-modifier") {
    if (effect.condition === "low-hp") return `hasta +${pct(effect.percent)} de daño cuanto menos vida tienes`;
    if (effect.condition === "execute") return `+${pct(effect.percent)} de daño a enemigos con menos del 30 % de vida`;
    return `+${pct(effect.percent)} de daño`;
  }
  if (effect.kind === "utility" && effect.utilityId === "poison-immunity") return "inmune al veneno";
  return null;
};

const summonLabel = (id: string): string => (id === "ifrit" ? "a Ifrit, un espíritu de fuego que ataca a distancia con bolas de fuego," : id === "construct" ? "un constructo resistente que pelea cuerpo a cuerpo" : id === "colossus" ? "un coloso de piedra que golpea en área" : id === "veldora" ? "a Veldora, el Dragón de la Tormenta, que arrasa en área con su aliento" : "un aliado temporal");

const statNames: Record<string, string> = { hp: "vida", mp: "MP", str: "fuerza", mag: "magia", def: "defensa", spd: "velocidad" };

const ownershipText = (skill: SkillDefinition, rank = 0): string => {
  const perk = perksAt(skill.id, rank);
  const lines = [
    perk.devourHeal ? `al devorar curas ${pct(perk.devourHeal)} de tu vida` : null,
    perk.devourMp ? `al devorar recuperas ${pct(perk.devourMp)} de tu MP` : null,
    perk.fragmentBonus ? `+${pct(perk.fragmentBonus)} de probabilidad de fragmento al devorar` : null,
    perk.practiceBonus ? `${pct(perk.practiceBonus)} de probabilidad de +1 práctica extra por resto` : null,
    perk.stealChance ? `${pct(perk.stealChance)} de probabilidad de copiar una habilidad del enemigo devorado (con su rango)` : null,
    perk.xpBonus ? `ganas ${pct(perk.xpBonus)} más de experiencia` : null,
    perk.sellBonus ? `vendes materiales ${pct(perk.sellBonus)} más caro` : null,
  ].filter(Boolean);
  return lines.length ? ` Con solo tenerla: ${lines.join(", ")}.` : "";
};

// Texto para el jugador: qué hace de verdad la habilidad en el combate en tiempo real.
const powerNote = (spec: { power: number; element: string }, stats?: { str: number; mag: number }): string => {
  const stat = spec.element === "physical" ? "fuerza" : "magia";
  return stats ? ` (escala con tu ${stat}: ≈${estimatedSkillDamage(spec.power, spec.element, stats)} con tu ${stat === "fuerza" ? "FUE" : "MAG"} actual)` : ` (escala con tu ${stat})`;
};

const summarize = (skill: SkillDefinition, rank = 0, stats?: { str: number; mag: number }): string => {
  const m = rankPassiveMult(rank);
  const effect = skill.combatEffect;
  if (skill.id === "great-sage") return `Análisis: muestra el nombre y la vida de cada enemigo${rank >= 1 ? ", su nivel" : ""}${rank >= 2 ? ", inmunidades y resistencias" : ""}${rank >= 3 ? " y avisa cuando va a atacar" : ""}. Además +${pct(0.06 * m)} de magia y +${pct(0.12 * m)} de MP.`;
  if (skill.id === "predator") return "Pulsa L junto a un cadáver para devorarlo: gana práctica de habilidad y fragmentos.";

  if (skill.id === "degenerate" || skill.id === "fusionist") return `Permite fusionar habilidades en el Taller de Habilidades de Tempest y, equipada, da +${skill.id === "degenerate" ? `${pct(0.15 * m)} de magia` : `${pct(0.25 * m)} de MP`}.`;
  const tuned = skillMechanics[skill.id];
  const tunedSpec = tuned ? toArenaSkill(skill, rank) : null;
  if (tuned && tunedSpec) return mechanicSummary(tunedSpec, tuned.text, stats);
  if (effect?.kind === "fusion") {
    const cost = `${skill.mpCost.toNumber()} MP, recarga ${Math.round(Math.max(1500, skill.cooldownTurns * 1500) / 1000)} s`;
    return `${skill.origin === "fusion" ? "Híbrida" : "Combinada"} (${cost}): ${effect.parts.map((part) => partText({ ...part, power: Math.round(part.power * rankPowerMult(rank) * (part.shape === "heal" ? 1e6 : 1)) / (part.shape === "heal" ? 1e6 : 1) })).join(" + ")}.`;
  }
  if (effect?.kind === "multi") {
    const lines = effect.effects.map((single) => passiveText(single, m, clampRank(rank))).filter(Boolean);
    return lines.length > 0 ? `Pasiva: ${lines.join(" · ")}.` : "Sin efecto en combate todavía.";
  }

  if (effect?.kind === "buffs") {
    const list = effect.buffs.map((buff) => `${statNames[buff.stat]} ${buff.percent >= 0 ? "+" : ""}${pct(buff.percent * m)}`).join(", ");
    return `${skill.actionType === "spirit" ? "Espíritu: " : ""}${effect.allies ? "Tú y tus aliados" : "Tú"}: ${list} durante ${Math.round(effect.durationTurns * 1.5)} s (${skill.mpCost.toNumber()} MP, recarga ${Math.round(Math.max(1500, skill.cooldownTurns * 1500) / 1000)} s).`;
  }
  if (effect?.kind === "summon") return `Invoca ${summonCountForRank(rank) > 1 ? `${summonCountForRank(rank)} copias de ` : ""}${summonLabel(effect.summonId)} durante ${Math.round(effect.durationTurns * 1.5 * rankDurationMult(rank) * 10) / 10} s (${skill.mpCost.toNumber()} MP, recarga ${Math.round(Math.max(1500, skill.cooldownTurns * 1500) / 1000)} s).`;
  const spec = toArenaSkill(skill, rank);
  if (spec) {
    const cost = `${spec.mpCost} MP, recarga ${Math.round(spec.cooldownMs / 1000)} s`;
    switch (spec.kind) {
      case "area": return `Golpe en área ${spec.element} de poder ${Math.round(spec.power)}${powerNote(spec, stats)} alrededor de ti${debuffText(spec.debuff)} (${cost}).`;
      case "projectile": return `Proyectil de ${spec.element} de poder ${Math.round(spec.power)}${powerNote(spec, stats)}${debuffText(spec.debuff)} (${cost}).`;
      case "heal": return `${spec.healAllies ? "Cura a ti y a tus aliados cercanos" : "Te cura"} ${pct(spec.power)} de la vida máxima${spec.buffs ? ` y ${spec.buffs.map((buff) => `${statNames[buff.stat]} +${pct(buff.multiplier - 1)}`).join(", ")} durante ${Math.round((spec.durationMs ?? 0) / 100) / 10} s` : ""} (${cost}).`;
      case "buff": return `Mejora tu ${statNames[spec.buffStat ?? ""] ?? spec.buffStat}${spec.buffMultiplier ? ` ${pct(spec.buffMultiplier - 1)}` : ""} durante ${Math.round((spec.durationMs ?? 0) / 100) / 10} s (${cost}).`;
      default: return `Efecto activo (${cost}).`;
    }
  }
  if (skill.actionType === "passive" && effect) {
    const line = passiveText(effect, m, clampRank(rank));
    if (line) return `Pasiva: ${line}.`;
  }
  return "Sin efecto en combate todavía.";
};

// Daño estimado de una habilidad activa con tus stats actuales (antes de la defensa del enemigo): poder × (1 + stat × escala).
export const estimatedSkillDamage = (power: number, element: string, stats: { str: number; mag: number }): number =>
  Math.round(power * (1 + (element === "physical" ? stats.str : stats.mag) * SKILL_STAT_SCALE));

// «Daño total esperado: X (rango actual) → Y (siguiente rango)» con tus stats; null si la habilidad no hace daño directo ni indirecto.
export const damageComparison = (skill: SkillDefinition, rank: number, stats: { str: number; mag: number }): string | null => {
  const at = (r: number) => { const spec = toArenaSkill(skill, r); return spec ? Math.round(expectedTotalDamage(spec, stats)) : 0; };
  const now = clampRank(rank);
  if (at(now) <= 0) return null;
  const fmt = (r: number) => `${at(r).toLocaleString("es-ES")} (${RANK_NAMES[r]})`;
  return `Daño total esperado: ${fmt(now)}${now < RANK_NAMES.length - 1 ? ` → ${fmt(now + 1)}` : ""}`;
};

export const combatSummary = (skill: SkillDefinition, rank = 0, stats?: { str: number; mag: number }): string => {
  const text = summarize(skill, rank, stats) + (rank > 0 ? ` [${RANK_NAMES[clampRank(rank)]}${rank >= 3 ? ": efecto extra propio (más perforación, proyectiles, saltos, drenaje, aturdimiento o pulsos)" : ""} · área +${25 * clampRank(rank)} %, recarga −${12 * clampRank(rank)} %, poder ×${2 ** clampRank(rank)}]` : "");
  const perks = ownershipText(skill, rank);
  if (!perks) return text;
  return text.startsWith("Sin efecto en combate todavía.") ? perks.trim() : text + perks;
};

const cooldownSeconds = (skill: SkillDefinition): number => Math.round(Math.max(1500, skill.cooldownTurns * 1500) / 1000);

// Líneas "antes → después" de una fusión de activas: poder, MP y recarga de cada padre y de la híbrida.
export const fusionComparison = (a: SkillDefinition, b: SkillDefinition, hybrid: SkillDefinition): string[] => {
  const line = (label: string, skill: SkillDefinition) => `${label}: poder ${Math.round(skill.power.toNumber())} · ${skill.mpCost.toNumber()} MP · recarga ${cooldownSeconds(skill)} s`;
  return [line(a.name, a), line(b.name, b), line("Híbrida", { ...hybrid, power: hybrid.power }).replace("poder ", "poder total ")];
};
