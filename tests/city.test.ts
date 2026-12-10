import { beforeEach, describe, expect, it } from "vitest";
import { buildings } from "../src/data/buildings";
import { useCityStore } from "../src/store/useCityStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

const grant = (souls: number, materials: Record<string, number> = {}) =>
  usePlayerStore.setState((state) => ({
    player: {
      ...state.player,
      souls: decimal(souls),
      materials: Object.fromEntries(Object.entries(materials).map(([name, amount]) => [name, decimal(amount)])),
    },
  }));
const souls = () => usePlayerStore.getState().player.souls.toNumber();
const material = (name: string) => usePlayerStore.getState().player.materials[name]?.toNumber();
const level = (id: string) => useCityStore.getState().buildingLevels[id] ?? 0;

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
});

describe("city buildings", () => {
  it("defines the four buildings with a cost per level", () => {
    expect(buildings.map((building) => building.id)).toEqual(["council-hall", "forge", "skill-workshop", "garden"]);
    for (const building of buildings) {
      expect(building.costs).toHaveLength(building.maxLevel);
      expect(building.unlocks).toHaveLength(building.maxLevel);
    }
  });

  it("build deducts souls and materials", () => {
    grant(500, { "Gel de Slime": 5 });
    expect(useCityStore.getState().build("council-hall")).toBe(true);
    expect(level("council-hall")).toBe(1);
    expect(souls()).toBe(400);
    expect(material("Gel de Slime")).toBe(2);
  });

  it("build with insufficient souls or materials returns false and changes nothing", () => {
    grant(50, { "Gel de Slime": 5 });
    expect(useCityStore.getState().build("council-hall")).toBe(false);
    grant(500, { "Gel de Slime": 1 });
    expect(useCityStore.getState().build("council-hall")).toBe(false);
    expect(level("council-hall")).toBe(0);
    expect(souls()).toBe(500);
    expect(material("Gel de Slime")).toBe(1);
  });

  it("an exhausted material disappears from the inventory", () => {
    grant(500, { "Gel de Slime": 3 });
    useCityStore.getState().build("council-hall");
    expect(usePlayerStore.getState().player.materials["Gel de Slime"]).toBeUndefined();
  });

  it("upgrade needs a built building and stops at maxLevel 3", () => {
    grant(100000, { "Gel de Slime": 99, "Oreja Goblin": 99, "Colmillo de Lobo": 99 });
    expect(useCityStore.getState().upgrade("council-hall")).toBe(false);
    expect(useCityStore.getState().build("council-hall")).toBe(true);
    expect(useCityStore.getState().build("council-hall")).toBe(false);
    expect(useCityStore.getState().upgrade("council-hall")).toBe(true);
    expect(useCityStore.getState().upgrade("council-hall")).toBe(true);
    expect(useCityStore.getState().upgrade("council-hall")).toBe(false);
    expect(level("council-hall")).toBe(3);
  });

  it("features unlock with the building level", () => {
    expect(useCityStore.getState().isUnlocked("naming")).toBe(false);
    grant(500, { "Gel de Slime": 5 });
    useCityStore.getState().build("council-hall");
    expect(useCityStore.getState().isUnlocked("naming")).toBe(true);
    expect(useCityStore.getState().isUnlocked("companion-2")).toBe(false);
  });

  it("magicules: add, spend and refuse to overspend", () => {
    useCityStore.getState().addMagicules(30);
    expect(useCityStore.getState().spendMagicules(50)).toBe(false);
    expect(useCityStore.getState().magicules).toBe(30);
    expect(useCityStore.getState().spendMagicules(20)).toBe(true);
    expect(useCityStore.getState().magicules).toBe(10);
  });
});
