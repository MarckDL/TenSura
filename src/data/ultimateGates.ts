import type { SkillEvolutionDefinition } from "../types/game";
import { decimal } from "../utils/decimal";

/*
 * Requisitos tardíos de cada evolución a habilidad definitiva, con el ritmo de la novela [N] o aproximado [A]:
 * Rimuru obtiene Raphael/Beelzebuth al volverse Rey Demonio (tras Walpurgis y Clayman), Uriel con Hinata,
 * Belphegor con Veldora en el Laberinto, y los pecados capitales ligados a los Reyes Demonio (Luminus, Leon, Milim…).
 * Se SUMAN a los requisitos que ya tenía la evolución (etapas y materiales); nivel y almas toman el mayor. Todo sale de caps. 10-15.
 */
export type Gate = { stage: string; level: number; souls: number; materials: Record<string, number> };

const CLAYMAN = "walpurgis-clayman";
const ROY = "ruminas-roy";
const HINATA = "crusade-hinata";
const LUMINUS = "luminus-queen";
const MASAYUKI = "tournament-masayuki";
const VELDORA = "labyrinth-veldora";
const LEON = "leon-throne";

export const ultimateGates: Record<string, Gate> = {
  // Novela [N]
  raphael: { stage: CLAYMAN, level: 32, souls: 30000, materials: { "Corona de Clayman": 2, "Núcleo Ígneo": 6 } },
  beelzebuth: { stage: CLAYMAN, level: 34, souls: 40000, materials: { "Cristal Maldito": 6, "Corona de Clayman": 1, "Núcleo de Orc Lord": 3 } },
  uriel: { stage: HINATA, level: 38, souls: 45000, materials: { "Esencia de Luna Sagrada": 2, "Sello Sagrado": 4 } },
  // Pecados capitales ligados a Reyes Demonio [A]
  lucifer: { stage: HINATA, level: 36, souls: 25000, materials: { "Esencia de Luna Sagrada": 1, "Sello Sagrado": 4 } },
  satan: { stage: ROY, level: 34, souls: 25000, materials: { "Sangre de Valentine": 1, "Sello del Comandante": 2 } },
  samael: { stage: "walpurgis-milim", level: 34, souls: 25000, materials: { "Corazón de Milim": 1, "Escama Carmesí": 4 } },
  belphegor: { stage: VELDORA, level: 38, souls: 30000, materials: { "Núcleo de Zegion": 2, "Corazón de Hielo": 1 } },
  mammon: { stage: LEON, level: 40, souls: 30000, materials: { "Corona Dorada": 1, "Hebilla Dorada": 3 } },
  asmodeus: { stage: LUMINUS, level: 36, souls: 25000, materials: { "Cetro de Luminus": 1, "Esencia Nocturna": 3 } },
  // Cadenas de habilidades del sorteo [A]
  "omniscient-analyst": { stage: CLAYMAN, level: 32, souls: 20000, materials: { "Corona de Clayman": 1, "Cristal Maldito": 3 } },
  "supreme-fusion": { stage: CLAYMAN, level: 32, souls: 20000, materials: { "Hilo de Marioneta": 6, "Cristal Maldito": 2 } },
  "supreme-tuner": { stage: CLAYMAN, level: 32, souls: 20000, materials: { "Corona de Clayman": 1, "Hilo de Marioneta": 4 } },
  "final-symphony": { stage: ROY, level: 32, souls: 20000, materials: { "Sangre de Valentine": 1, "Colmillo de Sangre": 4 } },
  panopticon: { stage: ROY, level: 32, souls: 20000, materials: { "Sangre de Valentine": 1, "Colmillo de Sangre": 4 } },
  "destiny-eye": { stage: HINATA, level: 34, souls: 22000, materials: { "Esencia de Luna Sagrada": 1, "Sello Sagrado": 4 } },
  raguel: { stage: HINATA, level: 36, souls: 28000, materials: { "Esencia de Luna Sagrada": 1, "Sello Sagrado": 4 } },
  "absolute-nullification": { stage: HINATA, level: 36, souls: 25000, materials: { "Esencia de Luna Sagrada": 1, "Sello Sagrado": 4 } },
  indomitable: { stage: HINATA, level: 36, souls: 25000, materials: { "Esencia de Luna Sagrada": 1, "Sello Sagrado": 4 } },
  "genesis-creator": { stage: LUMINUS, level: 38, souls: 28000, materials: { "Cetro de Luminus": 1, "Esencia Nocturna": 3 } },
  eternal: { stage: LUMINUS, level: 38, souls: 28000, materials: { "Cetro de Luminus": 1, "Colmillo de Sangre": 4 } },
  "banquet-lord": { stage: MASAYUKI, level: 36, souls: 22000, materials: { "Corona Dorada": 1, "Hebilla Dorada": 3 } },
  "absolute-tracker": { stage: MASAYUKI, level: 36, souls: 22000, materials: { "Corona Dorada": 1, "Pluma Real": 4 } },
  "supreme-scholar": { stage: VELDORA, level: 38, souls: 25000, materials: { "Corazón de Hielo": 1, "Quitina del Laberinto": 6 } },
  "celestial-shot": { stage: VELDORA, level: 38, souls: 25000, materials: { "Corazón de Hielo": 1, "Fragmento de Piedra Mágica": 4 } },
  "absolute-inversion": { stage: LEON, level: 40, souls: 28000, materials: { "Corona Dorada": 1, "Núcleo de Zegion": 3 } },
  "logos-calculator": { stage: LEON, level: 40, souls: 28000, materials: { "Hebilla Dorada": 3, "Núcleo de Zegion": 3 } },
  "dimension-lord": { stage: LEON, level: 40, souls: 28000, materials: { "Bala Demoníaca": 4, "Núcleo de Zegion": 3 } },
};

export const hardenEvolution = (evolution: SkillEvolutionDefinition): SkillEvolutionDefinition => {
  const gate = ultimateGates[evolution.toSkillId];
  if (!gate) return evolution;
  const materialCosts = { ...evolution.materialCosts };
  for (const [name, amount] of Object.entries(gate.materials)) materialCosts[name] = Math.max(materialCosts[name] ?? 0, amount);
  return {
    ...evolution,
    requiredLevel: Math.max(evolution.requiredLevel, gate.level),
    soulCost: decimal(Math.max(evolution.soulCost.toNumber(), gate.souls)),
    materialCosts,
    requiredStageIds: [...new Set([...(evolution.requiredStageIds ?? []), gate.stage])],
  };
};
