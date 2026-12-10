import type { RecipeDefinition } from "../types/game";
import { decimal } from "../utils/decimal";

const recipe = (definition: Omit<RecipeDefinition, "soulCost"> & { soulCost: number }): RecipeDefinition => ({
  ...definition,
  soulCost: decimal(definition.soulCost),
});

export const recipes: RecipeDefinition[] = [
  recipe({ id: "gel-sigil", name: "Sello de Gel", description: "Concentra gel y energia vital en un accesorio resistente.", requiredLevel: 1, requiredEnemyId: "common-slime", soulCost: 20, materialCosts: { "Gel de Slime": 3, "Cuerno de Conejo": 1 }, outputItemId: "crafted-gel-sigil", outputQuantity: 1 }),
  recipe({ id: "goblin-blade", name: "Espada Goblin Reforzada", description: "Refuerza una hoja goblin con piel de orc.", requiredLevel: 8, requiredEnemyId: "orc-soldier", soulCost: 50, materialCosts: { "Oreja Goblin": 3, "Piel de Orc": 1 }, outputItemId: "crafted-goblin-blade", outputQuantity: 1 }),
  recipe({ id: "rabbit-greaves", name: "Grebas del Conejo Veloz", description: "Combina membranas y cuernos para crear equipo ligero.", requiredLevel: 3, requiredEnemyId: "giant-bat", soulCost: 40, materialCosts: { "Cuerno de Conejo": 2, "Membrana de Ala": 2 }, outputItemId: "crafted-rabbit-greaves", outputQuantity: 1 }),
  recipe({ id: "bone-armor", name: "Armadura de Hueso Reforzada", description: "Une huesos antiguos con piel curtida para formar una defensa solida.", requiredLevel: 4, requiredEnemyId: "skeleton-soldier", soulCost: 60, materialCosts: { "Hueso Antiguo": 4, "Piel de Orc": 2 }, outputItemId: "crafted-bone-armor", outputQuantity: 1 }),
  recipe({ id: "scale-mail", name: "Armadura de Malla Escamada", description: "Forma una malla flexible con escamas y membranas resistentes.", requiredLevel: 5, requiredEnemyId: "lizardman-scout", soulCost: 80, materialCosts: { "Escama Lizardman": 3, "Membrana de Ala": 1 }, outputItemId: "crafted-scale-mail", outputQuantity: 1 }),
  recipe({ id: "wolf-bow", name: "Arco de Colmillo de Lobo", description: "Construye un arco veloz con piel y colmillos de lobo.", requiredLevel: 8, requiredEnemyId: "leader-wolf", soulCost: 100, materialCosts: { "Piel de Lobo": 3, "Colmillo de Lobo": 1 }, outputItemId: "crafted-wolf-bow", outputQuantity: 1 }),
  recipe({ id: "orc-relic", name: "Reliquia del Orc Lord", description: "Fusiona dos nucleos y piel de orc en una reliquia de gran poder.", requiredLevel: 18, requiredEnemyId: "geld", soulCost: 300, materialCosts: { "Piel de Orc": 5, "Núcleo Ígneo": 1, "Núcleo de Orc Lord": 1 }, outputItemId: "crafted-orc-relic", outputQuantity: 1 }),
  recipe({ id: "magicule-staff", name: "Bastón de Magículas", description: "Un bastón vivo que crece con las magículas de su dueño.", requiredLevel: 10, requiredEnemyId: "hell-moth", soulCost: 150, materialCosts: { "Gel de Slime": 6, "Núcleo Ígneo": 1 }, outputItemId: "crafted-magicule-staff", outputQuantity: 1 }),
  recipe({ id: "living-robe", name: "Túnica Viva", description: "Una túnica que bebe magículas y las devuelve como reserva de MP.", requiredLevel: 14, requiredEnemyId: "black-spider", soulCost: 260, materialCosts: { "Seda de Araña": 8, "Núcleo Ígneo": 1 }, outputItemId: "crafted-living-robe", outputQuantity: 1 }),
  recipe({ id: "resonant-amulet", name: "Amuleto Resonante", description: "Un amuleto que resuena con la MAG de su portador.", requiredLevel: 20, requiredEnemyId: "ifrit", soulCost: 450, materialCosts: { "Gel de Slime": 10, "Núcleo Ígneo": 3 }, outputItemId: "crafted-resonant-amulet", outputQuantity: 1 }),
  recipe({ id: "sage-staff", name: "Bastón del Sabio", description: "Un bastón vivo forjado con el núcleo del Orc Lord.", requiredLevel: 25, requiredEnemyId: "geld", soulCost: 700, materialCosts: { "Núcleo de Orc Lord": 1, "Núcleo Ígneo": 3, "Gel de Slime": 10 }, outputItemId: "crafted-sage-staff", outputQuantity: 1 }),
  recipe({ id: "hellflare-wand", name: "Varita de Llama Infernal", description: "Un núcleo ígneo vivo engastado en una varita.", requiredLevel: 30, requiredEnemyId: "geld", soulCost: 1200, materialCosts: { "Núcleo Ígneo": 8, "Núcleo de Orc Lord": 2 }, outputItemId: "crafted-hellflare-wand", outputQuantity: 1 }),
];

export const recipesById = Object.fromEntries(recipes.map((definition) => [definition.id, definition])) as Record<string, RecipeDefinition>;
