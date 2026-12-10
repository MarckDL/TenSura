import { useEffect, useState } from "react";
import { FRESH_HERB, HERB, herbOffers } from "../../data/potions";
import { buyHerb } from "../../store/potionActions";
import { GROW_MS, PERFECT_WINDOW, cursorAt, isPerfect, plotCount, useGardenStore } from "../../store/useGardenStore";
import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";

const clock = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor((ms % 60_000) / 1000)).padStart(2, "0")}`;

export function GardenPanel() {
  const level = useCityStore((state) => state.buildingLevels.garden ?? 0);
  const plots = useGardenStore((state) => state.plots);
  const plant = useGardenStore((state) => state.plant);
  const harvest = useGardenStore((state) => state.harvest);
  const herbs = usePlayerStore((state) => state.player.materials[HERB]?.toNumber() ?? 0);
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

  return (
    <section className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4" aria-label="Huerto de Hipokute">
      <h3 className="font-semibold text-emerald-100">Huerto de Hipokute</h3>
      <p className="mt-1 text-xs text-slate-400">
        Planta una {HERB} y espera {Math.round(GROW_MS / 60_000)} min (tiempo real). Al cosechar obtienes 2; si pulsas con la barra en la zona verde, 3 y una {FRESH_HERB}.
        Tienes {herbs} {HERB} y {fresh} frescas.
      </p>
      <button type="button" onClick={() => setMessage(buyHerb(HERB) ? `Compraste una ${HERB}.` : "Faltan Almas.")}
        className="mt-2 rounded-lg border border-emerald-300/40 px-2 py-1 text-xs font-semibold text-emerald-100 hover:bg-emerald-400/10">Comprar {HERB} ({herbOffers[HERB]} Almas)</button>
      {message && <p role="status" className="mt-2 text-xs text-emerald-100">{message}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {plots.slice(0, plotCount(level)).map((plantedAt, index) => {
          const left = plantedAt === null ? 0 : GROW_MS - (now - plantedAt);
          return <div key={index} className="rounded-lg bg-slate-950/60 p-3">
            <p className="text-sm font-semibold text-white">Parcela {index + 1}</p>
            {plantedAt === null ? (
              <button type="button" disabled={herbs < 1} onClick={() => plant(index, Date.now())} className="mt-2 rounded-lg bg-emerald-300 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-30">Plantar (1 hierba)</button>
            ) : left > 0 ? (
              <p className="mt-2 text-xs text-slate-300">Creciendo… {clock(left)}</p>
            ) : (
              <div className="mt-2">
                <div className="relative h-3 rounded bg-slate-800" aria-hidden="true">
                  <i className="absolute inset-y-0 rounded bg-emerald-500/60" style={{ left: `${(0.5 - PERFECT_WINDOW) * 100}%`, width: `${PERFECT_WINDOW * 200}%` }} />
                  <i className="absolute inset-y-0 w-1 bg-yellow-300" style={{ left: `${cursorAt(now) * 100}%` }} />
                </div>
                <button type="button" onClick={() => doHarvest(index)} className="mt-2 rounded-lg bg-yellow-300 px-3 py-1.5 text-xs font-bold text-slate-950">¡Cosechar!</button>
              </div>
            )}
          </div>;
        })}
      </div>
    </section>
  );
}
