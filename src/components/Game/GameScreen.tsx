import { useState } from "react";
import { CombatScreen } from "../City/CombatScreen";
import { TempestScreen } from "../City/TempestScreen";
import { CharacterScreen } from "../UI/CharacterScreen";
import { SkillsScreen } from "../UI/SkillsScreen";
import { ResourceBar } from "./ResourceBar";
import { SettingsScreen } from "./SettingsScreen";

const views = [
  { id: "tempest", label: "Tempest", screen: TempestScreen },
  { id: "combat", label: "Combate", screen: CombatScreen },
  { id: "character", label: "Personaje", screen: CharacterScreen },
  { id: "skills", label: "Habilidades", screen: SkillsScreen },
  { id: "settings", label: "Ajustes", screen: SettingsScreen },
] as const;

export function GameScreen() {
  const [viewId, setViewId] = useState<(typeof views)[number]["id"]>("tempest");
  const Screen = views.find((view) => view.id === viewId)!.screen;

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-20 focus:rounded focus:bg-emerald-400 focus:px-3 focus:py-1 focus:text-slate-950">Saltar al contenido</a>
      <nav aria-label="Secciones" className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-slate-800 bg-slate-950/95 px-4 py-2 backdrop-blur sm:px-6 lg:px-8">
        {/* Hueco para el logo del juego (se coloca aquí). */}
        <div data-slot="logo" className="mr-2 flex h-8 min-w-8 items-center gap-2"><img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={28} height={28} className="rounded-md" /><span className="hidden text-sm font-bold tracking-wide text-sky-200 sm:inline">TenSura</span></div>
        {views.map((view) => (
          <button key={view.id} type="button" onClick={() => setViewId(view.id)} aria-current={view.id === viewId ? "page" : undefined}
            className={`rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${view.id === viewId ? "bg-emerald-400 text-slate-950" : "text-slate-300 hover:bg-slate-800"}`}>
            {view.label}
          </button>
        ))}
        <ResourceBar />
      </nav>
      <div id="contenido" tabIndex={-1} className="focus:outline-none"><Screen /></div>
    </main>
  );
}
