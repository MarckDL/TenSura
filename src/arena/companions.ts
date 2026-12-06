import { allyDefsById } from "../data/allies";
import { enemiesById } from "../data/enemies";
import type { AllyInstance } from "../store/useAllyStore";
import { createActor, toActorStats } from "./sim";
import type { ArenaActor } from "./types";

// Los aliados con el rol "companion" entran al combate con los stats de su enemigo base x multiplicador.
export const buildCompanions = (allies: AllyInstance[]): ArenaActor[] =>
  allies
    .filter((member) => member.role === "companion")
    .map((member, index) => {
      const def = allyDefsById[member.defId];
      const base = toActorStats(enemiesById[def.sourceEnemyId].baseStats);
      const stats = { ...base, hp: base.hp * def.statMultiplier, mp: base.mp * def.statMultiplier, str: base.str * def.statMultiplier, mag: base.mag * def.statMultiplier, def: base.def * def.statMultiplier };
      return createActor({ id: member.id, side: "ally", defId: def.id, stats, x: 60 - index * 30 });
    });
