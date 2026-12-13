import { enemiesById } from "./enemies";
import { evolutionRoutes, practiceSkillsByEnemyId, skillEvolutionDefinitions } from "./skillProgression";
import { skillsById } from "./skills";
import { stages } from "./stages";

export type SkillSource = { enemyId: string; enemyName: string; chapter: number; stageId: string; stageName: string };

// Primera etapa (rejugable) donde aparece cada enemigo.
const firstStage = (enemyId: string) => stages.filter((stage) => stage.waves.some((wave) => wave.enemyId === enemyId)).sort((a, b) => a.chapter - b.chapter)[0];

// Fuente determinista por práctica: el enemigo más temprano que enseña la habilidad al devorarlo.
export const skillSource = (skillId: string): SkillSource | undefined => {
  const options = Object.entries(practiceSkillsByEnemyId).filter(([enemyId, list]) => list.includes(skillId) && firstStage(enemyId) && enemiesById[enemyId])
    .map(([enemyId]) => ({ enemyId, stage: firstStage(enemyId)! })).sort((a, b) => a.stage.chapter - b.stage.chapter);
  const best = options[0];
  return best && { enemyId: best.enemyId, enemyName: enemiesById[best.enemyId].name, chapter: best.stage.chapter, stageId: best.stage.id, stageName: best.stage.name };
};

export const sourceText = (skillId: string): string | undefined => {
  const source = skillSource(skillId);
  return source && `Se aprende devorando: ${source.enemyName}, Cap. ${source.chapter}`;
};

// Habilidades base de cadena (sin evolución que las produzca) que llevan a una definitiva: lo que muestran las rutas ocultas del Taller.
const evolved = new Set(skillEvolutionDefinitions.map((evolution) => evolution.toSkillId));
export const chainBaseSkillIds: string[] = [...new Set(skillEvolutionDefinitions.map((evolution) => evolution.fromSkillId))].filter((id) => !evolved.has(id) && skillsById[id] && evolutionRoutes(id).length > 0);

export const hiddenRouteHint = (skillId: string): string | undefined => {
  const source = skillSource(skillId);
  return source && `Aún no posees ${skillsById[skillId].name}: se aprende devorando ${source.enemyName} en Cap. ${source.chapter}`;
};
