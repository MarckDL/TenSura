import type { PlayerState } from "../types/game";
import { costStatus } from "../utils/costStatus";
import type { StageRun } from "../store/missionProgress";
import { MAX_RANK } from "./skillRanks";
import { skillsById } from "./skills";
import { stages } from "./stages";

/*
 * «Manas del Origen» [A original]: línea secreta UNIVERSAL de Manas. A diferencia de los otros cuatro (que consumen una definitiva concreta),
 * la despierta quien tenga al menos UNA definitiva Trascendida, sin perderla. Todo requisito sale de caps. <= 14.
 */
export const ORIGIN_MANAS_ID = "origin-manas";
export const WILL_SEED = "Semilla de Voluntad";
export const ORIGIN_LEVEL = 56;
export const ORIGIN_SOULS = 900000;

// Prueba: 3 rejugadas de jefes de caps. 11-14 (el mejor tiempo y «sin pociones» de cada etapa ya se registran en missions.runs).
export const ORIGIN_TRIAL: { stageId: string; label: string; seconds?: number }[] = [
  { stageId: "crusade-hinata", label: "Hinata (cap. 11): gana sin usar pociones" },
  { stageId: "labyrinth-zegion", label: "Zegion (cap. 13): sin pociones y en 150 s o menos", seconds: 150 },
  { stageId: "leon-throne", label: "Leon (cap. 14): sin pociones y en 180 s o menos", seconds: 180 },
];

export const trialStatus = (clearedStageIds: string[], runs: Record<string, StageRun>) =>
  ORIGIN_TRIAL.map((step) => ({ ...step, ok: clearedStageIds.includes(step.stageId) && Boolean(runs[step.stageId]?.potionless) && (step.seconds === undefined || (runs[step.stageId]?.bestMs ?? Infinity) <= step.seconds * 1000) }));

// Semilla de Voluntad: la sueltan los jefes finales de los caps. 13 (Veldora) y 14 (Leon) con poca probabilidad, con suerte acumulada garantizada.
export const SEED_STAGE_IDS = ["labyrinth-veldora", "leon-throne"];
export const SEED_CHANCE = 0.05;
export const SEED_PITY = 15; // a la derrota 15 sin semilla cae seguro
export const rollWillSeed = (pity: number, roll01: number): { drop: boolean; pity: number } => {
  const drop = pity + 1 >= SEED_PITY || roll01 < SEED_CHANCE;
  return { drop, pity: drop ? 0 : pity + 1 };
};

// Aparece (deja de ser «???») al tener una definitiva en rango Trascendida.
export const originManasRevealed = (player: Pick<PlayerState, "skillIds" | "intrinsicSkillIds" | "skillRanks">): boolean =>
  [...player.skillIds, ...player.intrinsicSkillIds].some((id) => skillsById[id]?.category === "ultimate" && id !== ORIGIN_MANAS_ID && (player.skillRanks[id] ?? 0) >= MAX_RANK);

export type OriginRequirement = { key: string; label: string; ok: boolean; material?: string };
export const originManasRequirements = (player: PlayerState, clearedStageIds: string[], runs: Record<string, StageRun>): OriginRequirement[] => {
  const cost = costStatus({ souls: ORIGIN_SOULS, materials: { [WILL_SEED]: 1 } }, player);
  return [
    { key: "new", label: "Aún no despertado", ok: !player.skillIds.includes(ORIGIN_MANAS_ID) },
    { key: "level", label: `Nivel ${player.level}/${ORIGIN_LEVEL}`, ok: player.level >= ORIGIN_LEVEL },
    ...trialStatus(clearedStageIds, runs).map((step) => ({ key: `trial-${step.stageId}`, label: `Prueba: ${step.label}`, ok: step.ok })),
    ...cost.lines.map((line) => ({ key: `cost-${line.label}`, label: `${line.label} ${line.have}/${line.need}`, ok: line.ok, material: line.material })),
  ];
};

// Todo requisito de etapa debe poder cumplirse en la campaña hasta el cap. 14.
export const originChapters = [...ORIGIN_TRIAL.map((step) => step.stageId), ...SEED_STAGE_IDS].map((id) => stages.find((stage) => stage.id === id)?.chapter ?? 99);
