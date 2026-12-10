import { usePlayerStore } from "../../store/usePlayerStore";
import type { BasicAttackMode } from "../../types/game";

const options: { id: BasicAttackMode; label: string; hint: string }[] = [
  { id: "auto", label: "Automático", hint: "Mágico si tu magia es al menos 1,2 veces tu fuerza; si no, cuerpo a cuerpo." },
  { id: "melee", label: "Cuerpo a cuerpo", hint: "J golpea con combo de 3 golpes." },
  { id: "magic", label: "Mágico", hint: "J lanza un proyectil (3 MP, 420 ms); el 3.er disparo seguido sale cargado (+50 %). Sin MP, golpeas." },
];

export function BasicAttackSelector() {
  const mode = usePlayerStore((state) => state.player.basicAttackMode ?? "auto");
  const setMode = usePlayerStore((state) => state.setBasicAttackMode);
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-4" aria-label="Ataque básico">
      <h3 className="font-semibold text-white">Ataque básico (tecla J)</h3>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Modo de ataque básico">
        {options.map((option) => (
          <button key={option.id} type="button" role="radio" aria-checked={mode === option.id} onClick={() => setMode(option.id)} title={option.hint}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${mode === option.id ? "bg-sky-300 text-slate-950" : "border border-slate-700 text-slate-200 hover:bg-slate-800"}`}>{option.label}</button>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-400">{options.find((option) => option.id === mode)?.hint}</p>
    </section>
  );
}
