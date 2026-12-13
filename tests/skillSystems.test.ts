import { xpToReach } from "./helpers/xp";
import { beforeEach, describe, expect, it } from "vitest";
import { practiceRequiredProgress } from "../src/data/skillProgression";
import { skillsById } from "../src/data/skills";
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
    const required = practiceRequiredProgress.fighter;
    for (let index = 0; index < required - 1; index += 1) usePlayerStore.getState().grantSkillPractice("goblin-scout");
    usePlayerStore.getState().claimPracticeSkill("fighter");
    expect(usePlayerStore.getState().player.skillIds).not.toContain("fighter");
    usePlayerStore.getState().grantSkillPractice("goblin-scout");
    expect(usePlayerStore.getState().player.skillPractice.fighter).toBe(required);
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
    usePlayerStore.getState().grantCombatRewards({ souls: 1000, experience: xpToReach(8), materials: ["Gel de Slime", "Gel de Slime", "Gel de Slime", "Gel de Slime", "Gel de Slime", "Núcleo Ígneo"], skillIds: ["predator"] });
    usePlayerStore.getState().setActiveSkillLoadout(["predator"]);
    usePlayerStore.getState().evolveSkill("evolve-predator-gluttony");

    const player = usePlayerStore.getState().player;
    expect(player.skillIds).toContain("gluttony");
    expect(player.skillIds).not.toContain("predator");
    expect(player.activeSkillLoadoutIds).toContain("gluttony");
    expect(player.skillEvolutionHistory).toContain("evolve-predator-gluttony");
  });

  describe("Gluttony -> Beelzebuth", () => {
    const materials = [...Array(10).fill("Gel de Slime"), ...Array(5).fill("Colmillo de Lobo"), ...Array(6).fill("Cristal Maldito"), "Corona de Clayman", ...Array(3).fill("Núcleo de Orc Lord")];
    const prepare = (skillIds: string[]) => {
      useGameStore.getState().recordVictory("geld", { souls: 0, experience: 0, materials: [], skillIds: [], evolutionUnlockId: "base-evolution-route" });
      useGameStore.getState().recordStageClear("walpurgis-clayman");
      usePlayerStore.getState().grantCombatRewards({ souls: 40000, experience: 1_000_000, materials, skillIds });
    };

    it("beelzebuth exists as an ultimate skill", () => {
      expect(skillsById["beelzebuth"]).toMatchObject({ category: "ultimate", origin: "evolution" });
    });

    it("evolves Gluttony into Beelzebuth when level, souls and materials suffice", () => {
      prepare(["gluttony"]);
      usePlayerStore.setState((state) => ({ player: { ...state.player, level: 40 } })); // el nivel mínimo (34) lo fija la puerta tardía
      usePlayerStore.getState().evolveSkill("evolve-gluttony-beelzebuth");
      const player = usePlayerStore.getState().player;
      expect(player.skillIds).toContain("beelzebuth");
      expect(player.skillIds).not.toContain("gluttony");
      expect(player.souls.toString()).toBe("0");
    });

    it("does nothing without Gluttony", () => {
      prepare(["predator"]);
      usePlayerStore.getState().evolveSkill("evolve-gluttony-beelzebuth");
      expect(usePlayerStore.getState().player.skillIds).not.toContain("beelzebuth");
      expect(usePlayerStore.getState().player.souls.toString()).toBe("40000");
    });
  });
});
