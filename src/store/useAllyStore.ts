import { create } from "zustand";
import { allyDefsById, allyDefForEnemy, allyUnlocked, evolutionPrice, evolutionReady, namingPrice, type AllyDef, type AllyPrice } from "../data/allies";
import { cleanAllyName, isRecruitable, MAX_ALLIES, recruitChance, recruitCost, recruitRoll } from "../data/allyRecruit";
import { addAllyXp, COMPANION_XP_SHARE, MAX_COMPANIONS, WORKER_XP_PER_MINUTE } from "../data/allyGrowth";
import { missionsById } from "../data/missions";
import { useCityStore } from "./useCityStore";
import { useGameStore } from "./useGameStore";
import { useMissionStore } from "./useMissionStore";
import { usePlayerStore } from "./usePlayerStore";
import { removeMaterial } from "../utils/inventory";

export type AllyRole = "idle" | "companion" | "worker";

export type AllyInstance = {
  id: string;
  defId: AllyDef["id"];
  name: string;
  level: number;
  xp: number;
  role: AllyRole;
  buildingId: string | null;
  origin?: string; // enemigo del que se reclutó (solo informativo)
};

export type RecruitResult = { ok: boolean; reason?: "unavailable" | "name" | "limit" | "souls" | "failed" };

export type AllyStore = {
  allies: AllyInstance[];
  recruitAttempts: number;
  nameAlly: (defId: string, name: string) => boolean;
  unlockedDefIds: () => string[];
  recruitEnemy: (enemyId: string, name: string) => RecruitResult;
  renameAlly: (allyId: string, name: string) => boolean;
  dismissAlly: (allyId: string) => boolean;
  evolveAlly: (allyId: string) => boolean;
  assign: (allyId: string, role: AllyRole, buildingId?: string) => boolean;
  companionSlots: () => number;
  grantCompanionXp: (stageExperience: number) => void;
  grantWorkerXp: (minutes: number) => void;
  resetAllies: () => void;
};

const nextId = (allies: AllyInstance[]): string => `ally-${allies.reduce((max, member) => Math.max(max, Number(member.id.replace("ally-", "")) || 0), 0) + 1}`;
// ¿Hay magículas, almas y materiales para el precio? (se comprueba todo antes de gastar nada)
export const canPay = (price: AllyPrice): boolean => {
  const { souls, materials } = usePlayerStore.getState().player;
  return useCityStore.getState().magicules >= price.magicules && souls.gte(price.souls) && Object.entries(price.materials).every(([name, amount]) => (materials[name]?.toNumber() ?? 0) >= amount);
};
const pay = (price: AllyPrice): boolean => {
  if (!canPay(price)) return false;
  let materials = usePlayerStore.getState().player.materials;
  for (const [name, amount] of Object.entries(price.materials)) materials = removeMaterial(materials, name, amount) ?? materials;
  useCityStore.getState().spendMagicules(price.magicules);
  const player = usePlayerStore.getState().player;
  usePlayerStore.setState({ player: { ...player, souls: player.souls.minus(price.souls), materials } });
  return true;
};
const nameTaken = (allies: AllyInstance[], name: string, exceptId?: string): boolean => allies.some((member) => member.id !== exceptId && member.name.toLowerCase() === name.toLowerCase());

