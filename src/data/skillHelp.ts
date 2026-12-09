import { toArenaSkill } from "../arena/skills";
import type { SkillDefinition } from "../types/game";

const pct = (value: number) => `${Math.round(value * 100)} %`;

// Texto para el jugador: qué hace de verdad la habilidad en el combate en tiempo real.
export const combatSummary = (skill: SkillDefinition): string => {
  const effect = skill.combatEffect;
  if (skill.id === "great-sage") return "Análisis: muestra el nombre y la vida de cada enemigo sobre su cabeza.";
  if (skill.id === "predator") return "Pulsa L junto a un cadáver para devorarlo: gana práctica de habilidad y fragmentos.";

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
