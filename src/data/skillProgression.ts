import type { SkillEvolutionDefinition, SkillFusionRecipe } from "../types/game";
import { decimal } from "../utils/decimal";
import { chainEvolutionDefinitions } from "./skillChains";
import { skillsById } from "./skills";

export const practiceSkillsByEnemyId: Record<string, string[]> = {
  "common-slime": ["absorb-dissolve", "hunger", "regenerative-body", "sloth"],
  "goblin-scout": ["fighter", "survivor", "physical-resistance", "martial-master"],
  "horn-rabbit": ["seeker", "thrower", "spearhead", "traveler"],
  "giant-bat": ["sniper", "wind-transform", "bewilder", "suppressor"],
  "forest-wolf": ["shadow-striker", "ultra-smell", "murderer", "royal-beast"],
  "skeleton-soldier": ["reaper", "undead-body", "merciless", "villain"],
  "lizardman-scout": ["water-spirit", "scale-armor", "water-breathing", "fire-resistance", "reverser", "absolute-severance", "severer", "reflector"],
  "orc-soldier": ["berserker", "guardian", "wrath", "pride", "greed", "gourmand", "gourmet", "engorger", "oppressor", "usurper", "berserk"],
  "black-spider": ["observer"],
  "black-snake": ["pain-nullification"],
  "hell-moth": ["wind-spirit", "wind-transform", "seer"],
  "armored-beetle": ["earth-spirit", "body-armor", "unyielding"],
  hobgoblin: ["fighter", "commander"],
  ogre: ["ogre-berserker", "oppressor"],
  "lizardman-warrior": ["severer", "reflector"],
  "orc-officer": ["guardian", "wrath"],
  ifrit: ["ifrit-summon"],
};

// Devorar un enemigo da 1 de práctica a cada habilidad de su lista (Depredador de rango alto puede dar +1).
// Antes: 5 devoraciones (12 las poderosas) y todas las de la lista a la vez. Ahora cuesta 4 veces más (20 / 48) y
// las habilidades de la lista se desbloquean escalonadas (+25 % por posición, tope x2) para no regalar varias de golpe.
export const PRACTICE_BASE = 20;
const STRONG_PRACTICE = 48;
export const FRAGMENT_BASE_CHANCE = 0.08; // antes 30 %: devorar da un fragmento mucho menos a menudo
const strongPractice = ["martial-master", "royal-beast", "absolute-severance", "pride", "engorger", "severer"];
export const practiceRequiredProgress: Record<string, number> = {};
for (const list of Object.values(practiceSkillsByEnemyId)) {
  list.forEach((skillId, index) => {
    const required = strongPractice.includes(skillId) ? STRONG_PRACTICE : Math.round(PRACTICE_BASE * Math.min(2, 1 + 0.25 * index));
    practiceRequiredProgress[skillId] = Math.min(practiceRequiredProgress[skillId] ?? Infinity, required);
  });
}

