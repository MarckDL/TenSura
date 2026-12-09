export type StageWave = { enemyId: string; count: number };

export type StageDef = {
  id: string;
  name: string;
  width: number;
  waves: StageWave[];
  requiresStageId?: string;
  chapter: number;
  chapterName: string;
};

// Campaña lineal por capítulos (cronología de la novela): cada etapa exige la anterior; el orden del array es el orden de la campaña.
export const stages: StageDef[] = [
  {
    id: "jura-cave",
    name: "Cueva de Jura",
    chapter: 1,
    chapterName: "Cueva de Jura",
    width: 1800,
    waves: [
      { enemyId: "common-slime", count: 3 },
      { enemyId: "giant-bat", count: 2 },
    ],
  },
  {
    id: "jura-bat-nest",
    name: "Nido de Murciélagos",
    chapter: 1,
    chapterName: "Cueva de Jura",
    width: 2000,
    requiresStageId: "jura-cave",
    waves: [
      { enemyId: "giant-bat", count: 3 },
      { enemyId: "common-slime", count: 3 },
      { enemyId: "giant-bat", count: 4 },
    ],
  },
  {
    id: "jura-spider-den",
    name: "Guarida de la Araña Negra",
    chapter: 1,
    chapterName: "Cueva de Jura",
    width: 2200,
    requiresStageId: "jura-bat-nest",
    waves: [
      { enemyId: "giant-bat", count: 3 },
      { enemyId: "black-snake", count: 2 },
      { enemyId: "black-spider", count: 3 },
      { enemyId: "black-spider", count: 2 },
    ],
  },
  {
    id: "jura-spider-boss",
    name: "Madriguera de la Araña Negra Gigante",
    chapter: 1,
    chapterName: "Cueva de Jura",
    width: 1600,
    requiresStageId: "jura-spider-den",
    waves: [
      { enemyId: "giant-black-spider", count: 1 },
    ],
  },
  {
    id: "jura-forest",
    name: "Bosque de Jura",
    chapter: 2,
    chapterName: "Bosque de Jura",
    width: 2600,
    requiresStageId: "jura-spider-boss",
    waves: [
      { enemyId: "goblin-scout", count: 3 },
      { enemyId: "horn-rabbit", count: 2 },
      { enemyId: "forest-wolf", count: 2 },
    ],
  },
  {
    id: "jura-moth-glade",
    name: "Claro de las Polillas",
    chapter: 2,
    chapterName: "Bosque de Jura",
    width: 2400,
    requiresStageId: "jura-forest",
    waves: [
      { enemyId: "horn-rabbit", count: 3 },
      { enemyId: "hell-moth", count: 3 },
      { enemyId: "armored-beetle", count: 2 },
    ],
  },
  {
    id: "jura-goblin-village",
    name: "Aldea Goblin",
    chapter: 2,
    chapterName: "Bosque de Jura",
    width: 2400,
    requiresStageId: "jura-moth-glade",
    waves: [
      { enemyId: "goblin-scout", count: 5 },
      { enemyId: "horn-rabbit", count: 4 },
      { enemyId: "goblin-scout", count: 4 },
      { enemyId: "hobgoblin", count: 3 },
    ],
  },
  {
    id: "jura-ogre-village",
    name: "Aldea Ogro",
    chapter: 2,
    chapterName: "Bosque de Jura",
    width: 2600,
    requiresStageId: "jura-goblin-village",
    waves: [
      { enemyId: "hobgoblin", count: 3 },
      { enemyId: "ogre", count: 2 },
      { enemyId: "armored-beetle", count: 2 },
      { enemyId: "ogre", count: 3 },
    ],
  },
  {
    id: "jura-wolf-pack",
    name: "Manada de Colmillos",
    chapter: 3,
    chapterName: "Guarida del Líder Lobo",
    width: 2600,
    requiresStageId: "jura-ogre-village",
    waves: [
      { enemyId: "forest-wolf", count: 5 },
      { enemyId: "hobgoblin", count: 3 },
      { enemyId: "forest-wolf", count: 5 },
    ],
  },
  {
    id: "jura-wolf-lair",
    name: "Guarida del Líder Lobo",
    chapter: 3,
    chapterName: "Guarida del Líder Lobo",
    width: 1600,
    requiresStageId: "jura-wolf-pack",
    waves: [
      { enemyId: "leader-wolf", count: 1 },
    ],
  },
  {
    id: "jura-scorched-ruins",
    name: "Ruinas Calcinadas",
    chapter: 4,
    chapterName: "Ifrit y Shizu",
    width: 2600,
    requiresStageId: "jura-wolf-lair",
    waves: [
      { enemyId: "skeleton-soldier", count: 3 },
      { enemyId: "hell-moth", count: 3 },
      { enemyId: "skeleton-soldier", count: 3 },
      { enemyId: "ogre", count: 2 },
    ],
  },
  {
    id: "jura-ifrit-cavern",
    name: "Caverna de Ifrit",
    chapter: 4,
    chapterName: "Ifrit y Shizu",
    width: 1600,
    requiresStageId: "jura-scorched-ruins",
    waves: [
      { enemyId: "ifrit", count: 1 },
    ],
  },
  {
    id: "jura-swamp",
    name: "Pantano Lizardman",
    chapter: 5,
    chapterName: "Pantano Lizardman",
    width: 2600,
    requiresStageId: "jura-ifrit-cavern",
    waves: [
      { enemyId: "lizardman-scout", count: 4 },
      { enemyId: "skeleton-soldier", count: 4 },
      { enemyId: "lizardman-scout", count: 4 },
    ],
  },
  {
    id: "jura-lizard-fortress",
    name: "Fortaleza Lizardman",
    chapter: 5,
    chapterName: "Pantano Lizardman",
    width: 2800,
    requiresStageId: "jura-swamp",
    waves: [
      { enemyId: "lizardman-scout", count: 3 },
      { enemyId: "black-snake", count: 3 },
      { enemyId: "lizardman-warrior", count: 3 },
      { enemyId: "lizardman-warrior", count: 3 },
    ],
  },
  {
    id: "jura-lizard-chief",
    name: "Cámara de Gabil",
    chapter: 5,
    chapterName: "Pantano Lizardman",
    width: 1800,
    requiresStageId: "jura-lizard-fortress",
    waves: [
      { enemyId: "gabil", count: 1 },
    ],
  },
  {
    id: "jura-orc-land",
    name: "Territorio Orco",
    chapter: 6,
    chapterName: "Tierra Orca",
    width: 2800,
    requiresStageId: "jura-lizard-chief",
    waves: [
      { enemyId: "orc-soldier", count: 3 },
      { enemyId: "skeleton-soldier", count: 2 },
      { enemyId: "orc-soldier", count: 3 },
    ],
  },
  {
    id: "jura-orc-vanguard",
    name: "Vanguardia Orca",
    chapter: 6,
    chapterName: "Tierra Orca",
    width: 3000,
    requiresStageId: "jura-orc-land",
    waves: [
      { enemyId: "orc-soldier", count: 3 },
      { enemyId: "lizardman-warrior", count: 2 },
      { enemyId: "orc-officer", count: 2 },
      { enemyId: "orc-officer", count: 3 },
    ],
  },
  {
    id: "jura-orc-general",
    name: "Tienda del Orc General",
    chapter: 6,
    chapterName: "Tierra Orca",
    width: 1800,
    requiresStageId: "jura-orc-vanguard",
    waves: [
      { enemyId: "orc-general", count: 1 },
    ],
  },
  {
    id: "jura-orc-lord",
    name: "Campamento del Orc Lord",
    chapter: 7,
    chapterName: "Campamento del Orc Lord",
    width: 1800,
    requiresStageId: "jura-orc-general",
    waves: [
      { enemyId: "geld", count: 1 },
    ],
  },
];
