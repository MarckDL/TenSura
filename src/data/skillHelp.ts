import { toArenaSkill } from "../arena/skills";
import type { CombatEffectDefinition, FusionPart, SkillDefinition } from "../types/game";

const pct = (value: number) => `${Math.round(value * 100)} %`;

const partText = (part: FusionPart): string =>
  part.shape === "heal" ? `cura ${pct(part.power)} de tu vida` : part.shape === "area" ? `golpe en área ${part.element} ${part.power}` : `proyectil de ${part.element} ${part.power}`;

const passiveText = (effect: CombatEffectDefinition): string | null => {
  if (effect.kind === "resistance") return `${pct(effect.percent)} menos daño ${effect.element}`;
  if (effect.kind === "regeneration") return `regenera ${pct(effect.percentMaxHp)} de la vida por segundo`;
  if (effect.kind === "advisor") return "muestra nombre y vida de los enemigos";
  if (effect.kind === "stat-buff" && effect.durationTurns === undefined) return `${effect.stat} +${pct(effect.percent)}`;
  return null;
};

// Texto para el jugador: qué hace de verdad la habilidad en el combate en tiempo real.
export const combatSummary = (skill: SkillDefinition): string => {
  const effect = skill.combatEffect;
  if (skill.id === "great-sage") return "Análisis: muestra el nombre y la vida de cada enemigo sobre su cabeza.";
  if (skill.id === "predator") return "Pulsa L junto a un cadáver para devorarlo: gana práctica de habilidad y fragmentos.";

  if (skill.id === "degenerate" || skill.id === "fusionist") return "No se equipa ni se lanza: permite fusionar habilidades en el Taller de Habilidades de Tempest.";
  if (effect?.kind === "fusion") {
    const cost = `${skill.mpCost.toNumber()} MP, recarga ${Math.round(Math.max(1500, skill.cooldownTurns * 1500) / 1000)} s`;
    return `Híbrida (${cost}): ${effect.parts.map(partText).join(" + ")}.`;
  }
  if (effect?.kind === "multi") {
    const lines = effect.effects.map(passiveText).filter(Boolean);
    return lines.length > 0 ? `Pasiva: ${lines.join(" · ")}.` : "Sin efecto en combate todavía.";
  }

  const spec = toArenaSkill(skill);
  if (spec) {
    const cost = `${spec.mpCost} MP, recarga ${Math.round(spec.cooldownMs / 1000)} s`;
    switch (spec.kind) {
      case "area": return `Golpe en área alrededor de ti (${cost}).`;
      case "projectile": return `Proyectil de ${spec.element} (${cost}).`;
      case "heal": return `Te cura ${pct(spec.power)} de la vida máxima (${cost}).`;
      case "buff": return `Mejora tu ${spec.buffStat} un tiempo (${cost}).`;
      default: return `Efecto activo (${cost}).`;
    }
  }
  if (skill.actionType === "passive" && effect) {
    if (effect.kind === "resistance") return `Pasiva: ${pct(effect.percent)} menos daño ${effect.element}.`;
    if (effect.kind === "regeneration") return `Pasiva: regenera ${pct(effect.percentMaxHp)} de la vida por segundo.`;
    if (effect.kind === "stat-buff" && effect.durationTurns === undefined) return `Pasiva: ${effect.stat} +${pct(effect.percent)}.`;
  }
  return "Sin efecto en combate todavía.";
};

const cooldownSeconds = (skill: SkillDefinition): number => Math.round(Math.max(1500, skill.cooldownTurns * 1500) / 1000);

// Líneas "antes → después" de una fusión de activas: poder, MP y recarga de cada padre y de la híbrida.
export const fusionComparison = (a: SkillDefinition, b: SkillDefinition, hybrid: SkillDefinition): string[] => {
  const line = (label: string, skill: SkillDefinition) => `${label}: poder ${Math.round(skill.power.toNumber())} · ${skill.mpCost.toNumber()} MP · recarga ${cooldownSeconds(skill)} s`;
  return [line(a.name, a), line(b.name, b), line("Híbrida", { ...hybrid, power: hybrid.power }).replace("poder ", "poder total ")];
};
