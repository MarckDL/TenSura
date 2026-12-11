import { useEffect, useMemo, useState } from "react";
import { enemies } from "../../data/enemies";
import { useGameStore } from "../../store/useGameStore";
import type { CombatElement, EnemyDefinition } from "../../types/game";
import { BookIcon } from "../icons/NavIcons";
import { EnemyPortrait } from "../icons/EnemyPortrait";
import { CloseIcon, SearchIcon } from "../icons/UiIcons";
import { CornerFrame } from "../UI/CornerFrame";

const elementName: Record<CombatElement, string> = { physical: "físico", fire: "fuego", magic: "magia", dark: "oscuridad" };
type Filter = "all" | "common" | "elite" | "boss";
const filters: { id: Filter; label: string }[] = [{ id: "all", label: "Todos" }, { id: "common", label: "Comunes" }, { id: "elite", label: "Élite" }, { id: "boss", label: "Jefes" }];
const tierOf = (enemy: EnemyDefinition): Exclude<Filter, "all"> => enemy.kind === "boss" ? "boss" : enemy.id.endsWith("-elite") ? "elite" : "common";

// Tarjeta de un enemigo: retrato, datos y botín si ya lo derrotaste; si no, silueta con «???».
export function BestiaryCard({ enemy, kills }: { enemy: EnemyDefinition; kills: number }) {
  if (kills <= 0) {
    return (
      <li data-state="unknown" className="flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-950/50 p-3">
        <EnemyPortrait enemyId={enemy.id} size={64} hidden />
        <p className="text-lg font-bold tracking-widest text-slate-400">???</p>
      </li>
    );
  }
  const resist = Object.entries(enemy.resistances).filter(([, value]) => (value ?? 0) > 0).map(([element, value]) => `${elementName[element as CombatElement]} ${Math.round((value ?? 0) * 100)} %`);
  const drops = [...new Set(enemy.rewards.materials)];
  return (
    <li data-state="known" className="flex gap-3 rounded-lg border border-cyan-400/25 bg-slate-950/60 p-3 text-xs text-slate-300">
      <EnemyPortrait enemyId={enemy.id} size={64} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5"><span className="text-sm font-bold text-white">{enemy.name}</span>{enemy.kind === "boss" && <span className="rounded border border-amber-300/60 bg-amber-300/15 px-1.5 text-[10px] font-bold uppercase text-amber-200">Jefe</span>}</p>
        <p className="mt-1">Nivel {enemy.recommendedLevel} • Vida {Math.round(enemy.baseStats.hp.toNumber())} • Derrotado {kills} {kills === 1 ? "vez" : "veces"}</p>
        {(enemy.immunities.length > 0 || resist.length > 0) && <p className="mt-0.5 text-amber-200">{enemy.immunities.length > 0 && `Inmune: ${enemy.immunities.map((e) => elementName[e]).join(", ")}. `}{resist.length > 0 && `Resiste: ${resist.join(", ")}.`}</p>}
        <p className="mt-1.5 flex flex-wrap items-center gap-1"><span className="text-slate-400">Botín:</span>{drops.length > 0 ? drops.map((drop) => <span key={drop} className="rounded border border-emerald-400/30 bg-emerald-950/60 px-1.5 py-0.5 text-[11px] text-emerald-200">{drop}</span>) : <span>—</span>}</p>
      </div>
    </li>
  );
}

// Bestiario: lo que descubres al derrotar enemigos (nivel, vida, resistencias, botín).
export function Bestiary() {
  const killCounts = useGameStore((state) => state.killCounts);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const ordered = useMemo(() => [...enemies].sort((a, b) => a.recommendedLevel - b.recommendedLevel), []);
  const known = ordered.filter((enemy) => (killCounts[enemy.id] ?? 0) > 0).length;
  const needle = query.trim().toLowerCase();
  // La búsqueda solo mira nombres descubiertos: así no se filtran los ocultos.
  const shown = ordered.filter((enemy) => (filter === "all" || tierOf(enemy) === filter) && (!needle || ((killCounts[enemy.id] ?? 0) > 0 && enemy.name.toLowerCase().includes(needle))));

  return (
    <section aria-label="Bestiario" className="flex min-h-0 flex-1 flex-col">
      <h3 className="flex items-center gap-2 text-xl font-bold text-amber-100"><BookIcon size={26} className="text-amber-300" />Bestiario <span className="rounded-full border border-amber-300/40 bg-slate-950/60 px-2.5 py-0.5 text-sm font-semibold tabular-nums text-amber-200">{known} / {enemies.length}</span></h3>
      <p className="mt-1 text-sm text-slate-300">Derrota a un enemigo para registrar sus datos.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-1.5">
          {filters.map((item) => (
            <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${filter === item.id ? "border-amber-300 bg-amber-300 text-slate-950" : "border-slate-600 text-slate-200 hover:bg-slate-800"}`}>{item.label}</button>
          ))}
        </div>
        <label className="relative ml-auto min-w-[10rem] flex-1 sm:max-w-[14rem] sm:flex-none">
          <span className="sr-only">Buscar enemigo</span>
          <SearchIcon size={16} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar…" className="w-full rounded-full border border-slate-600 bg-slate-950/70 py-1.5 pl-8 pr-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300" />
        </label>
      </div>
      <ul className="mt-3 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {shown.map((enemy) => <BestiaryCard key={enemy.id} enemy={enemy} kills={killCounts[enemy.id] ?? 0} />)}
        {shown.length === 0 && <li className="rounded-lg border border-dashed border-slate-700 p-3 text-sm text-slate-300 sm:col-span-2">{known === 0 && !needle && filter === "all" ? "Aún no registraste ningún enemigo." : "Ningún enemigo coincide con el filtro."}</li>}
      </ul>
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
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4" onClick={onClose}>
      <CornerFrame role="dialog" aria-modal="true" aria-label="Ventana del bestiario" onClick={(event) => event.stopPropagation()} className="flex max-h-[90vh] w-full max-w-4xl flex-col border-amber-300/40 !bg-slate-900 p-4 sm:p-5">
        <div className="mb-1 flex justify-end sm:absolute sm:right-4 sm:top-4 sm:z-10 sm:mb-0"><button type="button" autoFocus onClick={onClose} aria-label="Cerrar" className="inline-flex items-center gap-1 rounded-lg border border-slate-600 px-2.5 py-1 text-sm text-slate-200 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"><CloseIcon size={14} />Cerrar</button></div>
        <Bestiary />
      </CornerFrame>
    </div>
  );
}
