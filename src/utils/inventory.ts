import type Decimal from "break_eternity.js";
import type { EquipmentSlot, ItemDefinition, PlayerState } from "../types/game";
import { decimal } from "./decimal";

export const normalizeQuantityRecord = (record: Record<string, number>): Record<string, number> => Object.fromEntries(
  Object.entries(record).filter(([, quantity]) => Number.isInteger(quantity) && quantity > 0),
);

export const normalizeDecimalRecord = (record: Record<string, Decimal>): Record<string, Decimal> => Object.fromEntries(
  Object.entries(record).filter(([, quantity]) => quantity.gt(0)),
);

export const addInventoryItem = (inventory: Record<string, number>, itemId: string, amount = 1): Record<string, number> => {
  if (!Number.isInteger(amount) || amount <= 0) return { ...inventory };
  return { ...inventory, [itemId]: (inventory[itemId] ?? 0) + amount };
};

export const removeInventoryItem = (inventory: Record<string, number>, itemId: string, amount = 1): Record<string, number> | null => {
  if (!Number.isInteger(amount) || amount <= 0 || (inventory[itemId] ?? 0) < amount) return null;
  const next = { ...inventory };
  const remaining = next[itemId] - amount;
  if (remaining <= 0) delete next[itemId];
  else next[itemId] = remaining;
  return next;
};

export const addMaterial = (materials: Record<string, Decimal>, materialId: string, amount = 1): Record<string, Decimal> => {
  if (!Number.isInteger(amount) || amount <= 0) return { ...materials };
  return { ...materials, [materialId]: (materials[materialId] ?? decimal(0)).plus(amount) };
};

export const removeMaterial = (materials: Record<string, Decimal>, materialId: string, amount = 1): Record<string, Decimal> | null => {
  if (!Number.isInteger(amount) || amount <= 0 || !(materials[materialId]?.gte(amount) ?? false)) return null;
  const next = { ...materials };
  const remaining = next[materialId].minus(amount);
  if (remaining.lte(0)) delete next[materialId];
  else next[materialId] = remaining;
  return next;
};

export const getOwnedItems = (player: PlayerState, itemsById: Record<string, ItemDefinition>) => Object.entries(player.inventory)
  .filter(([, quantity]) => quantity > 0)
  .map(([itemId, quantity]) => ({ item: itemsById[itemId], quantity }))
  .filter((entry) => Boolean(entry.item));

export const getOwnedMaterials = (player: PlayerState) => Object.entries(player.materials)
  .filter(([, quantity]) => quantity.gt(0));

export const normalizeEquippedItems = (player: PlayerState, itemsById: Record<string, ItemDefinition>): PlayerState["equippedItemIds"] => {
  const result = { weapon: null, armor: null, accessory: null } as PlayerState["equippedItemIds"];
  for (const slot of Object.keys(result) as EquipmentSlot[]) {
    const itemId = player.equippedItemIds[slot];
    const item = itemId ? itemsById[itemId] : undefined;
    if (item && item.slot === slot && (player.inventory[item.id] ?? 0) > 0 && item.requiredLevel <= player.level) result[slot] = item.id;
  }
  return result;
};
