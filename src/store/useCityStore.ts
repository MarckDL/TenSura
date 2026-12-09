import { create } from "zustand";
import { allyDefsById, type AllyDef } from "../data/allies";
import { buildingsById, type BuildingCost } from "../data/buildings";
import { decimal } from "../utils/decimal";
import { usePlayerStore } from "./usePlayerStore";

export type WorkerInfo = { id: string; defId: AllyDef["id"]; level: number; role: string; buildingId: string | null };
export type CollectResult = { minutes: number; magicules: number; materials: Record<string, number> };

export type CityStore = {
  workerProgress: Record<string, number>; // fracción de unidad de material ya trabajada, por aliado
  buildingLevels: Record<string, number>;
  magicules: number;
  lastCollectAt: number;
  build: (id: string) => boolean;
  upgrade: (id: string) => boolean;
  addMagicules: (amount: number) => void;
  spendMagicules: (amount: number) => boolean;
  collect: (nowMs: number, workers?: WorkerInfo[]) => CollectResult;
  isUnlocked: (feature: string) => boolean;
  resetCity: () => void;
};

const initialCity = { buildingLevels: {} as Record<string, number>, magicules: 0, lastCollectAt: 0, workerProgress: {} as Record<string, number> };
const EMPTY_COLLECT: CollectResult = { minutes: 0, magicules: 0, materials: {} };
const COUNCIL_WORKER_BONUS = 0.1; // +10 % de magículas por trabajador de la Sala, +1 % por nivel suyo
const COUNCIL_WORKER_LEVEL_BONUS = 0.01;
const WORKER_SPEED_PER_LEVEL = 0.05; // +5 % de velocidad de recolección por nivel

const MAGICULES_PER_LEVEL_PER_MINUTE = 5;
const MAX_COLLECT_MS = 8 * 60 * 60 * 1000; // igual que el tope del progreso offline existente

// Descuenta almas y materiales del jugador; devuelve false sin tocar nada si falta algo.
const pay = (cost: BuildingCost): boolean => {
  const { player } = usePlayerStore.getState();
  const enoughMaterials = Object.entries(cost.materials).every(([name, amount]) => (player.materials[name]?.gte(amount) ?? false));
  if (!player.souls.gte(cost.souls) || !enoughMaterials) return false;

  const materials = { ...player.materials };
  for (const [name, amount] of Object.entries(cost.materials)) {
    const left = materials[name].minus(amount);
    if (left.lte(0)) delete materials[name];
    else materials[name] = left;
  }
  usePlayerStore.setState({ player: { ...player, souls: player.souls.minus(decimal(cost.souls)), materials } });
  return true;
};

export const useCityStore = create<CityStore>((set, get) => ({
  ...initialCity,
  build: (id) => {
    const def = buildingsById[id as keyof typeof buildingsById];
    if (!def || (get().buildingLevels[id] ?? 0) !== 0 || !pay(def.costs[0])) return false;
    set((state) => ({ buildingLevels: { ...state.buildingLevels, [id]: 1 } }));
    return true;
  },
  upgrade: (id) => {
    const def = buildingsById[id as keyof typeof buildingsById];
    const current = get().buildingLevels[id] ?? 0;
    if (!def || current < 1 || current >= def.maxLevel || !pay(def.costs[current])) return false;
    set((state) => ({ buildingLevels: { ...state.buildingLevels, [id]: current + 1 } }));
    return true;
  },
  addMagicules: (amount) => set((state) => ({ magicules: state.magicules + Math.max(0, amount) })),
  spendMagicules: (amount) => {
    if (amount < 0 || get().magicules < amount) return false;
    set((state) => ({ magicules: state.magicules - amount }));
    return true;
  },
  // `workers` lo pasa quien llama (evita un ciclo con useAllyStore). La primera llamada solo fija la hora.
  // Sala: los trabajadores suben las magículas. Forja: producen material de su especie. Taller: ver workshopWorkerDiscount.
  collect: (nowMs, workers = []) => {
    const { lastCollectAt, buildingLevels, workerProgress } = get();
    if (lastCollectAt === 0) {
      set({ lastCollectAt: nowMs });
      return EMPTY_COLLECT;
    }
    const minutes = Math.min(Math.max(nowMs - lastCollectAt, 0), MAX_COLLECT_MS) / 60_000;
    const levels = Object.values(buildingLevels).reduce((total, level) => total + level, 0);
    const working = workers.filter((member) => member.role === "worker");
    const councilBonus = working
      .filter((member) => member.buildingId === "council-hall")
      .reduce((total, member) => total + COUNCIL_WORKER_BONUS + COUNCIL_WORKER_LEVEL_BONUS * (member.level - 1), 0);
    const magicules = Math.floor(levels * MAGICULES_PER_LEVEL_PER_MINUTE * (1 + councilBonus) * minutes + 1e-9);

    const nextProgress = { ...workerProgress };
    const materials: Record<string, number> = {};
    if ((buildingLevels.forge ?? 0) >= 1) {
      for (const member of working.filter((candidate) => candidate.buildingId === "forge")) {
        const def = allyDefsById[member.defId];
        const progress = (nextProgress[member.id] ?? 0) + (minutes * (1 + WORKER_SPEED_PER_LEVEL * (member.level - 1))) / def.workerPeriodMin;
        const units = Math.floor(progress + 1e-9);
        nextProgress[member.id] = Math.max(0, progress - units);
        if (units > 0) materials[def.workerMaterial] = (materials[def.workerMaterial] ?? 0) + units;
      }
    }
    const names = Object.entries(materials).flatMap(([name, amount]) => Array(amount).fill(name) as string[]);
    if (names.length > 0) usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: 0, materials: names, skillIds: [] });
    set((state) => ({ magicules: state.magicules + magicules, lastCollectAt: nowMs, workerProgress: nextProgress }));
    return { minutes, magicules, materials };
  },
  isUnlocked: (feature) =>
    Object.entries(get().buildingLevels).some(([id, level]) =>
      buildingsById[id as keyof typeof buildingsById]?.unlocks.slice(0, level).some((features) => features.includes(feature))),
  resetCity: () => set(initialCity),
}));
