import { beforeEach, describe, expect, it } from "vitest";
import { items, itemsById } from "../src/data/items";
import { useGameStore } from "../src/store/useGameStore";
import { useCityStore } from "../src/store/useCityStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";
import { MAX_ITEM_LEVEL, itemMultiplier, summarizeEquipment } from "../src/utils/equipment";
import { rankMultiplier, rankOf, rankOrder } from "../src/utils/itemRank";
import type { ItemDefinition, StatKey } from "../src/types/game";

// Poder escalar de un objeto en un nivel de mejora: suma ponderada de sus bonos finales (HP/MP pesan menos).
const W: Record<StatKey, number> = { hp: 0.15, mp: 0.15, str: 1, mag: 1, def: 1, spd: 1 };
const power = (item: ItemDefinition, upgrade: number, ref: number) => {
  const s = summarizeEquipment({ weapon: null, armor: null, accessory: null, [item.slot]: item.id }, { level: ref, mag: decimal(5 * ref), itemLevels: { [item.id]: upgrade } }).statBonuses;
  return (Object.keys(W) as StatKey[]).reduce((t, k) => t + W[k] * s[k].toNumber(), 0);
};
// Tipo: ofensivo físico, mágico o defensivo según su stat dominante.
const family = (i: ItemDefinition) => {
  const v = (k: StatKey) => (i.statBonuses[k]?.toNumber() ?? 0) + (i.scaling ?? []).filter((x) => x.stat === k).reduce((t, x) => t + x.factor * 30, 0);
  const phys = v("str") + v("spd"), mag = v("mag") + 0.15 * v("mp"), def = v("def") + 0.15 * v("hp");
  return phys >= mag && phys >= def ? "fisico" : mag >= def ? "magico" : "defensivo";
};
const idx = (i: ItemDefinition) => rankOrder.indexOf(rankOf(i));
// Pares comparables: mismo hueco y tipo, rango superior y que no exija un nivel claramente mayor al del inferior... al revés: B no pide menos de (A-3) niveles.
const pairs = items.flatMap((a) => items.filter((b) => b.slot === a.slot && idx(b) > idx(a) && b.requiredLevel >= a.requiredLevel - 3 && family(a) === family(b)).map((b) => [a, b] as const));

describe("monotonía de rango del equipo", () => {
  it("hay pares comparables en cada hueco", () => {
    for (const slot of ["weapon", "armor", "accessory"]) expect(pairs.filter(([a]) => a.slot === slot).length).toBeGreaterThan(20);
  });
  it("rango superior SIN mejorar >= 1,15x el rango inferior en +máximo (misma categoría, tipo y nivel)", () => {
    const bad = pairs.filter(([a, b]) => { const ref = Math.max(a.requiredLevel, b.requiredLevel); return power(b, 0, ref) < 1.15 * power(a, MAX_ITEM_LEVEL, ref); });
    expect(bad.map(([a, b]) => `${a.id}(${rankOf(a)}) +${MAX_ITEM_LEVEL} >= ${b.id}(${rankOf(b)}) +0`)).toEqual([]);
  });
  it("sin mejorar, el rango superior nunca queda por debajo del inferior", () => {
    expect(pairs.filter(([a, b]) => { const ref = Math.max(a.requiredLevel, b.requiredLevel); return power(b, 0, ref) < power(a, 0, ref); }).map(([a, b]) => `${a.id}/${b.id}`)).toEqual([]);
  });
  it("los multiplicadores de rango crecen y la mejora máxima queda acotada", () => {
    const m = rankOrder.map((r) => rankMultiplier[r]);
    for (let i = 1; i < m.length; i++) expect(m[i]).toBeGreaterThan(m[i - 1]);
    expect(itemMultiplier(99, itemsById.excalibur)).toBe(itemMultiplier(MAX_ITEM_LEVEL, itemsById.excalibur));
    expect(itemMultiplier(MAX_ITEM_LEVEL) / itemMultiplier(0)).toBeLessThanOrEqual(1.5 + 1e-9);
  });
});

describe("la mejora no salta de rango ni usa magículas", () => {
  beforeEach(() => { useGameStore.getState().resetProgress(); usePlayerStore.getState().resetPlayer(); });
  it("mejorar a +10 no cambia el rango y las magículas no tocan el poder ni se gastan", () => {
    const sword = itemsById["goblin-short-sword"]; // sin despertar
    const give = (magicules: number) => { useCityStore.setState({ magicules }); usePlayerStore.setState((s) => ({ player: { ...s.player, level: 99, souls: decimal(1e12), materials: { "Gel de Slime": decimal(999), "Piel de Orc": decimal(999), "Núcleo Ígneo": decimal(999), "Núcleo de Orc Lord": decimal(999) }, inventory: { [sword.id]: 1 }, itemLevels: {} } as typeof s.player })); };
    const run = (magicules: number) => { give(magicules); for (let i = 0; i < MAX_ITEM_LEVEL + 2; i++) usePlayerStore.getState().upgradeItem(sword.id, 3); return usePlayerStore.getState().player; };
    const poor = run(0), rich = run(1e9);
    expect(rich.itemLevels?.[sword.id]).toBe(MAX_ITEM_LEVEL);
    expect(rankOf(sword)).toBe("normal");
    expect(power(sword, rich.itemLevels![sword.id], 10)).toBe(power(sword, poor.itemLevels![sword.id], 10));
    expect(useCityStore.getState().magicules).toBe(1e9);
  });
});
