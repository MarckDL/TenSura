import { usePersistenceStore } from "../../store/usePersistenceStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { PersistencePanel } from "../UI/PersistencePanel";

export function SettingsScreen() {
  const resetPlayer = usePlayerStore((state) => state.resetPlayer);
  const wipeAll = usePersistenceStore((state) => state.wipeAll);
  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <h2 className="text-xl font-bold text-white">Ajustes</h2>
      <PersistencePanel />
      <section className="rounded-xl border border-rose-400/20 p-4">
        <h3 className="font-semibold text-white">Reiniciar personaje</h3>
        <p className="mt-1 text-sm text-slate-400">Devuelve solo el personaje (nivel, estadísticas, equipo, materiales y habilidades) al inicio, sin pasar por el quiz. La ciudad, los aliados y las etapas se conservan.</p>
        <button type="button" onClick={() => { if (window.confirm("¿Reiniciar el personaje?")) resetPlayer(); }} className="mt-3 rounded-lg border border-rose-400/60 px-3 py-2 text-sm text-rose-200 hover:bg-rose-400/10">Reiniciar personaje</button>
      </section>
      <section className="rounded-xl border border-rose-400/40 bg-rose-400/5 p-4">
        <h3 className="font-semibold text-white">Borrar toda la partida</h3>
        <p className="mt-1 text-sm text-slate-400">Elimina el guardado, la ciudad, los aliados, las etapas y el personaje, y vuelves al quiz de reencarnación desde cero. No se puede deshacer; exporta antes si quieres una copia.</p>
        <button type="button" onClick={() => { if (window.confirm("Esto borra TODA la partida y no se puede deshacer. ¿Continuar?")) wipeAll(); }} className="mt-3 rounded-lg bg-rose-500 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-400">Borrar todo y empezar de cero</button>
      </section>
    </div>
  );
}
