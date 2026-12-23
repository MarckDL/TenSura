import type { SkillDefinition } from "../types/game";
import { decimal } from "../utils/decimal";
import { multi, resist, skillEffectPatches, stat } from "./skillEffects";
import { chainPatches, chainSkills } from "./skillChains";
import { mechanicPatches } from "./skillMechanics";

type SkillOptions = Partial<Pick<SkillDefinition, "actionType" | "mpCost" | "cooldownTurns" | "power" | "element" | "combatEffect" | "runtimeEffectId" | "effectDescription" | "acquisitionDescription" | "testScenario">>;
type SkillInput = Omit<SkillDefinition, "epBonus" | keyof SkillOptions> & SkillOptions & { epBonus?: number };

const skill = (definition: SkillInput): SkillDefinition => ({
  ...definition,
  actionType: definition.actionType ?? (definition.category === "unique" ? "active" : "passive"),
  mpCost: decimal(definition.mpCost ?? 0),
  cooldownTurns: definition.cooldownTurns ?? 0,
  power: decimal(definition.power ?? 0),
  epBonus: decimal(definition.epBonus ?? 0),
  effectDescription: definition.effectDescription ?? definition.description,
  acquisitionDescription: definition.acquisitionDescription ?? "Se obtiene mediante el flujo de contenido correspondiente.",
  testScenario: definition.testScenario ?? "Probar esta habilidad contra el muñeco de entrenamiento.",
});

const support = (
  id: string,
  name: string,
  description: string,
  compatibilityTags: string[],
  options: SkillOptions = {},
): SkillDefinition =>
  skill({
    id,
    name,
    category: "support",
    origin: "reincarnation",
    description,
    compatibilityTags,
    quizEligible: false,
    baseWeight: 0,
    implemented: false,
    ...options,
  });

const intrinsic = (
  id: string,
  name: string,
  description: string,
  compatibilityTags: string[],
  options: SkillOptions = {},
): SkillDefinition =>
  skill({
    id,
    name,
    category: "intrinsic",
    origin: "race",
    description,
    compatibilityTags,
    quizEligible: false,
    baseWeight: 0,
    implemented: false,
    ...options,
  });

const unique = (
  id: string,
  name: string,
  description: string,
  compatibilityTags: string[],
  options: Partial<Pick<SkillDefinition, "quizEligible" | "baseWeight" | "origin" | "implemented">> & SkillOptions = {},
): SkillDefinition =>
  skill({
    id,
    name,
    category: "unique",
    origin: options.origin ?? "character",
    description,
    compatibilityTags,
    quizEligible: options.quizEligible ?? false,
    baseWeight: options.baseWeight ?? 0,
    implemented: options.implemented ?? false,
    ...options,
  });

const ultimate = (id: string, name: string, description: string, compatibilityTags: string[]): SkillDefinition =>
  ({ ...unique(id, name, description, compatibilityTags, { origin: "evolution" }), category: "ultimate" as const });

