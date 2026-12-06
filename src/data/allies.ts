export type AllyDef = {
  id: "goblin-clan" | "storm-wolf";
  name: string;
  sourceEnemyId: string; // los stats base salen de enemies.ts
  statMultiplier: number;
  namingCost: number; // magiculas
  requiresStageId?: string;
};

// Los nombres propios los pone el jugador; aquí no se hardcodea canon.
export const allyDefs: AllyDef[] = [
  { id: "goblin-clan", name: "Clan Goblin", sourceEnemyId: "goblin-scout", statMultiplier: 1.2, namingCost: 100 },
  { id: "storm-wolf", name: "Lobo Tormenta", sourceEnemyId: "leader-wolf", statMultiplier: 1.2, namingCost: 100, requiresStageId: "jura-wolf-lair" },
];

export const allyDefsById = Object.fromEntries(allyDefs.map((def) => [def.id, def])) as Record<AllyDef["id"], AllyDef>;
