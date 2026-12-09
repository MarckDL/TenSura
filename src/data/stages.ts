export type StageWave = { enemyId: string; count: number };

export type StageDef = {
  id: string;
  name: string;
  width: number;
  waves: StageWave[];
  requiresStageId?: string;
};

// Bosque de Jura: cueva -> bosque -> guarida del Líder Lobo; después, etapas de recolección y el pantano.
export const stages: StageDef[] = [
  {
    id: "jura-cave",
    name: "Cueva de Jura",
    width: 1800,
    waves: [
      { enemyId: "common-slime", count: 3 },
      { enemyId: "giant-bat", count: 2 },
    ],
  },
  {
    id: "jura-forest",
    name: "Bosque de Jura",
    width: 2600,
    requiresStageId: "jura-cave",
    waves: [
      { enemyId: "goblin-scout", count: 3 },
      { enemyId: "horn-rabbit", count: 2 },
      { enemyId: "forest-wolf", count: 2 },
    ],
  },
  {
    id: "jura-wolf-lair",
    name: "Guarida del Líder Lobo",
    width: 1600,
    requiresStageId: "jura-forest",
    waves: [{ enemyId: "leader-wolf", count: 1 }],
  },
  {
    id: "jura-bat-nest",
    name: "Nido de Murciélagos",
    width: 2000,
    requiresStageId: "jura-cave",
    waves: [
      { enemyId: "giant-bat", count: 3 },
      { enemyId: "giant-bat", count: 4 },
    ],
  },
  {
    id: "jura-goblin-village",
    name: "Aldea Goblin",
    width: 2400,
    requiresStageId: "jura-forest",
    waves: [
      { enemyId: "goblin-scout", count: 4 },
      { enemyId: "horn-rabbit", count: 3 },
      { enemyId: "goblin-scout", count: 3 },
    ],
  },
  {
    id: "jura-swamp",
    name: "Pantano Lizardman",
    width: 2600,
    requiresStageId: "jura-wolf-lair",
    waves: [
      { enemyId: "lizardman-scout", count: 3 },
      { enemyId: "skeleton-soldier", count: 3 },
      { enemyId: "lizardman-scout", count: 3 },
    ],
  },
  {
    id: "jura-orc-land",
    name: "Territorio Orco",
    width: 2800,
    requiresStageId: "jura-swamp",
    waves: [
      { enemyId: "orc-soldier", count: 3 },
      { enemyId: "skeleton-soldier", count: 2 },
      { enemyId: "orc-soldier", count: 3 },
    ],
  },
  {
    id: "jura-ifrit-cavern",
    name: "Caverna de Ifrit",
    width: 1600,
    requiresStageId: "jura-goblin-village",
    waves: [{ enemyId: "ifrit", count: 1 }],
  },
  {
    id: "jura-orc-lord",
    name: "Campamento del Orc Lord",
    width: 1800,
    requiresStageId: "jura-orc-land",
    waves: [{ enemyId: "geld", count: 1 }],
  },
];
