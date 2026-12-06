import { create } from "zustand";
import { buildingsById, type BuildingCost } from "../data/buildings";
import { decimal } from "../utils/decimal";
import { usePlayerStore } from "./usePlayerStore";

export type CityStore = {
  buildingLevels: Record<string, number>;
  magicules: number;
  lastCollectAt: number;
  build: (id: string) => boolean;
  upgrade: (id: string) => boolean;
  addMagicules: (amount: number) => void;
  spendMagicules: (amount: number) => boolean;
  collect: (nowMs: number, workers?: number) => void;
  isUnlocked: (feature: string) => boolean;
  resetCity: () => void;
};

const initialCity = { buildingLevels: {} as Record<string, number>, magicules: 0, lastCollectAt: 0 };

const MAGICULES_PER_LEVEL_PER_MINUTE = 5;
const WORKER_BONUS = 0.1;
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
  collect: (nowMs, workers = 0) => {
    const { lastCollectAt, buildingLevels } = get();
    if (lastCollectAt === 0) {
      set({ lastCollectAt: nowMs });
      return;
    }
    const minutes = Math.min(Math.max(nowMs - lastCollectAt, 0), MAX_COLLECT_MS) / 60_000;
    const levels = Object.values(buildingLevels).reduce((total, level) => total + level, 0);
    const produced = Math.floor(levels * MAGICULES_PER_LEVEL_PER_MINUTE * (1 + WORKER_BONUS * workers) * minutes);
    set((state) => ({ magicules: state.magicules + produced, lastCollectAt: nowMs }));
  },
  isUnlocked: (feature) =>
    Object.entries(get().buildingLevels).some(([id, level]) =>
      buildingsById[id as keyof typeof buildingsById]?.unlocks.slice(0, level).some((features) => features.includes(feature))),
  resetCity: () => set(initialCity),
}));
