import { activeSynergies } from "../arena/synergy";
import { MAX_ACTIVE_SKILLS, MAX_PASSIVE_SKILLS } from "../utils/combatEngine";
import type { PlayerState } from "../types/game";
import { items } from "./items";
import { namedSynergies } from "./synergies";
import { skillsById } from "./skills";
import { MAX_RANK, rankCost } from "./skillRanks";
import { stages } from "./stages";
import { enemiesById } from "./enemies";

// Consejos del Gran Sabio (simulan una ayuda con IA): recomendaciones que la interfaz normal no da.
// Rango 0: enfoque y huecos · rango 1: sinergias y mejoras · rango 2: equipo y siguiente etapa · rango 3: fusión.
export type Advice = { title: string; text: string };

export const hasSage = (player: PlayerState): boolean => ["great-sage", "raphael"].some((id) => player.skillIds.includes(id) || player.intrinsicSkillIds.includes(id));

const owned = (player: PlayerState) => [...new Set([...player.skillIds, ...player.intrinsicSkillIds])];

export const sageAdvice = (player: PlayerState, clearedStageIds: string[], sageRank: number): Advice[] => {
  const advice: Advice[] = [];
  const str = player.stats.str.toNumber();
  const mag = player.stats.mag.toNumber();
  const focus = str >= mag * 1.3 ? "physical" : mag >= str * 1.3 ? "magic" : "balanced";
  const ids = owned(player);
  const actives = ids.map((id) => skillsById[id]).filter((s) => s?.actionType === "active" && s.combatEffect?.kind !== "buffs");
  const matching = actives.filter((s) => (focus === "physical" ? s.element === "physical" : focus === "magic" ? s.element !== "physical" : true));
  const best = [...matching].sort((a, b) => b.power.toNumber() - a.power.toNumber())[0];

  advice.push({
    title: "Enfoque de combate",
    text: focus === "physical"
      ? `Tu fuerza (${Math.round(str)}) supera a tu magia (${Math.round(mag)}): el combo y las habilidades físicas rinden más y gastan menos MP.${best ? ` Tu mejor opción es ${best.name}.` : ""} Las mágicas solo compensan si las fusionas con una física.`
      : focus === "magic"
        ? `Tu magia (${Math.round(mag)}) supera a tu fuerza (${Math.round(str)}): apuesta por habilidades de fuego, oscuridad o magia y cuida el MP.${best ? ` Tu mejor opción es ${best.name}.` : ""}`
        : `Fuerza (${Math.round(str)}) y magia (${Math.round(mag)}) están equilibradas: mezcla un ataque físico con uno elemental.`,
  });

  const freeActive = MAX_ACTIVE_SKILLS - player.activeSkillLoadoutIds.length;
  const freePassive = MAX_PASSIVE_SKILLS - player.passiveSkillLoadoutIds.length;
  const spareActive = actives.filter((s) => !player.activeSkillLoadoutIds.includes(s.id)).length;
  const sparePassive = ids.map((id) => skillsById[id]).filter((s) => s?.actionType === "passive" && !player.passiveSkillLoadoutIds.includes(s.id)).length;
  if ((freeActive > 0 && spareActive > 0) || (freePassive > 0 && sparePassive > 0)) {
    advice.push({ title: "Huecos libres", text: `Tienes ${freeActive > 0 ? `${freeActive} hueco(s) de activa` : ""}${freeActive > 0 && freePassive > 0 ? " y " : ""}${freePassive > 0 ? `${freePassive} de pasiva` : ""} sin usar y habilidades disponibles. Equipa más para aprovechar al máximo.` });
  }
  if (sageRank < 1) return advice;

  const equipped = [...player.activeSkillLoadoutIds, ...player.passiveSkillLoadoutIds];
  const have = activeSynergies(equipped).map((s) => s.id);
  const near = namedSynergies.find((syn) => !have.includes(syn.id) && !syn.anyOf && syn.skillIds.every((id) => ids.includes(id)));
  if (near) advice.push({ title: "Sinergia a mano", text: `Ya posees todo para «${near.name}» (${near.skillIds.map((id) => skillsById[id].name).join(" + ")}): equípalas juntas. ${near.description}` });

  const upgradable = player.activeSkillLoadoutIds.map((id) => skillsById[id]).filter(Boolean).map((skill) => ({ skill, rank: player.skillRanks[skill.id] ?? 0 })).filter(({ rank }) => rank < MAX_RANK)
    .map(({ skill, rank }) => ({ skill, cost: rankCost(skill, rank + 1) })).filter(({ cost }) => player.souls.gte(cost.souls) && Object.entries(cost.materials).every(([name, n]) => (player.inventory[name] ?? 0) >= n));
  if (upgradable[0]) advice.push({ title: "Mejora disponible", text: `Puedes subir de rango ${upgradable[0].skill.name} ahora mismo (Habilidades → Rangos de habilidad).` });
  if (sageRank < 2) return advice;

  const gear = items.filter((i) => i.slot === "weapon" && i.requiredLevel <= player.level && (player.inventory[i.id] ?? 0) > 0)
    .map((i) => ({ i, value: (focus === "magic" ? i.statBonuses.mag : i.statBonuses.str)?.toNumber() ?? 0 })).sort((a, b) => b.value - a.value)[0];
  const current = player.equippedItemIds.weapon;
  if (gear && gear.value > 0 && gear.i.id !== current) advice.push({ title: "Arma recomendada", text: `Para tu enfoque (${focus === "magic" ? "magia" : "fuerza"}) te conviene equipar ${gear.i.name} (+${gear.value}).` });

  const next = stages.find((stage) => !clearedStageIds.includes(stage.id) && (!stage.requiresStageId || clearedStageIds.includes(stage.requiresStageId)));
  if (next) {
    const level = Math.max(...next.waves.map((wave) => enemiesById[wave.enemyId].recommendedLevel));
    advice.push({ title: "Siguiente etapa", text: level > player.level ? `«${next.name}» recomienda nivel ${level} y tú tienes ${player.level}: entrena antes o sube rangos.` : `«${next.name}» (nivel ${level}) está a tu alcance.` });
  }
  if (sageRank < 3) return advice;

  if ((player.skillIds.includes("degenerate") || player.intrinsicSkillIds.includes("degenerate") || player.skillIds.includes("fusionist")) && player.activeSkillLoadoutIds.length >= 2) {
    advice.push({ title: "Fusión sugerida", text: `Fusiona ${skillsById[player.activeSkillLoadoutIds[0]].name} con ${skillsById[player.activeSkillLoadoutIds[1]].name} en el Taller: ahorras un hueco y el MP de la híbrida es el de la más cara más el 40 % de la otra.` });
  }
  return advice;
};
