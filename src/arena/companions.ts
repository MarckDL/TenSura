import { allyDefsById } from "../data/allies";
import { allyStats } from "../data/allyGrowth";
import type { AllyInstance } from "../store/useAllyStore";
import { createActor } from "./sim";
import type { ArenaActor, ArenaSkillSpec } from "./types";

// Habilidad de rol de cada compañero (sin MP): el Clan Goblin cura al herido, el Guardián Orco protege con DEF al grupo.
const mend: ArenaSkillSpec = { id: "ally-mend", kind: "heal", cooldownMs: 10000, mpCost: 0, power: 0.15, element: "physical", rangePx: 0, healAllies: true };
const guard: ArenaSkillSpec = { id: "ally-guard", kind: "buff", cooldownMs: 12000, mpCost: 0, power: 0, element: "physical", rangePx: 0, buffStat: "def", buffMultiplier: 1.3, buffAllies: true, durationMs: 6000 };
const roleSkills: Record<string, ArenaSkillSpec[]> = { "goblin-clan": [mend], "orc-guardian": [guard] };

// Los aliados con el rol "companion" entran al combate con los stats de su enemigo base x multiplicador.
export const buildCompanions = (allies: AllyInstance[], powerBonus = 0): ArenaActor[] =>
  allies
    .filter((member) => member.role === "companion")
    .map((member, index) => {
      const def = allyDefsById[member.defId];
      const stats = allyStats(def.id, member.level, powerBonus);
      return createActor({ id: member.id, side: "ally", defId: def.id, stats, x: 60 - index * 30, skills: roleSkills[def.id] ?? [] });
    });
