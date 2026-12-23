import { useState } from "react";
import { sellBonusFor } from "../../data/forgeTiers";
import { ownedPerk } from "../../data/skillEffects";
import { materialSellValues } from "../../data/materialEconomy";
import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { CoinsIcon, SoulFlameIcon } from "../icons/NavIcons";
import { MaterialTip } from "./MaterialTip";
import { Banner, Empty, fmt } from "./PanelParts";

export function MaterialExchangePanel() {
  const materials = usePlayerStore((state) => state.player.materials);
  const sellMaterial = usePlayerStore((state) => state.sellMaterial);
  const skillRanks = usePlayerStore((state) => state.player.skillRanks);
  const skillsOwned = usePlayerStore((state) => state.player.skillIds.join(",") + "|" + state.player.intrinsicSkillIds.join(",")).split(/[,|]/);
  const bonus = sellBonusFor(useCityStore((state) => state.buildingLevels.forge ?? 0)) * (1 + ownedPerk("sellBonus", skillsOwned, skillRanks));
  const [message, setMessage] = useState<string | null>(null);
  const rows = Object.entries(materialSellValues).filter(([material]) => (materials[material]?.gt(0) ?? false));

  return (
    <section className="space-y-3" aria-label="Intercambio de materiales">
      <Banner icon={<CoinsIcon size={18} />} tone="border-emerald-400/30 bg-emerald-400/5 text-slate-200">Venta de materiales: precios fijos{bonus > 1 ? `, con +${Math.round((bonus - 1) * 100)} % por Forja y habilidades` : ""}. Los materiales vendidos no se recuperan en este sprint.</Banner>
      {message && <p role="status" className="text-xs text-emerald-100">{message}</p>}
      {rows.length === 0 && <Empty>No tienes materiales que vender. Derrota enemigos en Combate para conseguirlos.</Empty>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(([material, unitPrice]) => {
          const owned = materials[material]?.toNumber() ?? 0;
          const hasMaterial = owned >= 1;
          const price = Math.floor(unitPrice * bonus);
          return <div key={material} className="flex items-center justify-between gap-3 rounded-lg border border-emerald-400/25 bg-slate-950/60 p-3 sm:flex-col sm:items-stretch">
            <div className="min-w-0 sm:flex-1">
              <p className="font-semibold text-white"><MaterialTip name={material}>{material}</MaterialTip></p>
              <p className="mt-1 text-xs text-slate-300">Posees <span className="font-semibold tabular-nums text-slate-100">{fmt(materials[material] ?? 0)}</span> · <span className="inline-flex items-center gap-1 text-violet-200"><SoulFlameIcon size={12} />{fmt(price)} Almas c/u</span></p>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2 sm:mt-auto">
              <button type="button" disabled={!hasMaterial} aria-label={`Vender 1 ${material}`} onClick={() => { sellMaterial(material, 1, bonus); setMessage(`Vendiste 1 ${material}.`); }} className="whitespace-nowrap rounded-md border border-emerald-300/70 px-2 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-300/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-not-allowed disabled:border-slate-700 disabled:text-slate-400">Vender 1</button>
              <button type="button" disabled={!hasMaterial} aria-label={`Vender todo: ${material}`} onClick={() => { sellMaterial(material, owned, bonus); setMessage(`Vendiste ${fmt(owned)} ${material} por ${fmt(Math.floor(owned) * price)} Almas.`); }} className="whitespace-nowrap rounded-md bg-emerald-300 px-2 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400">Vender todo</button>
            </div>
          </div>;
        })}
      </div>
    </section>
  );
}
