export type AllyDef = {
  id: "goblin-clan" | "storm-wolf" | "lizardman-guard" | "orc-guardian";
  name: string;
  sourceEnemyId: string; // los stats base salen de enemies.ts
  statMultiplier: number;
  namingCost: number; // magículas
  recruitMissionId: string; // misión del tablón que hay que completar para poder nombrarlo
  trait: string;
  workerMaterial: string; // material que produce al trabajar en la Forja
  workerPeriodMin: number; // minutos por unidad a nivel 1
};

// Los nombres propios los pone el jugador; aquí no se hardcodea canon.
export const allyDefs: AllyDef[] = [
  { id: "goblin-clan", name: "Clan Goblin", sourceEnemyId: "goblin-scout", statMultiplier: 1.2, namingCost: 100, recruitMissionId: "recruit-goblin", trait: "Ágiles y trabajadores: recolectan Oreja Goblin.", workerMaterial: "Oreja Goblin", workerPeriodMin: 20 },
  { id: "storm-wolf", name: "Lobo Tormenta", sourceEnemyId: "leader-wolf", statMultiplier: 1.2, namingCost: 150, recruitMissionId: "recruit-wolf", trait: "El más fuerte; en la Forja traen Colmillo de Lobo, muy despacio.", workerMaterial: "Colmillo de Lobo", workerPeriodMin: 90 },
  { id: "lizardman-guard", name: "Guardia Lizardman", sourceEnemyId: "lizardman-scout", statMultiplier: 1.2, namingCost: 120, recruitMissionId: "recruit-lizard", trait: "Resistentes: recolectan Escama Lizardman.", workerMaterial: "Escama Lizardman", workerPeriodMin: 30 },
  { id: "orc-guardian", name: "Guardián Orco", sourceEnemyId: "orc-soldier", statMultiplier: 1.2, namingCost: 150, recruitMissionId: "recruit-orc", trait: "Corpulentos: los mejores para aguantar golpes; recolectan Piel de Orc.", workerMaterial: "Piel de Orc", workerPeriodMin: 40 },
];

export const allyDefsById = Object.fromEntries(allyDefs.map((def) => [def.id, def])) as Record<AllyDef["id"], AllyDef>;
