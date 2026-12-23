import { expectedTotalDamage, toArenaSkill } from "../arena/skills";
import { skillsById } from "../data/skills";
import { MAX_ACTIVE_SKILLS, MAX_PASSIVE_SKILLS } from "./combatEngine";
import type { ArenaSkillSpec } from "../arena/types";

/*
 * «Restaurar recomendado»: puntúa cada habilidad activa por UTILIDAD, no solo por daño directo, en «daño equivalente» por segundo de recarga.
 * Pesos de diseño propio [A]: curación = fracción × vida × HEAL_WEIGHT (×1,5 si cura al grupo); buffs = suma de |bono| × segundos × BUFF_WEIGHT (×1,5 al grupo);
 * reflejo = % × segundos × REFLECT_WEIGHT; debuffs = |penalización| × segundos × DEBUFF_WEIGHT + aturdimiento × STUN_WEIGHT; invocación sin habilidad
 * propia = copias × segundos × CLONE_WEIGHT; drenaje suma +50 % del daño. El daño incluye explosión de barrera e invocaciones (expectedTotalDamage).
 * Regla fija: con ≥3 definitivas activas se equipan 3 distintas (≥1 de daño y ≥1 de control/soporte si las hay); el resto se rellena con lo mejor puntuado.
 */
export const HEAL_WEIGHT = 10;
export const BUFF_WEIGHT = 300;
export const REFLECT_WEIGHT = 800;
export const DEBUFF_WEIGHT = 200;
export const STUN_WEIGHT = 300;
export const CLONE_WEIGHT = 150;
export const MAX_ULTIMATES = 3;

export type ScoreStats = { str: number; mag: number; hp: number };
export type SkillRole = "damage" | "support";
export const REFERENCE_STATS: ScoreStats = { str: 18 + 1.4 * 56, mag: 30 + 4.2 * 56, hp: 90 + 10 * 56 };

const sec = (ms = 0) => ms / 1000;

// Valor total de un lanzamiento, en daño equivalente, desglosado en daño directo y utilidad.
export const skillValue = (spec: ArenaSkillSpec, stats: ScoreStats): { damage: number; utility: number } => {
  const damage = expectedTotalDamage(spec, stats);
  const parts = [spec, ...(spec.extra ?? [])];
  let utility = damage * 0.5 * Math.max(0, ...parts.map((part) => part.drain ?? 0)); // drenar = curarse
  for (const part of parts) {
    if (part.kind === "heal") utility += part.power * stats.hp * HEAL_WEIGHT * (part.healAllies ? 1.5 : 1);
    if (part.debuff) utility += Math.abs(part.debuff.multiplier - 1) * sec(part.debuff.durationMs) * DEBUFF_WEIGHT + sec(part.debuff.stunMs) * STUN_WEIGHT;
  }
  const group = spec.buffAllies ? 1.5 : 1;
  if (spec.kind === "buff" || spec.buffs) {
    const gains = (spec.buffs ?? (spec.buffStat ? [{ stat: spec.buffStat, multiplier: spec.buffMultiplier ?? 1 }] : [])).reduce((sum, buff) => sum + Math.abs(buff.multiplier - 1), 0);
    utility += (gains * BUFF_WEIGHT + (spec.reflect ?? 0) * REFLECT_WEIGHT) * sec(spec.durationMs) * group;
  }
  if (spec.kind === "summon") utility += (spec.summonCount ?? 1) * sec(spec.durationMs) * CLONE_WEIGHT;
  return { damage, utility };
};

export const skillScore = (spec: ArenaSkillSpec, stats: ScoreStats): number => {
  const { damage, utility } = skillValue(spec, stats);
  return (damage + utility) / Math.max(1.5, sec(spec.cooldownMs));
};

// Soporte = barreras, buffs y curaciones; el resto (incluidas invocaciones y campos de control) cuenta como daño/control ofensivo.
export const skillRole = (spec: ArenaSkillSpec): SkillRole => (spec.kind === "buff" || spec.kind === "heal" ? "support" : "damage");

// Hasta 4 activas: primero hasta 3 definitivas distintas (una de cada rol si se puede), luego lo mejor puntuado del resto.
export const recommendActives = (ownedIds: string[], ranks: Record<string, number>, stats: ScoreStats = REFERENCE_STATS): string[] => {
  const scored = [...new Set(ownedIds)].flatMap((id) => {
    const def = skillsById[id];
    if (def?.actionType !== "active") return [];
    const spec = toArenaSkill(def, ranks[id] ?? 0);
    // Sin mecánica de combate (Depredador: se usa con la tecla de devorar) ocupa hueco solo si sobra.
    return [{ id, ultimate: def.category === "ultimate" && !!spec, score: spec ? skillScore(spec, stats) : -1, role: spec ? skillRole(spec) : ("damage" as SkillRole) }];
  }).sort((a, b) => b.score - a.score);
  const ultimates = scored.filter((entry) => entry.ultimate);
  const chosen = ultimates.slice(0, MAX_ULTIMATES);
  for (const role of ["damage", "support"] as const) {
    const missing = ultimates.find((entry) => entry.role === role);
    if (missing && !chosen.includes(missing)) chosen.splice(MAX_ULTIMATES - 1, 1, missing); // sustituye la última (la peor) si falta ese rol
  }
  const rest = scored.filter((entry) => !chosen.includes(entry));
  const others = rest.filter((entry) => !entry.ultimate);
  return [...chosen.sort((a, b) => b.score - a.score), ...others, ...rest.filter((entry) => entry.ultimate)].slice(0, MAX_ACTIVE_SKILLS).map((entry) => entry.id);
};

export const recommendLoadout = (ownedIds: string[], ranks: Record<string, number> = {}, stats: ScoreStats = REFERENCE_STATS) => {
  const owned = [...new Set(ownedIds)].map((id) => skillsById[id]).filter(Boolean);
  return {
    activeSkillLoadoutIds: recommendActives(ownedIds, ranks, stats),
    passiveSkillLoadoutIds: owned.filter((skill) => skill.actionType === "passive").slice(0, MAX_PASSIVE_SKILLS).map((skill) => skill.id),
    spiritSkillLoadoutId: owned.find((skill) => skill.actionType === "spirit")?.id ?? null,
  };
};
