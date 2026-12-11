import { xpToReach } from "./helpers/xp";
import { beforeEach, describe, expect, it } from "vitest";
import { materialSellValues } from "../src/data/materialEconomy";
import { recipes, recipesById } from "../src/data/recipes";
import { shopOffers, shopOffersById } from "../src/data/shopOffers";
import { useGameStore } from "../src/store/useGameStore";
import { usePersistenceStore } from "../src/store/usePersistenceStore";
import { usePlayerStore } from "../src/store/usePlayerStore";

const emptyRewards = { souls: 0, experience: 0, materials: [], skillIds: [] };

const rewardMaterials = (materials: string[], souls = 0, experience = 0) => ({ souls, experience, materials, skillIds: [] });

describe("Sprint 10 crafting y economia", () => {
  beforeEach(() => {
    localStorage.clear();
    useGameStore.getState().resetProgress();
    usePlayerStore.getState().resetPlayer();
    usePersistenceStore.setState({ status: "idle", lastSavedAt: null, message: null, offline: { enabled: false, enemyId: null, lastProcessedAt: null }, lastOfflineSummary: null });
  });

  it("registra las recetas, ofertas y precios fijados", () => {
    expect(recipes).toHaveLength(30);
    expect(shopOffers).toHaveLength(28);
    expect(Object.keys(materialSellValues).length).toBeGreaterThanOrEqual(21);
    expect(recipes.every((recipe) => recipe.requiredLevel > 0 && recipe.soulCost.gt(0) && recipesById[recipe.id] === recipe)).toBe(true);
    expect(shopOffers.every((offer) => offer.requiredLevel > 0 && offer.price.gt(0) && shopOffersById[offer.id] === offer)).toBe(true);
    expect(materialSellValues["Núcleo de Orc Lord"]).toBe(100);
  });

  it("bloquea una receta antes del enemigo requerido y no modifica el estado", () => {
    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().craft("gel-sigil");
    const after = usePlayerStore.getState().player;

    expect(after.inventory).toEqual(before.inventory);
    expect(after.souls.eq(before.souls)).toBe(true);
  });

  it("fabrica, consume costes exactos y acumula unidades", () => {
    useGameStore.getState().recordVictory("common-slime", emptyRewards);
    usePlayerStore.getState().grantCombatRewards(rewardMaterials(["Gel de Slime", "Gel de Slime", "Gel de Slime", "Gel de Slime", "Gel de Slime", "Gel de Slime", "Cuerno de Conejo", "Cuerno de Conejo"], 40));
    usePlayerStore.getState().craft("gel-sigil");
    usePlayerStore.getState().craft("gel-sigil");

    const player = usePlayerStore.getState().player;
    expect(player.inventory["crafted-gel-sigil"]).toBe(2);
    expect(player.materials["Gel de Slime"]).toBeUndefined();
    expect(player.materials["Cuerno de Conejo"]).toBeUndefined();
    expect(player.souls.toString()).toBe("0");
  });

  it("bloquea crafting por falta de materiales o Almas sin cambios parciales", () => {
    useGameStore.getState().recordVictory("common-slime", emptyRewards);
    usePlayerStore.getState().grantCombatRewards(rewardMaterials(["Gel de Slime", "Gel de Slime", "Gel de Slime"], 19));
    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().craft("gel-sigil");
    const after = usePlayerStore.getState().player;

    expect(after.inventory).toEqual(before.inventory);
    expect(after.materials["Gel de Slime"].eq(before.materials["Gel de Slime"])).toBe(true);
    expect(after.souls.eq(before.souls)).toBe(true);
  });

  it("compra equipo con Almas y bloquea nivel o fondos insuficientes", () => {
    usePlayerStore.getState().grantCombatRewards({ souls: 150, experience: xpToReach(2), materials: [], skillIds: [] });
    usePlayerStore.getState().buyShopItem("cloth-armor");
    expect(usePlayerStore.getState().player.inventory["shop-cloth-armor"]).toBe(1);
    expect(usePlayerStore.getState().player.souls.toString()).toBe("0");

    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().buyShopItem("iron-sword");
    expect(usePlayerStore.getState().player.inventory["shop-iron-sword"]).toBeUndefined();
    expect(usePlayerStore.getState().player.souls.eq(before.souls)).toBe(true);
  });

  it("vende materiales a precio fijo y bloquea cantidades inválidas", () => {
    usePlayerStore.getState().grantCombatRewards(rewardMaterials(["Gel de Slime", "Gel de Slime", "Gel de Slime"]));
    usePlayerStore.getState().sellMaterial("Gel de Slime", 2);
    expect(usePlayerStore.getState().player.souls.toString()).toBe("4");
    expect(usePlayerStore.getState().player.materials["Gel de Slime"].toString()).toBe("1");

    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().sellMaterial("Gel de Slime", 2);
    usePlayerStore.getState().sellMaterial("no-material", 1);
    usePlayerStore.getState().sellMaterial("Gel de Slime", -1);
    const after = usePlayerStore.getState().player;
    expect(after.souls.eq(before.souls)).toBe(true);
    expect(after.materials["Gel de Slime"].eq(before.materials["Gel de Slime"])).toBe(true);
  });

  it("equipa un objeto fabricado y recalcula estadísticas y EP", () => {
    useGameStore.getState().recordVictory("common-slime", emptyRewards);
    usePlayerStore.getState().grantCombatRewards(rewardMaterials(["Gel de Slime", "Gel de Slime", "Gel de Slime", "Cuerno de Conejo"], 20));
    usePlayerStore.getState().craft("gel-sigil");
    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().equipItem("crafted-gel-sigil");
    const after = usePlayerStore.getState().player;

    expect(after.equippedItemIds.accessory).toBe("crafted-gel-sigil");
    expect(after.stats.hp.minus(before.stats.hp).eq(15)).toBe(true);
    expect(after.stats.mp.minus(before.stats.mp).eq(10)).toBe(true);
    expect(after.ep.minus(before.ep).eq(75)).toBe(true);
  });

  it("persiste objetos fabricados y comprados mediante Sprint 9", () => {
    useGameStore.getState().recordVictory("common-slime", emptyRewards);
    usePlayerStore.getState().grantCombatRewards(rewardMaterials(["Gel de Slime", "Gel de Slime", "Gel de Slime", "Cuerno de Conejo"], 170, xpToReach(2)));
    usePlayerStore.getState().craft("gel-sigil");
    usePlayerStore.getState().buyShopItem("cloth-armor");
    usePersistenceStore.getState().saveNow();

    usePlayerStore.getState().resetPlayer();
    useGameStore.getState().resetProgress();
    usePersistenceStore.getState().loadSave();

    const player = usePlayerStore.getState().player;
    expect(player.inventory["crafted-gel-sigil"]).toBe(1);
    expect(player.inventory["shop-cloth-armor"]).toBe(1);
  });
});
