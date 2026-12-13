import type { ShapeKind } from "../arena/shapes";
import type { ArenaSkillSpec } from "../arena/types";
import { rosterDefs } from "./alliesRoster";

export type AllyShape = { kind: ShapeKind; color: string; w: number; h: number };
// Habilidad de un aliado: se aprende al llegar a `level` (nivel 1 = la que hereda de su especie). Máximo 4 por aliado (huecos 1-4 del combate).
export type AllySkill = { level: number; label: string; spec: ArenaSkillSpec };

export type AllyDef = {
  id: string;
  name: string;
  sourceEnemyId?: string; // los stats base salen de enemies.ts...
  baseStats?: { hp: number; mp: number; str: number; mag: number; def: number; spd: number }; // ...o de aquí (personajes canon, sin enemigo equivalente)
  statMultiplier: number;
  namingCost: number; // magículas
  recruitMissionId?: string; // misión del tablón que hay que completar para poder nombrarlo
  joinStageId?: string; // alternativa: etapa que hay que haber ganado
  canonName?: string; // personaje único con nombre propio (no se puede renombrar al reclutarlo, solo uno)
  recruitFrom?: string[]; // enemigos vencidos (y sus versiones -elite) que se pueden reclutar como esta especie
  tier: 1 | 2 | 3 | 4 | 5; // rango de poder: 1 especie, 2 canon, 3 primera evolución, 4 Gran Oni/primordial sin evolucionar, 5 primordial ascendido o Lobo Estelar Divino (ver ALLY_TIER_SHARE)
  namingSouls?: number; // coste extra de nombrarlo: almas
  namingMaterials?: Record<string, number>; // coste extra de nombrarlo: materiales
  evolvesTo?: { defId: string; level: number; cost: number; souls?: number; materials?: Record<string, number>; stageId?: string }; // cost = magículas; stageId = etapa de la campaña que hay que haber ganado
  evolvedOnly?: boolean; // solo se obtiene evolucionando
  trait: string;
  workerMaterial: string; // material que produce al trabajar en la Forja
  workerPeriodMin: number; // minutos por unidad a nivel 1
  shape: AllyShape;
  skills: AllySkill[];
};

export const MAX_ALLY_NAME = 24;

// Precio completo de nombrar o evolucionar: magículas + almas + materiales.
export type AllyPrice = { magicules: number; souls: number; materials: Record<string, number> };
export const namingPrice = (def: AllyDef): AllyPrice => ({ magicules: def.namingCost, souls: def.namingSouls ?? 0, materials: def.namingMaterials ?? {} });
export const evolutionPrice = (evolution: NonNullable<AllyDef["evolvesTo"]>): AllyPrice => ({ magicules: evolution.cost, souls: evolution.souls ?? 0, materials: evolution.materials ?? {} });

// Los nombres propios los pone el jugador (salvo los personajes canon); las especies reclutables salen de los enemigos del juego.
export const allyDefs: AllyDef[] = rosterDefs;

export const allyDefsById = Object.fromEntries(allyDefs.map((def) => [def.id, def])) as Record<string, AllyDef>;

// Especie a la que pertenece un enemigo vencido (las versiones élite cuentan como su especie base).
export const allyDefForEnemy = (enemyId: string): AllyDef | undefined => {
  const base = enemyId.replace(/-elite$/, "");
  return allyDefs.find((def) => def.recruitFrom?.includes(base));
};

// ¿Se puede nombrar (con el formulario del panel)? Misión completada o etapa ganada; los evolucionados y los solo-reclutables no.
export const allyUnlocked = (def: AllyDef, completedMissions: string[], clearedStageIds: string[], missionRecruits: (id: string) => string | undefined): boolean =>
  !def.evolvedOnly && (completedMissions.some((id) => missionRecruits(id) === def.id) || Boolean(def.joinStageId && clearedStageIds.includes(def.joinStageId)));

// Habilidades conocidas a este nivel (hasta 4, las de nivel más bajo primero).
export const knownAllySkills = (def: AllyDef, level: number): AllySkill[] => def.skills.filter((skill) => skill.level <= level).slice(0, 4);

// ¿Cumple nivel y etapa de la historia? (las magículas se comprueban al gastarlas)
export const evolutionReady = (evolution: NonNullable<AllyDef["evolvesTo"]>, level: number, clearedStageIds: string[]): boolean =>
  level >= evolution.level && (!evolution.stageId || clearedStageIds.includes(evolution.stageId));
