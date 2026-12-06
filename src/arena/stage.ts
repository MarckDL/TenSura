import { createEnemyActor } from "../data/arenaEnemies";
import type { StageDef } from "../data/stages";
import { FLOOR_Y } from "./constants";
import { stepWithAi } from "./ai";
import { createArena } from "./sim";
import type { ArenaActor, ArenaInput, ArenaState } from "./types";

export type StageRun = { arena: ArenaState; stage: StageDef; waveIndex: number };

const SPAWN_START_OFFSET = 500; // px a la derecha del jugador
const SPAWN_SPACING = 130;

export const spawnWave = (state: ArenaState, stage: StageDef, waveIndex: number): ArenaState => {
  const wave = stage.waves[waveIndex];
  const player = state.actors.find((actor) => actor.side === "player");
  const startX = (player?.x ?? 0) + SPAWN_START_OFFSET;
  const spawned = Array.from({ length: wave.count }, (_, index) => {
    const actor = createEnemyActor(wave.enemyId, `${stage.id}-w${waveIndex}-${index}`, Math.min(state.width, startX + index * SPAWN_SPACING));
    return { ...actor, y: state.floorY };
  });
  return { ...state, actors: [...state.actors, ...spawned] };
};

export const createStageRun = (stage: StageDef, player: ArenaActor, companions: ArenaActor[] = []): StageRun => {
  const arena = createArena({ width: stage.width, floorY: FLOOR_Y, player: { ...player, y: FLOOR_Y } });
  return { stage, waveIndex: 0, arena: spawnWave({ ...arena, actors: [...arena.actors, ...companions] }, stage, 0) };
};

// stepArena marca "won" al morir el último enemigo; aquí se encadena la siguiente oleada antes de eso.
export const stepStage = (run: StageRun, playerInput: ArenaInput, dt: number): StageRun => {
  const arena = stepWithAi(run.arena, playerInput, dt);
  const hasNext = run.waveIndex + 1 < run.stage.waves.length;
  if (arena.status === "won" && hasNext) {
    const waveIndex = run.waveIndex + 1;
    return { ...run, waveIndex, arena: spawnWave({ ...arena, status: "running" }, run.stage, waveIndex) };
  }
  return { ...run, arena };
};
