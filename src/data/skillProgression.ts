import type { SkillEvolutionDefinition, SkillFusionRecipe } from "../types/game";
import { decimal } from "../utils/decimal";

export const practiceSkillsByEnemyId: Record<string, string[]> = {
  "common-slime": ["absorb-dissolve", "hunger", "regenerative-body", "sloth"],
  "goblin-scout": ["fighter", "survivor", "physical-resistance", "martial-master"],
  "horn-rabbit": ["seeker", "thrower", "spearhead", "traveler"],
  "giant-bat": ["sniper", "wind-transform", "bewilder", "suppressor"],
  "forest-wolf": ["shadow-striker", "ultra-smell", "murderer", "royal-beast"],
  "skeleton-soldier": ["reaper", "undead-body", "merciless", "villain"],
  "lizardman-scout": ["scale-armor", "water-breathing", "fire-resistance", "reverser", "absolute-severance", "severer", "reflector"],
  "orc-soldier": ["berserker", "guardian", "wrath", "pride", "greed", "gourmand", "gourmet", "engorger", "oppressor", "usurper", "berserk"],
  "black-spider": ["observer"],
  "black-snake": ["pain-nullification"],
  "hell-moth": ["wind-transform", "seer"],
  "armored-beetle": ["body-armor", "unyielding"],
  hobgoblin: ["fighter", "commander"],
  ogre: ["ogre-berserker", "oppressor"],
  "lizardman-warrior": ["severer", "reflector"],
  "orc-officer": ["guardian", "wrath"],
};

// Devorar un enemigo da 1 de práctica a cada habilidad de su lista; las poderosas piden más.
const STRONG_PRACTICE = 12;
const strongPractice = ["martial-master", "royal-beast", "absolute-severance", "pride", "engorger", "severer"];
export const practiceRequiredProgress: Record<string, number> = Object.fromEntries(
  [...new Set(Object.values(practiceSkillsByEnemyId).flat())].map((skillId) => [skillId, strongPractice.includes(skillId) ? STRONG_PRACTICE : 5]),
);

export const skillFusionRecipes: SkillFusionRecipe[] = [
  { id: "fusion-battle-master", name: "Maestría de Batalla", description: "Fusiona Fighter y Martial Master.", requiredSkillIds: ["fighter", "martial-master"], outputSkillId: "battle-master", requiredFragments: { fighter: 2, "martial-master": 2 }, soulCost: decimal(250), requiredLabSkillId: "fusionist" },
  { id: "fusion-flame-immunity", name: "Núcleo de Inmunidad Ígnea", description: "Fusiona resistencia y cuerpo elemental.", requiredSkillIds: ["fire-resistance", "elemental-body"], outputSkillId: "flame-immunity", requiredFragments: { "fire-resistance": 2, "elemental-body": 2 }, soulCost: decimal(400), requiredLabSkillId: "fusionist" },
  { id: "fusion-advanced-analysis", name: "Análisis Avanzado", description: "Fusiona Gran Sabio y Analyst.", requiredSkillIds: ["great-sage", "analyst"], outputSkillId: "advanced-analysis", requiredFragments: { "great-sage": 2, analyst: 2 }, soulCost: decimal(500), requiredLabSkillId: "fusionist" },
  { id: "fusion-devouring-core", name: "Núcleo Devorador", description: "Fusiona Predator y Gluttony.", requiredSkillIds: ["predator", "gluttony"], outputSkillId: "devouring-core", requiredFragments: { predator: 3, gluttony: 3 }, soulCost: decimal(750), requiredLabSkillId: "fusionist" },
];

export const skillEvolutionDefinitions: SkillEvolutionDefinition[] = [
  { id: "evolve-predator-gluttony", fromSkillId: "predator", toSkillId: "gluttony", name: "Depredador Devorador", description: "Eleva Depredador a Gluttony y aumenta la captura.", requiredLevel: 8, soulCost: decimal(1000), materialCosts: { "Gel de Slime": 5, "Núcleo Ígneo": 1 } },
  { id: "evolve-gluttony-beelzebuth", fromSkillId: "gluttony", toSkillId: "beelzebuth", name: "Gula Absoluta", description: "Eleva Gluttony a Beelzebuth.", requiredLevel: 20, soulCost: decimal(5000), materialCosts: { "Gel de Slime": 10, "Colmillo de Lobo": 5 } },
  { id: "evolve-great-sage-raphael", fromSkillId: "great-sage", toSkillId: "raphael", name: "Gran Sabio Evolucionado", description: "Convierte Gran Sabio en Raphael.", requiredLevel: 12, soulCost: decimal(2000), materialCosts: { "Núcleo Ígneo": 3, "Núcleo de Orc Lord": 1 } },
];

export const skillFusionRecipesById = Object.fromEntries(skillFusionRecipes.map((recipe) => [recipe.id, recipe])) as Record<string, SkillFusionRecipe>;
export const skillEvolutionDefinitionsById = Object.fromEntries(skillEvolutionDefinitions.map((definition) => [definition.id, definition])) as Record<string, SkillEvolutionDefinition>;
