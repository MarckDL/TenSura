import type { SkillEvolutionDefinition, SkillFusionRecipe } from "../types/game";
import { decimal } from "../utils/decimal";
import { chainEvolutionDefinitions } from "./skillChains";
import { skillsById } from "./skills";
import { hardenEvolution } from "./ultimateGates";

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
  // Fuentes aseguradas [A] (sin azar): habilidades base de cadenas a definitiva que antes solo salían del cuestionario o de un robo.
  // Un enemigo distinto por habilidad, de caps. 3-12 (rejugables), con más práctica cuanto más tardío (ver assuredPractice).
  "orc-archer": ["predator"], "dwargon-ruffian": ["cook"], "ogre-shaman": ["healer"], "dwarf-royal-guard": ["creator"],
  "tear-clown": ["degenerate"], "guild-ranger": ["analyst"], "ramiris-warden": ["researcher"], "falmuth-mage": ["mathematician"],
  "clayman-sorcerer": ["fusionist"], "clayman-puppet": ["tuner"], "edward-sage": ["great-sage"], "carrillon-talon": ["musician"],
};

// Práctica necesaria de las fuentes aseguradas: crece con el capítulo del enemigo (30 en el cap. 5 hasta 66 en el 12).
const assuredPractice: Record<string, number> = {
  predator: 30, cook: 30, healer: 36, creator: 40, degenerate: 44, analyst: 48, researcher: 52, mathematician: 56, fusionist: 60, tuner: 60, "great-sage": 64, musician: 66,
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

for (const [skillId, required] of Object.entries(assuredPractice)) practiceRequiredProgress[skillId] = required;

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

const baseEvolutionDefinitions: SkillEvolutionDefinition[] = [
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

// Línea secreta de los Manas [A]: en la novela Raphael recibe el nombre «Ciel» y despierta como Manas (voluntad propia).
// Aquí exige las definitivas base, a Leon (cap. 14) y se revela al presenciar a Veldora en el Laberinto (cap. 13).
const manasEvolution: SkillEvolutionDefinition = {
  id: "evolve-raphael-ciel-manas", fromSkillId: "raphael", toSkillId: "ciel-manas", name: "Despertar del Manas",
  description: "Raphael despierta voluntad propia y se convierte en Ciel, Manas de la Sabiduría.", requiredLevel: 52, soulCost: decimal(800000),
  materialCosts: { "Bala Demoníaca": 4, "Sello Sagrado": 4, "Corona Dorada": 2, "Cetro de Luminus": 2, "Núcleo de Zegion": 4 },
  requiredStageIds: ["leon-throne"], requiredSkillIds: ["beelzebuth", "uriel", "veldora-storm"], secret: { revealStageId: "labyrinth-veldora" },
};

// Más Manas [A]. Fuentes: Manas = habilidad con ego propio (Wikipedia/fandom sobre Ciel); «Manas: Michael» (Michael, habilidad definitiva de Lucia/Veldanava) aparece en fuentes secundarias y no lo verifiqué en la novela;
// Lucifer y Logos son invención del juego. Cada uno consume su definitiva (distinta de las que exige Ciel, para no bloquearse entre sí), pide un jefe de cap. <= 14 y se revela en otro hito.
const extraManas: SkillEvolutionDefinition[] = [
  { id: "evolve-raguel-michael-manas", fromSkillId: "raguel", toSkillId: "michael-manas", name: "Despertar del Manas de la Justicia", description: "Raguel despierta voluntad propia y se convierte en Michael, Manas de la Justicia.", requiredLevel: 50, soulCost: decimal(600000),
    materialCosts: { "Corona Dorada": 3, "Esencia de Luna Sagrada": 3, "Sello Sagrado": 6, "Núcleo de Zegion": 3 }, requiredStageIds: ["leon-throne"], requiredSkillIds: ["uriel"], secret: { revealStageId: "leon-throne" } },
  { id: "evolve-lucifer-lucifer-manas", fromSkillId: "lucifer", toSkillId: "lucifer-manas", name: "Despertar del Manas del Orgullo", description: "Lucifer despierta voluntad propia y se convierte en el Manas del Orgullo.", requiredLevel: 53, soulCost: decimal(700000),
    materialCosts: { "Corazón de Milim": 2, "Escama Carmesí": 6, "Núcleo de Zegion": 3, "Bala Demoníaca": 3 }, requiredStageIds: ["labyrinth-veldora"], requiredSkillIds: ["samael"], secret: { revealStageId: "walpurgis-milim" } },
  { id: "evolve-logos-calculator-logos-manas", fromSkillId: "logos-calculator", toSkillId: "logos-manas", name: "Despertar del Manas del Cálculo", description: "Logos despierta voluntad propia y se convierte en el Manas del Cálculo.", requiredLevel: 54, soulCost: decimal(750000),
    materialCosts: { "Hebilla Dorada": 4, "Núcleo de Zegion": 6, "Bala Demoníaca": 5, "Corona Dorada": 2 }, requiredStageIds: ["leon-throne"], requiredSkillIds: ["absolute-inversion"], secret: { revealStageId: "council-hall" } },
];

export const skillEvolutionDefinitions: SkillEvolutionDefinition[] = [...baseEvolutionDefinitions.map(hardenEvolution), manasEvolution, ...extraManas];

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
