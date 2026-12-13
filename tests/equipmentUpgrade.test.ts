import { beforeEach, describe, expect, it } from "vitest";
import { itemSets } from "../src/data/itemSets";
import { items, itemsById } from "../src/data/items";
import { materialSellValues } from "../src/data/materialEconomy";
import { recipes, recipesById } from "../src/data/recipes";
import { shopOffers, shopOffersById } from "../src/data/shopOffers";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";
import { rankMultiplier } from "../src/utils/itemRank";
import { MAX_ITEM_LEVEL, summarizeEquipment, upgradeCost } from "../src/utils/equipment";
import { deserializePlayer, serializePlayer } from "../src/utils/persistence";

const store = usePlayerStore;
const give = (patch: Record<string, unknown>) => store.setState((s) => ({ player: { ...s.player, ...patch } as typeof s.player }));
const none = { weapon: null, armor: null, accessory: null };
beforeEach(() => { useGameStore.getState().resetProgress(); store.getState().resetPlayer(); });

describe("catálogo ampliado", () => {
  it("tiene +40 objetos nuevos y todas las referencias son válidas", () => {
    expect(items.length).toBeGreaterThanOrEqual(23 + 40);
    for (const o of shopOffers) expect(itemsById[o.itemId]?.sourceShopOfferId).toBe(o.id);
    for (const r of recipes) {
      expect(itemsById[r.outputItemId]?.sourceRecipeId).toBe(r.id);
      for (const m of Object.keys(r.materialCosts)) expect(materialSellValues[m], m).toBeTruthy();
    }
    for (const i of items) {
      if (i.sourceShopOfferId) expect(shopOffersById[i.sourceShopOfferId]).toBeTruthy();
      if (i.sourceRecipeId) expect(recipesById[i.sourceRecipeId]).toBeTruthy();
      if (i.awakensTo) {
        const t = itemsById[i.awakensTo.itemId];
        expect(t.sourceAwakenItemId).toBe(i.id);
        expect(t.requiredLevel).toBeLessThanOrEqual(i.awakensTo.playerLevel);
      }
    }
  });
  it("hay equipo de mago a lo largo de 1-40 con MAG o MP", () => {
    const mage = items.filter((i) => (i.statBonuses.mag?.gt(0) || i.statBonuses.mp?.gt(0)));
    expect(mage.length).toBeGreaterThanOrEqual(25);
    expect(Math.min(...mage.map((i) => i.requiredLevel))).toBeLessThanOrEqual(3);
    expect(Math.max(...mage.map((i) => i.requiredLevel))).toBe(60);
    for (const slot of ["weapon", "armor", "accessory"]) expect(mage.some((i) => i.slot === slot && i.requiredLevel >= 30)).toBe(true);
  });
  it("los conjuntos referencian objetos existentes y de huecos distintos", () => {
    for (const set of itemSets) {
      expect(new Set(set.itemIds.map((id) => itemsById[id].slot)).size).toBe(3);
    }
  });
});

describe("mejora +1..+10", () => {
  it("+5 % por nivel en bonos fijos y de scaling", () => {
    const ctx = (lv: number) => ({ level: 10, mag: decimal(100), itemLevels: { "shop-iron-sword": lv, "crafted-sage-staff": lv } });
    expect(summarizeEquipment({ ...none, weapon: "shop-iron-sword" }, ctx(0)).statBonuses.str.toNumber()).toBe(8);
    expect(summarizeEquipment({ ...none, weapon: "shop-iron-sword" }, ctx(5)).statBonuses.str.toNumber()).toBe(10);
    expect(summarizeEquipment({ ...none, weapon: "shop-iron-sword" }, ctx(10)).statBonuses.str.toNumber()).toBe(12);
    // sage staff (rango Unique x1,4 sobre la mejora x1,5, m=2,1): floor(20*m) + floor(100*.3*m) + floor(10*.5*m)
    expect(summarizeEquipment({ ...none, weapon: "crafted-sage-staff" }, ctx(10)).statBonuses.mag.toNumber()).toBe(42 + 63 + 10);
  });
  it("el coste crece de forma exponencial y exige taller y nivel", () => {
    const sword = itemsById["shop-iron-sword"];
    const c = Array.from({ length: MAX_ITEM_LEVEL }, (_, i) => upgradeCost(sword, i + 1));
    for (let i = 1; i < c.length; i++) { expect(c[i].souls).toBeGreaterThan(c[i - 1].souls); expect(c[i].playerLevel).toBeGreaterThan(c[i - 1].playerLevel); }
    expect(c[9].souls / c[0].souls).toBeGreaterThan(25);
    expect(c[0].forgeLevel).toBe(1);
    expect(c[9].forgeLevel).toBe(3);
  });
  it("upgradeItem cobra, sube el nivel y recalcula las estadísticas equipadas", () => {
    give({ level: 10, souls: decimal(1e6), materials: { "Gel de Slime": decimal(50) }, inventory: { "shop-iron-sword": 1 } });
    store.getState().equipItem("shop-iron-sword");
    const before = store.getState().player.stats.str;
    store.getState().upgradeItem("shop-iron-sword", 1);
    const p = store.getState().player;
    expect(p.itemLevels?.["shop-iron-sword"]).toBe(1);
    expect(p.souls.lt(1e6)).toBe(true);
    expect(p.materials["Gel de Slime"].toNumber()).toBe(48);
    expect(p.stats.str.gte(before)).toBe(true);
    expect(p.equipmentEp.toNumber()).toBe(Math.floor(25 * 1.05));
  });
  it("rechaza sin taller, sin nivel, sin materiales, sin objeto o al llegar a +10", () => {
    const base = { level: 10, souls: decimal(1e6), materials: { "Gel de Slime": decimal(50) }, inventory: { "shop-iron-sword": 1 } };
    const tryUp = (patch: Record<string, unknown>, forge = 1) => { give({ ...base, itemLevels: undefined, ...patch }); store.getState().upgradeItem("shop-iron-sword", forge); return store.getState().player.itemLevels?.["shop-iron-sword"] ?? 0; };
    expect(tryUp({}, 0)).toBe(0);
    expect(tryUp({ level: 4 })).toBe(0);
    expect(tryUp({ materials: {} })).toBe(0);
    expect(tryUp({ souls: decimal(1) })).toBe(0);
    expect(tryUp({ inventory: {} })).toBe(0);
    expect(tryUp({ itemLevels: { "shop-iron-sword": 10 }, level: 99 }, 3)).toBe(10);
    expect(tryUp({ level: 10 })).toBe(1);
  });
});