export const skillFusionRecipes: SkillFusionRecipe[] = [
  { id: "fusion-battle-master", name: "Maestría de Batalla", description: "Fusiona Fighter y Martial Master.", requiredSkillIds: ["fighter", "martial-master"], outputSkillId: "battle-master", requiredFragments: { fighter: 2, "martial-master": 2 }, soulCost: decimal(250), requiredLabSkillId: "fusionist" },
  { id: "fusion-flame-immunity", name: "Núcleo de Inmunidad Ígnea", description: "Fusiona resistencia y cuerpo elemental.", requiredSkillIds: ["fire-resistance", "elemental-body"], outputSkillId: "flame-immunity", requiredFragments: { "fire-resistance": 2, "elemental-body": 2 }, soulCost: decimal(400), requiredLabSkillId: "fusionist" },
  { id: "fusion-advanced-analysis", name: "Análisis Avanzado", description: "Fusiona Gran Sabio y Analyst.", requiredSkillIds: ["great-sage", "analyst"], outputSkillId: "advanced-analysis", requiredFragments: { "great-sage": 2, analyst: 2 }, soulCost: decimal(500), requiredLabSkillId: "fusionist" },
  { id: "fusion-devouring-core", name: "Núcleo Devorador", description: "Fusiona Predator y Gluttony.", requiredSkillIds: ["predator", "gluttony"], outputSkillId: "devouring-core", requiredFragments: { predator: 3, gluttony: 3 }, soulCost: decimal(750), requiredLabSkillId: "fusionist" },
  // Recetas aproximadas (no salen tal cual de la novela).
  { id: "fusion-analytic-devourer", name: "Devorador Analítico", description: "Fusiona Gran Sabio y Depredador.", requiredSkillIds: ["great-sage", "predator"], outputSkillId: "analytic-devourer", requiredFragments: { "great-sage": 2, predator: 2 }, soulCost: decimal(900), requiredLabSkillId: "fusionist" },
  { id: "fusion-superior-regeneration", name: "Regeneración Superior", description: "Fusiona Healer y Cuerpo Regenerativo.", requiredSkillIds: ["healer", "regenerative-body"], outputSkillId: "superior-regeneration", requiredFragments: { healer: 2, "regenerative-body": 2 }, soulCost: decimal(450), requiredLabSkillId: "fusionist" },
  { id: "fusion-wind-shot", name: "Disparo del Viento", description: "Fusiona Sniper y Transformación de Viento.", requiredSkillIds: ["sniper", "wind-transform"], outputSkillId: "wind-shot", requiredFragments: { sniper: 2, "wind-transform": 2 }, soulCost: decimal(350), requiredLabSkillId: "fusionist" },
  { id: "fusion-assassin-art", name: "Arte del Asesino", description: "Fusiona Shadow Striker y Murderer.", requiredSkillIds: ["shadow-striker", "murderer"], outputSkillId: "assassin-art", requiredFragments: { "shadow-striker": 2, murderer: 2 }, soulCost: decimal(400), requiredLabSkillId: "fusionist" },
  { id: "fusion-iron-fortress", name: "Fortaleza de Hierro", description: "Fusiona Guardian y Armadura Corporal.", requiredSkillIds: ["guardian", "body-armor"], outputSkillId: "iron-fortress", requiredFragments: { guardian: 2, "body-armor": 2 }, soulCost: decimal(300), requiredLabSkillId: "fusionist" },
];

