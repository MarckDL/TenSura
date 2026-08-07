import { create } from "zustand";
import { enemies } from "../data/enemies";
import type { CombatRewards } from "../types/game";

export type GameStore = {
  unlockedEnemyIds: string[];
  defeatedEnemyIds: string[];
  autoBattleEnemyIds: string[];
  evolutionUnlockIds: string[];
  recordVictory: (enemyId: string, rewards: CombatRewards) => void;
  resetProgress: () => void;
};

const initialProgress = {
  unlockedEnemyIds: ["common-slime"],
  defeatedEnemyIds: [],
  autoBattleEnemyIds: [],
  evolutionUnlockIds: [],
};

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
  resetProgress: () => set(initialProgress),
}));
