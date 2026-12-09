import { allyDefsById } from "../data/allies";
import { enemiesById } from "../data/enemies";
import type { AllyInstance } from "../store/useAllyStore";
import { createActor, toActorStats } from "./sim";
import type { ArenaActor } from "./types";

// Los aliados con el rol "companion" entran al combate con los stats de su enemigo base x multiplicador.
export const buildCompanions = (allies: AllyInstance[], powerBonus = 0): ArenaActor[] =>
  allies
    .filter((member) => member.role === "companion")
    .map((member, index) => {
      const def = allyDefsById[member.defId];
      const base = toActorStats(enemiesById[def.sourceEnemyId].baseStats);
      const factor = def.statMultiplier * (1 + powerBonus);
      const stats = { ...base, hp: base.hp * factor, mp: base.mp * factor, str: base.str * factor, mag: base.mag * factor, def: base.def * factor };
      return createActor({ id: member.id, side: "ally", defId: def.id, stats, x: 60 - index * 30 });
    });
