import { useEffect, useState } from "react";
import { FRESH_HERB, HERB, herbOffers } from "../../data/potions";
import { buyHerb } from "../../store/potionActions";
import { GROW_MS, PERFECT_WINDOW, cursorAt, isPerfect, plotCount, useGardenStore } from "../../store/useGardenStore";
import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { LeafIcon } from "../icons/NavIcons";
import { PlotArt, type PlotStage } from "../icons/GardenArt";
import { Banner, Empty, fmt, goldButton } from "../UI/PanelParts";

const clock = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor((ms % 60_000) / 1000)).padStart(2, "0")}`;

export function GardenPanel() {
  const level = useCityStore((state) => state.buildingLevels.garden ?? 0);
  const plots = useGardenStore((state) => state.plots);
  const plant = useGardenStore((state) => state.plant);
  const harvest = useGardenStore((state) => state.harvest);
  const herbs = usePlayerStore((state) => state.player.materials[HERB]?.toNumber() ?? 0);
  const souls = usePlayerStore((state) => state.player.souls);
  const fresh = usePlayerStore((state) => state.player.materials[FRESH_HERB]?.toNumber() ?? 0);
  const [now, setNow] = useState(() => Date.now());
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 80);
    return () => clearInterval(timer);
  }, []);

  const doHarvest = (index: number) => {
    const perfect = isPerfect(cursorAt(Date.now()));
    const gains = harvest(index, Date.now(), perfect);
    if (gains) setMessage(`${perfect ? "¡Cosecha perfecta! " : "Cosecha: "}${Object.entries(gains).map(([name, amount]) => `${name} x${amount}`).join(", ")}.`);
  };

  const count = plotCount(level);
  const growing = plots.slice(0, count).filter((plantedAt) => plantedAt !== null && now - plantedAt < GROW_MS).length;
  const ready = plots.slice(0, count).filter((plantedAt) => plantedAt !== null && now - plantedAt >= GROW_MS).length;
  const canBuy = souls.gte(herbOffers[HERB]);

  return (
    <section className="space-y-3" aria-label="Huerto de Hipokute">
      <Banner icon={<LeafIcon size={18} />} tone="border-emerald-400/30 bg-emerald-400/5 text-slate-200">
        Planta una {HERB} y espera {Math.round(GROW_MS / 60_000)} min (tiempo real). Al cosechar obtienes 2; si pulsas con la barra en la zona verde, 3 y una {FRESH_HERB}.
      </Banner>
      <div className="flex flex-wrap items-center gap-2">
        <ul aria-label="Inventario de hierbas" className="flex flex-wrap gap-2">
          <li className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/40 bg-emerald-950/50 px-2.5 py-1.5 text-xs text-emerald-100"><LeafIcon size={16} />{HERB}: <b className="tabular-nums">{fmt(herbs)}</b></li>
          <li className="inline-flex items-center gap-1.5 rounded-md border border-lime-300/40 bg-lime-950/40 px-2.5 py-1.5 text-xs text-lime-100"><LeafIcon size={16} />{FRESH_HERB}: <b className="tabular-nums">{fmt(fresh)}</b></li>
        </ul>
        <p className="text-xs text-slate-300">{count} parcelas · {growing} creciendo · {ready} listas</p>
        <button type="button" disabled={!canBuy} title={canBuy ? undefined : `Faltan Almas (${fmt(herbOffers[HERB])})`} onClick={() => setMessage(buyHerb(HERB) ? `Compraste una ${HERB}.` : "Faltan Almas.")} className={`${goldButton} ml-auto min-h-10`}>Comprar {HERB} ({fmt(herbOffers[HERB])} Almas)</button>
      </div>
      {message && <p role="status" className="text-xs text-emerald-100">{message}</p>}
      {count === 0 && <Empty>Construye el Huerto para disponer de parcelas.</Empty>}
      <ul aria-label="Parcelas" className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {plots.slice(0, count).map((plantedAt, index) => {
          const left = plantedAt === null ? 0 : GROW_MS - (now - plantedAt);
          const progress = plantedAt === null ? 0 : Math.min(1, Math.max(0, (now - plantedAt) / GROW_MS));
          const stage: PlotStage = plantedAt === null ? "empty" : left <= 0 ? "ready" : progress < 0.15 ? "seed" : progress < 0.5 ? "sprout" : "growing";
          return <li key={index} className={`flex flex-col rounded-lg border p-3 ${stage === "ready" ? "border-amber-300/70 bg-amber-300/5 shadow-[0_0_16px_rgba(252,211,77,0.2)]" : "border-emerald-400/25 bg-slate-950/60"}`}>
            <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-white">Parcela {index + 1}</p><span className="text-xs text-slate-300">{{ empty: "Vacía", seed: "Semilla", sprout: "Brote", growing: "Creciendo", ready: "¡Lista!" }[stage]}</span></div>
            <PlotArt stage={stage} className="mx-auto my-2 h-24 w-full max-w-40" />
            {stage === "empty" && (
              <button type="button" disabled={herbs < 1} title={herbs < 1 ? `Necesitas 1 ${HERB}: compra una arriba` : undefined} onClick={() => plant(index, Date.now())} className={`${goldButton} mt-auto min-h-10`}>{herbs < 1 ? `Sin ${HERB}` : "Plantar (1 hierba)"}</button>
            )}
            {(stage === "seed" || stage === "sprout" || stage === "growing") && (
              <div className="mt-auto">
                <div role="progressbar" aria-label={`Crecimiento de la parcela ${index + 1}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} className="h-2 overflow-hidden rounded-full bg-slate-700"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${progress * 100}%` }} /></div>
                <p className="mt-1 text-xs tabular-nums text-slate-200">Creciendo… {clock(left)}</p>
              </div>
            )}
            {stage === "ready" && (
              <div className="mt-auto">
                <div className="relative h-3 rounded bg-slate-800" aria-hidden="true">
                  <i className="absolute inset-y-0 rounded bg-emerald-500/60" style={{ left: `${(0.5 - PERFECT_WINDOW) * 100}%`, width: `${PERFECT_WINDOW * 200}%` }} />
                  <i className="absolute inset-y-0 w-1 bg-yellow-300" style={{ left: `${cursorAt(now) * 100}%` }} />
                </div>
                <button type="button" onClick={() => doHarvest(index)} className="mt-2 min-h-10 w-full rounded-md bg-yellow-300 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">¡Cosechar!</button>
              </div>
            )}
          </li>;
        })}
      </ul>
    </section>
  );
}
