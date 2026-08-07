import { create } from "zustand";
import { enemiesById } from "../data/enemies";
import type { AutoHuntState, CombatRewards } from "../types/game";
import { mergeAutoHuntRewards, simulateAutoHunt } from "../utils/autoHunt";
import { useCombatStore } from "./useCombatStore";
import { useGameStore } from "./useGameStore";
import { usePlayerStore } from "./usePlayerStore";

const emptyRewards = (): CombatRewards => ({ souls: 0, experience: 0, materials: [], skillIds: [], itemIds: [] });

const initialHunt = (): AutoHuntState => ({
  status: "idle",
  enemyId: null,
  requestedRuns: 0,
  completedRuns: 0,
  successfulRuns: 0,
  levelsGained: 0,
  totalRewards: null,
  stopReason: null,
  log: [],
});

export type HuntStore = {
  hunt: AutoHuntState;
  startAutoHunt: (enemyId: string, runs: number) => void;
  resetAutoHunt: () => void;
};

export const useHuntStore = create<HuntStore>((set) => ({
  hunt: initialHunt(),

  startAutoHunt: (enemyId, runs) => {
    const enemy = enemiesById[enemyId];
    const player = usePlayerStore.getState().player;
    const requestedRuns = Math.min(100, Math.max(1, Math.floor(runs)));
    const failed = (reason: string) => set({ hunt: { ...initialHunt(), status: "failed", enemyId, requestedRuns, stopReason: reason, log: [reason] } });

    if (!enemy || enemy.kind !== "common") return failed("Las cacerías automáticas solo están disponibles para enemigos comunes.");
    if (!useGameStore.getState().unlockedEnemyIds.includes(enemyId) || !useGameStore.getState().autoBattleEnemyIds.includes(enemyId)) return failed("Debes derrotar manualmente a este enemigo antes de automatizarlo.");
    if (player.level < enemy.recommendedLevel) return failed(`La cacería requiere nivel ${enemy.recommendedLevel}.`);
    if (useCombatStore.getState().combat.status !== "idle") return failed("Termina el combate actual antes de iniciar una cacería automática.");

    const successfulRewards: CombatRewards[] = [];
    const log: string[] = [`Inicia una tanda de ${requestedRuns} cacerías contra ${enemy.name}.`];
    let completedRuns = 0;
    let successfulRuns = 0;
    let stopReason: string | null = null;

    for (let run = 1; run <= requestedRuns; run += 1) {
      const result = simulateAutoHunt(usePlayerStore.getState().player, enemy);
      completedRuns = run;
      if (!result.won) {
        stopReason = result.reason ?? "La cacería automática terminó en derrota.";
        log.push(`La tanda se detuvo en el combate ${run}: ${stopReason}`);
        break;
      }

      successfulRuns += 1;
      successfulRewards.push(result.rewards);
      usePlayerStore.getState().grantCombatRewards(result.rewards);
      usePlayerStore.getState().grantSkillPractice(enemy.id);
    }

    const totalRewards = successfulRewards.length > 0 ? mergeAutoHuntRewards(successfulRewards) : emptyRewards();
    const status = successfulRuns === requestedRuns ? "completed" : successfulRuns > 0 ? "stopped" : "failed";
    const levelsGained = usePlayerStore.getState().player.level - player.level;
    log.push(`Victorias: ${successfulRuns}/${requestedRuns}.`);

    set({
      hunt: {
        status,
        enemyId,
        requestedRuns,
        completedRuns,
        successfulRuns,
        levelsGained,
        totalRewards,
        stopReason,
        log,
      },
    });
  },

  resetAutoHunt: () => set({ hunt: initialHunt() }),
}));
