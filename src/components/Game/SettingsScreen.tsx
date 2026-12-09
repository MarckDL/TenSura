import { usePlayerStore } from "../../store/usePlayerStore";
import { PersistencePanel } from "../UI/PersistencePanel";

export function SettingsScreen() {
  const resetPlayer = usePlayerStore((state) => state.resetPlayer);
  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <h2 className="text-xl font-bold text-white">Ajustes</h2>
      <PersistencePanel />
      <section className="rounded-xl border border-rose-400/20 p-4">
        <h3 className="font-semibold text-white">Reiniciar personaje</h3>
        <p className="mt-1 text-sm text-slate-400">Devuelve nivel, estadísticas, equipo y materiales al inicio. No borra la ciudad, los aliados ni las etapas.</p>
        <button type="button" onClick={() => { if (window.confirm("¿Reiniciar el personaje?")) resetPlayer(); }} className="mt-3 rounded-lg border border-rose-400/60 px-3 py-2 text-sm text-rose-200 hover:bg-rose-400/10">Reiniciar personaje</button>
      </section>
    </div>
  );
}
