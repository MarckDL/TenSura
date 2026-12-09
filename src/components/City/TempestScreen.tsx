import { useEffect, useState, type ReactElement } from "react";
import { buildings, type BuildingDef } from "../../data/buildings";
import { useAllyStore } from "../../store/useAllyStore";
import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { costStatus } from "../../utils/costStatus";
import { CraftingPanel } from "../UI/CraftingPanel";
import { MaterialExchangePanel } from "../UI/MaterialExchangePanel";
import { ShopPanel } from "../UI/ShopPanel";
import { SkillLabPanel } from "../UI/SkillLabPanel";
import { GettingStarted } from "../Game/GettingStarted";
import { AlliesPanel } from "./AlliesPanel";

function BuildingCard({ building, open, onOpen }: { building: BuildingDef; open: boolean; onOpen: () => void }) {
  const player = usePlayerStore((state) => state.player);
  const level = useCityStore((state) => state.buildingLevels[building.id] ?? 0);
  const build = useCityStore((state) => state.build);
  const upgrade = useCityStore((state) => state.upgrade);
  const next = level < building.maxLevel ? building.costs[level] : null;
  const status = next ? costStatus(next, player) : null;
  const missing = status?.lines.filter((line) => !line.ok).map((line) => `${line.label} ${line.have}/${line.need}`).join(", ");

  return (
    <article className={`rounded-xl border p-4 ${open ? "border-emerald-300/60 bg-emerald-400/10" : "border-emerald-400/20 bg-emerald-400/5"}`}>
      <h3 className="font-semibold text-white">{building.name} <span className="text-xs font-normal text-slate-400">Nivel {level}/{building.maxLevel}</span></h3>
      <p className="mt-1 text-xs text-slate-400">{building.description}</p>
      <p className="mt-2 text-xs text-slate-300">{level === 0 ? "Al construir: " : "Ahora: "}{building.perks[Math.max(0, level - 1)]}</p>
      {next && status && (
        <>
          <ul className="mt-2 flex flex-wrap gap-x-3 text-xs" aria-label={`Costo de ${building.name}`}>
            {status.lines.map((line) => (
              <li key={line.label} className={line.ok ? "text-emerald-300" : "text-rose-300"}>{line.label} {line.have}/{line.need}</li>
            ))}
          </ul>
          <button type="button" disabled={!status.affordable} onClick={() => (level === 0 ? build(building.id) : upgrade(building.id))}
            className="mt-2 w-full rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">
            {level === 0 ? "Construir" : "Mejorar"}{status.affordable ? "" : ` · Faltan: ${missing}`}
          </button>
        </>
      )}
      {level > 0 && (
        <button type="button" onClick={onOpen} aria-expanded={open} className="mt-2 w-full rounded-lg border border-emerald-300/40 px-3 py-2 text-xs font-semibold text-emerald-100 hover:bg-emerald-400/10">
          {open ? "Cerrar" : "Abrir"}
        </button>
      )}
    </article>
  );
}

const detail: Record<string, () => ReactElement> = {
  "council-hall": () => <AlliesPanel />,
  forge: () => <><CraftingPanel /><ShopPanel /><MaterialExchangePanel /></>,
  "skill-workshop": () => <SkillLabPanel />,
};

export function TempestScreen() {
  const workers = useAllyStore((state) => state.allies.filter((member) => member.role === "worker").length);
  const collect = useCityStore((state) => state.collect);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    collect(Date.now(), workers);
    const timer = setInterval(() => collect(Date.now(), workers), 30_000);
    return () => clearInterval(timer);
  }, [collect, workers]);

  const Detail = openId ? detail[openId] : null;
  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <h2 className="text-xl font-bold text-white">Tempest</h2>
      <p className="max-w-prose text-sm text-slate-400">
        Gana almas y materiales en combate y gástalos aquí. Cada edificio construido abre una función.
      </p>
      <GettingStarted />
      <div className="grid gap-3 md:grid-cols-3">
        {buildings.map((building) => (
          <BuildingCard key={building.id} building={building} open={openId === building.id} onOpen={() => setOpenId(openId === building.id ? null : building.id)} />
        ))}
      </div>
      {Detail && <section aria-label="Detalle del edificio" className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"><Detail /></section>}
    </div>
  );
}
