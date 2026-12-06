export type BuildingId = "council-hall" | "forge" | "skill-workshop";

export type BuildingCost = { souls: number; materials: Record<string, number> };

export type BuildingDef = {
  id: BuildingId;
  name: string;
  description: string;
  maxLevel: 3;
  costs: BuildingCost[]; // índice 0 = construir (nivel 1)
  unlocks: string[][]; // funciones que se desbloquean al alcanzar cada nivel
};

// Costos de balance inicial, ajustables jugando.
export const buildings: BuildingDef[] = [
  {
    id: "council-hall",
    name: "Sala del Consejo",
    description: "Permite nombrar monstruos y llevar compañeros al combate.",
    maxLevel: 3,
    costs: [
      { souls: 100, materials: { "Gel de Slime": 3 } },
      { souls: 400, materials: { "Oreja Goblin": 5 } },
      { souls: 1200, materials: { "Colmillo de Lobo": 3 } },
    ],
    unlocks: [["naming", "companion-1"], ["companion-2"], []],
  },
  {
    id: "forge",
    name: "Forja",
    description: "Fabricación de equipo con las recetas conocidas.",
    maxLevel: 3,
    costs: [
      { souls: 100, materials: { "Cuerno de Conejo": 2 } },
      { souls: 400, materials: { "Membrana de Ala": 4 } },
      { souls: 1200, materials: { "Colmillo de Lobo": 2 } },
    ],
    unlocks: [["crafting"], [], []],
  },
  {
    id: "skill-workshop",
    name: "Taller de Habilidades",
    description: "Laboratorio de fusión y evolución de habilidades.",
    maxLevel: 3,
    costs: [
      { souls: 100, materials: { "Gel de Slime": 5 } },
      { souls: 400, materials: { "Oreja Goblin": 3, "Cuerno de Conejo": 3 } },
      { souls: 1200, materials: { "Colmillo de Lobo": 3 } },
    ],
    unlocks: [["skill-lab"], [], []],
  },
];

export const buildingsById = Object.fromEntries(buildings.map((building) => [building.id, building])) as Record<BuildingId, BuildingDef>;
