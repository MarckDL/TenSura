import { allyDefsById } from "../data/allies";
import { allyStats } from "../data/allyGrowth";
import type { AllyInstance } from "../store/useAllyStore";
import { createActor } from "./sim";
import type { ArenaActor } from "./types";

// Los aliados con el rol "companion" entran al combate con los stats de su enemigo base x multiplicador.
export const buildCompanions = (allies: AllyInstance[], powerBonus = 0): ArenaActor[] =>
  allies
    .filter((member) => member.role === "companion")
    .map((member, index) => {
      const def = allyDefsById[member.defId];
      const stats = allyStats(def.id, member.level, powerBonus);
      return createActor({ id: member.id, side: "ally", defId: def.id, stats, x: 60 - index * 30 });
    });
