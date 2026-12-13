import type { ItemDefinition, ItemRank } from "../types/game";

export const rankOrder: ItemRank[] = ["normal", "special", "rare", "unique", "legend", "god"];
export const rankLabel: Record<ItemRank, string> = { normal: "Normal", special: "Special", rare: "Rare", unique: "Unique", legend: "Legend", god: "God" };
export const rankBorder: Record<ItemRank, string> = {
  normal: "border-slate-600", special: "border-emerald-400/60", rare: "border-sky-400/60", unique: "border-violet-400/70",
  legend: "border-amber-300", god: "border-rose-400",
};
export const rankText: Record<ItemRank, string> = { normal: "text-slate-300", special: "text-emerald-300", rare: "text-sky-300", unique: "text-violet-300", legend: "text-amber-300", god: "text-rose-300" };
// Bono por rango. Invariante (tests/equipmentRankMonotone): un objeto de rango N+1 sin mejorar supera con margen a uno de rango N en +MAX_ITEM_LEVEL;
// por eso la mejora es suave (+5 %/nivel, x1,5 en +10) y los multiplicadores crecen con el rango.
export const rankMultiplier: Record<ItemRank, number> = { normal: 1, special: 1.1, rare: 1.22, unique: 1.4, legend: 1.6, god: 1.9 };
const byRarity: Record<ItemDefinition["rarity"], ItemRank> = { common: "normal", uncommon: "special", rare: "rare", exceptional: "unique" };
export const rankOf = (item: Pick<ItemDefinition, "rarity" | "rank">): ItemRank => item.rank ?? byRarity[item.rarity];
