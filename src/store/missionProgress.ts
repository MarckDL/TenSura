import type { MissionDef } from "../data/missions";
import type { AllyInstance } from "./useAllyStore";
import type { PlayerState } from "../types/game";

export type StageRun = { bestMs: number; potionless: boolean }; // mejor tiempo y si alguna vez se ganó sin pociones
export type MissionWorld = {
  killCounts: Record<string, number>;
  defeated: (enemyId: string) => boolean;
  clearedStageIds: string[];
  runs: Record<string, StageRun>;
  player: Pick<PlayerState, "level" | "materials" | "inventory" | "equippedItemIds" | "itemLevels" | "skillIds" | "intrinsicSkillIds" | "skillRanks" | "evolutionHistory">;
  allies: Pick<AllyInstance, "defId" | "level">[];
  buildingLevels: Record<string, number>;
};

// Valor de partida de una misión al aceptarla: solo las bajas cuentan desde ese momento; el resto se mide sobre el estado actual.
export const baselineOf = (mission: MissionDef, killCounts: Record<string, number>): number => (mission.goal.type === "kill" ? killCounts[mission.goal.enemyId] ?? 0 : 0);

// Progreso { done, goal } de una misión aceptada (done nunca pasa de goal).
export const measure = (mission: MissionDef, baseline: number, world: MissionWorld): { done: number; goal: number } => {
  const { goal } = mission;
  const cap = (done: number, total: number) => ({ done: Math.max(0, Math.min(total, Math.floor(done))), goal: total });
  const flag = (ok: boolean) => cap(ok ? 1 : 0, 1);
  const { player } = world;
  switch (goal.type) {
    case "kill": return cap((world.killCounts[goal.enemyId] ?? 0) - baseline, goal.count);
    case "clear": return flag(world.clearedStageIds.includes(goal.stageId));
    case "clearNoPotion": return flag(world.clearedStageIds.includes(goal.stageId) && Boolean(world.runs[goal.stageId]?.potionless));
    case "clearFast": return flag(world.clearedStageIds.includes(goal.stageId) && (world.runs[goal.stageId]?.bestMs ?? Infinity) <= goal.seconds * 1000);
    case "deliver": return cap(player.materials[goal.material]?.toNumber() ?? 0, goal.count);
    case "bestiary": return cap(goal.enemyIds.filter(world.defeated).length, goal.count);
    case "owns": return flag((player.inventory[goal.itemId] ?? 0) > 0 || Object.values(player.equippedItemIds).includes(goal.itemId));
    case "upgrade": return cap(Math.max(0, ...Object.values(player.itemLevels ?? {})), goal.level);
    case "level": return cap(player.level, goal.level);
    case "skills": return cap([...player.skillIds, ...player.intrinsicSkillIds].filter((id) => (player.skillRanks[id] ?? 0) >= (goal.rank ?? 0)).length, goal.count);
    case "ally": return cap(goal.defId ? world.allies.filter((a) => a.defId === goal.defId).length : world.allies.length, goal.count);
    case "allyLevel": return cap(Math.max(0, ...world.allies.map((a) => a.level)), goal.level);
    case "building": return cap(world.buildingLevels[goal.buildingId] ?? 0, goal.level);
    case "evolution": return cap(player.evolutionHistory.length, goal.count);
  }
};
