import { skillsById } from "../data/skills";
import type { PlayerState } from "../types/game";
import { buildLoadout } from "../utils/combatEngine";
import { MAGIC_AUTO_RATIO } from "./constants";
import { applyPassives, toArenaSkill } from "./skills";
import { createActor, toActorStats } from "./sim";
import { applySynergies } from "./synergy";
import type { ArenaActor, ArenaSkillSpec } from "./types";

// "auto": mágico si la magia supera a la fuerza por el ratio; "melee"/"magic" fuerzan el modo.
export const usesMagicBasic = (mode: PlayerState["basicAttackMode"], stats: { str: number; mag: number }): boolean =>
  mode === "magic" || ((mode ?? "auto") === "auto" && stats.mag > 0 && stats.mag >= stats.str * MAGIC_AUTO_RATIO);

// Las estadísticas del jugador ya incluyen equipo y puntos de atributo (usePlayerStore).
export const buildPlayerActor = (player: PlayerState): ArenaActor => {
  const loadout = buildLoadout(player.skillIds, player.intrinsicSkillIds, player);
  const skills = [...loadout.activeSkillIds, ...(loadout.spiritSkillId ? [loadout.spiritSkillId] : [])]
    .slice(0, 4)
    .map((id) => toArenaSkill(skillsById[id], player.skillRanks?.[id] ?? 0))
    .filter((spec): spec is ArenaSkillSpec => spec !== null);
  const actor = createActor({
    id: "player",
    side: "player",
    defId: player.raceId,
    stats: toActorStats(player.stats),
    x: 100,
    skills,
    perks: { level: player.level }, // los enemigos escalan con él (stage.ts)
    flags: usesMagicBasic(player.basicAttackMode, toActorStats(player.stats)) ? { magicBasic: true } : {},
  });
  const equipped = [...loadout.activeSkillIds, ...loadout.passiveSkillIds, ...(loadout.spiritSkillId ? [loadout.spiritSkillId] : [])];
  return applySynergies(applyPassives(actor, loadout.passiveSkillIds, player.skillRanks), equipped);
};
