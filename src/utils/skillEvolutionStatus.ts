import { fmt } from "../components/UI/PanelParts";
import { skillsById } from "../data/skills";
import { stages } from "../data/stages";
import type { PlayerState, SkillEvolutionDefinition } from "../types/game";
import { costStatus } from "./costStatus";

// «Se consigue tras: Cap. N · etapa»: la etapa más tardía exigida (o undefined si no pide ninguna).
export const stageSource = (stageIds: string[] = []): string | undefined => {
  const last = stageIds.map((id) => stages.find((stage) => stage.id === id)).filter((stage) => stage !== undefined).sort((a, b) => b.chapter - a.chapter)[0];
  return last ? `Cap. ${last.chapter} · ${last.name}` : undefined;
};

// Una línea secreta no se muestra hasta superar su etapa de revelación.
export const evolutionRevealed = (evolution: SkillEvolutionDefinition, clearedStageIds: string[]): boolean => !evolution.secret || clearedStageIds.includes(evolution.secret.revealStageId);

export type EvolutionRequirement = { key: string; label: string; ok: boolean; material?: string };

// Fuente única de requisitos de una evolución de habilidad: el panel los muestra todos y evolveSkill exige exactamente los mismos.
export const skillEvolutionRequirements = (
  player: PlayerState,
  game: { evolutionUnlockIds: string[]; clearedStageIds: string[] },
  evolution: SkillEvolutionDefinition,
): EvolutionRequirement[] => {
  const owns = player.skillIds.includes(evolution.fromSkillId) || player.intrinsicSkillIds.includes(evolution.fromSkillId);
  const cost = costStatus({ souls: evolution.soulCost.toNumber(), materials: evolution.materialCosts }, player);
  return [
    { key: "route", label: "Ruta de evolución desbloqueada (derrota a Geld)", ok: game.evolutionUnlockIds.includes("base-evolution-route") },
    { key: "owns", label: `Posees ${skillsById[evolution.fromSkillId]?.name ?? evolution.fromSkillId}`, ok: owns },
    { key: "new", label: "Aún no evolucionada", ok: !player.skillEvolutionHistory.includes(evolution.id) },
    { key: "level", label: `Nivel ${player.level}/${evolution.requiredLevel}`, ok: player.level >= evolution.requiredLevel },
    ...(evolution.requiredSkillIds ?? []).map((id) => ({ key: `skill-${id}`, label: `Posees ${skillsById[id]?.name ?? id}`, ok: player.skillIds.includes(id) || player.intrinsicSkillIds.includes(id) })),
    ...(evolution.requiredStageIds ?? []).map((id) => ({ key: `stage-${id}`, label: `Requiere derrotar: ${stages.find((stage) => stage.id === id)?.name ?? id}`, ok: game.clearedStageIds.includes(id) })),
    ...cost.lines.map((line) => ({ key: `cost-${line.label}`, label: `${line.label} ${fmt(line.have)}/${fmt(line.need)}`, ok: line.ok, material: line.material })),
  ];
};

export const canEvolveSkill = (player: PlayerState, game: { evolutionUnlockIds: string[]; clearedStageIds: string[] }, evolution: SkillEvolutionDefinition) =>
  skillEvolutionRequirements(player, game, evolution).every((requirement) => requirement.ok);
