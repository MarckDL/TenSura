import { beforeEach, describe, expect, it } from "vitest";
import { useCombatStore } from "../src/store/useCombatStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";

describe("Sprint 12 ecosistema de habilidades", () => {
  beforeEach(() => {
    useCombatStore.getState().resetCombat();
    useGameStore.getState().resetProgress();
    usePlayerStore.getState().resetPlayer();
  });

  it("acumula practica determinista y permite reclamar una habilidad", () => {
    for (let index = 0; index < 5; index += 1) usePlayerStore.getState().grantSkillPractice("goblin-scout");
    expect(usePlayerStore.getState().player.skillPractice.fighter).toBe(5);
    usePlayerStore.getState().claimPracticeSkill("fighter");
    expect(usePlayerStore.getState().player.skillIds).toContain("fighter");
  });

  it("fusiona habilidades usando fragmentos y conserva las originales", () => {
    usePlayerStore.getState().grantCombatRewards({ souls: 250, experience: 0, materials: [], skillIds: ["fusionist", "fighter", "martial-master"], skillFragments: { fighter: 2, "martial-master": 2 } });
    usePlayerStore.getState().fuseSkill("fusion-battle-master");
    const player = usePlayerStore.getState().player;
    expect(player.skillIds).toEqual(expect.arrayContaining(["fighter", "martial-master", "battle-master"]));
    expect(player.skillFragments.fighter).toBeUndefined();
  });

  it("Depredador captura la habilidad elegible del objetivo derrotado", () => {
    useGameStore.getState().recordVictory("common-slime", { souls: 0, experience: 0, materials: [], skillIds: [] });
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: 0, materials: [], skillIds: ["predator"] });
    usePlayerStore.getState().setActiveSkillLoadout(["predator"]);
    usePlayerStore.getState().updateStats({ mag: 1000, spd: 100 });
    useCombatStore.getState().startBattle("goblin-scout");
    useCombatStore.getState().performAction("skill", "predator");

    expect(useCombatStore.getState().combat.status).toBe("victory");
    expect(usePlayerStore.getState().player.capturedSkillIds).toContain("fighter");
  });

  it("evoluciona Predator a Gluttony y conserva el loadout", () => {
    useGameStore.getState().recordVictory("geld", { souls: 0, experience: 0, materials: [], skillIds: [], evolutionUnlockId: "base-evolution-route" });
    usePlayerStore.getState().grantCombatRewards({ souls: 1000, experience: 14000, materials: ["Gel de Slime", "Gel de Slime", "Gel de Slime", "Gel de Slime", "Gel de Slime", "Núcleo Ígneo"], skillIds: ["predator"] });
    usePlayerStore.getState().setActiveSkillLoadout(["predator"]);
    usePlayerStore.getState().evolveSkill("evolve-predator-gluttony");

    const player = usePlayerStore.getState().player;
    expect(player.skillIds).toContain("gluttony");
    expect(player.skillIds).not.toContain("predator");
    expect(player.activeSkillLoadoutIds).toContain("gluttony");
    expect(player.skillEvolutionHistory).toContain("evolve-predator-gluttony");
  });
});
