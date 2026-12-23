import type Decimal from "break_eternity.js";

export type CostLine = { label: string; have: number; need: number; ok: boolean; material?: string };

// Compara un costo (almas + materiales) con lo que tiene el jugador, línea por línea.
export const costStatus = (
  cost: { souls: number; materials: Record<string, number> },
  player: { souls: Decimal; materials: Record<string, Decimal> },
): { lines: CostLine[]; affordable: boolean } => {
  const line = (label: string, have: Decimal | undefined, need: number, material?: string): CostLine => {
    const owned = have ? Math.floor(have.toNumber()) : 0;
    return { label, have: owned, need, ok: owned >= need, ...(material ? { material } : {}) };
  };
  const lines = [
    line("Almas", player.souls, cost.souls),
    ...Object.entries(cost.materials).map(([name, amount]) => line(name, player.materials[name], amount, name)),
  ];
  return { lines, affordable: lines.every((entry) => entry.ok) };
};
