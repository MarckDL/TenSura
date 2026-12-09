import { useState } from "react";
import { enemiesById } from "../../data/enemies";
import { itemsById } from "../../data/items";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { EquipmentSlot, StatKey } from "../../types/game";
import { formatDecimal } from "../../utils/decimal";
import { getOwnedItems, getOwnedMaterials } from "../../utils/inventory";

const labels: Record<StatKey, string> = { hp: "HP", mp: "MP", str: "STR", mag: "MAG", def: "DEF", spd: "SPD" };
const slots: Record<EquipmentSlot, string> = { weapon: "Arma", armor: "Armadura", accessory: "Accesorio" };

export function InventoryPanel() {
  const player = usePlayerStore((state) => state.player);
  const equipItem = usePlayerStore((state) => state.equipItem);
  const unequipItem = usePlayerStore((state) => state.unequipItem);
  const [tab, setTab] = useState<"items" | "materials" | "equipment">("items");
  const ownedItems = getOwnedItems(player, itemsById);
  const ownedMaterials = getOwnedMaterials(player);
  const equipped = Object.entries(player.equippedItemIds) as Array<[EquipmentSlot, string | null]>;

  return <section className="mt-3 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4"><div className="flex flex-wrap gap-2">{(["items", "materials", "equipment"] as const).map((value) => <button key={value} type="button" onClick={() => setTab(value)} className={`rounded-lg px-3 py-2 text-xs font-bold ${tab === value ? "bg-cyan-300 text-slate-950" : "border border-slate-700 text-slate-300"}`}>{value === "items" ? "Objetos" : value === "materials" ? "Materiales" : "Equipamiento"}</button>)}</div>
    {tab === "items" && <div className="mt-4 grid gap-3 md:grid-cols-2">{ownedItems.length > 0 ? ownedItems.map(({ item, quantity }) => { const equippedItem = Object.values(player.equippedItemIds).includes(item.id); return <div key={item.id} className="rounded-lg bg-slate-950/60 p-3"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-white">{item.name} <span className="text-xs text-cyan-200">x{quantity}</span></p><p className="text-xs text-slate-400">{slots[item.slot]} · Nivel {item.requiredLevel}</p></div>{equippedItem ? <button type="button" onClick={() => unequipItem(item.slot)} className="rounded bg-cyan-300 px-2 py-1 text-xs font-bold text-slate-950">Retirar</button> : <button type="button" disabled={player.level < item.requiredLevel} onClick={() => equipItem(item.id)} className="rounded border border-cyan-300 px-2 py-1 text-xs text-cyan-100 disabled:opacity-30">Equipar</button>}</div><p className="mt-2 text-xs text-slate-300">{item.description}</p><p className="mt-1 text-xs text-emerald-200">{Object.entries(item.statBonuses).map(([key, value]) => `${labels[key as StatKey]} +${formatDecimal(value)}`).join(" · ") || "Sin bonos"} · EP +{formatDecimal(item.epBonus)}</p><p className="mt-1 text-xs text-slate-500">{item.sourceEnemyId ? enemiesById[item.sourceEnemyId]?.name : item.sourceRecipeId ? `Receta ${item.sourceRecipeId}` : "Tienda"}</p></div>; }) : <p className="text-sm text-slate-400">No posees objetos equipables.</p>}</div>}
    {tab === "materials" && <div className="mt-4 space-y-2">{ownedMaterials.length > 0 ? ownedMaterials.map(([material, amount]) => <div key={material} className="flex justify-between rounded-lg bg-slate-950/60 p-3 text-sm"><span>{material}</span><strong>{formatDecimal(amount)}</strong></div>) : <p className="text-sm text-slate-400">No posees materiales.</p>}</div>}
    {tab === "equipment" && <div className="mt-4 grid gap-2 md:grid-cols-3">{equipped.map(([slot, itemId]) => <div key={slot} className="rounded-lg bg-slate-950/60 p-3"><p className="text-xs uppercase text-slate-500">{slots[slot]}</p><p className="mt-1 font-semibold text-white">{itemId ? itemsById[itemId]?.name : "Vacío"}</p>{itemId && <button type="button" onClick={() => unequipItem(slot)} className="mt-2 rounded border border-slate-600 px-2 py-1 text-xs text-slate-300">Retirar</button>}</div>)}</div>}
  </section>;
}
