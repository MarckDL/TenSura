import { useEffect, useState, type ReactElement, type ReactNode } from "react";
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
import { buildingArt } from "../icons/BuildingArt";
import { AnvilIcon, BookIcon, BustIcon, CoinsIcon, FlaskIcon, FlaskFuseIcon, HammerIcon, ScrollIcon } from "../icons/NavIcons";
import { useAllyStore } from "../../store/useAllyStore";
import { Banner, fmt } from "../UI/PanelParts";
import { MaterialTip } from "../UI/MaterialTip";
import { CornerFrame } from "../UI/CornerFrame";
import { Tabs } from "../UI/Tabs";
import { GettingStarted } from "../Game/GettingStarted";
import { GardenPanel } from "./GardenPanel";
import { AlliesPanel } from "./AlliesPanel";
import { MissionBoard } from "./MissionBoard";

export function BuildingCard({ building, open, onOpen }: { building: BuildingDef; open: boolean; onOpen: () => void }) {
  const player = usePlayerStore((state) => state.player);
  const level = useCityStore((state) => state.buildingLevels[building.id] ?? 0);
  const build = useCityStore((state) => state.build);
  const upgrade = useCityStore((state) => state.upgrade);
  const maxed = level >= building.maxLevel;
  const next = maxed ? null : building.costs[level];
  const status = next ? costStatus(next, player) : null;
  const Art = buildingArt[building.id];
  const missing = status?.lines.filter((line) => !line.ok).map((line) => `${line.label} ${fmt(line.have)}/${fmt(line.need)}`).join(", ");

  return (
    <CornerFrame as="article" className={`flex flex-col gap-2 p-3 ${open ? "ring-2 ring-cyan-300/60" : ""}`}>
      <h3 className="text-center text-sm font-bold uppercase tracking-wide text-cyan-100">{building.name}</h3>
      <Art className="mx-auto h-28 w-full max-w-48" />
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-200" aria-label={`Nivel ${level} de ${building.maxLevel}`}>Nivel {level} / {building.maxLevel}</p>
        {maxed && <span className="rounded bg-amber-300 px-1.5 text-xs font-extrabold text-slate-950">MAX</span>}
      </div>
      <div role="progressbar" aria-label={`Progreso de ${building.name}`} aria-valuemin={0} aria-valuemax={building.maxLevel} aria-valuenow={level} className="flex gap-1">
        {Array.from({ length: building.maxLevel }, (_, index) => <i key={index} className={`h-2 flex-1 rounded-sm ${index < level ? "bg-emerald-400" : "bg-slate-700"}`} />)}
      </div>
      <p className="min-h-10 text-xs text-slate-200">{level === 0 ? "Al construir: " : "Ahora: "}{building.perks[Math.max(0, level - 1)]}</p>
      {next && status && (
        <ul className="flex flex-wrap gap-1 text-xs" aria-label={`Costo de ${building.name}`}>
          {status.lines.map((line) => (
            line.material
              ? <MaterialTip key={line.label} as="li" name={line.material} className={`rounded px-1.5 py-0.5 ${line.ok ? "bg-emerald-900/70 text-emerald-200" : "bg-rose-900/70 text-rose-200"}`}>{line.label} {fmt(line.have)}/{fmt(line.need)}</MaterialTip>
              : <li key={line.label} className={`rounded px-1.5 py-0.5 ${line.ok ? "bg-emerald-900/70 text-emerald-200" : "bg-rose-900/70 text-rose-200"}`}>{line.label} {fmt(line.have)}/{fmt(line.need)}</li>
          ))}
        </ul>
      )}
      <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
        <button type="button" onClick={onOpen} disabled={level === 0} aria-expanded={open} aria-label={`Abrir ${building.name}`} className="rounded-md border border-cyan-300 bg-cyan-400/15 px-2 py-1.5 text-xs font-bold text-cyan-100 hover:bg-cyan-400/25 disabled:cursor-not-allowed disabled:border-slate-700 disabled:bg-transparent disabled:text-slate-400">
          {open ? "Cerrar" : "Abrir"}
        </button>
        <button type="button" disabled={maxed || !status?.affordable} title={missing ? `Faltan: ${missing}` : undefined} aria-label={`${level === 0 ? "Construir" : "Mejorar"} ${building.name}`} onClick={() => (level === 0 ? build(building.id) : upgrade(building.id))}
          className="rounded-md bg-amber-300 px-2 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-200 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400">
          {level === 0 ? "Construir" : "Mejorar"}
        </button>
      </div>
    </CornerFrame>
  );
}

