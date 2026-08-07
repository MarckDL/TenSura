import { beforeEach, describe, expect, it } from "vitest";
import { evolvedRaces } from "../src/data/evolvedRaces";
import { evolutions, evolutionsById } from "../src/data/evolutions";
import { races } from "../src/data/races";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";

const emptyRewards = { souls: 0, experience: 0, materials: [], skillIds: [] };

describe("evolucion de razas", () => {
  beforeEach(() => {
    useGameStore.getState().resetProgress();
    usePlayerStore.getState().resetPlayer();
  });

  const unlockRoute = () => useGameStore.getState().recordVictory("geld", { ...emptyRewards, evolutionUnlockId: "base-evolution-route" });

  it("registra cinco evoluciones validas y conserva las dieciseis razas base", () => {
    expect(evolutions).toHaveLength(5);
    expect(races).toHaveLength(16);
    expect(evolvedRaces).toHaveLength(5);
    for (const evolution of evolutions) {
      expect(evolutionsById[evolution.id]).toBe(evolution);
      expect(evolution.requiredLevel).toBeGreaterThan(0);
      expect(evolution.soulCost.gt(0)).toBe(true);
      expect(Object.keys(evolution.materialCosts).length).toBeGreaterThan(0);
    }
    for (const race of evolvedRaces) {
      expect(Object.values(race.baseStats).every((value) => value.gt(0))).toBe(true);
      expect(race.evolutionIds).toHaveLength(0);
    }
  });

  it("bloquea la evolucion si la ruta no esta desbloqueada", () => {
    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().evolve("slime-to-demon-slime");
    const after = usePlayerStore.getState().player;

    expect(after.raceId).toBe(before.raceId);
    expect(after.souls.eq(before.souls)).toBe(true);
    expect(after.evolutionHistory).toEqual([]);
  });

  it("bloquea raza incorrecta, nivel insuficiente y costes incompletos", () => {
    unlockRoute();
    usePlayerStore.getState().grantCombatRewards({ souls: 500, experience: 0, materials: [], skillIds: [] });

    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().evolve("goblin-to-hobgoblin");
    expect(usePlayerStore.getState().player.raceId).toBe(before.raceId);

    usePlayerStore.getState().evolve("slime-to-demon-slime");
    const after = usePlayerStore.getState().player;
    expect(after.raceId).toBe("slime");
    expect(after.souls.eq(500)).toBe(true);
    expect(after.materials["Gel de Slime"]).toBeUndefined();
  });

  it("consume costes, cambia raza y conserva build, equipo y habilidades", () => {
    unlockRoute();
    usePlayerStore.getState().applyQuizResult({ raceId: "slime", skillIds: ["predator", "great-sage"] });
    usePlayerStore.getState().grantCombatRewards({ souls: 500, experience: 14025, materials: [], skillIds: [] });
    for (let index = 0; index < 5; index += 1) {
      usePlayerStore.getState().grantCombatRewards({ ...emptyRewards, materials: ["Gel de Slime"] });
    }
    usePlayerStore.getState().grantCombatRewards({ ...emptyRewards, materials: ["Núcleo Ígneo"] });
    usePlayerStore.getState().allocateAttribute("hp", 2);
    usePlayerStore.getState().addItem("slime-gel-charm");
    usePlayerStore.getState().equipItem("slime-gel-charm");

    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().evolve("slime-to-demon-slime");
    const after = usePlayerStore.getState().player;

    expect(after.raceId).toBe("demon-slime");
    expect(after.level).toBe(8);
    expect(after.experience.toNumber()).toBe(25);
    expect(after.attributeBonuses.hp).toBe(2);
    expect(after.attributePoints).toBe(12);
    expect(after.skillIds).toEqual(["predator", "great-sage"]);
    expect(after.inventory["slime-gel-charm"]).toBe(1);
    expect(after.equippedItemIds.accessory).toBe("slime-gel-charm");
    expect(after.souls.eq(0)).toBe(true);
    expect(after.materials["Gel de Slime"]?.eq(0)).toBe(true);
    expect(after.materials["Núcleo Ígneo"]?.eq(0)).toBe(true);
    expect(after.intrinsicSkillIds).toEqual(["absorb-dissolve", "elemental-body", "magic-resistance"]);
    expect(after.evolutionHistory).toEqual(["slime-to-demon-slime"]);
    expect(after.stats.mag.gt(before.stats.mag)).toBe(true);
    expect(after.ep.gt(0)).toBe(true);
  });

  it("no permite aplicar dos veces la misma evolucion", () => {
    unlockRoute();
    usePlayerStore.getState().grantCombatRewards({ souls: 500, experience: 14000, materials: [], skillIds: [] });
    for (let index = 0; index < 5; index += 1) {
      usePlayerStore.getState().grantCombatRewards({ ...emptyRewards, materials: ["Gel de Slime"] });
    }
    usePlayerStore.getState().grantCombatRewards({ ...emptyRewards, materials: ["Núcleo Ígneo"] });
    usePlayerStore.getState().evolve("slime-to-demon-slime");
    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().evolve("slime-to-demon-slime");
    const after = usePlayerStore.getState().player;

    expect(after.raceId).toBe(before.raceId);
    expect(after.souls.eq(before.souls)).toBe(true);
    expect(after.evolutionHistory).toEqual(["slime-to-demon-slime"]);
  });
});
