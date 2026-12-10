import type Decimal from "break_eternity.js";
import { itemsById } from "../data/items";
import type { EquipmentSlot, StatKey } from "../types/game";
import { decimal } from "./decimal";
import { createStats } from "./stats";

const statKeys: StatKey[] = ["hp", "mp", "str", "mag", "def", "spd"];

export const emptyEquipment = (): Record<EquipmentSlot, string | null> => ({
  weapon: null,
  armor: null,
  accessory: null,
});

export type EquipmentSummary = {
  statBonuses: Record<StatKey, Decimal>;
  epBonus: Decimal;
};

export type EquipmentContext = { level: number; mag: Decimal };

export const summarizeEquipment = (equippedItemIds: Record<EquipmentSlot, string | null>, context?: EquipmentContext): EquipmentSummary => {
  const statBonuses = createStats({});
  let epBonus = decimal(0);

  for (const slot of Object.keys(equippedItemIds) as EquipmentSlot[]) {
    const itemId = equippedItemIds[slot];
    const item = itemId ? itemsById[itemId] : undefined;
    if (!item) continue;

    epBonus = epBonus.plus(item.epBonus);
    for (const stat of statKeys) {
      statBonuses[stat] = statBonuses[stat].plus(item.statBonuses[stat] ?? 0);
    }
    for (const rule of context ? item.scaling ?? [] : []) {
      const source = rule.per === "level" ? decimal(context!.level) : context!.mag;
      statBonuses[rule.stat] = statBonuses[rule.stat].plus(source.mul(rule.factor).floor());
    }
  }

  return { statBonuses, epBonus };
};
