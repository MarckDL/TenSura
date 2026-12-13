import { allyDefsById, knownAllySkills } from "../data/allies";
import { allySkillBoost, allyStats, MAX_COMPANIONS } from "../data/allyGrowth";
import type { AllyInstance } from "../store/useAllyStore";
import { createActor } from "./sim";
import type { ArenaActor } from "./types";

// Los aliados con el rol "companion" (hasta MAX_COMPANIONS) entran al combate con los stats de su especie x nivel y las habilidades que ya aprendieron.
// leader: el actor del jugador; de su stat más alto depende el poder de las habilidades de los compañeros (sin él no hay bono).
export const buildCompanions = (allies: AllyInstance[], powerBonus = 0, leader?: ArenaActor): ArenaActor[] =>
  allies
    .filter((member) => member.role === "companion" && allyDefsById[member.defId])
    .slice(0, MAX_COMPANIONS)
    .map((member, index) => {
      const def = allyDefsById[member.defId];
      const stats = allyStats(def.id, member.level, powerBonus);
      return createActor({ id: member.id, side: "ally", defId: def.id, stats, x: 60 - index * 30, perks: { allyPower: leader ? allySkillBoost(def.id, member.level, Math.max(leader.stats.str, leader.stats.mag)) : 0 }, skills: knownAllySkills(def, member.level).map((skill) => skill.spec) });
    });
