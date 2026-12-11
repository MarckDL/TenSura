import { xpToReach } from "./helpers/xp";
import { beforeEach, describe, expect, it } from "vitest";
import { useCombatStore } from "../src/store/useCombatStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";

describe("combat store and story progression", () => {
  beforeEach(() => {
    useCombatStore.getState().resetCombat();
    useGameStore.getState().resetProgress();
    usePlayerStore.getState().resetPlayer();
  });

  const unlockLeaderAtLevel = (level: number) => {
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: 0, materials: [], skillIds: [] });
    if (level > 1) {
      const experienceByLevel: Record<number, number> = { 8: xpToReach(8), 12: xpToReach(12) };
      usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: experienceByLevel[level] ?? 0, materials: [], skillIds: [] });
    }
    useGameStore.getState().recordVictory("orc-soldier", { souls: 0, experience: 0, materials: [], skillIds: [] });
  };

  it("gives the player the initiative on a tie", () => {
    unlockLeaderAtLevel(8);
    usePlayerStore.getState().updateStats({ spd: 60 });
    useCombatStore.getState().startBattle("leader-wolf");
    expect(useCombatStore.getState().combat.status).toBe("player-turn");
  });

  it("resolves a victory, rewards the player and unlocks Ifrit", () => {
    unlockLeaderAtLevel(8);
    usePlayerStore.getState().updateStats({ str: 1000, spd: 100 });
    useCombatStore.getState().startBattle("leader-wolf");
    useCombatStore.getState().performAction("attack");

    expect(useCombatStore.getState().combat.status).toBe("victory");
    expect(usePlayerStore.getState().player.souls.toNumber()).toBe(100);
    expect(usePlayerStore.getState().player.skillIds).toContain("black-ray");
    expect(useGameStore.getState().unlockedEnemyIds).toContain("ifrit");
    expect(useGameStore.getState().autoBattleEnemyIds).toContain("leader-wolf");
  });

  it("summons Ifrit clones and applies their defense bonus state", () => {
    unlockLeaderAtLevel(12);
    useGameStore.getState().recordVictory("leader-wolf", { souls: 100, experience: xpToReach(2), materials: [], skillIds: [] });
    usePlayerStore.getState().updateStats({ spd: 100, str: 30 });
    useCombatStore.getState().startBattle("ifrit");
    useCombatStore.getState().performAction("attack");
    useCombatStore.getState().processEnemyTurn();

    expect(useCombatStore.getState().combat.summons).toHaveLength(2);
    expect(useCombatStore.getState().combat.enemyHp.toNumber()).toBeLessThan(3500);
  });

  it("keeps story bosses from being fled on their first attempt", () => {
    unlockLeaderAtLevel(8);
    useCombatStore.getState().startBattle("leader-wolf");
    useCombatStore.getState().performAction("flee");
    expect(useCombatStore.getState().combat.status).toBe("enemy-turn");
    expect(useCombatStore.getState().combat.canFlee).toBe(false);
  });

  it("starts with the first common hunt and unlocks the next hunt plus auto-battle", () => {
    usePlayerStore.getState().updateStats({ str: 100, spd: 100 });
    useCombatStore.getState().startBattle("common-slime");
    expect(useCombatStore.getState().combat.status).toBe("player-turn");
    expect(useCombatStore.getState().combat.autoMode).toBe(false);

    useCombatStore.getState().performAction("attack");
    useCombatStore.getState().processEnemyTurn();
    useCombatStore.getState().performAction("attack");

    expect(useCombatStore.getState().combat.status).toBe("victory");
    expect(usePlayerStore.getState().player.souls.toNumber()).toBe(5);
    expect(usePlayerStore.getState().player.materials["Gel de Slime"].toNumber()).toBe(1);
    expect(usePlayerStore.getState().player.inventory["slime-gel-charm"]).toBe(1);
    expect(useGameStore.getState().unlockedEnemyIds).toContain("goblin-scout");
    expect(useGameStore.getState().autoBattleEnemyIds).toContain("common-slime");
  });

  it("uses equipped statistics as the combat maximum", () => {
    usePlayerStore.getState().addItem("slime-gel-charm");
    usePlayerStore.getState().equipItem("slime-gel-charm");
    useCombatStore.getState().startBattle("common-slime");

    const player = usePlayerStore.getState().player;
    expect(useCombatStore.getState().combat.playerHp.eq(player.stats.hp)).toBe(true);
    expect(player.stats.hp.gt(100)).toBe(true);
  });

  it("blocks a boss until its recommended level is reached", () => {
    useGameStore.getState().recordVictory("orc-soldier", { souls: 0, experience: 0, materials: [], skillIds: [] });
    useCombatStore.getState().startBattle("leader-wolf");
    expect(useCombatStore.getState().combat.status).toBe("idle");
  });
});
