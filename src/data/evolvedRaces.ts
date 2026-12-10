import type { GrowthProfileId, RaceDefinition, RaceAffinityTag, StatKey } from "../types/game";
import { createStats } from "../utils/stats";
import { nextRaceIds } from "./evolutions";
import { racesById } from "./races";

type Hand = Omit<RaceDefinition, "baseStats" | "growthProfileId" | "evolutionIds"> & {
  from: string;
  mult: number;
  bias: Partial<Record<StatKey, number>>;
  growthProfileId: GrowthProfileId;
};
const evolvedRace = (definition: Hand) => definition;

// Estadisticas base = padre x multiplicador x sesgo por estadistica (el crecimiento por nivel multiplica esta base, asi que el salto no se pierde).
const scaledStats = (parent: RaceDefinition, mult: number, bias: Partial<Record<StatKey, number>> = {}) =>
  createStats(Object.fromEntries(Object.entries(parent.baseStats).map(([key, value]) => [key, value.mul(mult * (bias[key as StatKey] ?? 1)).floor()])));

const affinity = (affinityTags: RaceAffinityTag[], intrinsicSkillIds: string[]) => ({ affinityTags, intrinsicSkillIds });

const handMade: Hand[] = [
  evolvedRace({
    id: "hobgoblin",
    name: "Hobgoblin",
    family: "Goblin evolucionado",
    tier: "uncommon",
    baseWeight: 1,
    from: "goblin", mult: 1.9, bias: { str: 1.05, def: 1.05, mag: 0.9 },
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
    from: "slime", mult: 2, bias: { mp: 1.2, mag: 1.2, str: 0.9 },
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
    from: "wolf", mult: 2, bias: { spd: 1.1, str: 1.05, mag: 0.9 },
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
    from: "orc", mult: 1.9, bias: { hp: 1.1, def: 1.05, mag: 0.85, spd: 0.9 },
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
    from: "oni", mult: 2.2, bias: { hp: 1.05, def: 1.05, mag: 1.1 },
    traits: ["Aura oni", "Fuerza espiritual"],
    growthProfileId: "tank",
    ...affinity(["strength", "resilience", "spirit", "magic"], ["ogre-berserker", "spirit-communication"]),
  }),
];


