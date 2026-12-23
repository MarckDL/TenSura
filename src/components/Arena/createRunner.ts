import { buildCompanions } from "../../arena/companions";
import { buildPlayerActor } from "../../arena/fromPlayer";
import { canDevour, clearDevourLog, devourAll, devourCorpse, resolveStage } from "../../arena/outcome";
import { setRecruitCandidates } from "../../arena/recruits";
import { ArenaRunner } from "../../arena/runner";
import { createStageRun } from "../../arena/stage";
import { herbDropsForStage } from "../../data/potions";
import { stages } from "../../data/stages";
import { consumePotion, pickPotion, potionCount } from "../../store/potionActions";
import { useAllyStore } from "../../store/useAllyStore";
import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { CombatRewards } from "../../types/game";

export type FinishHandler = (result: "won" | "lost", rewards: CombatRewards | null) => void;

// Prepara la pelea (jugador, aliados, pociones, Depredador y recompensas) igual para el combate 2D y el 3D.
export const createRunner = (stageId: string, onFinish: FinishHandler, three = false) => {
  const stage = stages.find((candidate) => candidate.id === stageId);
  clearDevourLog(); // registro de absorciones de una etapa anterior (p. ej. si huiste) no debe aparecer en esta
  if (!stage) return null;

  const player = buildPlayerActor(usePlayerStore.getState().player);
  const allies = useAllyStore.getState().allies;
  const allyNames = Object.fromEntries(allies.map((member) => [member.id, member.name]));
  const runner = new ArenaRunner(
    createStageRun(stage, player, buildCompanions(allies, useCityStore.getState().isUnlocked("ally-power") ? 0.1 : 0, player), undefined, three),
    (result, state) => {
      const { rewards } = resolveStage(state, stage);
      setRecruitCandidates(rewards ? state : null);
      const herbs = rewards ? herbDropsForStage(stage.id) : [];
      if (rewards && herbs.length > 0) {
        usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: 0, materials: herbs, skillIds: [] });
        rewards.materials = [...rewards.materials, ...herbs];
      }
      onFinish(result, rewards);
    },
    (state) => devourCorpse(state, "player", canDevour()),
    (state) => devourAll(state, "player", canDevour()),
    { pick: pickPotion, consume: consumePotion, count: potionCount },
  );
  return { runner, stage, allyNames };
};
