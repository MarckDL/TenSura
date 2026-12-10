// Nivel de Forja que hace falta para cada receta y oferta de la tienda (1 = desde que se construye).
const recipeTiers: Record<string, 1 | 2 | 3> = {
  "gel-sigil": 1, "rabbit-greaves": 1, "bone-armor": 1,
  "scale-mail": 2, "goblin-blade": 2, "wolf-bow": 2,
  "orc-relic": 3,
  "magicule-staff": 2, "living-robe": 2, "resonant-amulet": 3, "sage-staff": 3, "hellflare-wand": 3,
};
const offerTiers: Record<string, 1 | 2 | 3> = {
  "cloth-armor": 1, "iron-sword": 1,
  "apprentice-orb": 2, "hunter-cloak": 2,
  "orc-guard-plate": 3,
  "oak-wand": 2, "focus-amulet": 2, "mana-robe": 2, "arcane-staff": 3,
};

export const recipeForgeLevel = (recipeId: string): number => recipeTiers[recipeId] ?? 1;
export const offerForgeLevel = (offerId: string): number => offerTiers[offerId] ?? 1;
export const sellBonusFor = (forgeLevel: number): number => (forgeLevel >= 3 ? 1.2 : 1);
