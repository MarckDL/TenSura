import { create } from "zustand";

// Cola de animaciones de evolución. Solo se encola cuando la acción ocurre de verdad (ver EvolutionCutscene).
export type CutsceneKind = "race" | "ally" | "skill";
export type CutsceneItem = {
  id: number;
  kind: CutsceneKind;
  fromId: string; // raza / especie de aliado / habilidad
  toId: string;
  name: string; // nombre nuevo que se muestra
  fromName: string;
  chips: string[]; // estadísticas ganadas
  special?: boolean; // Manas, definitivas y rango Trascendido: anillo especial
};

type CutsceneStore = { queue: CutsceneItem[]; enqueue: (item: Omit<CutsceneItem, "id">) => void; dismiss: () => void; clear: () => void };
let seq = 0;

export const useCutscene = create<CutsceneStore>((set) => ({
  queue: [],
  enqueue: (item) => set((state) => ({ queue: [...state.queue, { ...item, id: ++seq }] })),
  dismiss: () => set((state) => ({ queue: state.queue.slice(1) })),
  clear: () => set({ queue: [] }),
}));
