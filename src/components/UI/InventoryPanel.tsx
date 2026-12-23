import { useState } from "react";
import { enemiesById } from "../../data/enemies";
import { itemsById } from "../../data/items";
import { rankBorder, rankLabel, rankOf } from "../../utils/itemRank";
import { MAX_ITEM_LEVEL } from "../../utils/equipment";
import { potionsById } from "../../data/potions";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { EquipmentSlot } from "../../types/game";
import { formatDecimal } from "../../utils/decimal";
import { materialSources } from "../../data/materialSources";
import { getOwnedItems, getOwnedMaterials } from "../../utils/inventory";
import { compareWithEquipped, contributionLines, DiffChips, EquippedPanel, slotLabels } from "./EquippedPanel";

type Filter = "all" | "materials" | "equipment" | "weapon" | "armor" | "accessory" | "potions";
const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "Todo" }, { id: "materials", label: "Materiales" }, { id: "equipment", label: "Equipo" },
  { id: "weapon", label: "Armas" }, { id: "armor", label: "Armaduras" }, { id: "accessory", label: "Accesorios" }, { id: "potions", label: "Pociones" },
];

type Entry = { key: string; kind: "item" | "potion" | "material"; name: string; quantity: string; slot?: EquipmentSlot; itemId?: string };

const matches = (entry: Entry, filter: Filter): boolean => {
  switch (filter) {
    case "all": return true;
    case "materials": return entry.kind === "material";
    case "potions": return entry.kind === "potion";
    case "equipment": return entry.kind === "item";
    default: return entry.kind === "item" && entry.slot === filter;
  }
};

