import { create } from "zustand";
import { enemies } from "../data/enemies";
import type { CombatRewards } from "../types/game";

export type GameStore = {
  unlockedEnemyIds: string[];
  defeatedEnemyIds: string[];
  autoBattleEnemyIds: string[];
  evolutionUnlockIds: string[];
  clearedStageIds: string[];
  killCounts: Record<string, number>;
  recordKills: (enemyIds: string[]) => void;
  recordStageClear: (stageId: string) => void;
  recordVictory: (enemyId: string, rewards: CombatRewards) => void;
  resetProgress: () => void;
};

const initialProgress = {
  unlockedEnemyIds: ["common-slime"],
  defeatedEnemyIds: [],
  autoBattleEnemyIds: [],
  evolutionUnlockIds: [],
  clearedStageIds: [],
  killCounts: {} as Record<string, number>,
};

// Un enemigo cuenta como derrotado si lo mató el combate por turnos (defeatedEnemyIds) o la arena actual (killCounts).
export const hasDefeated = (game: Pick<GameStore, "defeatedEnemyIds" | "killCounts">, enemyId: string): boolean =>
  game.defeatedEnemyIds.includes(enemyId) || (game.killCounts[enemyId] ?? 0) > 0;

export const useGameStore = create<GameStore>((set) => ({
  ...initialProgress,
  recordVictory: (enemyId, rewards) =>
    set((state) => {
      const enemy = enemies.find((candidate) => candidate.id === enemyId);
      const nextEnemy = enemy?.nextEnemyId ? enemies.find((candidate) => candidate.id === enemy.nextEnemyId) : undefined;

      return {
        defeatedEnemyIds: [...new Set([...state.defeatedEnemyIds, enemyId])],
        autoBattleEnemyIds: [...new Set([...state.autoBattleEnemyIds, enemyId])],
        unlockedEnemyIds: nextEnemy
          ? [...new Set([...state.unlockedEnemyIds, nextEnemy.id])]
          : state.unlockedEnemyIds,
        evolutionUnlockIds: rewards.evolutionUnlockId
          ? [...new Set([...state.evolutionUnlockIds, rewards.evolutionUnlockId])]
          : state.evolutionUnlockIds,
      };
    }),
  recordKills: (enemyIds) =>
    set((state) => {
      const killCounts = { ...state.killCounts };
      for (const id of enemyIds) killCounts[id] = (killCounts[id] ?? 0) + 1;
      return { killCounts };
    }),
  recordStageClear: (stageId) =>
    set((state) => ({ clearedStageIds: [...new Set([...state.clearedStageIds, stageId])] })),
  resetProgress: () => set(initialProgress),
}));
