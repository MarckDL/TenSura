import { create } from "zustand";
import { missions, missionsById } from "../data/missions";
import type { AllyDef } from "../data/allies";
import { addAllyXp } from "../data/allyGrowth";
import { addInventoryItem, removeMaterial } from "../utils/inventory";
import { baselineOf, measure, type MissionWorld, type StageRun } from "./missionProgress";
import { useAllyStore } from "./useAllyStore";
import { useCityStore } from "./useCityStore";
import { useGameStore, hasDefeated } from "./useGameStore";
import { usePlayerStore } from "./usePlayerStore";

export type MissionStore = {
  accepted: Record<string, number>; // id -> valor de partida (bajas de ese enemigo al aceptar; 0 en el resto)
  completed: string[];
  runs: Record<string, StageRun>; // etapa -> mejor tiempo y si se ganó sin pociones (para los desafíos)
  accept: (id: string) => boolean;
  claim: (id: string) => boolean;
  progress: (id: string) => { done: number; goal: number };
  recordRun: (stageId: string, timeMs: number, potionsUsed: number) => void;
  recruited: () => AllyDef["id"][];
  resetMissions: () => void;
};

const world = (runs: Record<string, StageRun>): MissionWorld => {
  const game = useGameStore.getState();
  return {
    killCounts: game.killCounts, defeated: (enemyId) => hasDefeated(game, enemyId), clearedStageIds: game.clearedStageIds, runs,
    player: usePlayerStore.getState().player, allies: useAllyStore.getState().allies, buildingLevels: useCityStore.getState().buildingLevels,
  };
};

export const useMissionStore = create<MissionStore>((set, get) => ({
  accepted: {},
  completed: [],
  runs: {},
  progress: (id) => {
    const mission = missionsById[id];
    if (!mission) return { done: 0, goal: 0 };
    const base = get().accepted[id];
    const result = measure(mission, base ?? 0, world(get().runs));
    return base === undefined ? { done: 0, goal: result.goal } : result;
  },
  accept: (id) => {
    const mission = missionsById[id];
    if (!mission || get().accepted[id] !== undefined || get().completed.includes(id)) return false;
    if (!useCityStore.getState().isUnlocked("missions")) return false;
    if (mission.requiresStageId && !useGameStore.getState().clearedStageIds.includes(mission.requiresStageId)) return false;
    if (mission.minLevel && usePlayerStore.getState().player.level < mission.minLevel) return false;
    set((state) => ({ accepted: { ...state.accepted, [id]: baselineOf(mission, useGameStore.getState().killCounts) } }));
    return true;
  },
  claim: (id) => {
    const mission = missionsById[id];
    const { done, goal } = get().progress(id);
    if (!mission || get().accepted[id] === undefined || get().completed.includes(id) || done < goal) return false;
    const { reward } = mission;
    if (mission.goal.type === "deliver") {
      const materials = removeMaterial(usePlayerStore.getState().player.materials, mission.goal.material, mission.goal.count);
      if (!materials) return false;
      usePlayerStore.setState((state) => ({ player: { ...state.player, materials } }));
    }
    usePlayerStore.getState().grantCombatRewards({
      souls: reward.souls ?? 0,
      experience: 0,
      materials: Object.entries(reward.materials ?? {}).flatMap(([name, amount]) => Array(amount).fill(name) as string[]),
      skillIds: reward.skillId ? [reward.skillId] : [],
      itemIds: Object.entries(reward.items ?? {}).flatMap(([itemId, amount]) => Array(amount).fill(itemId) as string[]),
      skillFragments: reward.fragments,
    });
    usePlayerStore.setState((state) => {
      let inventory = state.player.inventory;
      for (const [potionId, amount] of Object.entries(reward.potions ?? {})) inventory = addInventoryItem(inventory, potionId, amount);
      return { player: { ...state.player, inventory, attributePoints: state.player.attributePoints + (reward.attributePoints ?? 0) } };
    });
    if (reward.magicules) useCityStore.getState().addMagicules(reward.magicules);
    if (reward.allyXp) useAllyStore.setState((state) => ({ allies: state.allies.map((member) => ({ ...member, ...addAllyXp(member, reward.allyXp ?? 0) })) }));
    set((state) => {
      const accepted = { ...state.accepted };
      delete accepted[id];
      return { accepted, completed: [...state.completed, id] };
    });
    return true;
  },
  recordRun: (stageId, timeMs, potionsUsed) =>
    set((state) => {
      const before = state.runs[stageId];
      return { runs: { ...state.runs, [stageId]: { bestMs: Math.min(before?.bestMs ?? Infinity, Math.round(timeMs)), potionless: Boolean(before?.potionless) || potionsUsed === 0 } } };
    }),
  recruited: () => get().completed.map((id) => missionsById[id]?.reward.recruit).filter((id): id is AllyDef["id"] => Boolean(id)),
  resetMissions: () => set({ accepted: {}, completed: [], runs: {} }),
}));

export const missionList = missions;
