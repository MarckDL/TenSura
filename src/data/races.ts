import type { GrowthProfileId, RaceDefinition, RaceAffinityTag } from "../types/game";
import { createStats } from "../utils/stats";
import { nextRaceIds } from "./evolutions";

const race = (
  definition: Omit<RaceDefinition, "baseStats" | "growthProfileId" | "evolutionIds"> & {
    baseStats: Parameters<typeof createStats>[0];
    growthProfileId?: GrowthProfileId;
  },
): RaceDefinition => ({
  ...definition,
  evolutionIds: nextRaceIds(definition.id),
  growthProfileId: definition.growthProfileId ?? "balanced",
  baseStats: createStats(definition.baseStats),
});

type RacePreset = {
  affinityTags: RaceAffinityTag[];
  intrinsicSkillIds: string[];
};

const preset = (
  affinityTags: RaceAffinityTag[],
  intrinsicSkillIds: string[],
): RacePreset => ({ affinityTags, intrinsicSkillIds });

export const races: RaceDefinition[] = [
  race({
    id: "human",
    name: "Humano",
    family: "Humano",
    tier: "common",
    baseWeight: 22,
    baseStats: { hp: 100, mp: 80, str: 25, mag: 25, def: 20, spd: 30 },
    traits: ["Ganancia de experiencia acelerada"],
    ...preset(["adaptable", "resilience", "craft"], ["human-adaptability"]),
  }),
  race({
    id: "goblin",
    name: "Goblin",
    family: "Goblin",
    tier: "common",
    baseWeight: 16,
    baseStats: { hp: 120, mp: 60, str: 35, mag: 15, def: 25, spd: 25 },
    traits: ["Afinidad con armas pesadas"],
    ...preset(["strength", "resilience", "craft"], ["goblin-vitality"]),
  }),
  race({
    id: "slime",
    name: "Slime",
    family: "Slime",
    tier: "common",
    baseWeight: 16,
    baseStats: { hp: 100, mp: 150, str: 20, mag: 35, def: 20, spd: 25 },
    traits: ["Alta afinidad mágica", "No necesita respirar"],
    ...preset(["magic", "amorphous", "water", "elemental"], ["absorb-dissolve"]),
  }),
  race({
    id: "skeleton",
    name: "Esqueleto",
    family: "No-muerto",
    tier: "common",
    baseWeight: 10,
    baseStats: { hp: 110, mp: 50, str: 30, mag: 20, def: 40, spd: 15 },
    traits: ["Alta defensa física", "Sin regeneración natural"],
    ...preset(["undead", "shadow", "resilience"], ["undead-body"]),
  }),
  race({
    id: "wolf",
    name: "Lobo",
    family: "Bestia mágica",
    tier: "uncommon",
    baseWeight: 7,
    baseStats: { hp: 105, mp: 55, str: 32, mag: 15, def: 24, spd: 38 },
    traits: ["Instinto depredador", "Alta agilidad"],
    ...preset(["beast", "nature", "agility", "predator"], ["ultra-smell", "thought-communication"]),
  }),
  race({
    id: "lizardman",
    name: "Lizardman",
    family: "Demi-humano",
    tier: "common",
    baseWeight: 8,
    baseStats: { hp: 130, mp: 60, str: 38, mag: 18, def: 32, spd: 22 },
    traits: ["Resistencia al agua"],
    ...preset(["water", "reptile", "resilience"], ["scale-armor", "water-breathing"]),
  }),
  race({
    id: "orc",
    name: "Orc",
    family: "Monstruo",
    tier: "uncommon",
    baseWeight: 5,
    baseStats: { hp: 160, mp: 45, str: 45, mag: 10, def: 35, spd: 15 },
    traits: ["Gran vitalidad", "Resistencia física"],
    ...preset(["strength", "resilience", "craft"], ["body-armor", "hunger"]),
  }),
  race({
    id: "ogre",
    name: "Ogre",
    family: "Oni",
    tier: "rare",
    baseWeight: 3,
    baseStats: { hp: 180, mp: 70, str: 50, mag: 25, def: 42, spd: 18 },
    traits: ["Fuerza superior", "Gran resistencia"],
    ...preset(["strength", "resilience", "spirit"], ["ogre-berserker"]),
  }),
  race({
    id: "dwarf",
    name: "Enano",
    family: "Demi-humano",
    tier: "uncommon",
    baseWeight: 5,
    baseStats: { hp: 125, mp: 65, str: 38, mag: 20, def: 45, spd: 18 },
    traits: ["Maestría de herrería", "Defensa elevada"],
    ...preset(["stone", "craft", "strength", "resilience"], ["body-armor"]),
  }),
  race({
    id: "elf",
    name: "Elfo",
    family: "Demi-humano",
    tier: "rare",
    baseWeight: 2,
    baseStats: { hp: 90, mp: 120, str: 18, mag: 42, def: 18, spd: 30 },
    traits: ["Alta afinidad mágica", "Percepción espiritual"],
    ...preset(["magic", "nature", "spirit", "agility"], ["spirit-communication", "magic-sense"]),
  }),
  race({
    id: "beastfolk",
    name: "Beastfolk",
    family: "Demi-humano",
    tier: "uncommon",
    baseWeight: 4,
    baseStats: { hp: 115, mp: 55, str: 35, mag: 15, def: 25, spd: 40 },
    traits: ["Instintos agudos", "Movilidad elevada"],
    ...preset(["beast", "agility", "predator", "nature"], ["beast-transformation"]),
  }),
  race({
    id: "harpy",
    name: "Harpy",
    family: "Demi-humano",
    tier: "uncommon",
    baseWeight: 3,
    baseStats: { hp: 90, mp: 70, str: 25, mag: 25, def: 18, spd: 48 },
    traits: ["Vuelo", "Velocidad excepcional"],
    ...preset(["flight", "sky", "agility", "beast"], ["wind-transform", "ultrasonic-waves"]),
  }),
  race({
    id: "vampire",
    name: "Vampiro",
    family: "No-muerto",
    tier: "rare",
    baseWeight: 1.5,
    baseStats: { hp: 120, mp: 130, str: 35, mag: 40, def: 28, spd: 35 },
    traits: ["Regeneración", "Resistencia a venenos"],
    ...preset(["undead", "shadow", "magic", "agility"], ["blood-mist", "charm"]),
  }),
  race({
    id: "lesser-demon",
    name: "Demonio menor",
    family: "Demonio",
    tier: "exceptional",
    baseWeight: 1,
    baseStats: { hp: 110, mp: 140, str: 30, mag: 45, def: 25, spd: 32 },
    traits: ["Cuerpo espiritual parcial", "Resistencia elemental"],
    ...preset(["spirit", "shadow", "magic", "elemental"], ["magic-resistance", "material-creation", "possess"]),
  }),
  race({
    id: "lesser-dragon",
    name: "Dragón menor",
    family: "Dragón",
    tier: "mythic",
    baseWeight: 0.2,
    baseStats: { hp: 250, mp: 100, str: 65, mag: 35, def: 65, spd: 25 },
    traits: ["Escamas resistentes", "Afinidad elemental"],
    ...preset(["elemental", "sky", "strength", "resilience", "fire"], ["dragon-skin", "flame-breath", "dragon-eye"]),
  }),
  race({
    id: "spirit",
    name: "Espíritu",
    family: "Ser espiritual",
    tier: "rare",
    baseWeight: 2,
    baseStats: { hp: 80, mp: 180, str: 15, mag: 55, def: 15, spd: 35 },
    traits: ["Cuerpo espiritual", "Resistencia a daño físico"],
    ...preset(["spirit", "magic", "elemental", "nature"], ["elemental-body", "magic-resistance"]),
  }),
  race({
    id: "black-spider",
    name: "Araña Negra",
    family: "Arácnido",
    tier: "uncommon",
    baseWeight: 4,
    baseStats: { hp: 95, mp: 75, str: 30, mag: 28, def: 28, spd: 42 },
    traits: ["Hilo resistente", "Cazadora paciente"],
    ...preset(["predator", "shadow", "agility", "nature"], ["magic-sense", "material-creation"]),
  }),
  race({
    id: "naga",
    name: "Naga",
    family: "Demi-humano",
    tier: "uncommon",
    baseWeight: 3,
    baseStats: { hp: 115, mp: 90, str: 32, mag: 30, def: 28, spd: 30 },
    traits: ["Cuerpo serpentino", "Afinidad con el agua"],
    ...preset(["reptile", "water", "magic", "shadow"], ["water-breathing", "magic-resistance"]),
  }),
].map((raceDefinition) => {
  const growthProfiles: Record<string, GrowthProfileId> = {
    human: "balanced",
    slime: "amorphous",
    goblin: "physical",
    skeleton: "undead",
    wolf: "beast",
    lizardman: "reptile",
    orc: "physical",
    ogre: "tank",
    dwarf: "tank",
    elf: "magic",
    beastfolk: "beast",
    harpy: "agile",
    vampire: "hybrid",
    "lesser-demon": "magic",
    "lesser-dragon": "dragon",
    spirit: "spirit",
    "black-spider": "agile",
    naga: "magic",
  };

  return { ...raceDefinition, growthProfileId: growthProfiles[raceDefinition.id] ?? "balanced" };
});

export const racesById = Object.fromEntries(
  races.map((raceDefinition) => [raceDefinition.id, raceDefinition]),
) as Record<string, RaceDefinition>;

export const defaultRaceId = "slime";
