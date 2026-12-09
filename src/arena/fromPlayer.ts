import { skillsById } from "../data/skills";
import type { PlayerState } from "../types/game";
import { buildLoadout } from "../utils/combatEngine";
import { applyPassives, toArenaSkill } from "./skills";
import { createActor, toActorStats } from "./sim";
import type { ArenaActor, ArenaSkillSpec } from "./types";

// Las estadísticas del jugador ya incluyen equipo y puntos de atributo (usePlayerStore).
export const buildPlayerActor = (player: PlayerState): ArenaActor => {
  const loadout = buildLoadout(player.skillIds, player.intrinsicSkillIds, player);
  const skills = [...loadout.activeSkillIds, ...(loadout.spiritSkillId ? [loadout.spiritSkillId] : [])]
    .slice(0, 4)
    .map((id) => toArenaSkill(skillsById[id]))
    .filter((spec): spec is ArenaSkillSpec => spec !== null);
  const actor = createActor({
    id: "player",
    side: "player",
    defId: player.raceId,
    stats: toActorStats(player.stats),
    x: 100,
    skills,
  });
  return applyPassives(actor, loadout.passiveSkillIds);
};
