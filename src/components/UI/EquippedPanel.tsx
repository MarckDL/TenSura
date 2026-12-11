import type Decimal from "break_eternity.js";
import { itemsById } from "../../data/items";
import { statsForLevel } from "../../utils/progression";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { EquipmentSlot, ItemDefinition, PlayerState, StatKey } from "../../types/game";
import { formatDecimal } from "../../utils/decimal";
import { summarizeEquipment } from "../../utils/equipment";
import { ItemIcon } from "../icons/ItemIcons";
import { rankBorder, rankOf, rankText } from "../../utils/itemRank";
import { CornerFrame } from "./CornerFrame";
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
    <CornerFrame as="section" aria-label="Equipado" className="border-amber-300/30 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-bold text-amber-100">Equipado</h3>
        <span className="text-xs tabular-nums text-slate-300">({filled}/3 ranuras)</span>
      </div>
      <div className={`mt-3 grid items-center gap-3 ${compact ? "" : "sm:grid-cols-[7rem_1fr]"}`}>
        {!compact && <div className="hidden justify-self-center sm:block"><RaceAvatar raceId={player.raceId} /></div>}
        <ul className="space-y-2">
          {slotOrder.map((slot) => {
            const itemId = player.equippedItemIds[slot];
            const item = itemId ? itemsById[itemId] : undefined;
            const lines = item ? contributionLines(player, item).filter((line) => line.key !== "ep") : [];
            const upgrade = item ? player.itemLevels?.[item.id] ?? 0 : 0;
            return <li key={slot} className={`flex items-center gap-3 rounded-lg border p-2.5 ${item ? `bg-slate-950/70 ${rankBorder[rankOf(item)]}` : "border-dashed border-slate-600 bg-slate-950/40"}`}>
              <span aria-hidden="true" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md border ${item ? `bg-slate-900 ${rankBorder[rankOf(item)]} ${rankText[rankOf(item)]}` : "border-dashed border-slate-600 text-slate-500 [&_*]:[stroke-dasharray:3_3]"}`}>
                <ItemIcon name={item?.name ?? ""} slot={slot} size={28} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-300">{slotLabels[slot]}</p>
                <p className={`truncate text-sm font-semibold ${item ? rankText[rankOf(item)] : "text-slate-300"}`}>{item ? `${item.name}${upgrade > 0 ? ` +${upgrade}` : ""}` : "Vacío"}</p>
                {item && <p className="text-xs text-emerald-200">{lines.map((line) => `${line.label} +${formatDecimal(line.value)}`).join(" • ") || "Sin bonos"}</p>}
              </div>
              {item && <button type="button" aria-label={`Retirar ${item.name}`} onClick={() => unequip(slot)} className="shrink-0 rounded border border-slate-500 px-2 py-1 text-xs text-slate-100 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">Retirar</button>}
            </li>;
          })}
        </ul>
      </div>
      <p className="mt-3 border-t border-slate-800 pt-2 text-xs text-slate-200">Total: {totals.length > 0 ? totals.map((key) => `${statLabels[key]} +${formatDecimal(total.statBonuses[key])}`).join(" • ") : "sin bonos"} • EP +{formatDecimal(total.epBonus)}</p>
    </CornerFrame>
  );
}
