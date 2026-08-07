import type Decimal from "break_eternity.js";
import type { DecimalSource } from "break_eternity.js";
import type { EvolutionDefinition } from "../types/game";
import { decimal } from "../utils/decimal";

const evolution = (definition: Omit<EvolutionDefinition, "soulCost"> & { soulCost: DecimalSource }): EvolutionDefinition => ({
  ...definition,
  soulCost: decimal(definition.soulCost),
});

export const evolutions: EvolutionDefinition[] = [
  evolution({
    id: "goblin-to-hobgoblin",
    name: "Ascension Hobgoblin",
    fromRaceId: "goblin",
    toRaceId: "hobgoblin",
    description: "El Goblin fortalece su cuerpo y consolida la organizacion de su clan.",
    requiredLevel: 8,
    soulCost: 250,
    materialCosts: { "Oreja Goblin": 3, "Piel de Orc": 1 },
  }),
  evolution({
    id: "slime-to-demon-slime",
    name: "Despertar Demon Slime",
    fromRaceId: "slime",
    toRaceId: "demon-slime",
    description: "El nucleo del Slime adquiere una densidad magica superior.",
    requiredLevel: 8,
    soulCost: 500,
    materialCosts: { "Gel de Slime": 5, "Núcleo Ígneo": 1 },
  }),
  evolution({
    id: "wolf-to-star-wolf",
    name: "Ascension Star Wolf",
    fromRaceId: "wolf",
    toRaceId: "star-wolf",
    description: "El Lobo despierta un instinto depredador de rango superior.",
    requiredLevel: 8,
    soulCost: 500,
    materialCosts: { "Piel de Lobo": 3, "Colmillo de Lobo": 1 },
  }),
  evolution({
    id: "orc-to-high-orc",
    name: "Ascension High Orc",
    fromRaceId: "orc",
    toRaceId: "high-orc",
    description: "El Orc refina su vitalidad y convierte su cuerpo en una fortaleza.",
    requiredLevel: 10,
    soulCost: 750,
    materialCosts: { "Piel de Orc": 5, "Hueso Antiguo": 2 },
  }),
  evolution({
    id: "ogre-to-kijin",
    name: "Ascension Kijin",
    fromRaceId: "ogre",
    toRaceId: "kijin",
    description: "El Ogre despierta una forma espiritual de poder oni.",
    requiredLevel: 12,
    soulCost: 1000,
    materialCosts: { "Núcleo de Orc Lord": 1, "Núcleo Ígneo": 1 },
  }),
];

export const evolutionsById = Object.fromEntries(evolutions.map((definition) => [definition.id, definition])) as Record<string, EvolutionDefinition>;