export function InventoryPanel() {
  const player = usePlayerStore((state) => state.player);
  const equipItem = usePlayerStore((state) => state.equipItem);
  const unequipItem = usePlayerStore((state) => state.unequipItem);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const entries: Entry[] = [
    ...getOwnedItems(player, itemsById).map(({ item, quantity }): Entry => ({ key: `item:${item.id}`, kind: "item", name: item.name, quantity: String(quantity), slot: item.slot, itemId: item.id })),
    ...Object.entries(player.inventory).filter(([id, quantity]) => quantity > 0 && potionsById[id] && !itemsById[id]).map(([id, quantity]): Entry => ({ key: `potion:${id}`, kind: "potion", name: potionsById[id].name, quantity: String(quantity), itemId: id })),
    ...getOwnedMaterials(player).map(([name, amount]): Entry => ({ key: `material:${name}`, kind: "material", name, quantity: formatDecimal(amount) })),
  ];
  const text = query.trim().toLowerCase();
  const visible = entries.filter((entry) => matches(entry, filter) && (!text || entry.name.toLowerCase().includes(text)));
  const count = (id: Filter) => entries.filter((entry) => matches(entry, id)).length;
  const selected = entries.find((entry) => entry.key === selectedKey) ?? null;
  const selectedItem = selected?.kind === "item" && selected.itemId ? itemsById[selected.itemId] : null;
  const selectedPotion = selected?.kind === "potion" && selected.itemId ? potionsById[selected.itemId] : null;
  const isEquipped = (itemId: string) => Object.values(player.equippedItemIds).includes(itemId);

  return <section aria-label="Mochila" className="grid gap-4 lg:grid-cols-[1fr_20rem]">
    <div>
      <div role="group" aria-label="Filtrar mochila" className="flex flex-wrap gap-1.5">
        {filters.map((option) => (
          <button key={option.id} type="button" aria-pressed={filter === option.id} onClick={() => setFilter(option.id)}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${filter === option.id ? "bg-cyan-300 text-slate-950" : "border border-slate-700 text-slate-300 hover:bg-slate-800"}`}>
            {option.label} <span className="tabular-nums opacity-70">{count(option.id)}</span>
          </button>
        ))}
      </div>
      <input type="search" aria-label="Buscar en la mochila" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar objeto" className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white" />
      {visible.length === 0
        ? <p className="mt-3 rounded-lg border border-dashed border-slate-700 p-4 text-sm text-slate-400">{entries.length === 0 ? "Tu mochila está vacía. Derrota enemigos o fabrica objetos en la Forja." : "Nada coincide con este filtro."}</p>
        : <ul aria-label="Objetos" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {visible.map((entry) => {
            const item = entry.kind === "item" && entry.itemId ? itemsById[entry.itemId] : null;
            const active = selectedKey === entry.key;
            return <li key={entry.key}>
              <button type="button" aria-pressed={active} onClick={() => setSelectedKey(active ? null : entry.key)}
                className={`h-full w-full rounded-lg border bg-slate-950/60 p-2 text-left hover:bg-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${active ? "ring-2 ring-cyan-300" : ""} ${item ? rankBorder[rankOf(item)] : "border-slate-800"}`}>
                <span className="block truncate text-sm font-semibold text-white">{entry.name}</span>
                <span className="mt-0.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{item ? slotLabels[item.slot] : entry.kind === "potion" ? "Poción" : "Material"}</span>
                  <span className="tabular-nums text-cyan-200">×{entry.quantity}</span>
                </span>
                {item && entry.itemId && isEquipped(entry.itemId) && <span className="mt-1 inline-block rounded bg-cyan-300 px-1 text-[10px] font-bold text-slate-950">Equipado</span>}
              </button>
            </li>;
          })}
        </ul>}
    </div>

    <aside className="space-y-3">
      <EquippedPanel compact />
      <section aria-label="Detalle del objeto" className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
        {!selected && <p className="text-sm text-slate-400">Elige un objeto para ver su detalle y compararlo con lo que llevas puesto.</p>}
        {selected?.kind === "material" && <><h3 className="font-semibold text-white">{selected.name}</h3><p className="mt-1 text-sm text-slate-300">Material · {selected.quantity} en la mochila. Se usa para fabricar, mejorar e intercambiar.</p><p className="mt-1 text-xs text-cyan-100">Dónde conseguirlo: {materialSources(selected.name)}</p></>}
        {selectedPotion && <><h3 className="font-semibold text-white">{selectedPotion.name} <span className="text-xs text-cyan-200">×{selected?.quantity}</span></h3><p className="mt-1 text-sm text-slate-300">{selectedPotion.description}</p><p className="mt-1 text-xs text-slate-400">Se usa en combate con Q (vida) o E (maná).</p></>}
        {selectedItem && (() => {
          const equipped = isEquipped(selectedItem.id);
          const lines = contributionLines(player, selectedItem);
          const tooLow = player.level < selectedItem.requiredLevel;
          return <>
            <h3 className="font-semibold text-white">{selectedItem.name}{(player.itemLevels?.[selectedItem.id] ?? 0) > 0 ? ` +${player.itemLevels?.[selectedItem.id]}` : ""}</h3>
            <p className="text-xs text-slate-400">{slotLabels[selectedItem.slot]} · {rankLabel[rankOf(selectedItem)]} · Mejora +{player.itemLevels?.[selectedItem.id] ?? 0}/{MAX_ITEM_LEVEL} · Nivel {selectedItem.requiredLevel}</p>
            <p className="mt-2 text-sm text-slate-300">{selectedItem.description}</p>
            <p className="mt-2 text-xs text-emerald-200">{lines.map((line) => `${line.label} +${formatDecimal(line.value)}`).join(" · ") || "Sin bonos"}</p>
            <p className="mt-1 text-xs text-slate-400">{selectedItem.sourceEnemyId ? `Botín de ${enemiesById[selectedItem.sourceEnemyId]?.name ?? selectedItem.sourceEnemyId}` : selectedItem.sourceRecipeId ? "Fabricado en la Forja" : "Tienda"}</p>
            {!equipped && <div className="mt-3"><p className="mb-1 text-xs font-semibold text-slate-300">Frente a lo equipado</p><DiffChips lines={compareWithEquipped(player, selectedItem)} /></div>}
            {equipped
              ? <button type="button" onClick={() => unequipItem(selectedItem.slot)} className="mt-3 w-full rounded-lg bg-cyan-300 px-3 py-1.5 text-sm font-bold text-slate-950">Retirar</button>
              : <button type="button" disabled={tooLow} onClick={() => equipItem(selectedItem.id)} className="mt-3 w-full rounded-lg border border-cyan-300 px-3 py-1.5 text-sm font-bold text-cyan-100 disabled:cursor-not-allowed disabled:opacity-40">{tooLow ? `Requiere nivel ${selectedItem.requiredLevel}` : "Equipar"}</button>}
          </>;
        })()}
      </section>
    </aside>
  </section>;
}
