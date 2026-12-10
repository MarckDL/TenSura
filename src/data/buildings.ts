export type BuildingId = "council-hall" | "forge" | "skill-workshop" | "garden";

export type BuildingCost = { souls: number; materials: Record<string, number> };

export type BuildingDef = {
  id: BuildingId;
  name: string;
  description: string;
  maxLevel: 3;
  costs: BuildingCost[]; // índice 0 = construir (nivel 1)
  unlocks: string[][]; // funciones que se desbloquean al alcanzar cada nivel
  perks: string[]; // texto para el jugador: qué da cada nivel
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
    unlocks: [["naming", "missions", "companion-1"], ["companion-2"], ["companion-3", "ally-power"]],
    perks: ["Nombrar aliados y llevar 1 compañero al combate", "Una segunda plaza de compañero", "Una tercera plaza y los compañeros luchan un 10 % más fuerte"],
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
    perks: ["Recetas y equipo de tienda básicos; vender materiales", "Recetas y tienda de nivel 2 (orbes, capas, escamas, arcos)", "Recetas y tienda de nivel 3 y +20 % de almas al vender materiales"],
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
    perks: ["Fusionar dos habilidades activas (hasta 5 híbridas)", "Fusionar también pasivas (hasta 10 híbridas)", "Hasta 20 híbridas y fusiones un 20 % más baratas"],
  },
  {
    id: "garden",
    name: "Huerto de Hipokute",
    description: "Cultiva hierbas Hipokute para las pociones. Parcelas que crecen con el tiempo real.",
    maxLevel: 3,
    costs: [
      { souls: 80, materials: { "Gel de Slime": 2 } },
      { souls: 300, materials: { "Cuerno de Conejo": 3 } },
      { souls: 900, materials: { "Polvo de Polilla": 4 } },
    ],
    unlocks: [["garden"], [], []],
    perks: ["2 parcelas de hierbas", "3 parcelas", "4 parcelas"],
  },
];

export const buildingsById = Object.fromEntries(buildings.map((building) => [building.id, building])) as Record<BuildingId, BuildingDef>;