export const skills: SkillDefinition[] = [
  support("physical-resistance", "Resistencia Física", "Reduce el daño físico recibido.", ["resilience", "strength"]),
  support("fire-resistance", "Resistencia al Fuego", "Reduce el daño y la duración de efectos de fuego.", ["fire", "elemental"]),
  support("regenerative-body", "Cuerpo Regenerativo", "Mejora la recuperación y la resistencia ante venenos.", ["resilience", "nature"]),

  unique("absolute-severance", "Absolute Severance", "Corte que ignora defensas convencionales.", ["strength", "shadow"]),
  unique("analyst", "Analyst", "Procesa información y detecta patrones de habilidades.", ["magic", "spirit"], { quizEligible: true, baseWeight: 5, origin: "reincarnation" }),
  unique("berserk", "Berserk", "Convierte el daño recibido en potencia ofensiva.", ["strength", "resilience"]),
  unique("berserker", "Berserker", "Aumenta el rendimiento físico a costa del control.", ["strength", "resilience"]),
  unique("bewilder", "Bewilder", "Distorsiona la percepción del objetivo.", ["magic", "shadow"]),
  unique("chosen-one", "Chosen One", "Atrae oportunidades y favorece resultados improbables.", ["adaptable", "spirit"]),
  unique("commander", "Commander", "Mejora el rendimiento de aliados bajo una estrategia común.", ["community", "craft"]),
  unique("cook", "Cook", "Convierte materiales y recursos en efectos temporales.", ["craft", "adaptable"], { quizEligible: true, baseWeight: 4, origin: "reincarnation" }),
  unique("creator", "Creator", "Construye soluciones a partir de información y recursos.", ["craft", "magic"], { quizEligible: true, baseWeight: 3, origin: "reincarnation" }),
  unique("degenerate", "Degenerate", "Intercambia y combina propiedades de habilidades.", ["magic", "fusion"], { quizEligible: true, baseWeight: 4, origin: "reincarnation" }),
  unique("divine-berserker", "Divine Berserker", "Forma superior de furia y potencia física.", ["strength", "spirit"]),
  unique("engorger", "Engorger", "Aumenta el poder al consumir recursos o enemigos.", ["predator", "hunger"]),
  unique("envy", "Envy", "Copia temporalmente propiedades del objetivo observado.", ["predator", "shadow"]),
  unique("falsifier", "Falsifier", "Altera la información percibida por otros seres.", ["magic", "shadow"]),
  unique("fighter", "Fighter", "Optimiza técnicas de combate físico.", ["strength", "agility"]),
  unique("fusionist", "Fusionist", "Facilita fusiones entre habilidades compatibles.", ["fusion", "magic"], { quizEligible: true, baseWeight: 2, origin: "reincarnation" }),
  unique("gluttony", "Gluttony", "Evolución de una habilidad de consumo y análisis.", ["predator", "hunger"], { origin: "evolution" }),
  { ...unique("beelzebuth", "Beelzebuth", "Evolución final de Gluttony: devora y devasta con energía oscura.", ["predator", "hunger", "dark"], { origin: "evolution" }), category: "ultimate" as const },
  ultimate("raphael", "Raphael, Señor de la Sabiduría", "Gran Sabio evolucionado: análisis, predicción y optimización absolutos.", ["magic", "spirit", "adaptable"]),
  unique("battle-master", "Battle Master", "Combina tecnica, fuerza y precision en combate fisico.", ["strength", "agility"], { origin: "fusion" }),
  unique("flame-immunity", "Inmunidad a las Llamas", "Anula completamente el dano de fuego.", ["fire", "elemental"], { origin: "fusion", actionType: "passive" }),
  unique("advanced-analysis", "Advanced Analysis", "Fusiona analisis, calculo y observacion en un unico proceso.", ["magic", "spirit"], { origin: "fusion", actionType: "passive" }),
  unique("devouring-core", "Devouring Core", "Nucleo especializado en consumir y almacenar habilidades.", ["predator", "hunger", "fusion"], { origin: "fusion" }),
  unique("godly-craftsman", "Godly Craftsman", "Forja objetos de rango excepcional.", ["craft", "stone"], { origin: "evolution" }),
  unique("gourmand", "Gourmand", "Obtiene beneficios al consumir materiales especiales.", ["predator", "hunger"]),
  unique("gourmet", "Gourmet", "Analiza y transforma propiedades de alimentos y recursos.", ["craft", "adaptable"]),
  unique("great-sage", "Gran Sabio", "Analiza información, calcula probabilidades y aconseja al usuario.", ["magic", "spirit", "adaptable"], { quizEligible: true, baseWeight: 9, origin: "reincarnation", implemented: true }),
  unique("greed", "Greed", "Convierte deseos y posesiones en poder.", ["hunger", "strength"]),
  unique("guardian", "Guardian", "Protege al usuario o a un aliado elegido.", ["resilience", "spirit"], { quizEligible: true, baseWeight: 4, origin: "reincarnation" }),
  unique("healer", "Healer", "Acelera la recuperación de heridas y estados negativos.", ["nature", "spirit"], { quizEligible: true, baseWeight: 4, origin: "reincarnation" }),
  unique("infinity-prison", "Infinity Prison", "Sella objetivos y mantiene espacios aislados.", ["spirit", "shadow"], { origin: "character" }),
  unique("lust", "Lust", "Manipula deseos, vínculos y vitalidad.", ["shadow", "spirit"]),
  unique("martial-master", "Martial Master", "Domina técnicas de combate cuerpo a cuerpo.", ["strength", "agility"]),
  unique("mathematician", "Mathematician", "Optimiza cálculos, trayectorias y decisiones.", ["magic", "adaptable"], { quizEligible: true, baseWeight: 3, origin: "reincarnation" }),
  unique("merciless", "Merciless", "Convierte la intención de matar en presión ofensiva.", ["strength", "shadow"]),
  unique("murderer", "Murderer", "Mejora ataques dirigidos contra objetivos vulnerables.", ["shadow", "predator"]),
  unique("musician", "Musician", "Usa sonido y ritmo para alterar estados.", ["spirit", "magic"], { quizEligible: true, baseWeight: 2, origin: "reincarnation" }),
  unique("observer", "Observer", "Registra información sobre el entorno y sus habitantes.", ["magic", "adaptable"], { quizEligible: true, baseWeight: 5, origin: "reincarnation" }),
  unique("oppressor", "Oppressor", "Reduce la capacidad de respuesta de enemigos inferiores.", ["strength", "shadow"]),
  unique("pain-nullification", "Anulación del Dolor", "Elimina la percepción del dolor y permite continuar actuando.", ["resilience", "strength"], { quizEligible: true, baseWeight: 7, origin: "reincarnation" }),
  unique("predator", "Depredador", "Consume, almacena y analiza objetivos y habilidades.", ["predator", "hunger", "adaptable"], { quizEligible: true, baseWeight: 9, origin: "reincarnation", implemented: true }),
  unique("pride", "Pride", "Aumenta el poder al imponerse sobre oponentes.", ["strength", "shadow"]),
  unique("reaper", "Reaper", "Inflige daño a la energía vital y espiritual.", ["undead", "shadow"]),
  unique("reflector", "Reflector", "Devuelve ataques bajo condiciones específicas.", ["resilience", "magic"]),
  unique("reverser", "Reverser", "Invierte una propiedad o dirección de un efecto.", ["magic", "adaptable"]),
  unique("researcher", "Researcher", "Investiga sistemas, materiales y habilidades desconocidas.", ["magic", "craft"], { quizEligible: true, baseWeight: 3, origin: "reincarnation" }),
  unique("royal-beast", "Royal Beast", "Despierta un potencial superior de bestia mágica.", ["beast", "strength"], { origin: "evolution" }),
  unique("seeker", "Seeker", "Encuentra objetivos, rutas y oportunidades ocultas.", ["agility", "adaptable"], { quizEligible: true, baseWeight: 4, origin: "reincarnation" }),
  unique("seer", "Seer", "Percibe posibilidades y señales del futuro cercano.", ["spirit", "magic"], { quizEligible: true, baseWeight: 3, origin: "reincarnation" }),
  unique("severer", "Severer", "Corta vínculos mágicos y defensas especiales.", ["strength", "magic"]),
  unique("shadow-striker", "Shadow Striker", "Ataca desde puntos ciegos y sombras.", ["shadow", "agility"]),
  unique("sloth", "Sloth", "Ahorra energía y manipula la inercia de los objetivos.", ["resilience", "shadow"]),
  unique("sniper", "Sniper", "Mejora precisión y daño a distancia.", ["agility", "sky"]),
  unique("spearhead", "Spearhead", "Concentra poder en ataques de penetración.", ["strength", "agility"]),
  unique("starved", "Starved", "Desarrolla poder mediante hambre y consumo.", ["hunger", "predator"], { origin: "character" }),
  unique("suppressor", "Suppressor", "Reduce la activación de poderes del oponente.", ["magic", "shadow"]),
  unique("survivor", "Survivor", "Aumenta las probabilidades de resistir situaciones extremas.", ["resilience", "adaptable"], { quizEligible: true, baseWeight: 5, origin: "reincarnation" }),
  unique("thrower", "Thrower", "Mejora el uso de proyectiles y objetos lanzados.", ["agility", "strength"], { quizEligible: true, baseWeight: 2, origin: "reincarnation" }),
  unique("traveler", "Traveler", "Facilita desplazamiento, orientación y adaptación a entornos nuevos.", ["adaptable", "agility"], { quizEligible: true, baseWeight: 5, origin: "reincarnation" }),
  unique("tuner", "Tuner", "Ajusta propiedades de habilidades y objetos.", ["craft", "magic"], { quizEligible: true, baseWeight: 2, origin: "reincarnation" }),
  unique("unyielding", "Unyielding", "Mantiene la voluntad y el cuerpo ante condiciones críticas.", ["resilience", "strength"], { quizEligible: true, baseWeight: 3, origin: "reincarnation" }),
  unique("usurper", "Usurper", "Toma control de capacidades bajo condiciones especiales.", ["shadow", "predator"]),
  unique("villain", "Villain", "Convierte la hostilidad y el miedo en presión sobre enemigos.", ["shadow", "strength"]),
  unique("wrath", "Wrath", "Aumenta el poder según la ira acumulada.", ["strength", "resilience"]),
  unique("black-ray", "Rayo Negro", "Descarga oscura obtenida al derrotar al Líder Lobo.", ["dark", "magic"], { origin: "boss", implemented: true }),
  unique("cloning", "Clonación", "Crea duplicados temporales durante el combate.", ["magic", "spirit"], { origin: "boss", implemented: true }),

  // Evoluciones nombradas (solo se obtienen evolucionando la habilidad origen, ver skillProgression.ts).
  ultimate("lucifer", "Lucifer", "Soberano del Orgullo: evolución final de Pride.", ["strength", "shadow"]),
  ultimate("satan", "Satan", "Soberano de la Envidia: evolución final de Envy.", ["predator", "shadow"]),
  ultimate("samael", "Samael", "Soberano de la Ira: evolución final de Wrath.", ["strength", "resilience"]),
  ultimate("belphegor", "Belphegor", "Soberano de la Pereza: evolución final de Sloth.", ["resilience", "shadow"]),
  ultimate("mammon", "Mammon", "Soberano de la Codicia: evolución final de Greed.", ["hunger", "strength"]),
  ultimate("asmodeus", "Asmodeus", "Soberano de la Lujuria: evolución final de Lust.", ["shadow", "spirit"]),
  unique("sage-healer", "Sabio Sanador", "Curación mayor: evolución de Healer.", ["nature", "spirit"], { origin: "evolution" }),
  unique("black-storm", "Tormenta Negra", "Evolución del Rayo Negro: descarga oscura en área.", ["dark", "magic"], { origin: "evolution" }),
  unique("hellflare-breath", "Aliento Infernal", "Evolución del Aliento de Llamas: fuego que quiebra defensas.", ["fire", "elemental"], { origin: "evolution" }),
  unique("immortal", "Inmortal", "Evolución de Survivor: resistir a la muerte y regenerarse.", ["resilience", "adaptable"], { origin: "evolution" }),
  unique("soul-reaper", "Segador de Almas", "Evolución de Reaper: siega la vida y la absorbe.", ["undead", "shadow"], { origin: "evolution" }),

  // Cadenas hacia definitivas de las habilidades del quiz (ver skillChains.ts).
  ...chainSkills.map((entry) => entry.category === "ultimate" ? ultimate(entry.id, entry.name, entry.description, entry.tags) : unique(entry.id, entry.name, entry.description, entry.tags, { origin: "evolution" })),

  // Recetas de fusión con resultado fijo (ver skillFusionRecipes).
  unique("analytic-devourer", "Devorador Analítico", "Fusión de Gran Sabio y Depredador: analiza y devora.", ["magic", "predator"], { origin: "fusion", actionType: "passive" }),
  unique("superior-regeneration", "Regeneración Superior", "Fusión de Healer y Cuerpo Regenerativo.", ["nature", "resilience"], { origin: "fusion", actionType: "passive" }),
  unique("wind-shot", "Disparo del Viento", "Fusión de Sniper y Transformación de Viento.", ["agility", "sky"], { origin: "fusion" }),
  unique("assassin-art", "Arte del Asesino", "Fusión de Shadow Striker y Murderer.", ["shadow", "agility"], { origin: "fusion" }),
  unique("iron-fortress", "Fortaleza de Hierro", "Fusión de Guardian y Armadura Corporal.", ["resilience", "strength"], { origin: "fusion", actionType: "passive" }),

  intrinsic("ifrit-summon", "Invocar a Ifrit", "Llama a un espíritu de fuego para que luche a tu lado.", ["fire", "spirit"], { actionType: "spirit" }),
  intrinsic("wind-spirit", "Espíritu del Viento", "Los espíritus del viento aceleran a tu equipo.", ["sky", "spirit"], { actionType: "spirit" }),
  intrinsic("water-spirit", "Espíritu del Agua", "Los espíritus del agua restauran tu cuerpo.", ["water", "spirit"], { actionType: "spirit" }),
  intrinsic("earth-spirit", "Espíritu de la Tierra", "Los espíritus de la tierra endurecen a tu equipo.", ["stone", "spirit"], { actionType: "spirit" }),
  intrinsic("human-adaptability", "Adaptabilidad Humana", "Aumenta la capacidad de aprender y adaptarse.", ["adaptable"]),
  intrinsic("goblin-vitality", "Vitalidad Goblin", "Mejora la resistencia física básica.", ["strength", "resilience"]),
  intrinsic("absorb-dissolve", "Absorción y Disolución", "Permite absorber y disolver materiales compatibles.", ["amorphous", "magic"]),
  intrinsic("undead-body", "Cuerpo No-muerto", "Reduce la dependencia de funciones biológicas normales.", ["undead", "resilience"]),
  intrinsic("ultra-smell", "Olfato Ultrasónico", "Detecta presencias y rastros a gran distancia.", ["beast", "predator"]),
  intrinsic("thought-communication", "Comunicación Mental", "Permite transmitir pensamientos a objetivos compatibles.", ["spirit", "magic"]),
  intrinsic("scale-armor", "Armadura de Escamas", "Reduce el daño físico recibido.", ["reptile", "resilience"]),
  intrinsic("water-breathing", "Respiración Acuática", "Permite actuar bajo el agua sin penalización.", ["water", "reptile"]),
  intrinsic("body-armor", "Armadura Corporal", "Refuerza la defensa natural del cuerpo.", ["strength", "resilience"]),
  intrinsic("hunger", "Hambre", "Convierte el consumo de recursos en energía.", ["hunger", "predator"]),
  intrinsic("ogre-berserker", "Furia de Ogre", "Aumenta temporalmente la fuerza al recibir daño.", ["strength", "resilience"]),
  intrinsic("spirit-communication", "Comunicación Espiritual", "Percibe y responde a entidades espirituales.", ["spirit", "magic"]),
  intrinsic("magic-sense", "Percepción Mágica", "Detecta concentraciones y flujos de magia.", ["magic", "spirit"]),
  intrinsic("beast-transformation", "Transformación Bestial", "Permite adoptar una forma bestial más poderosa.", ["beast", "strength"]),
  intrinsic("wind-transform", "Transformación de Viento", "Manipula el viento para desplazarse y atacar.", ["sky", "agility"]),
  intrinsic("ultrasonic-waves", "Ondas Ultrasónicas", "Genera ondas de presión y sonido.", ["sky", "magic"]),
  intrinsic("blood-mist", "Niebla de Sangre", "Permite dispersar parcialmente el cuerpo y evitar ataques.", ["undead", "shadow"]),
  intrinsic("charm", "Encanto", "Afecta la percepción y voluntad de objetivos susceptibles.", ["shadow", "spirit"]),
  intrinsic("magic-resistance", "Resistencia Mágica", "Reduce el daño y efectos de habilidades mágicas.", ["magic", "spirit"]),
  intrinsic("material-creation", "Creación Material", "Crea objetos simples usando energía y materiales.", ["craft", "magic"]),
  intrinsic("possess", "Posesión", "Permite influir o habitar cuerpos compatibles.", ["spirit", "shadow"]),
  intrinsic("dragon-skin", "Piel de Dragón", "Reduce drásticamente el daño físico.", ["resilience", "elemental"]),
  intrinsic("flame-breath", "Aliento de Llamas", "Expulsa una descarga elemental de fuego.", ["fire", "elemental"]),
  intrinsic("dragon-eye", "Ojo de Dragón", "Percibe energía, debilidades y barreras.", ["elemental", "spirit"]),
  intrinsic("elemental-body", "Cuerpo Elemental", "Convierte parte del cuerpo en energía elemental.", ["elemental", "spirit"]),
].map((definition) => {
  const configured: Record<string, Partial<SkillDefinition>> = {
    "physical-resistance": { implemented: true, combatEffect: resist("physical", 0.3) },
    "fire-resistance": { implemented: true, combatEffect: resist("fire", 0.35) },
    "regenerative-body": { implemented: true, combatEffect: { kind: "regeneration", percentMaxHp: 0.05 } },
    "great-sage": { implemented: true, actionType: "passive", combatEffect: multi({ kind: "advisor" }, stat("mag", 0.06), stat("mp", 0.12)), effectDescription: "Gran Sabio: analiza a los enemigos, +6 % de magia y +12 % de MP." },
    degenerate: { implemented: true, actionType: "passive", combatEffect: multi({ kind: "utility", utilityId: "fusion" }, stat("mag", 0.15)), effectDescription: "Degenerate: fusiona y separa habilidades en el Taller; +15 % de magia." },
    fusionist: { implemented: true, actionType: "passive", combatEffect: multi({ kind: "utility", utilityId: "fusion" }, stat("mp", 0.25)), effectDescription: "Fusionist: fusiona habilidades en el Taller; +25 % de MP." },
    "predator": { implemented: true, actionType: "active", mpCost: decimal(15), cooldownTurns: 2, power: decimal(20), element: "magic", combatEffect: { kind: "analysis" } },
    "black-ray": { implemented: true, actionType: "active", mpCost: decimal(20), cooldownTurns: 2, power: decimal(25), element: "dark" },
    cloning: { implemented: true, actionType: "active", mpCost: decimal(30), cooldownTurns: 5, power: decimal(0), runtimeEffectId: "cloning" },
    "flame-breath": { implemented: true, actionType: "active", mpCost: decimal(10), cooldownTurns: 2, power: decimal(30), element: "fire", runtimeEffectId: "flame-breath" },
    healer: { implemented: true, actionType: "active", mpCost: decimal(15), cooldownTurns: 5, power: decimal(0), combatEffect: { kind: "heal", percentMaxHp: 0.2, allies: true }, runtimeEffectId: "healer" },
    "body-armor": { implemented: true, combatEffect: multi(resist("physical", 0.15), stat("def", 0.1)), runtimeEffectId: "body-armor", effectDescription: "Armadura corporal: 15 % menos daño físico y +10 % de defensa." },
    "scale-armor": { implemented: true, combatEffect: multi(resist("physical", 0.18), resist("fire", 0.1)), runtimeEffectId: "scale-armor", effectDescription: "Escamas: 18 % menos daño físico y 10 % menos de fuego." },
    "magic-resistance": { implemented: true, combatEffect: { kind: "resistance", element: "magic", percent: 0.3 }, runtimeEffectId: "magic-resistance" },
    "dragon-skin": { implemented: true, combatEffect: multi(resist("physical", 0.2), resist("dark", 0.1)), runtimeEffectId: "dragon-skin", effectDescription: "Piel de dragón: 20 % menos daño físico y 10 % menos oscuro." },
    "elemental-body": { implemented: true, combatEffect: multi(resist("fire", 0.2), resist("magic", 0.12)), runtimeEffectId: "elemental-body", effectDescription: "Cuerpo elemental: 20 % menos daño de fuego y 12 % menos mágico." },
    "goblin-vitality": { implemented: true, combatEffect: { kind: "stat-buff", stat: "hp", percent: 0.2 }, runtimeEffectId: "goblin-vitality" },
    "human-adaptability": { implemented: true, runtimeEffectId: "human-adaptability", combatEffect: { kind: "stat-buff", stat: "hp", percent: 0.17 }, effectDescription: "Aprendes rápido: ganas un 5 % más de experiencia y tienes +17 % de vida." },
  };
  const defaults: Partial<SkillDefinition> = definition.actionType === "active"
    ? { mpCost: decimal(10), cooldownTurns: 2, power: decimal(20), element: definition.compatibilityTags.includes("fire") ? "fire" : definition.compatibilityTags.includes("dark") || definition.compatibilityTags.includes("shadow") ? "dark" : definition.compatibilityTags.includes("magic") || definition.compatibilityTags.includes("spirit") ? "magic" : "physical" }
    : {};
  return { ...definition, implemented: true, runtimeEffectId: definition.id, ...defaults, ...(skillEffectPatches[definition.id] ?? chainPatches[definition.id] ?? {}), ...(configured[definition.id] ?? {}), ...(mechanicPatches[definition.id] ?? {}) };
});

export const skillsById = Object.fromEntries(
  skills.map((skillDefinition) => [skillDefinition.id, skillDefinition]),
) as Record<string, SkillDefinition>;

export const quizEligibleUniqueSkills = skills.filter(
  (skillDefinition) =>
    skillDefinition.category === "unique" &&
    skillDefinition.origin === "reincarnation" &&
    skillDefinition.quizEligible,
);
