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
      <nav aria-label="Secciones" className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-slate-800 bg-slate-950/95 px-4 py-2 sm:px-6 lg:px-8">
        {views.map((view) => (
          <button key={view.id} type="button" onClick={() => setViewId(view.id)} aria-current={view.id === viewId ? "page" : undefined}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${view.id === viewId ? "bg-emerald-400 text-slate-950" : "text-slate-300 hover:bg-slate-800"}`}>
            {view.label}
          </button>
        ))}
        <ResourceBar />
      </nav>
      <Screen />
    </main>
  );
}
