import { useEffect } from "react";
import { enemies } from "../../data/enemies";
import { useGameStore } from "../../store/useGameStore";

// Bestiario: lo que descubres al derrotar enemigos (nivel, vida, resistencias, botín).
export function Bestiary() {
  const killCounts = useGameStore((state) => state.killCounts);
  const ordered = [...enemies].sort((a, b) => a.recommendedLevel - b.recommendedLevel);
  const known = ordered.filter((enemy) => (killCounts[enemy.id] ?? 0) > 0);
  const unknown = ordered.filter((enemy) => (killCounts[enemy.id] ?? 0) === 0);

  return (
    <section aria-label="Bestiario" className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
      <h3 className="font-semibold text-white">Bestiario <span className="text-xs font-normal text-slate-400">{known.length}/{enemies.length}</span></h3>
      <p className="mt-1 text-xs text-slate-400">Derrota a un enemigo para registrar sus datos.</p>
      <ul className="mt-3 grid gap-2 md:grid-cols-2">
        {known.map((enemy) => {
          const kills = killCounts[enemy.id] ?? 0;
          const resist = Object.entries(enemy.resistances).filter(([, value]) => (value ?? 0) > 0).map(([element, value]) => `${element} ${Math.round((value ?? 0) * 100)} %`);
          return (
            <li key={enemy.id} className="rounded-lg bg-slate-950/60 p-3 text-xs text-slate-300">
              <p><span className="font-semibold text-white">{enemy.name}</span> {enemy.kind === "boss" && <span className="rounded bg-rose-300 px-1 text-[10px] font-bold text-slate-950">Jefe</span>}</p>
              <p className="mt-1">Nivel {enemy.recommendedLevel} · Vida {Math.round(enemy.baseStats.hp.toNumber())} · Derrotado {kills} {kills === 1 ? "vez" : "veces"}</p>
              {(enemy.immunities.length > 0 || resist.length > 0) && <p className="text-amber-200">{enemy.immunities.length > 0 && `Inmune: ${enemy.immunities.join(", ")}. `}{resist.length > 0 && `Resiste: ${resist.join(", ")}.`}</p>}
              <p className="text-emerald-200">Botín: {enemy.rewards.materials.join(", ") || "—"}</p>
            </li>
          );
        })}
        {known.length === 0 && <li className="rounded-lg border border-dashed border-slate-700 p-3 text-sm text-slate-400 md:col-span-2">Aún no registraste ningún enemigo.</li>}
      </ul>
      {unknown.length > 0 && <ul aria-label="Sin descubrir" className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-6 md:grid-cols-8">
        {unknown.map((enemy) => <li key={enemy.id} className="rounded bg-slate-950/50 px-2 py-1 text-center text-xs text-slate-600">???</li>)}
      </ul>}
    </section>
  );
}

// El bestiario vive aparte: un diálogo que se abre desde Combate (Escape o «Cerrar» lo cierran).
export function BestiaryDialog({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/80 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Ventana del bestiario" onClick={(event) => event.stopPropagation()} className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl border border-slate-600 bg-slate-900 p-4">
        <div className="mb-3 flex justify-end"><button type="button" autoFocus onClick={onClose} className="rounded-lg bg-slate-800 px-3 py-1 text-sm text-slate-200 hover:bg-slate-700">Cerrar</button></div>
        <div className="overflow-y-auto"><Bestiary /></div>
      </div>
    </div>
  );
}
