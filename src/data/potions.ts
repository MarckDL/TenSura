// Pociones y hierbas Hipokute. Registro propio: no son equipo, así que no entran en items.ts.
// Precios en Almas; las pociones viven en player.inventory junto al equipo.
export const HERB = "Hierba Hipokute";
export const FRESH_HERB = "Hierba Hipokute Fresca";

export type PotionKind = "hp" | "mp" | "cure"; // cure: antídoto, quita los debilitamientos (estadísticas reducidas) del jugador
export type PotionDefinition = {
  id: string;
  name: string;
  kind: PotionKind;
  fraction: number; // fracción de la vida/maná máximos que recupera (0 en el antídoto)
  description: string;
  price: number;
};

export const POTION_COOLDOWN_MS = 6000; // compartido por todas las pociones
export const POTION_LIMIT_PER_FIGHT = 3;

export const potions: PotionDefinition[] = [
  { id: "potion-hp-low", name: "Poción de recuperación baja", kind: "hp", fraction: 0.25, description: "Recupera el 25 % de la vida máxima.", price: 40 },
  { id: "potion-hp-mid", name: "Poción de recuperación media", kind: "hp", fraction: 0.5, description: "Recupera el 50 % de la vida máxima.", price: 110 },
  { id: "potion-hp-high", name: "Poción de recuperación alta", kind: "hp", fraction: 0.8, description: "Recupera el 80 % de la vida máxima.", price: 260 },
  { id: "potion-antidote", name: "Antídoto", kind: "cure", fraction: 0, description: "Quita los debilitamientos y el veneno que te reducen las estadísticas.", price: 60 },
  { id: "potion-mp", name: "Poción de maná", kind: "mp", fraction: 0.5, description: "Recupera el 50 % del maná máximo.", price: 70 },
];
// Venta en la tienda: la mitad del precio de compra (siempre menor que comprar, sin bucle de Almas).
export const potionSellPrice = (potion: PotionDefinition): number => Math.floor(potion.price * 0.5);
export const potionsById = Object.fromEntries(potions.map((potion) => [potion.id, potion])) as Record<string, PotionDefinition>;

export type PotionRecipe = { id: string; potionId: string; materials: Record<string, number>; souls: number };
export const potionRecipes: PotionRecipe[] = [
  { id: "brew-hp-low", potionId: "potion-hp-low", materials: { [HERB]: 2, "Gel de Slime": 1 }, souls: 5 },
  { id: "brew-hp-mid", potionId: "potion-hp-mid", materials: { [FRESH_HERB]: 2, "Gel de Slime": 2 }, souls: 20 },
  { id: "brew-hp-high", potionId: "potion-hp-high", materials: { [FRESH_HERB]: 4, "Polvo de Polilla": 2, "Gel de Slime": 3 }, souls: 60 },
  { id: "brew-antidote", potionId: "potion-antidote", materials: { [HERB]: 1, "Veneno de Serpiente": 1 }, souls: 10 },
  { id: "brew-mp", potionId: "potion-mp", materials: { [HERB]: 2, "Polvo de Polilla": 1 }, souls: 15 },
];
export const potionRecipesById = Object.fromEntries(potionRecipes.map((recipe) => [recipe.id, recipe])) as Record<string, PotionRecipe>;

// Materiales vendidos en la tienda (precio de compra en Almas; la venta está en materialEconomy.ts, siempre más baja).
export const herbOffers: Record<string, number> = { [HERB]: 8, [FRESH_HERB]: 20 };

// Tiers de pociones de vida de menor a mayor: el atajo Q gasta primero la más barata que haya.
export const potionsOfKind = (kind: PotionKind): PotionDefinition[] =>
  potions.filter((potion) => potion.kind === kind).sort((a, b) => a.fraction - b.fraction);

// Hierbas que sueltan las etapas de bosque y pantano (enemies.ts es de otro agente: el botín va por etapa).
const FOREST_STAGES = ["jura-forest", "jura-moth-glade", "jura-goblin-village", "jura-wolf-pack", "jura-swamp"];
const DEEP_STAGES = ["jura-wolf-pack", "jura-swamp"];
export const herbDropsForStage = (stageId: string, rng: () => number = Math.random): string[] => {
  if (!FOREST_STAGES.includes(stageId)) return [];
  const drops = [HERB];
  if (rng() < 0.5) drops.push(HERB);
  if (DEEP_STAGES.includes(stageId) && rng() < 0.3) drops.push(FRESH_HERB);
  return drops;
};