// Formas derivadas del padre: stats = padre x multiplicador, mismas afinidades, habilidades intrinsecas = padre + nuevas (nunca se pierden).
// Objetivo: primera evolucion ~x1,9-2, intermedias ~x1,8, finales ~x2,2-2,4.
type Derived = { id: string; name: string; from: string; tier: RaceDefinition["tier"]; mult: number; mp?: number; traits: string[]; skills: string[] };
const derived: Derived[] = [
  { id: "hero", name: "Héroe", from: "human", tier: "exceptional", mult: 2, traits: ["Despertar heroico", "Ganancia de experiencia acelerada"], skills: ["body-armor"] },
  { id: "goblin-lord", name: "Señor Goblin", from: "hobgoblin", tier: "rare", mult: 2.2, traits: ["Liderazgo de clan"], skills: ["hunger"] },
  { id: "true-demon-lord", name: "Verdadero Rey Demonio", from: "demon-slime", tier: "exceptional", mult: 4, mp: 3.5, traits: ["Cosecha de almas", "Aura de rey demonio", "Slime Demonio: magículas ×14"], skills: ["material-creation", "infinite-regeneration", "extreme-immunity", "raphael", "beelzebuth", "veldora-storm", "uriel"] },
  { id: "divine-slime", name: "Slime Divino", from: "true-demon-lord", tier: "mythic", mult: 2.6, mp: 1.6, traits: ["Forma primigenia"], skills: ["dragon-eye"] },
  { id: "death-knight", name: "Caballero de la Muerte", from: "skeleton", tier: "rare", mult: 2, traits: ["Armadura de huesos"], skills: ["body-armor"] },
  { id: "divine-star-wolf", name: "Lobo Estelar Divino", from: "star-wolf", tier: "exceptional", mult: 2.3, traits: ["Bestia divina de tormenta"], skills: ["wind-transform"] },
  { id: "dragonewt", name: "Dragonewt", from: "lizardman", tier: "rare", mult: 2, traits: ["Sangre de dragon"], skills: ["dragon-skin"] },
  { id: "orc-lord", name: "Orc Lord", from: "high-orc", tier: "exceptional", mult: 1.8, traits: ["Señor de la horda"], skills: ["magic-resistance"] },
  { id: "orc-disaster", name: "Orc Disaster", from: "orc-lord", tier: "mythic", mult: 2.4, traits: ["Calamidad de hambre"], skills: ["flame-breath"] },
  { id: "oni", name: "Oni", from: "ogre", tier: "rare", mult: 1.9, traits: ["Poder oni"], skills: ["spirit-communication"] },
  { id: "dwarf-king", name: "Rey Enano", from: "dwarf", tier: "rare", mult: 1.9, traits: ["Maestría de herrería superior"], skills: ["magic-resistance"] },
  { id: "high-elf", name: "Alto Elfo", from: "elf", tier: "exceptional", mult: 2, traits: ["Flujo espiritual"], skills: ["elemental-body"] },
  { id: "beast-warrior", name: "Guerrero Bestia", from: "beastfolk", tier: "rare", mult: 1.9, traits: ["Transformación dominada"], skills: ["ultra-smell"] },
  { id: "high-harpy", name: "Alta Harpía", from: "harpy", tier: "rare", mult: 1.9, traits: ["Dominio del viento"], skills: ["magic-sense"] },
  { id: "vampire-noble", name: "Vampiro Noble", from: "vampire", tier: "exceptional", mult: 2, traits: ["Noble de la noche"], skills: ["magic-resistance"] },
  { id: "greater-demon", name: "Demonio Mayor", from: "lesser-demon", tier: "exceptional", mult: 2, mp: 1.3, traits: ["Cuerpo estable"], skills: ["spirit-communication"] },
  { id: "arch-demon", name: "Arc-Demonio", from: "greater-demon", tier: "mythic", mult: 2.4, mp: 1.5, traits: ["Rango de Arc-Demonio"], skills: ["dragon-eye"] },
  { id: "true-dragon", name: "Dragón Verdadero", from: "lesser-dragon", tier: "mythic", mult: 2.2, mp: 1.3, traits: ["Dragón maduro"], skills: ["magic-resistance"] },
  { id: "greater-spirit", name: "Espíritu Mayor", from: "spirit", tier: "exceptional", mult: 1.9, traits: ["Presencia espiritual"], skills: ["magic-sense"] },
  { id: "spirit-lord", name: "Soberano Espiritual", from: "greater-spirit", tier: "mythic", mult: 2.4, mp: 1.4, traits: ["Domina espíritus"], skills: ["dragon-eye"] },
  { id: "arachne", name: "Arachne", from: "black-spider", tier: "rare", mult: 1.9, traits: ["Cuerpo mitad humano, mitad araña"], skills: ["body-armor"] },
  { id: "tempest-arachne", name: "Arachne de Tempest", from: "arachne", tier: "exceptional", mult: 2.2, traits: ["Tejedora de Tempest"], skills: ["magic-resistance"] },
  { id: "high-naga", name: "Alta Naga", from: "naga", tier: "rare", mult: 1.9, traits: ["Escamas místicas"], skills: ["scale-armor"] },
];

const built: RaceDefinition[] = [];
const find = (id: string) => racesById[id] ?? built.find((candidate) => candidate.id === id);
const push = (race: RaceDefinition) => built.push(race);
const fromHand = (hand: Hand): RaceDefinition => {
  const { from, mult, bias, ...rest } = hand;
  const parent = find(from);
  if (!parent) throw new Error(`Raza padre desconocida: ${from}`);
  return { ...rest, evolutionIds: nextRaceIds(hand.id), baseStats: scaledStats(parent, mult, bias) };
};
// Kijin (padre Oni, derivada) va al final: las demas manuales parten de razas base.
handMade.filter((hand) => hand.id !== "kijin").forEach((hand) => push(fromHand(hand)));
for (const d of derived) {
  const parent = find(d.from);
  if (!parent) throw new Error(`Raza padre desconocida: ${d.from}`);
  push({
    ...parent,
    id: d.id,
    name: d.name,
    family: parent.family.endsWith("evolucionado") ? parent.family : `${parent.family} evolucionado`,
    tier: d.tier,
    baseWeight: 1,
    baseStats: scaledStats(parent, d.mult, d.mp ? { mp: d.mp } : {}),
    traits: d.traits,
    evolutionIds: nextRaceIds(d.id),
    intrinsicSkillIds: [...new Set([...parent.intrinsicSkillIds, ...d.skills])],
  });
}
push(fromHand(handMade.find((hand) => hand.id === "kijin")!));

export const evolvedRaces: RaceDefinition[] = built;
export const evolvedRacesById = Object.fromEntries(evolvedRaces.map((race) => [race.id, race])) as Record<string, RaceDefinition>;
