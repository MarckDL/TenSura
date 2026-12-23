import { useEffect, useState } from "react";
import { useUpdates } from "../../store/useUpdates";
import { CombatScreen } from "../City/CombatScreen";
import { TempestScreen } from "../City/TempestScreen";
import { BookIcon, BustIcon, GearIcon, HouseIcon, SwordsIcon } from "../icons/NavIcons";
import { CharacterScreen } from "../UI/CharacterScreen";
import { SkillsScreen } from "../UI/SkillsScreen";
import { ResourceBar } from "./ResourceBar";
import { SettingsScreen } from "./SettingsScreen";

const views = [
  { id: "tempest", label: "Tempest", screen: TempestScreen, Icon: HouseIcon },
  { id: "combat", label: "Combate", screen: CombatScreen, Icon: SwordsIcon },
  { id: "character", label: "Personaje", screen: CharacterScreen, Icon: BustIcon },
  { id: "skills", label: "Habilidades", screen: SkillsScreen, Icon: BookIcon },
  { id: "settings", label: "Ajustes", screen: SettingsScreen, Icon: GearIcon },
] as const;

export function GameScreen() {
  const [viewId, setViewId] = useState<(typeof views)[number]["id"]>("tempest");
  const updateAvailable = useUpdates((s) => s.status === "available");
  useEffect(() => {
    const { autoCheck, check } = useUpdates.getState();
    if (autoCheck) void check();
  }, []);
  const Screen = views.find((view) => view.id === viewId)!.screen;

  return (
    <main className="night-sky min-h-screen text-white">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-20 focus:rounded focus:bg-cyan-300 focus:px-3 focus:py-1 focus:text-slate-950">Saltar al contenido</a>
      <header className="sticky top-0 z-10 border-b border-cyan-400/20 bg-slate-950/90 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
          <div data-slot="logo" className="flex items-center gap-2">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={40} height={40} className="rounded-lg" />
            <div className="leading-tight">
              <p className="text-lg font-extrabold tracking-[0.2em] text-sky-100">TENSURA</p>
              <p className="hidden text-[10px] tracking-widest text-cyan-200/80 sm:block">INCREMENTAL RPG V1.0</p>
            </div>
          </div>
          <nav aria-label="Secciones" className="order-last flex w-full justify-center gap-1 lg:order-none lg:w-auto lg:flex-1">
            {views.map(({ id, label, Icon }) => {
              const active = id === viewId;
              return (
                <button key={id} type="button" onClick={() => setViewId(id)} aria-current={active ? "page" : undefined} aria-label={label}
                  className={`flex min-w-12 flex-col items-center gap-0.5 rounded-lg border px-2 py-1.5 text-xs font-semibold sm:min-w-20 sm:px-4 ${active ? "border-cyan-300 bg-cyan-400/10 text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.35)]" : "border-transparent text-slate-300 hover:bg-slate-800/70"}`}>
                  <Icon size={26} /><span className="hidden sm:inline">{label}</span>
                </button>
              );
            })}
          </nav>
          {updateAvailable && (
            <button type="button" onClick={() => setViewId("settings")} className="rounded-full border border-amber-300/60 bg-amber-300/10 px-2.5 py-0.5 text-xs font-semibold text-amber-200 hover:bg-amber-300/20">Nueva versión</button>
          )}
          <div className="ml-auto"><ResourceBar /></div>
        </div>
      </header>
      <div id="contenido" tabIndex={-1} className="focus:outline-none"><Screen /></div>
    </main>
  );
}
