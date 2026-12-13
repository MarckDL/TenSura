import type Decimal from "break_eternity.js";
import { itemSets } from "../data/itemSets";
import { itemsById } from "../data/items";
import type { EquipmentSlot, ItemDefinition, StatKey } from "../types/game";
import { decimal } from "./decimal";
import { rankMultiplier, rankOf } from "./itemRank";
import { createStats } from "./stats";

const statKeys: StatKey[] = ["hp", "mp", "str", "mag", "def", "spd"];

export const MAX_ITEM_LEVEL = 10;
/** Fracción que suma cada nivel de mejora (+5 % por nivel, x1,5 en +10). */
export const ITEM_UPGRADE_STEP = 0.05;
/** Cada nivel de mejora suma un 5 % a todos los bonos del objeto (fijos y de `scaling`); el rango del objeto los multiplica además (itemRank.ts). Las magículas no intervienen. */
export const itemMultiplier = (level: number, item?: Pick<ItemDefinition, "rarity" | "rank">): number =>
  Math.round((1 + ITEM_UPGRADE_STEP * Math.min(MAX_ITEM_LEVEL, Math.max(0, Math.floor(level)))) * (item ? rankMultiplier[rankOf(item)] : 1) * 1e6) / 1e6; // redondeo: evita 41,99 por coma flotante al hacer floor

export const emptyEquipment = (): Record<EquipmentSlot, string | null> => ({
  weapon: null,
  armor: null,
  accessory: null,
});

export type EquipmentSummary = {
  statBonuses: Record<StatKey, Decimal>;
  epBonus: Decimal;
  activeSets: { id: string; name: string; pieces: 2 | 3 }[];
};

export type EquipmentContext = { level: number; mag: Decimal; itemLevels?: Record<string, number> };

const level = (itemLevels: Record<string, number> | undefined, itemId: string): number => (itemLevels && Object.hasOwn(itemLevels, itemId) ? itemLevels[itemId] : 0);

export const summarizeEquipment = (equippedItemIds: Record<EquipmentSlot, string | null>, context?: EquipmentContext): EquipmentSummary => {
  const statBonuses = createStats({});
  let epBonus = decimal(0);
  const worn = new Set<string>();

  for (const slot of Object.keys(equippedItemIds) as EquipmentSlot[]) {
    const itemId = equippedItemIds[slot];
    const item = itemId ? itemsById[itemId] : undefined;
    if (!item) continue;
    worn.add(item.id);
    const mult = itemMultiplier(level(context?.itemLevels, item.id), item);

    epBonus = epBonus.plus(decimal(item.epBonus).mul(mult).floor());
    for (const stat of statKeys) {
      statBonuses[stat] = statBonuses[stat].plus(decimal(item.statBonuses[stat] ?? 0).mul(mult).floor());
    }
    for (const rule of context ? item.scaling ?? [] : []) {
      const source = rule.per === "level" ? decimal(context!.level) : context!.mag;
      statBonuses[rule.stat] = statBonuses[rule.stat].plus(source.mul(rule.factor).mul(mult).floor());
    }
  }

  const activeSets: EquipmentSummary["activeSets"] = [];
  for (const set of itemSets) {
    const count = set.itemIds.filter((id) => worn.has(id)).length;
    if (count < 2) continue;
    const pieces = count >= 3 ? 3 : 2;
    activeSets.push({ id: set.id, name: set.name, pieces });
    for (const [stat, value] of Object.entries(set.bonuses[pieces]) as [StatKey, number][]) statBonuses[stat] = statBonuses[stat].plus(value);
  }

  return { statBonuses, epBonus, activeSets };
};

export type UpgradeCost = { souls: number; materials: Record<string, number>; playerLevel: number; forgeLevel: 1 | 2 | 3 };

// Materiales por rareza; los tramos altos añaden un material más raro.
const upgradeMaterials: Record<ItemDefinition["rarity"], [string, (n: number) => number, string, number, (n: number) => number]> = {
  common: ["Gel de Slime", (n) => 2 * n, "Piel de Orc", 5, (n) => n - 3],
  uncommon: ["Piel de Orc", (n) => n + 1, "Núcleo Ígneo", 5, (n) => n - 4],
  rare: ["Núcleo Ígneo", (n) => Math.ceil(n / 2), "Núcleo de Orc Lord", 6, (n) => n - 5],
  exceptional: ["Núcleo Ígneo", (n) => n, "Núcleo de Orc Lord", 4, (n) => n - 3],
};

/** Coste de pasar a +nextLevel (1..10): exponencial suave (x1,45 por nivel). */
export const upgradeCost = (item: ItemDefinition, nextLevel: number): UpgradeCost => {
  const [base, baseQty, rare, rareFrom, rareQty] = upgradeMaterials[item.rarity];
  const materials: Record<string, number> = { [base]: baseQty(nextLevel) };
  if (nextLevel >= rareFrom) materials[rare] = rareQty(nextLevel);
  if (item.rarity === "exceptional" && nextLevel >= 8) materials["Sello del Comandante"] = nextLevel - 7;
  return {
    souls: Math.round((40 + item.requiredLevel * 12) * 1.45 ** (nextLevel - 1)),
    materials,
    playerLevel: item.requiredLevel + 2 * nextLevel,
    forgeLevel: nextLevel <= 3 ? 1 : nextLevel <= 6 ? 2 : 3,
  };
};
