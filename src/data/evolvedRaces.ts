import type { GrowthProfileId, RaceDefinition, RaceAffinityTag } from "../types/game";
import { createStats } from "../utils/stats";

const evolvedRace = (
  definition: Omit<RaceDefinition, "baseStats" | "growthProfileId"> & {
    baseStats: Parameters<typeof createStats>[0];
    growthProfileId: GrowthProfileId;
  },
): RaceDefinition => ({
  ...definition,
  baseStats: createStats(definition.baseStats),
});

const affinity = (affinityTags: RaceAffinityTag[], intrinsicSkillIds: string[]) => ({ affinityTags, intrinsicSkillIds });

export const evolvedRaces: RaceDefinition[] = [
  evolvedRace({
    id: "hobgoblin",
    name: "Hobgoblin",
    family: "Goblin evolucionado",
    tier: "uncommon",
    baseWeight: 1,
    baseStats: { hp: 145, mp: 70, str: 45, mag: 18, def: 32, spd: 30 },
    traits: ["Cuerpo fortalecido", "Disciplina de clan"],
    evolutionIds: [],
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
    evolutionIds: [],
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
    evolutionIds: [],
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
    evolutionIds: [],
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
    evolutionIds: [],
    growthProfileId: "tank",
    ...affinity(["strength", "resilience", "spirit", "magic"], ["ogre-berserker", "spirit-communication"]),
  }),
];

export const evolvedRacesById = Object.fromEntries(evolvedRaces.map((race) => [race.id, race])) as Record<string, RaceDefinition>;
