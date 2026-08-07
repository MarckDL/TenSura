import { beforeEach, describe, expect, it } from "vitest";
import { skills } from "../src/data/skills";
import { usePlayerStore } from "../src/store/usePlayerStore";

describe("Sprint 11 habilidades y loadout", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  it("marca todas las habilidades catalogadas como funcionales", () => {
    expect(skills.length).toBeGreaterThan(50);
    expect(skills.every((skill) => skill.implemented && skill.runtimeEffectId)).toBe(true);
  });

  it("elimina el material cuando se vende la ultima unidad", () => {
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: 0, materials: ["Gel de Slime"], skillIds: [] });
    usePlayerStore.getState().sellMaterial("Gel de Slime");

    expect(usePlayerStore.getState().player.materials["Gel de Slime"]).toBeUndefined();
  });

  it("permite configurar 4 activas, 2 pasivas y 1 espiritu", () => {
    usePlayerStore.getState().grantCombatRewards({
      souls: 0,
      experience: 0,
      materials: [],
      skillIds: ["predator", "black-ray", "healer", "flame-breath", "great-sage", "pain-nullification", "thought-communication"],
    });
    const store = usePlayerStore.getState();

    store.setActiveSkillLoadout(["predator", "black-ray", "healer", "flame-breath", "cloning"]);
    store.setPassiveSkillLoadout(["great-sage", "pain-nullification", "guardian"]);
    store.setSpiritSkillLoadout("thought-communication");

    const player = usePlayerStore.getState().player;
    expect(player.activeSkillLoadoutIds).toEqual(["predator", "black-ray", "healer", "flame-breath"]);
    expect(player.passiveSkillLoadoutIds).toEqual(["great-sage", "pain-nullification"]);
    expect(player.spiritSkillLoadoutId).toBe("thought-communication");
  });

  it("restaura el loadout recomendado", () => {
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: 0, materials: [], skillIds: ["predator", "great-sage", "pain-nullification", "thought-communication"] });
    usePlayerStore.getState().setActiveSkillLoadout([]);
    usePlayerStore.getState().resetSkillLoadout();

    const player = usePlayerStore.getState().player;
    expect(player.activeSkillLoadoutIds).toContain("predator");
    expect(player.passiveSkillLoadoutIds).toContain("great-sage");
    expect(player.spiritSkillLoadoutId).toBe("thought-communication");
  });
});
