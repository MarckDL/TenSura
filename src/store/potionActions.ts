import { herbOffers, potionRecipesById, potionSellPrice, potionsById, potionsOfKind, type PotionKind } from "../data/potions";
import { decimal } from "../utils/decimal";
import { addInventoryItem, addMaterial, removeInventoryItem, removeMaterial } from "../utils/inventory";
import { usePlayerStore } from "./usePlayerStore";

const player = () => usePlayerStore.getState().player;
const patch = (changes: Partial<ReturnType<typeof player>>) => usePlayerStore.setState({ player: { ...player(), ...changes } });

export const potionCount = (kind: PotionKind): number =>
  potionsOfKind(kind).reduce((total, potion) => total + (player().inventory[potion.id] ?? 0), 0);

// Para el atajo de combate: la poción más débil que quede (no malgasta la fuerte).
export const pickPotion = (kind: PotionKind): string | null => potionsOfKind(kind).find((potion) => (player().inventory[potion.id] ?? 0) > 0)?.id ?? null;

export const consumePotion = (potionId: string): boolean => {
  const inventory = removeInventoryItem(player().inventory, potionId);
  if (!inventory || !Object.hasOwn(potionsById, potionId)) return false;
  patch({ inventory });
  return true;
};

export const buyPotion = (potionId: string): boolean => {
  const potion = Object.hasOwn(potionsById, potionId) ? potionsById[potionId] : undefined;
  if (!potion || player().souls.lt(potion.price)) return false;
  patch({ souls: player().souls.minus(potion.price), inventory: addInventoryItem(player().inventory, potion.id) });
  return true;
};

export const sellPotion = (potionId: string): boolean => {
  const inventory = Object.hasOwn(potionsById, potionId) ? removeInventoryItem(player().inventory, potionId) : null;
  if (!inventory) return false;
  patch({ inventory, souls: player().souls.plus(potionSellPrice(potionsById[potionId])) });
  return true;
};

export const buyHerb = (material: string, amount = 1): boolean => {
  const price = Object.hasOwn(herbOffers, material) ? herbOffers[material] : undefined;
  if (price === undefined || !Number.isSafeInteger(amount) || amount < 1 || player().souls.lt(price * amount)) return false;
  patch({ souls: player().souls.minus(price * amount), materials: addMaterial(player().materials, material, amount) });
  return true;
};

export const brewPotion = (recipeId: string): boolean => {
  const recipe = Object.hasOwn(potionRecipesById, recipeId) ? potionRecipesById[recipeId] : undefined;
  if (!recipe || player().souls.lt(recipe.souls)) return false;
  let materials: ReturnType<typeof player>["materials"] | null = player().materials;
  for (const [name, amount] of Object.entries(recipe.materials)) {
    materials = materials && removeMaterial(materials, name, amount);
  }
  if (!materials) return false;
  patch({ souls: player().souls.minus(decimal(recipe.souls)), materials, inventory: addInventoryItem(player().inventory, recipe.potionId) });
  return true;
};
