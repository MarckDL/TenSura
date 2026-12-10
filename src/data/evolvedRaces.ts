import type { GrowthProfileId, RaceDefinition, RaceAffinityTag } from "../types/game";
import { createStats } from "../utils/stats";
import { nextRaceIds } from "./evolutions";
import { racesById } from "./races";

const evolvedRace = (
  definition: Omit<RaceDefinition, "baseStats" | "growthProfileId" | "evolutionIds"> & {
    baseStats: Parameters<typeof createStats>[0];
    growthProfileId: GrowthProfileId;
  },
): RaceDefinition => ({
  ...definition,
  evolutionIds: nextRaceIds(definition.id),
  baseStats: createStats(definition.baseStats),
});

const affinity = (affinityTags: RaceAffinityTag[], intrinsicSkillIds: string[]) => ({ affinityTags, intrinsicSkillIds });

const handMade: RaceDefinition[] = [
  evolvedRace({
    id: "hobgoblin",
    name: "Hobgoblin",
    family: "Goblin evolucionado",
    tier: "uncommon",
    baseWeight: 1,
    baseStats: { hp: 145, mp: 70, str: 45, mag: 18, def: 32, spd: 30 },
    traits: ["Cuerpo fortalecido", "Disciplina de clan"],
    growthProfileId: "physical",
    ...affinity(["strength", "resilience", "craft"], ["goblin-vitality", "body-armor"]),
  }),
  evolvedRace({
    id: "demon-slime",
    name: "Demon Slime",
    family: "Slime evolucionado",
    tier: "rare",
    baseWeight: 1,
    baseStats: { hp: 130, mp: 200, str: 30, mag: 50, def: 30, spd: 30 },
    traits: ["Nucleo demoniaco", "Cuerpo amorfo superior"],
    growthProfileId: "amorphous",
    ...affinity(["magic", "amorphous", "shadow", "elemental"], ["absorb-dissolve", "elemental-body", "magic-resistance"]),
  }),
  evolvedRace({
    id: "star-wolf",
    name: "Star Wolf",
    family: "Lobo evolucionado",
    tier: "rare",
    baseWeight: 1,
    baseStats: { hp: 135, mp: 70, str: 45, mag: 20, def: 30, spd: 52 },
    traits: ["Instinto estelar", "Cazador superior"],
    growthProfileId: "beast",
    ...affinity(["beast", "nature", "agility", "predator"], ["ultra-smell", "thought-communication", "beast-transformation"]),
  }),
  evolvedRace({
    id: "high-orc",
    name: "High Orc",
    family: "Orc evolucionado",
    tier: "rare",
    baseWeight: 1,
    baseStats: { hp: 200, mp: 60, str: 60, mag: 12, def: 45, spd: 18 },
    traits: ["Vitalidad superior", "Armadura natural"],
    growthProfileId: "physical",
    ...affinity(["strength", "resilience", "craft"], ["body-armor", "hunger"]),
  }),
  evolvedRace({
    id: "kijin",
    name: "Kijin",
    family: "Ogre evolucionado",
    tier: "exceptional",
    baseWeight: 1,
    baseStats: { hp: 220, mp: 100, str: 65, mag: 35, def: 50, spd: 25 },
    traits: ["Aura oni", "Fuerza espiritual"],
    growthProfileId: "tank",
    ...affinity(["strength", "resilience", "spirit", "magic"], ["ogre-berserker", "spirit-communication"]),
  }),
];


