import { describe, expect, it } from "vitest";
import { enemiesById } from "../src/data/enemies";
import { items, itemsById } from "../src/data/items";

describe("catalogo de equipamiento", () => {
  it("registra objetos con slots, rarezas y fuentes validas", () => {
    expect(items.length).toBeGreaterThanOrEqual(63);
    for (const item of items) {
      expect(["weapon", "armor", "accessory"]).toContain(item.slot);
      expect(["common", "uncommon", "rare", "exceptional"]).toContain(item.rarity);
      expect(item.requiredLevel).toBeGreaterThan(0);
      expect(Object.values(item.statBonuses).every((value) => value.gte(0))).toBe(true);
      expect(item.epBonus.gte(0)).toBe(true);
      if (item.sourceEnemyId) expect(enemiesById[item.sourceEnemyId]).toBeTruthy();
      expect(item.sourceEnemyId || item.sourceRecipeId || item.sourceShopOfferId || item.sourceAwakenItemId).toBeTruthy();
    }
  });

  it("expone todos los objetos por id y mantiene un botin fijo por enemigo", () => {
    for (const enemy of Object.values(enemiesById)) {
      expect(enemy.rewards.itemIds).toHaveLength(1);
      expect(itemsById[enemy.rewards.itemIds?.[0] ?? ""]).toBeTruthy();
    }
  });
});
