import { beforeEach, describe, expect, it } from "vitest";
import { FRESH_HERB, HERB, herbDropsForStage } from "../src/data/potions";
import { GROW_MS, cursorAt, harvestYield, isPerfect, plotCount, useGardenStore } from "../src/store/useGardenStore";
import { useCityStore } from "../src/store/useCityStore";
import { usePersistenceStore } from "../src/store/usePersistenceStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";
import { parseSnapshot, SAVE_STORAGE_KEY } from "../src/utils/persistence";

const herbs = () => usePlayerStore.getState().player.materials[HERB]?.toNumber() ?? 0;

describe("huerto de Hipokute", () => {
  beforeEach(() => {
    localStorage.clear();
    usePersistenceStore.getState().wipeAll();
    useCityStore.setState({ buildingLevels: { garden: 1 } });
    usePlayerStore.setState((s) => ({ player: { ...s.player, materials: { [HERB]: decimal(2) } } }));
  });

  it("parcelas según el nivel", () => {
    expect([0, 1, 2, 3].map(plotCount)).toEqual([0, 2, 3, 4]);
  });

  it("planta gastando una hierba, no sobre una parcela ocupada ni fuera de rango", () => {
    const garden = useGardenStore.getState();
    expect(garden.plant(0, 1000)).toBe(true);
    expect(herbs()).toBe(1);
    expect(garden.plant(0, 1000)).toBe(false);
    expect(garden.plant(2, 1000)).toBe(false); // nivel 1 = 2 parcelas
    expect(garden.plant(-1, 1000)).toBe(false);
  });

  it("no cosecha antes de tiempo; luego da 2 (o 3 + fresca si es perfecta)", () => {
    useGardenStore.getState().plant(0, 1000);
    expect(useGardenStore.getState().harvest(0, 1000 + GROW_MS - 1, false)).toBeNull();
    expect(useGardenStore.getState().harvest(0, 1000 + GROW_MS, false)).toEqual({ [HERB]: 2 });
    expect(herbs()).toBe(3);
    expect(useGardenStore.getState().plots[0]).toBeNull();
    useGardenStore.getState().plant(1, 5);
    expect(useGardenStore.getState().harvest(1, 5 + GROW_MS, true)).toEqual({ [HERB]: 3, [FRESH_HERB]: 1 });
    expect(usePlayerStore.getState().player.materials[FRESH_HERB].toNumber()).toBe(1);
  });

  it("minijuego: la zona buena es el centro de la barra", () => {
    expect(isPerfect(0.5)).toBe(true);
    expect(isPerfect(0.1)).toBe(false);
    expect(cursorAt(0)).toBe(0);
    expect(cursorAt(800)).toBe(1);
    expect(isPerfect(cursorAt(400))).toBe(true);
    expect(harvestYield(false)).toEqual({ [HERB]: 2 });
  });

  it("persiste en el guardado y sanea datos corruptos", () => {
    useGardenStore.getState().plant(1, 12345);
    usePersistenceStore.getState().saveNow();
    const saved = JSON.parse(localStorage.getItem(SAVE_STORAGE_KEY)!);
    expect(saved.garden.plots).toEqual([null, 12345, null, null]);
    expect(parseSnapshot(JSON.stringify({ ...saved, garden: { plots: [1.5, "x", -4, 7, 9, 9] } }))?.garden?.plots).toEqual([null, null, null, 7]);
    expect(parseSnapshot(JSON.stringify({ ...saved, garden: "oops" }))?.garden?.plots).toEqual([null, null, null, null]);
    useGardenStore.getState().resetGarden();
    usePersistenceStore.getState().loadSave();
    expect(useGardenStore.getState().plots[1]).toBe(12345);
  });

  it("las etapas de bosque sueltan hierbas y las de cueva no", () => {
    expect(herbDropsForStage("jura-cave")).toEqual([]);
    expect(herbDropsForStage("jura-forest", () => 0.9)).toEqual([HERB]);
    expect(herbDropsForStage("jura-swamp", () => 0)).toEqual([HERB, HERB, FRESH_HERB]);
  });
});
