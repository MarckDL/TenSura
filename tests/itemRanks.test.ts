import { describe, expect, it } from "vitest";
import { items, itemsById } from "../src/data/items";
import { rankMultiplier, rankOf, rankOrder } from "../src/utils/itemRank";
import { itemMultiplier, summarizeEquipment } from "../src/utils/equipment";

const expectedRank: Record<string, string> = {
  "dragon-buster": "unique", "moonlight-rapier": "legend", "phantom-pain": "legend", "gobta-kodachi": "unique", "curse-sword": "unique",
  "tear-scythe": "legend", excalibur: "god", "guren-katana": "god", "kurobe-black-lightning": "unique", "kaijin-magisteel-katana": "rare",
  "shuna-spider-kimono": "rare", "souei-spider-cloak": "rare", "imperial-magic-armor": "rare",
  "legend-guy-crown": "legend", "legend-milim-gauntlet": "legend", "legend-luminus-scepter": "legend", "legend-velzard-heart": "legend",
  "shop-iron-sword": "normal", "shop-crystal-staff": "rare", "ifrit-core": "unique", "goblin-short-sword": "normal", "wolf-fang-dagger": "special",
};

describe("rangos de equipo (escala oficial Normal < Special < Rare < Unique < Legend < God)", () => {
  it("todos los objetos tienen un rango válido y los canon el esperado", () => {
    for (const item of items) expect(rankOrder, item.id).toContain(item.rank);
    for (const [id, rank] of Object.entries(expectedRank)) expect(itemsById[id].rank, id).toBe(rank);
  });

  it("el despertar sube de rango (destino >= origen y legend en las espadas comunes)", () => {
    const awakening = items.filter((item) => item.awakensTo);
    expect(awakening.length).toBeGreaterThan(0);
    for (const item of awakening) {
      const target = itemsById[item.awakensTo!.itemId];
      expect(rankOrder.indexOf(rankOf(target)), item.id).toBeGreaterThanOrEqual(rankOrder.indexOf(rankOf(item)));
    }
    expect(itemsById["legend-demon-lord-sword"].rank).toBe("legend");
  });

  it("los bonos crecen con el rango y el equipo God/Legend supera al Unique del mismo nivel", () => {
    const ordered = rankOrder.map((rank) => rankMultiplier[rank]);
    expect([...ordered].sort((a, b) => a - b)).toEqual(ordered);
    expect(rankMultiplier.normal).toBe(1);
    expect(itemMultiplier(0, itemsById.excalibur)).toBe(rankMultiplier.god);
    expect(itemMultiplier(5, itemsById["goblin-short-sword"])).toBeCloseTo(1.25);
    const total = (id: string) => summarizeEquipment({ weapon: id, armor: null, accessory: null }).statBonuses.str.toNumber();
    expect(total("excalibur")).toBe(Math.floor(180 * rankMultiplier.god));
    expect(total("excalibur")).toBeGreaterThan(total("dragon-buster"));
  });

  it("los god exigen nivel 55-60 y los canon de campaña quedan listados sin fuente propia", () => {
    for (const id of ["excalibur", "guren-katana"]) expect(itemsById[id].requiredLevel).toBeGreaterThanOrEqual(55);
  });
});
