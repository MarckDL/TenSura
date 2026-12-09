import { affinityBonuses, namedSynergies } from "../data/synergies";
import { skillsById } from "../data/skills";
import type { CombatEffectDefinition } from "../types/game";
import { MAX_RESISTANCE } from "./constants";
import type { ArenaActor } from "./types";

export type ActiveSynergy = { id: string; name: string; description: string; effects: CombatEffectDefinition[] };

// Sinergias activas para un conjunto de habilidades equipadas: nombradas primero, luego afinidades por etiqueta.
export const activeSynergies = (equippedIds: string[]): ActiveSynergy[] => {
  const equipped = new Set(equippedIds);
  const found: ActiveSynergy[] = namedSynergies
    .filter((synergy) => synergy.skillIds.filter((id) => equipped.has(id)).length >= (synergy.anyOf ?? synergy.skillIds.length))
    .map(({ id, name, description, effects }) => ({ id, name, description, effects }));

  const tagCount: Record<string, number> = {};
  for (const id of equipped) for (const tag of new Set(skillsById[id]?.compatibilityTags ?? [])) tagCount[tag] = (tagCount[tag] ?? 0) + 1;
  for (const [tag, bonus] of Object.entries(affinityBonuses)) {
    const count = tagCount[tag] ?? 0;
    if (count < 2) continue;
    const level = count >= 3 ? 2 : 1;
    found.push({ id: `affinity-${tag}`, name: `Afinidad de ${bonus.name} ${level === 2 ? "II" : "I"}`, description: `${count} habilidades equipadas de ${bonus.name.toLowerCase()}.`, effects: bonus.effects(level) });
  }
  return found;
};

// Aplica los efectos de las sinergias al actor (solo los tipos pasivos usados por las sinergias).
export const applySynergies = (actor: ArenaActor, equippedIds: string[]): ArenaActor => {
  const next: ArenaActor = { ...actor, flags: { ...actor.flags }, perks: { ...actor.perks }, resistances: { ...actor.resistances }, stats: { ...actor.stats } };
  for (const synergy of activeSynergies(equippedIds)) {
    for (const effect of synergy.effects) {
      if (effect.kind === "resistance") next.resistances[effect.element] = Math.min(MAX_RESISTANCE, (next.resistances[effect.element] ?? 0) + effect.percent);
      else if (effect.kind === "regeneration") next.regenPctPerSec += effect.percentMaxHp;
      else if (effect.kind === "lifesteal") next.perks.lifesteal = (next.perks.lifesteal ?? 0) + effect.percent;
      else if (effect.kind === "damage-modifier") {
        const key = effect.condition === "low-hp" ? "lowHp" : effect.condition === "execute" ? "execute" : "damage";
        next.perks[key] = (next.perks[key] ?? 0) + effect.percent;
      } else if (effect.kind === "stat-buff" && effect.durationTurns === undefined) {
        next.stats[effect.stat] *= 1 + effect.percent;
        if (effect.stat === "hp") { next.maxHp *= 1 + effect.percent; next.hp *= 1 + effect.percent; }
        if (effect.stat === "mp") { next.maxMp *= 1 + effect.percent; next.mp *= 1 + effect.percent; }
      }
    }
  }
  return next;
};
