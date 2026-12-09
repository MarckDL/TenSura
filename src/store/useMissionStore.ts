import { create } from "zustand";
import { missions, missionsById } from "../data/missions";
import type { AllyDef } from "../data/allies";
import { useCityStore } from "./useCityStore";
import { useGameStore } from "./useGameStore";
import { usePlayerStore } from "./usePlayerStore";

export type MissionStore = {
  accepted: Record<string, number>; // id -> bajas de ese enemigo al aceptar
  completed: string[];
  accept: (id: string) => boolean;
  claim: (id: string) => boolean;
  progress: (id: string) => { done: number; goal: number };
  recruited: () => AllyDef["id"][];
  resetMissions: () => void;
};

export const useMissionStore = create<MissionStore>((set, get) => ({
  accepted: {},
  completed: [],
  progress: (id) => {
    const mission = missionsById[id];
    if (!mission || get().accepted[id] === undefined) return { done: 0, goal: mission?.count ?? 0 };
    const kills = useGameStore.getState().killCounts[mission.enemyId] ?? 0;
    return { done: Math.min(mission.count, Math.max(0, kills - get().accepted[id])), goal: mission.count };
  },
  accept: (id) => {
    const mission = missionsById[id];
    if (!mission || get().accepted[id] !== undefined || get().completed.includes(id)) return false;
    if (!useCityStore.getState().isUnlocked("missions")) return false;
    if (mission.requiresStageId && !useGameStore.getState().clearedStageIds.includes(mission.requiresStageId)) return false;
    set((state) => ({ accepted: { ...state.accepted, [id]: useGameStore.getState().killCounts[mission.enemyId] ?? 0 } }));
    return true;
  },
  claim: (id) => {
    const mission = missionsById[id];
    const { done, goal } = get().progress(id);
    if (!mission || get().accepted[id] === undefined || get().completed.includes(id) || done < goal) return false;
    const { reward } = mission;
    usePlayerStore.getState().grantCombatRewards({
      souls: reward.souls ?? 0,
      experience: 0,
      materials: Object.entries(reward.materials ?? {}).flatMap(([name, amount]) => Array(amount).fill(name) as string[]),
      skillIds: reward.skillId ? [reward.skillId] : [],
    });
    if (reward.magicules) useCityStore.getState().addMagicules(reward.magicules);
    set((state) => {
      const accepted = { ...state.accepted };
      delete accepted[id];
      return { accepted, completed: [...state.completed, id] };
    });
    return true;
  },
  recruited: () => get().completed.map((id) => missionsById[id]?.reward.recruit).filter((id): id is AllyDef["id"] => Boolean(id)),
  resetMissions: () => set({ accepted: {}, completed: [] }),
}));

export const missionList = missions;
