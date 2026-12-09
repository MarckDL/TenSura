import { create } from "zustand";
import { allyDefsById, type AllyDef } from "../data/allies";
import { addAllyXp, COMPANION_XP_SHARE, WORKER_XP_PER_MINUTE } from "../data/allyGrowth";
import { useCityStore } from "./useCityStore";
import { useMissionStore } from "./useMissionStore";

export type AllyRole = "idle" | "companion" | "worker";

export type AllyInstance = {
  id: string;
  defId: AllyDef["id"];
  name: string;
  level: number;
  xp: number;
  role: AllyRole;
  buildingId: string | null;
};

export type AllyStore = {
  allies: AllyInstance[];
  nameAlly: (defId: string, name: string) => boolean;
  assign: (allyId: string, role: AllyRole, buildingId?: string) => boolean;
  companionSlots: () => number;
  grantCompanionXp: (stageExperience: number) => void;
  grantWorkerXp: (minutes: number) => void;
  resetAllies: () => void;
};

export const useAllyStore = create<AllyStore>((set, get) => ({
  allies: [],
  companionSlots: () => {
    const city = useCityStore.getState();
    return city.isUnlocked("companion-3") ? 3 : city.isUnlocked("companion-2") ? 2 : city.isUnlocked("companion-1") ? 1 : 0;
  },
  nameAlly: (defId, rawName) => {
    const def = allyDefsById[defId as AllyDef["id"]];
    const name = rawName.trim();
    const city = useCityStore.getState();
    const taken = get().allies.some((member) => member.name.toLowerCase() === name.toLowerCase());
    const requirementMet = Boolean(def) && useMissionStore.getState().recruited().includes(def.id);
    if (!def || !name || taken || !requirementMet || !city.isUnlocked("naming") || !city.spendMagicules(def.namingCost)) return false;
    set((state) => ({
      allies: [...state.allies, { id: `ally-${state.allies.length + 1}`, defId: def.id, name, level: 1, xp: 0, role: "idle", buildingId: null }],
    }));
    return true;
  },
  assign: (allyId, role, buildingId) => {
    const member = get().allies.find((candidate) => candidate.id === allyId);
    if (!member) return false;
    if (role === "companion") {
      const others = get().allies.filter((candidate) => candidate.role === "companion" && candidate.id !== allyId).length;
      if (others >= get().companionSlots()) return false;
    }
    if (role === "worker" && (!buildingId || (useCityStore.getState().buildingLevels[buildingId] ?? 0) < 1)) return false;
    set((state) => ({
      allies: state.allies.map((candidate) =>
        candidate.id === allyId ? { ...candidate, role, buildingId: role === "worker" ? (buildingId ?? null) : null } : candidate),
    }));
    return true;
  },
  grantCompanionXp: (stageExperience) =>
    set((state) => ({ allies: state.allies.map((member) => (member.role === "companion" ? { ...member, ...addAllyXp(member, Math.floor(stageExperience * COMPANION_XP_SHARE)) } : member)) })),
  grantWorkerXp: (minutes) =>
    set((state) => ({ allies: state.allies.map((member) => (member.role === "worker" ? { ...member, ...addAllyXp(member, Math.floor(minutes * WORKER_XP_PER_MINUTE)) } : member)) })),
  resetAllies: () => set({ allies: [] }),
}));
