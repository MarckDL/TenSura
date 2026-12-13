import type { SkillDefinition } from "../types/game";

// Rangos de habilidad: 0 Base, 1 Avanzada, 2 Superior, 3 Trascendida (la categoría «Definitiva» de las habilidades es otra cosa). Aplica a toda habilidad.
export const MAX_RANK = 3;
export const RANK_NAMES = ["Base", "Avanzada", "Superior", "Trascendida"] as const;
export const ORC_LORD_STAGE_ID = "jura-orc-lord";

export const clampRank = (rank: number | undefined): number => Math.min(MAX_RANK, Math.max(0, Math.floor(rank ?? 0)));
export const rankLabel = (name: string, rank: number): string => `${name} · ${RANK_NAMES[clampRank(rank)]}`;

// Multiplicadores por rango (se compara siempre contra el rango 0).
export const rankPowerMult = (rank: number): number => 2 ** clampRank(rank); // poder de activas y de sanación: se duplica por rango (1, 2, 4, 8); además escala con tu stat (skillPower)
export const rankMpMult = (rank: number): number => 1 + 0.2 * clampRank(rank); // pero cuestan más MP: más poder, más requisitos
export const rankCooldownMult = (rank: number): number => 1 - 0.12 * clampRank(rank); // −12 % de recarga por rango (−36 % en Trascendida)
export const rankAreaMult = (rank: number): number => 1 + 0.25 * clampRank(rank); // área, alcance y radio de campos: +25 % por rango
export const rankPassiveMult = (rank: number): number => 1 + 0.3 * clampRank(rank); // % de pasivas, buffs y debuffs
export const rankDurationMult = (rank: number): number => 1 + 0.2 * clampRank(rank); // buffs e invocaciones
export const summonCountForRank = (rank: number): number => 1 + (clampRank(rank) >= 1 ? 1 : 0) + (clampRank(rank) >= 3 ? 1 : 0); // Clonación: 1 → 2 (Avanzada) → 3 (Trascendida)
export const SURVIVE_REGEN_PER_RANK = 0.004; // «sobrevivir» no tiene número: cada rango añade 0,4 % de regeneración por segundo
export const DEFINITIVE_ECHO = 0.5; // rango 3: las activas de daño añaden un eco con el 50 % del poder

const SOUL_BASE: Record<SkillDefinition["category"], number> = { intrinsic: 100, support: 150, unique: 300, ultimate: 600 };
const SOUL_RANK_MULT = [1, 3, 9];
const RANK_MATERIALS: Record<number, Record<string, number>> = {
  1: { "Gel de Slime": 3 },
  2: { "Colmillo de Lobo": 3, "Núcleo Ígneo": 1 },
  3: { "Núcleo Ígneo": 2, "Núcleo de Orc Lord": 1 },
};

export const RANK_LEVELS = [5, 15, 25]; // nivel mínimo del jugador para rango 1, 2 y 3
export type RankCost = { souls: number; materials: Record<string, number>; requiresStageId?: string; requiresLevel: number };

// Las definitivas (las más fuertes) suben con requisitos progresivos: Orc Lord (cap. 6) -> Comandante de Falmuth (cap. 9) -> Hinata (cap. 11), con materiales de cada tramo.
const ULTIMATE_RANKS: RankCost[] = [
  { souls: 600, requiresLevel: 15, requiresStageId: ORC_LORD_STAGE_ID, materials: { "Gel de Slime": 3, "Núcleo Ígneo": 2 } },
  { souls: 3600, requiresLevel: 26, requiresStageId: "falmuth-commander", materials: { "Colmillo de Lobo": 3, "Núcleo Ígneo": 2, "Sello del Comandante": 1 } },
  { souls: 16200, requiresLevel: 38, requiresStageId: "crusade-hinata", materials: { "Núcleo Ígneo": 2, "Núcleo de Orc Lord": 2, "Corona de Clayman": 2, "Esencia de Luna Sagrada": 1 } },
];

// Coste de pasar al rango `nextRank` (1..3). El rango Trascendida exige haber derrotado al Orc Lord (las definitivas, más).
export const rankCost = (skill: SkillDefinition, nextRank: number): RankCost => {
  const rank = Math.min(MAX_RANK, Math.max(1, nextRank));
  if (skill.category === "ultimate") return { ...ULTIMATE_RANKS[rank - 1], materials: { ...ULTIMATE_RANKS[rank - 1].materials } };
  return {
    souls: SOUL_BASE[skill.category] * SOUL_RANK_MULT[rank - 1],
    materials: { ...RANK_MATERIALS[rank] },
    requiresLevel: RANK_LEVELS[rank - 1],
    ...(rank === MAX_RANK ? { requiresStageId: ORC_LORD_STAGE_ID } : {}),
  };
};

// Una híbrida nace con el rango medio (hacia abajo) de sus dos partes: fusionar habilidades mejoradas conserva parte de su mejora.
export const inheritedRank = (ranks: Record<string, number>, aId: string, bId: string): number =>
  Math.floor((clampRank(ranks[aId]) + clampRank(ranks[bId])) / 2);
