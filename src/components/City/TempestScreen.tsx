import { useEffect, useState, type ReactElement } from "react";
import { buildings, type BuildingDef } from "../../data/buildings";
import { tickCity } from "../../store/cityTick";
import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { costStatus } from "../../utils/costStatus";
import { AlchemyPanel } from "../UI/AlchemyPanel";
import { CraftingPanel } from "../UI/CraftingPanel";
import { MaterialExchangePanel } from "../UI/MaterialExchangePanel";
import { ShopPanel } from "../UI/ShopPanel";
import { SkillLabPanel } from "../UI/SkillLabPanel";
import { GettingStarted } from "../Game/GettingStarted";
import { GardenPanel } from "./GardenPanel";
import { AlliesPanel } from "./AlliesPanel";
import { MissionBoard } from "./MissionBoard";

function BuildingCard({ building, open, onOpen }: { building: BuildingDef; open: boolean; onOpen: () => void }) {
  const player = usePlayerStore((state) => state.player);
  const level = useCityStore((state) => state.buildingLevels[building.id] ?? 0);
  const build = useCityStore((state) => state.build);
  const upgrade = useCityStore((state) => state.upgrade);
  const next = level < building.maxLevel ? building.costs[level] : null;
  const status = next ? costStatus(next, player) : null;
  const missing = status?.lines.filter((line) => !line.ok).map((line) => `${line.label} ${line.have}/${line.need}`).join(", ");

  return (
    <article className={`px-5 py-4 md:border-l md:first:border-l-0 ${open ? "bg-emerald-400/5" : ""} border-slate-800`}>
      <h3 className="text-xs text-slate-400">{building.name}</h3>
      <p className="text-3xl font-semibold tracking-tight text-white" aria-label={`Nivel ${level} de ${building.maxLevel}`}>{level}<span className="text-sm font-normal text-slate-500"> / {building.maxLevel}</span></p>
      <div className="my-2 flex gap-1" aria-hidden="true">
        {Array.from({ length: building.maxLevel }, (_, index) => <i key={index} className={`h-1 w-6 rounded-full ${index < level ? "bg-emerald-300" : "bg-slate-800"}`} />)}
      </div>
      <p className="text-xs text-slate-300">{level === 0 ? "Al construir: " : "Ahora: "}{building.perks[Math.max(0, level - 1)]}</p>
      {next && status && (
        <>
          <ul className="mt-2 flex flex-wrap gap-x-3 text-xs" aria-label={`Costo de ${building.name}`}>
            {status.lines.map((line) => (
              <li key={line.label} className={line.ok ? "text-emerald-300" : "text-rose-300"}>{line.label} {line.have}/{line.need}</li>
            ))}
          </ul>
          <button type="button" disabled={!status.affordable} onClick={() => (level === 0 ? build(building.id) : upgrade(building.id))}
            className="mt-3 rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-slate-950 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-slate-400 disabled:ring-1 disabled:ring-slate-700">
            {level === 0 ? "Construir" : "Mejorar"}{status.affordable ? "" : ` · Faltan: ${missing}`}
          </button>
        </>
      )}
      {level > 0 && (
        <button type="button" onClick={onOpen} aria-expanded={open} className="ml-2 mt-3 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-800">
          {open ? "Cerrar" : "Abrir"}
        </button>
      )}
    </article>
  );
}

function CouncilHall() {
  const [tab, setTab] = useState<"missions" | "allies">("missions");
  return (
    <div>
      <div className="mb-3 flex gap-1" role="tablist" aria-label="Sala del Consejo">
        {([["missions", "Tablón de misiones"], ["allies", "Aliados"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${tab === id ? "bg-amber-300 text-slate-950" : "text-slate-300 hover:bg-slate-800"}`}>{label}</button>
        ))}
      </div>
      {tab === "missions" ? <MissionBoard /> : <AlliesPanel />}
    </div>
  );
}

const detail: Record<string, () => ReactElement> = {
  "council-hall": () => <CouncilHall />,
  forge: () => <><CraftingPanel /><ShopPanel /><AlchemyPanel /><MaterialExchangePanel /></>,
  "skill-workshop": () => <SkillLabPanel />,
  garden: () => <GardenPanel />,
};

export function TempestScreen() {
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    tickCity(Date.now());
    const timer = setInterval(() => tickCity(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const Detail = openId ? detail[openId] : null;
  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <h2 className="text-xl font-bold text-white">Tempest</h2>
      <p className="max-w-prose text-sm text-slate-400">
        Gana almas y materiales en combate y gástalos aquí. Cada edificio construido abre una función.
      </p>
      <GettingStarted />
      <div className="grid rounded-xl border border-slate-800 bg-slate-900/40 py-2 md:grid-cols-3">
        {buildings.map((building) => (
          <BuildingCard key={building.id} building={building} open={openId === building.id} onOpen={() => setOpenId(openId === building.id ? null : building.id)} />
        ))}
      </div>
      {Detail && <section aria-label="Detalle del edificio" className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"><Detail /></section>}
    </div>
  );
}
