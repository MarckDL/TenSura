import { xpToReach } from "./helpers/xp";
import { beforeEach, describe, expect, it } from "vitest";
import { evolvedRaces } from "../src/data/evolvedRaces";
import { evolutions, evolutionsById } from "../src/data/evolutions";
import { allRaces, allRacesById } from "../src/data/allRaces";
import { races } from "../src/data/races";
import { materialSellValues } from "../src/data/materialEconomy";
import { decimal } from "../src/utils/decimal";
import { skillsById } from "../src/data/skills";
import { stages } from "../src/data/stages";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";

const emptyRewards = { souls: 0, experience: 0, materials: [], skillIds: [] };

describe("evolucion de razas", () => {
  beforeEach(() => {
    useGameStore.getState().resetProgress();
    usePlayerStore.getState().resetPlayer();
  });

  const unlockRoute = () => useGameStore.getState().recordVictory("geld", { ...emptyRewards, evolutionUnlockId: "base-evolution-route" });

  it("el grafo de evolucion es coherente: ids validos, sin ciclos, alcanzable y con forma final", () => {
    const stageIds = new Set(stages.map((stage) => stage.id));
    for (const e of evolutions) {
      expect(allRacesById[e.fromRaceId], e.id).toBeDefined();
      expect(allRacesById[e.toRaceId], e.id).toBeDefined();
      expect(allRacesById[e.fromRaceId].evolutionIds).toContain(e.toRaceId);
      for (const stageId of e.requiredStageIds ?? []) expect(stageIds.has(stageId), `${e.id}:${stageId}`).toBe(true);
      for (const material of Object.keys(e.materialCosts)) expect(materialSellValues[material], material).toBeDefined();
      // una evolucion no pierde habilidades intrinsecas
      for (const skillId of allRacesById[e.fromRaceId].intrinsicSkillIds) expect(allRacesById[e.toRaceId].intrinsicSkillIds, e.id).toContain(skillId);
      expect(allRacesById[e.toRaceId].intrinsicSkillIds.every((id) => skillsById[id]), e.id).toBe(true);
    }
    const reached = new Set<string>();
    const visit = (id: string, path: string[]) => {
      expect(path, `ciclo en ${id}`).not.toContain(id);
      reached.add(id);
      const next = allRacesById[id].evolutionIds;
      if (next.length === 0) return;
      next.forEach((n) => visit(n, [...path, id]));
    };
    for (const race of races) {
      visit(race.id, []);
      expect(race.evolutionIds.length, `${race.id} sin evolucion`).toBeGreaterThan(0);
    }
    expect(allRaces.every((race) => reached.has(race.id))).toBe(true);
  });

  it("las formas posteriores exigen jefes derrotados", () => {
    unlockRoute();
    usePlayerStore.setState((state) => ({
      player: { ...state.player, raceId: "high-orc", level: 30, souls: decimal(99999), materials: { "Núcleo de Orc Lord": decimal(3), "Piel de Orc": decimal(18) } },
    }));
    usePlayerStore.getState().evolve("high-orc-to-orc-lord");
    expect(usePlayerStore.getState().player.raceId).toBe("high-orc");
    useGameStore.getState().recordStageClear("jura-orc-lord");
    usePlayerStore.getState().evolve("high-orc-to-orc-lord");
    expect(usePlayerStore.getState().player.raceId).toBe("orc-lord");
  });

  it("registra las evoluciones validas y conserva las dieciocho razas base", () => {
    expect(races).toHaveLength(18);
    expect(evolvedRaces).toHaveLength(evolutions.length);
    for (const evolution of evolutions) {
      expect(evolutionsById[evolution.id]).toBe(evolution);
      expect(evolution.requiredLevel).toBeGreaterThan(0);
      expect(evolution.soulCost.gt(0)).toBe(true);
      expect(Object.keys(evolution.materialCosts).length).toBeGreaterThan(0);
    }
    for (const race of evolvedRaces) {
      expect(Object.values(race.baseStats).every((value) => value.gt(0))).toBe(true);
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
    useGameStore.getState().recordStageClear("jura-wolf-lair");
    usePlayerStore.getState().grantCombatRewards({ souls: 1200, experience: xpToReach(12) + 25, materials: [], skillIds: [] });
    for (let index = 0; index < 12; index += 1) {
      usePlayerStore.getState().grantCombatRewards({ ...emptyRewards, materials: ["Gel de Slime"] });
    }
    for (let index = 0; index < 3; index += 1) usePlayerStore.getState().grantCombatRewards({ ...emptyRewards, materials: ["Núcleo Ígneo"] });
    usePlayerStore.getState().allocateAttribute("hp", 2);
    usePlayerStore.getState().addItem("slime-gel-charm");
    usePlayerStore.getState().equipItem("slime-gel-charm");

    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().evolve("slime-to-demon-slime");
    const after = usePlayerStore.getState().player;

    expect(after.raceId).toBe("demon-slime");
    expect(after.level).toBe(12);
    expect(after.experience.toNumber()).toBe(25);
    expect(after.attributeBonuses.hp).toBe(2);
    expect(after.attributePoints).toBe(20);
    expect(after.skillIds).toEqual(["predator", "great-sage"]);
    expect(after.inventory["slime-gel-charm"]).toBe(1);
    expect(after.equippedItemIds.accessory).toBe("slime-gel-charm");
    expect(after.souls.eq(0)).toBe(true);
    expect(after.materials["Gel de Slime"]).toBeUndefined();
    expect(after.materials["Núcleo Ígneo"]).toBeUndefined();
    expect(after.intrinsicSkillIds).toEqual(["absorb-dissolve", "elemental-body", "magic-resistance"]);
    expect(after.evolutionHistory).toEqual(["slime-to-demon-slime"]);
    expect(after.stats.mag.gt(before.stats.mag)).toBe(true);
    expect(after.ep.gt(0)).toBe(true);
  });

  it("no permite aplicar dos veces la misma evolucion", () => {
    unlockRoute();
    useGameStore.getState().recordStageClear("jura-wolf-lair");
    usePlayerStore.getState().grantCombatRewards({ souls: 1200, experience: xpToReach(12), materials: [], skillIds: [] });
    for (let index = 0; index < 12; index += 1) {
      usePlayerStore.getState().grantCombatRewards({ ...emptyRewards, materials: ["Gel de Slime"] });
    }
    for (let index = 0; index < 3; index += 1) usePlayerStore.getState().grantCombatRewards({ ...emptyRewards, materials: ["Núcleo Ígneo"] });
    usePlayerStore.getState().evolve("slime-to-demon-slime");
    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().evolve("slime-to-demon-slime");
    const after = usePlayerStore.getState().player;

    expect(after.raceId).toBe(before.raceId);
    expect(after.souls.eq(before.souls)).toBe(true);
    expect(after.evolutionHistory).toEqual(["slime-to-demon-slime"]);
  });

  it("las cadenas de Araña Negra y Naga llegan a su forma final heredando intrínsecas", () => {
    const chain = (id: string): string[] => (allRacesById[id].evolutionIds[0] ? [id, ...chain(allRacesById[id].evolutionIds[0])] : [id]);
    expect(chain("black-spider")).toEqual(["black-spider", "arachne", "tempest-arachne"]);
    expect(chain("naga")).toEqual(["naga", "high-naga"]);
    expect(allRacesById["tempest-arachne"].intrinsicSkillIds).toEqual(expect.arrayContaining(allRacesById["black-spider"].intrinsicSkillIds));
  });
});
