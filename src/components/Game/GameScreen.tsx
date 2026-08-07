import { useState } from "react";
import { CombatArena } from "../Combat/CombatArena";
import { PersistencePanel } from "../UI/PersistencePanel";
import { PlayerDemo } from "../UI/PlayerDemo";

export function GameScreen() {
  const [view, setView] = useState<"character" | "story">("character");

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="mx-auto flex max-w-6xl gap-2 px-4 pt-5 sm:px-6 lg:px-8">
        <button type="button" onClick={() => setView("character")} className={`rounded-lg px-4 py-2 text-sm font-semibold ${view === "character" ? "bg-sky-400 text-slate-950" : "border border-slate-700 text-slate-300"}`}>Personaje</button>
        <button type="button" onClick={() => setView("story")} className={`rounded-lg px-4 py-2 text-sm font-semibold ${view === "story" ? "bg-rose-400 text-slate-950" : "border border-slate-700 text-slate-300"}`}>Modo historia</button>
      </nav>
      <div className="px-4 pt-5 sm:px-6 lg:px-8"><PersistencePanel /></div>
      {view === "character" ? <PlayerDemo /> : <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8"><CombatArena /></div>}
    </main>
  );
}
