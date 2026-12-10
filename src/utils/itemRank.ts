import type { ItemDefinition, ItemRank } from "../types/game";

export const rankOrder: ItemRank[] = ["normal", "special", "rare", "unique", "legend", "god"];
export const rankLabel: Record<ItemRank, string> = { normal: "Normal", special: "Special", rare: "Rare", unique: "Unique", legend: "Legend", god: "God" };
export const rankBorder: Record<ItemRank, string> = {
  normal: "border-slate-600", special: "border-emerald-400/60", rare: "border-sky-400/60", unique: "border-violet-400/70",
  legend: "border-amber-300", god: "border-rose-400",
};
export const rankText: Record<ItemRank, string> = { normal: "text-slate-300", special: "text-emerald-300", rare: "text-sky-300", unique: "text-violet-300", legend: "text-amber-300", god: "text-rose-300" };
// Bono de los objetos por rango; los rangos bajos casi no cambian (sus cifras ya están calibradas) y legend/god marcan la diferencia.
export const rankMultiplier: Record<ItemRank, number> = { normal: 1, special: 1.02, rare: 1.04, unique: 1.08, legend: 1.25, god: 1.5 };
const byRarity: Record<ItemDefinition["rarity"], ItemRank> = { common: "normal", uncommon: "special", rare: "rare", exceptional: "unique" };
export const rankOf = (item: Pick<ItemDefinition, "rarity" | "rank">): ItemRank => item.rank ?? byRarity[item.rarity];