// Formas derivadas del padre: stats = padre x multiplicador, mismas afinidades, habilidades intrinsecas = padre + nuevas (nunca se pierden).
type Derived = { id: string; name: string; from: string; tier: RaceDefinition["tier"]; mult: number; mp?: number; traits: string[]; skills: string[] };
const derived: Derived[] = [
  { id: "hero", name: "Héroe", from: "human", tier: "exceptional", mult: 1.8, traits: ["Despertar heroico", "Ganancia de experiencia acelerada"], skills: ["body-armor"] },
  { id: "goblin-lord", name: "Señor Goblin", from: "hobgoblin", tier: "rare", mult: 1.4, traits: ["Liderazgo de clan"], skills: ["hunger"] },
  { id: "true-demon-lord", name: "Verdadero Rey Demonio", from: "demon-slime", tier: "exceptional", mult: 2, mp: 2.5, traits: ["Cosecha de almas", "Aura de rey demonio"], skills: ["material-creation"] },
  { id: "divine-slime", name: "Slime Divino", from: "true-demon-lord", tier: "mythic", mult: 1.8, mp: 1.5, traits: ["Forma primigenia"], skills: ["dragon-eye"] },
  { id: "death-knight", name: "Caballero de la Muerte", from: "skeleton", tier: "rare", mult: 1.5, traits: ["Armadura de huesos"], skills: ["body-armor"] },
  { id: "divine-star-wolf", name: "Lobo Estelar Divino", from: "star-wolf", tier: "exceptional", mult: 1.5, traits: ["Bestia divina de tormenta"], skills: ["wind-transform"] },
  { id: "dragonewt", name: "Dragonewt", from: "lizardman", tier: "rare", mult: 1.5, traits: ["Sangre de dragon"], skills: ["dragon-skin"] },
  { id: "orc-lord", name: "Orc Lord", from: "high-orc", tier: "exceptional", mult: 1.5, traits: ["Señor de la horda"], skills: ["magic-resistance"] },
  { id: "orc-disaster", name: "Orc Disaster", from: "orc-lord", tier: "mythic", mult: 1.6, traits: ["Calamidad de hambre"], skills: ["flame-breath"] },
  { id: "oni", name: "Oni", from: "ogre", tier: "rare", mult: 1.3, traits: ["Poder oni"], skills: ["spirit-communication"] },
  { id: "dwarf-king", name: "Rey Enano", from: "dwarf", tier: "rare", mult: 1.5, traits: ["Maestría de herrería superior"], skills: ["magic-resistance"] },
  { id: "high-elf", name: "Alto Elfo", from: "elf", tier: "exceptional", mult: 1.5, traits: ["Flujo espiritual"], skills: ["elemental-body"] },
  { id: "beast-warrior", name: "Guerrero Bestia", from: "beastfolk", tier: "rare", mult: 1.4, traits: ["Transformación dominada"], skills: ["ultra-smell"] },
  { id: "high-harpy", name: "Alta Harpía", from: "harpy", tier: "rare", mult: 1.4, traits: ["Dominio del viento"], skills: ["magic-sense"] },
  { id: "vampire-noble", name: "Vampiro Noble", from: "vampire", tier: "exceptional", mult: 1.5, traits: ["Noble de la noche"], skills: ["magic-resistance"] },
  { id: "greater-demon", name: "Demonio Mayor", from: "lesser-demon", tier: "exceptional", mult: 1.5, mp: 1.3, traits: ["Cuerpo estable"], skills: ["spirit-communication"] },
  { id: "arch-demon", name: "Arc-Demonio", from: "greater-demon", tier: "mythic", mult: 1.7, mp: 1.6, traits: ["Rango de Arc-Demonio"], skills: ["dragon-eye"] },
  { id: "true-dragon", name: "Dragón Verdadero", from: "lesser-dragon", tier: "mythic", mult: 1.6, mp: 1.4, traits: ["Dragón maduro"], skills: ["magic-resistance"] },
  { id: "greater-spirit", name: "Espíritu Mayor", from: "spirit", tier: "exceptional", mult: 1.4, traits: ["Presencia espiritual"], skills: ["magic-sense"] },
  { id: "spirit-lord", name: "Soberano Espiritual", from: "greater-spirit", tier: "mythic", mult: 1.6, mp: 1.4, traits: ["Domina espíritus"], skills: ["dragon-eye"] },
  { id: "arachne", name: "Arachne", from: "black-spider", tier: "rare", mult: 1.4, traits: ["Cuerpo mitad humano, mitad araña"], skills: ["body-armor"] },
  { id: "tempest-arachne", name: "Arachne de Tempest", from: "arachne", tier: "exceptional", mult: 1.5, traits: ["Tejedora de Tempest"], skills: ["magic-resistance"] },
  { id: "high-naga", name: "Alta Naga", from: "naga", tier: "rare", mult: 1.4, traits: ["Escamas místicas"], skills: ["scale-armor"] },
];

const built: RaceDefinition[] = [...handMade];
for (const d of derived) {
  const parent = racesById[d.from] ?? built.find((candidate) => candidate.id === d.from);
  if (!parent) throw new Error(`Raza padre desconocida: ${d.from}`);
  built.push({
    ...parent,
    id: d.id,
    name: d.name,
    family: parent.family.endsWith("evolucionado") ? parent.family : `${parent.family} evolucionado`,
    tier: d.tier,
    baseWeight: 1,
    baseStats: createStats(Object.fromEntries(Object.entries(parent.baseStats).map(([key, value]) => [key, value.mul(key === "mp" ? d.mult * (d.mp ?? 1) : d.mult).floor()]))),
    traits: d.traits,
    evolutionIds: nextRaceIds(d.id),
    intrinsicSkillIds: [...new Set([...parent.intrinsicSkillIds, ...d.skills])],
  });
}

export const evolvedRaces: RaceDefinition[] = built;
export const evolvedRacesById = Object.fromEntries(evolvedRaces.map((race) => [race.id, race])) as Record<string, RaceDefinition>;