function CouncilHelp() {
  const allies = useAllyStore((state) => state.allies);
  const slots = useAllyStore((state) => state.companionSlots());
  useCityStore((state) => state.buildingLevels);
  const team = allies.filter((member) => member.role === "companion").length;
  const bonus = allies.filter((member) => member.role === "worker" && member.buildingId === "council-hall").reduce((total, member) => total + 10 + (member.level - 1), 0);
  return <Banner icon={<ScrollIcon size={18} />}>Nombra monstruos con magículas y recluta enemigos vencidos tras ganar una etapa. Compañeros activos: {team}/{slots}{bonus > 0 ? ` · +${bonus} % magículas` : ""}</Banner>;
}

function CouncilHall() {
  const [tab, setTab] = useState<"missions" | "allies">("missions");
  return (
    <Tabs label="Sala del Consejo" value={tab} onChange={setTab} tone="bg-cyan-300 text-slate-950" header={<div className="mb-2"><CouncilHelp /></div>}
      tabs={[{ id: "missions", label: "Tablón de misiones", icon: <ScrollIcon size={18} /> }, { id: "allies", label: "Aliados", icon: <BustIcon size={18} /> }]}>
      {tab === "missions" ? <MissionBoard /> : <AlliesPanel />}
    </Tabs>
  );
}

function Forge() {
  const [tab, setTab] = useState<"craft" | "upgrade" | "shop" | "alchemy" | "exchange">("craft");
  return (
    <Tabs label="Forja" value={tab} onChange={setTab} tone="bg-orange-300 text-slate-950" tabs={[
      { id: "craft", label: "Fabricar", icon: <AnvilIcon size={18} /> }, { id: "upgrade", label: "Mejorar equipo", icon: <HammerIcon size={18} /> }, { id: "shop", label: "Tienda", icon: <CoinsIcon size={18} /> },
      { id: "alchemy", label: "Alquimia", icon: <FlaskIcon size={18} /> }, { id: "exchange", label: "Intercambio", icon: <FlaskFuseIcon size={18} /> }]}>
      {tab === "craft" && <CraftingPanel mode="craft" />}
      {tab === "upgrade" && <CraftingPanel mode="upgrade" />}
      {tab === "shop" && <ShopPanel />}
      {tab === "alchemy" && <AlchemyPanel />}
      {tab === "exchange" && <MaterialExchangePanel />}
    </Tabs>
  );
}

const detail: Record<string, () => ReactElement> = {
  "council-hall": () => <CouncilHall />,
  forge: () => <Forge />,
  "skill-workshop": () => <SkillLabPanel />,
  garden: () => <GardenPanel />,
};
const detailIcon: Record<string, ReactNode> = {
  "council-hall": <ScrollIcon size={22} />, forge: <AnvilIcon size={22} />, "skill-workshop": <BookIcon size={22} />, garden: <FlaskIcon size={22} />,
};

export function TempestScreen() {
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    tickCity(Date.now());
    const timer = setInterval(() => tickCity(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const Detail = openId ? detail[openId] : null;
  // Al abrir un edificio, el panel queda a la vista (en móvil aparece bajo las 4 tarjetas).
  useEffect(() => { if (openId) document.getElementById("detalle-edificio")?.scrollIntoView?.({ block: "start", behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [openId]);
  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <div className="text-center">
        <h2 className="text-3xl font-extrabold tracking-[0.3em] text-sky-100"><span aria-hidden="true" className="text-cyan-300">&#10022; </span>TEMPEST<span aria-hidden="true" className="text-cyan-300"> &#10022;</span></h2>
        <p className="mx-auto mt-2 max-w-prose text-sm text-slate-300">
          Gana almas y materiales en combate y gástalos aquí. Cada edificio construido abre una función.
        </p>
      </div>
      <GettingStarted />
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {buildings.map((building) => (
          <BuildingCard key={building.id} building={building} open={openId === building.id} onOpen={() => setOpenId(openId === building.id ? null : building.id)} />
        ))}
      </div>
      {Detail && <CornerFrame as="section" id="detalle-edificio" aria-label="Detalle del edificio" className="scroll-mt-28 p-4">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-cyan-400/30 pb-2"><h3 className="flex items-center gap-2 font-bold tracking-wide text-cyan-100"><span aria-hidden="true" className="text-cyan-300">{detailIcon[openId ?? ""]}</span>{buildings.find((building) => building.id === openId)?.name}</h3><button type="button" onClick={() => setOpenId(null)} className="rounded-md border border-cyan-400/50 px-3 py-2 text-xs text-slate-100 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">Cerrar panel</button></div>
        <Detail />
      </CornerFrame>}
    </div>
  );
}
