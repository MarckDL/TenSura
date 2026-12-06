import { useState } from "react";
import { CityScreen } from "../City/CityScreen";
import { PersistencePanel } from "../UI/PersistencePanel";
import { PlayerDemo } from "../UI/PlayerDemo";

type View = "city" | "character";

const tabClass = (active: boolean, color: string) =>
  `rounded-lg px-4 py-2 text-sm font-semibold ${active ? `${color} text-slate-950` : "border border-slate-700 text-slate-300"}`;

export function GameScreen() {
  const [view, setView] = useState<View>("city");

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="mx-auto flex max-w-6xl gap-2 px-4 pt-5 sm:px-6 lg:px-8">
        <button type="button" onClick={() => setView("city")} className={tabClass(view === "city", "bg-emerald-400")}>Tempest</button>
        <button type="button" onClick={() => setView("character")} className={tabClass(view === "character", "bg-sky-400")}>Personaje</button>
      </nav>
      <div className="px-4 pt-5 sm:px-6 lg:px-8"><PersistencePanel /></div>
      {view === "city" ? <CityScreen /> : <PlayerDemo />}
    </main>
  );
}
