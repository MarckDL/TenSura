import type { CSSProperties } from "react";
import { usePersistenceStore } from "../../store/usePersistenceStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { Quality } from "../../arena3d/quality";
import { HUD_SCALES, useHudSettings } from "../../store/useHudSettings";
import { useAudioSettings } from "../../store/useAudioSettings";
import { audio } from "../../audio/audioEngine";
import { PersistencePanel } from "../UI/PersistencePanel";
import { UpdatesSection } from "../UI/UpdatesSection";

export function SettingsScreen() {
  const resetPlayer = usePlayerStore((state) => state.resetPlayer);
  const wipeAll = usePersistenceStore((state) => state.wipeAll);
  const { scale, showHelp, combat3d, quality, setScale, setShowHelp, setCombat3d, setQuality } = useHudSettings();
  const sound = useAudioSettings();
  const sliders = [["master", "Volumen general"], ["sfx", "Efectos"], ["music", "Música"]] as const;
  const test = () => {
    audio.unlock();
    (["hit-light", "cast-projectile", "cast-heal", "levelup"] as const).forEach((id, i) => setTimeout(() => audio.play(id), i * 380));
  };
  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <h2 className="text-xl font-bold text-white">Ajustes</h2>
      <PersistencePanel />
      <UpdatesSection />
      <section className="rounded-xl border border-slate-700 p-4" aria-label="Interfaz de combate">
        <h3 className="font-semibold text-white">Interfaz de combate</h3>
        <p className="mt-1 text-sm text-slate-400">Tamaño del HUD (barras, habilidades y aliados) y ayuda de teclas. En combate, Esc o P abre el menú de pausa.</p>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-200">
          <label className="flex items-center gap-2">Escala del HUD
            <select value={scale} onChange={(event) => setScale(Number(event.target.value))} className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-white">
              {HUD_SCALES.map((value) => <option key={value} value={value}>{Math.round(value * 100)} %</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={!showHelp} onChange={(event) => setShowHelp(!event.target.checked)} /> Ocultar la ayuda de teclas al empezar</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={combat3d} onChange={(event) => setCombat3d(event.target.checked)} /> Combate 3D</label>
          <label className="flex items-center gap-2">Calidad 3D
            <select value={quality} onChange={(event) => setQuality(event.target.value as Quality)} className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-white">
              <option value="auto">Auto</option><option value="low">Baja</option><option value="high">Alta</option>
            </select>
          </label>
        </div>
      </section>
      <section className="rounded-xl border border-slate-700 p-4" aria-label="Sonido">
        <h3 className="font-semibold text-white">Sonido</h3>
        <p className="mt-1 text-sm text-slate-400">Efectos y música generados al vuelo, sin archivos. El audio se activa con tu primera interacción.</p>
        <div className="mt-3 grid gap-3 text-sm text-slate-200 sm:max-w-md">
          {sliders.map(([key, label]) => (
            <label key={key} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-3">{label}
              <input type="range" min={0} max={100} step={5} value={Math.round(sound[key] * 100)} disabled={sound.muted} style={{ "--fill": `${Math.round(sound[key] * 100)}%` } as CSSProperties}
                onChange={(event) => sound.set({ [key]: Number(event.target.value) / 100 })} />
              <span className="text-right tabular-nums text-slate-400">{Math.round(sound[key] * 100)} %</span>
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-200">
          <label className="flex items-center gap-2"><input type="checkbox" checked={sound.muted} onChange={(event) => sound.set({ muted: event.target.checked })} /> Silenciar</label>
          <button type="button" data-sfx="none" onClick={test} disabled={sound.muted} className="rounded-lg border border-sky-400/50 px-3 py-1.5 text-sky-200 hover:bg-sky-400/10 disabled:opacity-40">Probar sonido</button>
        </div>
      </section>
      <section className="rounded-xl border border-slate-700 p-4" aria-label="Demos">
        <h3 className="font-semibold text-white">Demos de batalla (experimental)</h3>
        <p className="mt-1 text-sm text-slate-400">Prototipos aparte del juego: batalla 2.5D con carriles y batalla 3D estilo Epic Conquest.</p>
        <a href="#demos" className="mt-3 inline-block rounded-lg border border-sky-400/50 px-3 py-1.5 text-sm text-sky-200 hover:bg-sky-400/10">Abrir demos 2.5D y 3D</a>
      </section>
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
