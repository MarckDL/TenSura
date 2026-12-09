import { useState } from "react";
import { materialSellValues } from "../../data/materialEconomy";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";

export function MaterialExchangePanel() {
  const materials = usePlayerStore((state) => state.player.materials);
  const sellMaterial = usePlayerStore((state) => state.sellMaterial);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <section className="mt-3 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4">
      <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-200">Venta de materiales</h3>
      <p className="mt-1 text-xs text-slate-400">Precios fijos. Los materiales vendidos no se recuperan en este sprint.</p>
      {message && <p className="mt-2 text-xs text-emerald-100">{message}</p>}
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(materialSellValues).filter(([material]) => (materials[material]?.gt(0) ?? false)).map(([material, unitPrice]) => {
          const owned = materials[material]?.toNumber() ?? 0;
          const hasMaterial = owned >= 1;
          return <div key={material} className="flex items-center justify-between gap-3 rounded-lg bg-slate-950/60 p-3 text-sm">
            <div><p className="font-semibold text-white">{material}</p><p className="mt-1 text-xs text-slate-400">Posees {formatDecimal(materials[material] ?? 0)} · {unitPrice} Almas/unidad</p></div>
            <div className="flex gap-1"><button type="button" disabled={!hasMaterial} onClick={() => { sellMaterial(material); setMessage(`Vendiste 1 ${material}.`); }} className="rounded border border-emerald-300 px-2 py-1 text-xs text-emerald-100 disabled:cursor-not-allowed disabled:opacity-30">Vender 1</button><button type="button" disabled={!hasMaterial} onClick={() => { sellMaterial(material, owned); setMessage(`Vendiste ${owned} ${material}.`); }} className="rounded bg-emerald-300 px-2 py-1 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-30">Todo</button></div>
          </div>;
        })}
      </div>
    </section>
  );
}
