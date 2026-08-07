import { beforeEach, describe, expect, it } from "vitest";
import { enemiesById } from "../src/data/enemies";
import { useCombatStore } from "../src/store/useCombatStore";
import { useGameStore } from "../src/store/useGameStore";
import { useHuntStore } from "../src/store/useHuntStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { simulateAutoHunt } from "../src/utils/autoHunt";

const emptyRewards = { souls: 0, experience: 0, materials: [], skillIds: [] };

describe("Sprint 8 auto hunt", () => {
  beforeEach(() => {
    useHuntStore.getState().resetAutoHunt();
    useCombatStore.getState().resetCombat();
    useGameStore.getState().resetProgress();
    usePlayerStore.getState().resetPlayer();
  });

  it("simulates a common hunt and rejects bosses", () => {
    const player = usePlayerStore.getState().player;
    const commonResult = simulateAutoHunt(player, enemiesById["common-slime"]);
    const bossResult = simulateAutoHunt(player, enemiesById["leader-wolf"]);

    expect(commonResult.won).toBe(true);
    expect(commonResult.rewards.experience).toBe(50);
    expect(bossResult.won).toBe(false);
    expect(bossResult.rewards.experience).toBe(0);
  });

  it("requires a first manual victory before automation", () => {
    useHuntStore.getState().startAutoHunt("common-slime", 1);

    const hunt = useHuntStore.getState().hunt;
    expect(hunt.status).toBe("failed");
    expect(hunt.successfulRuns).toBe(0);
    expect(hunt.stopReason).toContain("manualmente");
  });

  it("accumulates rewards and processes multiple levels in a batch", () => {
    useGameStore.getState().recordVictory("common-slime", emptyRewards);
    useHuntStore.getState().startAutoHunt("common-slime", 10);

    const hunt = useHuntStore.getState().hunt;
    const player = usePlayerStore.getState().player;

    expect(hunt.status).toBe("completed");
    expect(hunt.requestedRuns).toBe(10);
    expect(hunt.completedRuns).toBe(10);
    expect(hunt.successfulRuns).toBe(10);
    expect(hunt.totalRewards?.experience).toBe(500);
    expect(hunt.totalRewards?.souls).toBe(50);
    expect(hunt.totalRewards?.materials).toHaveLength(10);
    expect(hunt.totalRewards?.itemIds).toHaveLength(10);
    expect(hunt.levelsGained).toBeGreaterThan(0);
    expect(player.level).toBeGreaterThan(1);
    expect(player.souls.eq(50)).toBe(true);
    expect(player.inventory["slime-gel-charm"]).toBe(10);
  });

  it("caps every batch at 100 runs", () => {
    useGameStore.getState().recordVictory("common-slime", emptyRewards);
    useHuntStore.getState().startAutoHunt("common-slime", 150);

    const hunt = useHuntStore.getState().hunt;
    expect(hunt.requestedRuns).toBe(100);
    expect(hunt.completedRuns).toBe(100);
    expect(hunt.successfulRuns).toBe(100);
    expect(hunt.totalRewards?.experience).toBe(5000);
  });

  it("stops on defeat without granting the failed run", () => {
    useGameStore.getState().recordVictory("common-slime", emptyRewards);
    usePlayerStore.getState().updateStats({ hp: 1, str: 1, def: 0, spd: 1 });
    useHuntStore.getState().startAutoHunt("common-slime", 10);

    const hunt = useHuntStore.getState().hunt;
    const player = usePlayerStore.getState().player;

    expect(hunt.status).toBe("failed");
    expect(hunt.completedRuns).toBe(1);
    expect(hunt.successfulRuns).toBe(0);
    expect(hunt.totalRewards?.experience).toBe(0);
    expect(player.souls.eq(0)).toBe(true);
    expect(hunt.stopReason).toBeTruthy();
  });

  it("blocks bosses even when they are unlocked for individual combat", () => {
    useGameStore.getState().recordVictory("leader-wolf", emptyRewards);
    useHuntStore.getState().startAutoHunt("leader-wolf", 1);

    const hunt = useHuntStore.getState().hunt;
    expect(hunt.status).toBe("failed");
    expect(hunt.stopReason).toContain("enemigos comunes");
  });
});