export const useAllyStore = create<AllyStore>((set, get) => ({
  allies: [],
  recruitAttempts: 0,
  // 0-3 por la Sala del Consejo; el 4.º y el 5.º llegan con el nivel del jugador (30 y 50) y exigen las 3 plazas del edificio.
  companionSlots: () => {
    const city = useCityStore.getState();
    const building = city.isUnlocked("companion-3") ? 3 : city.isUnlocked("companion-2") ? 2 : city.isUnlocked("companion-1") ? 1 : 0;
    if (building < 3) return building;
    const level = usePlayerStore.getState().player.level;
    return Math.min(MAX_COMPANIONS, building + (level >= 30 ? 1 : 0) + (level >= 50 ? 1 : 0));
  },
  unlockedDefIds: () => {
    const cleared = useGameStore.getState().clearedStageIds;
    const completed = useMissionStore.getState().completed;
    return Object.values(allyDefsById).filter((def) => allyUnlocked(def, completed, cleared, (id) => missionsById[id]?.reward.recruit)).map((def) => def.id);
  },
  nameAlly: (defId, rawName) => {
    const def = allyDefsById[defId];
    const name = def ? (def.canonName ?? cleanAllyName(rawName)) : null;
    const city = useCityStore.getState();
    const { allies } = get();
    const duplicateCanon = Boolean(def?.canonName) && allies.some((member) => allyDefsById[member.defId]?.canonName === def?.canonName);
    if (!def || !name || nameTaken(allies, name) || duplicateCanon || allies.length >= MAX_ALLIES || !get().unlockedDefIds().includes(def.id) || !city.isUnlocked("naming") || !pay(namingPrice(def))) return false;
    set((state) => ({ allies: [...state.allies, { id: nextId(state.allies), defId: def.id, name, level: 1, xp: 0, role: "idle", buildingId: null }] }));
    return true;
  },
  // Reclutar a un enemigo recién vencido: cuesta almas, tiene probabilidad (determinista) y, si sale bien, nace un aliado con el nombre elegido.
  recruitEnemy: (enemyId, rawName) => {
    const def = allyDefForEnemy(enemyId);
    const name = cleanAllyName(rawName);
    const player = usePlayerStore.getState().player;
    const { allies, recruitAttempts } = get();
    if (!def || !isRecruitable(enemyId) || !useCityStore.getState().isUnlocked("naming")) return { ok: false, reason: "unavailable" };
    if (!name || nameTaken(allies, name)) return { ok: false, reason: "name" };
    if (allies.length >= MAX_ALLIES) return { ok: false, reason: "limit" };
    const cost = recruitCost(enemyId);
    if (player.souls.lt(cost)) return { ok: false, reason: "souls" };
    usePlayerStore.setState({ player: { ...player, souls: player.souls.minus(cost) } });
    set({ recruitAttempts: recruitAttempts + 1 });
    if (recruitRoll(`${name}|${enemyId}|${allies.length}|${recruitAttempts}`) >= recruitChance(enemyId, player.level)) return { ok: false, reason: "failed" };
    set((state) => ({ allies: [...state.allies, { id: nextId(state.allies), defId: def.id, name, level: 1, xp: 0, role: "idle", buildingId: null, origin: enemyId.replace(/-elite$/, "") }] }));
    return { ok: true };
  },
  renameAlly: (allyId, rawName) => {
    const member = get().allies.find((candidate) => candidate.id === allyId);
    const name = cleanAllyName(rawName);
    if (!member || !name || allyDefsById[member.defId]?.canonName || nameTaken(get().allies, name, allyId)) return false;
    set((state) => ({ allies: state.allies.map((candidate) => (candidate.id === allyId ? { ...candidate, name } : candidate)) }));
    return true;
  },
  dismissAlly: (allyId) => {
    if (!get().allies.some((member) => member.id === allyId)) return false;
    set((state) => ({ allies: state.allies.filter((member) => member.id !== allyId) }));
    return true;
  },
  // Evolución: cambia a la especie siguiente conservando nombre, nivel y XP; cuesta magículas.
  evolveAlly: (allyId) => {
    const member = get().allies.find((candidate) => candidate.id === allyId);
    const evolution = member ? allyDefsById[member.defId]?.evolvesTo : undefined;
    if (!member || !evolution || !allyDefsById[evolution.defId] || !evolutionReady(evolution, member.level, useGameStore.getState().clearedStageIds) || !pay(evolutionPrice(evolution))) return false;
    set((state) => ({ allies: state.allies.map((candidate) => (candidate.id === allyId ? { ...candidate, defId: evolution.defId } : candidate)) }));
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
  resetAllies: () => set({ allies: [], recruitAttempts: 0 }),
}));
