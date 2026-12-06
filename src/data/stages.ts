export type StageWave = { enemyId: string; count: number };

export type StageDef = {
  id: string;
  name: string;
  width: number;
  waves: StageWave[];
  requiresStageId?: string;
};

// Bosque de Jura: cueva -> bosque -> guarida del Líder Lobo.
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
];
