import type { EnemyDefinition, OfflineProgressSummary, PlayerState, CombatRewards } from "../types/game";
import { mergeAutoHuntRewards, simulateAutoHunt } from "./autoHunt";

export const OFFLINE_RUN_INTERVAL_SECONDS = 60;
export const MAX_OFFLINE_SECONDS = 8 * 60 * 60;
export const MAX_OFFLINE_RUNS = MAX_OFFLINE_SECONDS / OFFLINE_RUN_INTERVAL_SECONDS;

const emptyRewards = (): CombatRewards => ({ souls: 0, experience: 0, materials: [], skillIds: [], itemIds: [] });

export type OfflineProcessor = {
  getPlayer: () => PlayerState;
  grantRewards: (rewards: CombatRewards) => void;
  grantPractice?: (enemyId: string) => void;
};

export type OfflineProcessResult = {
  summary: OfflineProgressSummary;
  consumedSeconds: number;
  capped: boolean;
};

export const processOfflineHunt = (
  enemy: EnemyDefinition,
  elapsedSeconds: number,
  processor: OfflineProcessor,
): OfflineProcessResult => {
  const safeElapsed = Math.max(0, Math.floor(elapsedSeconds));
  const cappedSeconds = Math.min(safeElapsed, MAX_OFFLINE_SECONDS);
  const requestedRuns = Math.min(MAX_OFFLINE_RUNS, Math.floor(cappedSeconds / OFFLINE_RUN_INTERVAL_SECONDS));
  const rewards: CombatRewards[] = [];
  let successfulRuns = 0;
  let stoppedReason: string | null = null;
  const initialLevel = processor.getPlayer().level;

  for (let run = 0; run < requestedRuns; run += 1) {
    const result = simulateAutoHunt(processor.getPlayer(), enemy);
    if (!result.won) {
      stoppedReason = result.reason ?? "La cacería offline terminó en derrota.";
      break;
    }

    successfulRuns += 1;
    rewards.push(result.rewards);
    processor.grantRewards(result.rewards);
    processor.grantPractice?.(enemy.id);
  }

  return {
    summary: {
      elapsedSeconds: cappedSeconds,
      processedRuns: successfulRuns + (stoppedReason ? 1 : 0),
      successfulRuns,
      levelsGained: processor.getPlayer().level - initialLevel,
      rewards: rewards.length > 0 ? mergeAutoHuntRewards(rewards) : emptyRewards(),
      stoppedReason,
    },
    consumedSeconds: successfulRuns * OFFLINE_RUN_INTERVAL_SECONDS,
    capped: safeElapsed > MAX_OFFLINE_SECONDS,
  };
};
