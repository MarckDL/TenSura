import { describe, expect, it } from "vitest";
import { enemiesById } from "../src/data/enemies";
import { items, itemsById } from "../src/data/items";

describe("catalogo de equipamiento", () => {
  it("registra once objetos con slots, rarezas y fuentes validas", () => {
    expect(items).toHaveLength(11);
    for (const item of items) {
      expect(["weapon", "armor", "accessory"]).toContain(item.slot);
      expect(["common", "uncommon", "rare", "exceptional"]).toContain(item.rarity);
      expect(item.requiredLevel).toBeGreaterThan(0);
      expect(Object.values(item.statBonuses).every((value) => value.gte(0))).toBe(true);
      expect(item.epBonus.gte(0)).toBe(true);
      expect(enemiesById[item.sourceEnemyId]).toBeTruthy();
    }
  });

  it("expone todos los objetos por id y mantiene un botin fijo por enemigo", () => {
    for (const enemy of Object.values(enemiesById)) {
      expect(enemy.rewards.itemIds).toHaveLength(1);
      expect(itemsById[enemy.rewards.itemIds?.[0] ?? ""]).toBeTruthy();
    }
  });
});
