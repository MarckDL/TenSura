import { createEnemyActor } from "../data/arenaEnemies";
import type { StageDef } from "../data/stages";
import { FLOOR_Y } from "./constants";
import { stepWithAi } from "./ai";
import { createArena } from "./sim";
import type { ArenaActor, ArenaInput, ArenaState } from "./types";

export type StageRun = { arena: ArenaState; stage: StageDef; waveIndex: number; playerLevel?: number };

// Mapa 3D: semiancho del plano (~1,85x el ancho de la demo), largo de cada tramo de oleada y factor de las etapas de huida.
export const ARENA3D_DEPTH = 480;
export const SEGMENT_PX = 800;
const ESCAPE_STRETCH = 1.8;
const isEscape = (stage: StageDef): boolean => stage.objective?.type === "escape";

const SPAWN_START_OFFSET = 500; // px a la derecha del jugador
const SPAWN_SPACING = 130;

export const spawnWave = (state: ArenaState, stage: StageDef, waveIndex: number, playerLevel?: number): ArenaState => {
  const wave = stage.waves[waveIndex];
  const player = state.actors.find((actor) => actor.side === "player");
  const startX = (player?.x ?? 0) + SPAWN_START_OFFSET;
  const depth = state.depth;
  // 3D: la barrera avanza un tramo por oleada (una sola oleada o huida: sin barrera intermedia).
  const maxX = depth === undefined || isEscape(stage) ? state.maxX : stage.waves.length === 1 ? state.width : (waveIndex + 1) * SEGMENT_PX;
  const farX = Math.min((maxX ?? state.width) - 60, startX + 20);
  const spawned = Array.from({ length: wave.count }, (_, index) => {
    const x = depth === undefined ? Math.min(state.width, startX + index * SPAWN_SPACING) : farX - (index % 2) * SPAWN_SPACING;
    const actor = createEnemyActor(wave.enemyId, `${stage.id}-w${waveIndex}-${index}`, x, playerLevel);
    return { ...actor, y: state.floorY, ...(depth === undefined ? {} : { z: ((index + 0.5) / wave.count - 0.5) * depth * 1.4, faceX: -1, faceZ: 0 }) };
  });
  return { ...state, ...(maxX === undefined ? {} : { maxX }), actors: [...state.actors, ...spawned] };
};

// playerLevel: por defecto el que lleva el actor del jugador (perks.level, ver fromPlayer.ts); sin él, no hay escalado.
// three: mapa en plano (3D). La etapa guardada en el run ya trae el ancho (y la salida) ampliados.
export const createStageRun = (stage: StageDef, player: ArenaActor, companions: ArenaActor[] = [], playerLevel: number | undefined = player.perks.level, three = false): StageRun => {
  const big: StageDef = !three ? stage : {
    ...stage,
    width: isEscape(stage) ? Math.round(stage.width * ESCAPE_STRETCH) : Math.max(2, stage.waves.length) * SEGMENT_PX,
    ...(stage.objective?.type === "escape" ? { objective: { type: "escape" as const, exitX: Math.round(stage.objective.exitX * ESCAPE_STRETCH) } } : {}),
  };
  const planar = (actor: ArenaActor, z: number): ArenaActor => (three ? { ...actor, z, faceX: 1, faceZ: 0 } : actor);
  const arena = { ...createArena({ width: big.width, floorY: FLOOR_Y, player: planar({ ...player, y: FLOOR_Y }, 0) }), ...(three ? { depth: ARENA3D_DEPTH } : {}) };
  const actors = [...arena.actors, ...companions.map((actor, index) => planar(actor, (index % 2 ? -1 : 1) * 60 * (1 + Math.floor(index / 2))))];
  return { stage: big, waveIndex: 0, playerLevel, arena: spawnWave({ ...arena, actors }, big, 0, playerLevel) };
};

// Texto del objetivo para el HUD (esquina superior derecha); "" si es el objetivo normal de derrotar a todos.
export const objectiveLabel = (run: StageRun): string => {
  const objective = run.stage.objective;
  if (objective?.type === "survive") return `Sobrevive: ${Math.max(0, Math.ceil(objective.seconds - run.arena.timeMs / 1000))} s`;
  if (objective?.type === "escape") {
    const player = run.arena.actors.find((actor) => actor.side === "player");
    return `Huye hasta la salida: ${Math.max(0, Math.ceil(objective.exitX - (player?.x ?? 0)))} px`;
  }
  return "";
};

// Objetivos alternativos: ganar sobreviviendo N s o llegando a la salida. Solo si el combate sigue (morir pierde siempre).
const objectiveMet = (run: StageRun, arena: ArenaState): boolean => {
  const objective = run.stage.objective;
  if (objective?.type === "survive") return arena.timeMs >= objective.seconds * 1000;
  if (objective?.type === "escape") return arena.actors.some((actor) => actor.side === "player" && actor.hp > 0 && actor.x >= objective.exitX);
  return false;
};

// stepArena marca "won" al morir el último enemigo; aquí se encadena la siguiente oleada antes de eso.
export const stepStage = (run: StageRun, playerInput: ArenaInput, dt: number): StageRun => {
  const arena = stepWithAi(run.arena, playerInput, dt);
  if (arena.status === "running" && objectiveMet(run, arena)) return { ...run, arena: { ...arena, status: "won" } };
  const hasNext = run.waveIndex + 1 < run.stage.waves.length;
  if (arena.status === "won" && hasNext) {
    const waveIndex = run.waveIndex + 1;
    return { ...run, waveIndex, arena: spawnWave({ ...arena, status: "running" }, run.stage, waveIndex, run.playerLevel) };
  }
  return { ...run, arena };
};