export const skillEvolutionDefinitions: SkillEvolutionDefinition[] = [
  { id: "evolve-predator-gluttony", fromSkillId: "predator", toSkillId: "gluttony", name: "Depredador Devorador", description: "Eleva Depredador a Gluttony y aumenta la captura.", requiredLevel: 8, soulCost: decimal(1000), materialCosts: { "Gel de Slime": 5, "Núcleo Ígneo": 1 } },
  { id: "evolve-gluttony-beelzebuth", fromSkillId: "gluttony", toSkillId: "beelzebuth", name: "Gula Absoluta", description: "Eleva Gluttony a Beelzebuth.", requiredLevel: 20, soulCost: decimal(5000), materialCosts: { "Gel de Slime": 10, "Colmillo de Lobo": 5 } },
  { id: "evolve-great-sage-raphael", fromSkillId: "great-sage", toSkillId: "raphael", name: "Gran Sabio Evolucionado", description: "Convierte Gran Sabio en Raphael.", requiredLevel: 12, soulCost: decimal(2000), materialCosts: { "Núcleo Ígneo": 3, "Núcleo de Orc Lord": 1 } },
  // Pecados capitales -> Soberanos (novela, mapeo pedido por el diseño del juego). Exigen derrotar al Orc Lord.
  { id: "evolve-pride-lucifer", fromSkillId: "pride", toSkillId: "lucifer", name: "Soberano del Orgullo", description: "Eleva Pride a Lucifer.", requiredLevel: 25, soulCost: decimal(8000), materialCosts: { "Núcleo Ígneo": 3, "Núcleo de Orc Lord": 2 }, requiredStageIds: ["jura-orc-lord"] },
  { id: "evolve-envy-satan", fromSkillId: "envy", toSkillId: "satan", name: "Soberano de la Envidia", description: "Eleva Envy a Satan.", requiredLevel: 25, soulCost: decimal(8000), materialCosts: { "Núcleo Ígneo": 3, "Núcleo de Orc Lord": 2 }, requiredStageIds: ["jura-orc-lord"] },
  { id: "evolve-wrath-samael", fromSkillId: "wrath", toSkillId: "samael", name: "Soberano de la Ira", description: "Eleva Wrath a Samael.", requiredLevel: 25, soulCost: decimal(8000), materialCosts: { "Núcleo Ígneo": 3, "Núcleo de Orc Lord": 2 }, requiredStageIds: ["jura-orc-lord"] },
  { id: "evolve-sloth-belphegor", fromSkillId: "sloth", toSkillId: "belphegor", name: "Soberano de la Pereza", description: "Eleva Sloth a Belphegor.", requiredLevel: 25, soulCost: decimal(8000), materialCosts: { "Núcleo Ígneo": 3, "Núcleo de Orc Lord": 2 }, requiredStageIds: ["jura-orc-lord"] },
  { id: "evolve-greed-mammon", fromSkillId: "greed", toSkillId: "mammon", name: "Soberano de la Codicia", description: "Eleva Greed a Mammon.", requiredLevel: 25, soulCost: decimal(8000), materialCosts: { "Núcleo Ígneo": 3, "Núcleo de Orc Lord": 2 }, requiredStageIds: ["jura-orc-lord"] },
  { id: "evolve-lust-asmodeus", fromSkillId: "lust", toSkillId: "asmodeus", name: "Soberano de la Lujuria", description: "Eleva Lust a Asmodeus.", requiredLevel: 25, soulCost: decimal(8000), materialCosts: { "Núcleo Ígneo": 3, "Núcleo de Orc Lord": 2 }, requiredStageIds: ["jura-orc-lord"] },
  // Otras evoluciones: Hunger -> Starved es de la novela; el resto son aproximaciones.
  { id: "evolve-hunger-starved", fromSkillId: "hunger", toSkillId: "starved", name: "Hambre Voraz", description: "Eleva Hambre a Starved.", requiredLevel: 10, soulCost: decimal(1500), materialCosts: { "Gel de Slime": 5, "Colmillo de Lobo": 2 } },
  { id: "evolve-healer-sage-healer", fromSkillId: "healer", toSkillId: "sage-healer", name: "Sabio Sanador", description: "Eleva Healer a Sabio Sanador.", requiredLevel: 10, soulCost: decimal(1800), materialCosts: { "Gel de Slime": 5, "Núcleo Ígneo": 1 } },
  { id: "evolve-black-ray-black-storm", fromSkillId: "black-ray", toSkillId: "black-storm", name: "Tormenta Negra", description: "Eleva Rayo Negro a Tormenta Negra.", requiredLevel: 12, soulCost: decimal(2200), materialCosts: { "Colmillo de Lobo": 5, "Núcleo Ígneo": 1 }, requiredStageIds: ["jura-wolf-lair"] },
  { id: "evolve-flame-breath-hellflare-breath", fromSkillId: "flame-breath", toSkillId: "hellflare-breath", name: "Aliento Infernal", description: "Eleva Aliento de Llamas a Aliento Infernal.", requiredLevel: 14, soulCost: decimal(2500), materialCosts: { "Núcleo Ígneo": 3 }, requiredStageIds: ["jura-ifrit-cavern"] },
  { id: "evolve-survivor-immortal", fromSkillId: "survivor", toSkillId: "immortal", name: "Inmortalidad", description: "Eleva Survivor a Inmortal.", requiredLevel: 15, soulCost: decimal(3000), materialCosts: { "Gel de Slime": 8, "Núcleo Ígneo": 2 } },
  { id: "evolve-reaper-soul-reaper", fromSkillId: "reaper", toSkillId: "soul-reaper", name: "Segador de Almas", description: "Eleva Reaper a Segador de Almas.", requiredLevel: 15, soulCost: decimal(3000), materialCosts: { "Colmillo de Lobo": 5, "Núcleo Ígneo": 2 } },
  ...chainEvolutionDefinitions,
];

export const skillFusionRecipesById = Object.fromEntries(skillFusionRecipes.map((recipe) => [recipe.id, recipe])) as Record<string, SkillFusionRecipe>;
export const skillEvolutionDefinitionsById = Object.fromEntries(skillEvolutionDefinitions.map((definition) => [definition.id, definition])) as Record<string, SkillEvolutionDefinition>;

// Rutas completas desde una habilidad hasta una definitiva (cada ruta = lista de pasos). Las definitivas son opcionales.
export const evolutionRoutes = (skillId: string, seen: string[] = []): SkillEvolutionDefinition[][] => {
  if (seen.includes(skillId)) return [];
  return skillEvolutionDefinitions.filter((step) => step.fromSkillId === skillId).flatMap((step) => {
    const rest = skillsById[step.toSkillId]?.category === "ultimate" ? [] : evolutionRoutes(step.toSkillId, [...seen, skillId]);
    return skillsById[step.toSkillId]?.category === "ultimate" ? [[step]] : rest.map((route) => [step, ...route]);
  });
};