describe("despertar", () => {
  const ready = (level: number) => give({ level, souls: decimal(1e9), materials: { "Gel de Slime": decimal(99), "Piel de Orc": decimal(99) }, inventory: { "shop-iron-sword": 1 }, itemLevels: { "shop-iron-sword": 4 }, equippedItemIds: { ...none, weapon: "shop-iron-sword" } });
  it("a +5 y nivel suficiente la Espada de hierro se transforma en la Espada del Rey Demonio, equipada y con su nivel", () => {
    ready(30);
    store.getState().upgradeItem("shop-iron-sword", 2);
    const p = store.getState().player;
    expect(p.inventory["shop-iron-sword"]).toBeUndefined();
    expect(p.inventory["legend-demon-lord-sword"]).toBe(1);
    expect(p.itemLevels?.["legend-demon-lord-sword"]).toBe(5);
    expect(p.itemLevels?.["shop-iron-sword"]).toBeUndefined();
    expect(p.equippedItemIds.weapon).toBe("legend-demon-lord-sword");
    expect(p.stats.str.toNumber()).toBeGreaterThan(60);
  });
  it("con nivel insuficiente no despierta; al subir de nivel, awakenItem lo hace", () => {
    ready(20);
    store.getState().upgradeItem("shop-iron-sword", 2);
    expect(store.getState().player.inventory["legend-demon-lord-sword"]).toBeUndefined();
    store.getState().awakenItem("shop-iron-sword");
    expect(store.getState().player.inventory["shop-iron-sword"]).toBe(1);
    give({ level: 30 });
    store.getState().awakenItem("shop-iron-sword");
    expect(store.getState().player.inventory["legend-demon-lord-sword"]).toBe(1);
  });
});

describe("conjuntos", () => {
  it("2 y 3 piezas dan bono fijo y se listan", () => {
    const f = (id: string) => Math.floor(itemsById[id].statBonuses.mp.toNumber() * rankMultiplier[itemsById[id].rank!]);
    const one = summarizeEquipment({ ...none, weapon: "shop-arcane-staff" });
    const two = summarizeEquipment({ ...none, weapon: "shop-arcane-staff", armor: "shop-mana-robe" });
    const three = summarizeEquipment({ weapon: "shop-arcane-staff", armor: "shop-mana-robe", accessory: "shop-focus-amulet" });
    expect(one.activeSets).toHaveLength(0);
    expect(two.activeSets).toEqual([{ id: "arcane", name: "Conjunto Arcano", pieces: 2 }]);
    expect(three.statBonuses.mag.toNumber() - two.statBonuses.mag.toNumber()).toBe(8 + (20 - 8)) // amuleto + salto de bono 2->3 piezas;
    expect(three.statBonuses.mp.toNumber()).toBe(f("shop-arcane-staff") + f("shop-mana-robe") + f("shop-focus-amulet") + 60); // x rango (floor por pieza) + bono de 3 piezas
  });
});

describe("persistencia de itemLevels", () => {
  it("descarta ids desconocidos, no poseídos, fuera de 1..10 y no enteros", () => {
    give({ inventory: { "shop-iron-sword": 1, "goblin-short-sword": 1 }, itemLevels: { "shop-iron-sword": 7 } });
    const raw = serializePlayer(store.getState().player);
    expect(deserializePlayer(raw)?.itemLevels).toEqual({ "shop-iron-sword": 7 });
    const dirty = JSON.parse(JSON.stringify({ ...raw, itemLevels: { "shop-iron-sword": 7, "goblin-short-sword": 11, "nope": 3, "__proto__": 2, "constructor": 1, "shop-cloth-armor": 2 } }));
    expect(deserializePlayer(dirty)?.itemLevels).toEqual({ "shop-iron-sword": 7 });
    for (const bad of [1.5, -1, 0, "3", null, 11]) expect(deserializePlayer({ ...raw, itemLevels: { "shop-iron-sword": bad } } as never)?.itemLevels).toEqual({});
    expect(deserializePlayer({ ...raw, itemLevels: [3] } as never)?.itemLevels).toEqual({});
  });
});
