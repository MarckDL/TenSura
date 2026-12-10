import type Decimal from "break_eternity.js";
import { itemsById } from "../../data/items";
import { statsForLevel } from "../../utils/progression";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { EquipmentSlot, ItemDefinition, PlayerState, StatKey } from "../../types/game";
import { formatDecimal } from "../../utils/decimal";
import { summarizeEquipment } from "../../utils/equipment";
import { RaceAvatar } from "./RaceAvatar";

export const statLabels: Record<StatKey, string> = { hp: "HP", mp: "MP", str: "STR", mag: "MAG", def: "DEF", spd: "SPD" };
export const slotLabels: Record<EquipmentSlot, string> = { weapon: "Arma", armor: "Armadura", accessory: "Accesorio" };
const slotOrder: EquipmentSlot[] = ["weapon", "armor", "accessory"];
const statKeys = Object.keys(statLabels) as StatKey[];

export type StatLine = { key: StatKey | "ep"; label: string; value: Decimal };

// Aporte real de un objeto (incluye escalado y mejora) con el nivel y MAG actuales del jugador.
export const itemContribution = (player: PlayerState, item: ItemDefinition | null): Record<StatKey | "ep", Decimal> => {
  const equipped = { weapon: null, armor: null, accessory: null } as Record<EquipmentSlot, string | null>;
  if (item) equipped[item.slot] = item.id;
  const summary = summarizeEquipment(equipped, { level: player.level, mag: statsForLevel(player.raceId, player.level, player.attributeBonuses).mag, itemLevels: player.itemLevels });
  return { ...summary.statBonuses, ep: summary.epBonus };
};

export const contributionLines = (player: PlayerState, item: ItemDefinition): StatLine[] => {
  const values = itemContribution(player, item);
  return [...statKeys, "ep" as const].filter((key) => !values[key].eq(0)).map((key) => ({ key, label: key === "ep" ? "EP" : statLabels[key], value: values[key] }));
};

// Diferencia (candidato - equipado en la misma ranura) por estadística; solo las que cambian.
export const compareWithEquipped = (player: PlayerState, candidate: ItemDefinition): StatLine[] => {
  const current = player.equippedItemIds[candidate.slot];
  const next = itemContribution(player, candidate);
  const prev = itemContribution(player, current ? itemsById[current] ?? null : null);
  return [...statKeys, "ep" as const].map((key) => ({ key, label: key === "ep" ? "EP" : statLabels[key], value: next[key].minus(prev[key]) })).filter((line) => !line.value.eq(0));
};

export function DiffChips({ lines }: { lines: StatLine[] }) {
  if (lines.length === 0) return <p className="text-xs text-slate-400">Sin cambios de estadísticas.</p>;
  return <ul aria-label="Comparación con lo equipado" className="flex flex-wrap gap-1.5">
    {lines.map((line) => {
      const up = line.value.gt(0);
      return <li key={line.key} className={`rounded px-1.5 py-0.5 text-xs font-semibold tabular-nums ${up ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300"}`}>
        {line.label} {up ? "+" : "−"}{formatDecimal(line.value.abs())} {up ? "▲" : "▼"}
      </li>;
    })}
  </ul>;
}

// Muñeco de equipo: avatar de la raza con las tres ranuras y el total de bonos.
export function EquippedPanel({ compact = false }: { compact?: boolean }) {
  const player = usePlayerStore((state) => state.player);
  const unequip = usePlayerStore((state) => state.unequipItem);
  const total = summarizeEquipment(player.equippedItemIds, { level: player.level, mag: statsForLevel(player.raceId, player.level, player.attributeBonuses).mag, itemLevels: player.itemLevels });
  const totals = statKeys.filter((key) => !total.statBonuses[key].eq(0));
  const filled = slotOrder.filter((slot) => player.equippedItemIds[slot]).length;
  return (
    <section aria-label="Equipado" className="rounded-xl border border-cyan-400/20 bg-slate-900/60 p-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-cyan-100">Equipado</h3>
        <span className="text-xs text-slate-400">{filled}/3 ranuras</span>
      </div>
      <div className={`mt-2 grid items-center gap-3 ${compact ? "" : "sm:grid-cols-[7rem_1fr]"}`}>
        {!compact && <div className="hidden justify-self-center sm:block"><RaceAvatar raceId={player.raceId} /></div>}
        <ul className="space-y-2">
          {slotOrder.map((slot) => {
            const itemId = player.equippedItemIds[slot];
            const item = itemId ? itemsById[itemId] : undefined;
            const lines = item ? contributionLines(player, item).filter((line) => line.key !== "ep") : [];
            const upgrade = item ? player.itemLevels?.[item.id] ?? 0 : 0;
            return <li key={slot} className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">{slotLabels[slot]}</p>
                <p className={`truncate text-sm font-semibold ${item ? "text-white" : "text-slate-400"}`}>{item ? `${item.name}${upgrade > 0 ? ` +${upgrade}` : ""}` : "Vacío"}</p>
                {item && <p className="text-xs text-emerald-200">{lines.map((line) => `${line.label} +${formatDecimal(line.value)}`).join(" · ") || "Sin bonos"}</p>}
              </div>
              {item && <button type="button" aria-label={`Retirar ${item.name}`} onClick={() => unequip(slot)} className="shrink-0 rounded border border-slate-600 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800">Retirar</button>}
            </li>;
          })}
        </ul>
      </div>
      <p className="mt-2 text-xs text-slate-400">Total: {totals.length > 0 ? totals.map((key) => `${statLabels[key]} +${formatDecimal(total.statBonuses[key])}`).join(" · ") : "sin bonos"} · EP +{formatDecimal(total.epBonus)}</p>
    </section>
  );
}
