import { create } from "zustand";
import { FRESH_HERB, HERB } from "../data/potions";
import { addMaterial, removeMaterial } from "../utils/inventory";
import { useCityStore } from "./useCityStore";
import { usePlayerStore } from "./usePlayerStore";

export const GROW_MS = 5 * 60_000; // tiempo real que tarda una hierba plantada
export const MAX_PLOTS = 4;
export const PERFECT_WINDOW = 0.12; // mitad del ancho de la zona buena (0..1, centrada en 0,5)
const CURSOR_PERIOD_MS = 1600;

export const plotCount = (gardenLevel: number): number => (gardenLevel > 0 ? Math.min(MAX_PLOTS, gardenLevel + 1) : 0);
// Minijuego de cosecha: el cursor va y viene de 0 a 1; pulsar cerca del centro da cosecha perfecta.
export const cursorAt = (nowMs: number): number => {
  const phase = (nowMs % CURSOR_PERIOD_MS) / CURSOR_PERIOD_MS;
  return phase < 0.5 ? phase * 2 : 2 - phase * 2;
};
export const isPerfect = (cursor: number): boolean => Math.abs(cursor - 0.5) <= PERFECT_WINDOW;
export const harvestYield = (perfect: boolean): Record<string, number> => (perfect ? { [HERB]: 3, [FRESH_HERB]: 1 } : { [HERB]: 2 });

type GardenStore = {
  plots: (number | null)[]; // marca de tiempo de plantado por parcela
  plant: (index: number, nowMs: number) => boolean;
  harvest: (index: number, nowMs: number, perfect: boolean) => Record<string, number> | null;
  resetGarden: () => void;
};

export const useGardenStore = create<GardenStore>((set, get) => ({
  plots: Array<number | null>(MAX_PLOTS).fill(null),
  plant: (index, nowMs) => {
    const level = useCityStore.getState().buildingLevels.garden ?? 0;
    const { player } = usePlayerStore.getState();
    const materials = removeMaterial(player.materials, HERB, 1);
    if (!Number.isInteger(index) || index < 0 || index >= plotCount(level) || get().plots[index] !== null || !materials) return false;
    usePlayerStore.setState({ player: { ...player, materials } });
    set((state) => ({ plots: state.plots.map((plot, i) => (i === index ? nowMs : plot)) }));
    return true;
  },
  harvest: (index, nowMs, perfect) => {
    const plantedAt = get().plots[index];
    if (plantedAt === null || plantedAt === undefined || nowMs - plantedAt < GROW_MS) return null;
    const gains = harvestYield(perfect);
    const { player } = usePlayerStore.getState();
    let materials = player.materials;
    for (const [name, amount] of Object.entries(gains)) materials = addMaterial(materials, name, amount);
    usePlayerStore.setState({ player: { ...player, materials } });
    set((state) => ({ plots: state.plots.map((plot, i) => (i === index ? null : plot)) }));
    return gains;
  },
  resetGarden: () => set({ plots: Array<number | null>(MAX_PLOTS).fill(null) }),
}));
