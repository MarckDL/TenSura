import { useEffect, useRef, useState } from "react";
import type { Action } from "./Demo3D";

type Tab = "25d" | "3d";
const INFO: Record<Tab, { t: string; c: string; l: string }> = {
  "25d": { t: "Demo 2.5D (Phaser): carriles de profundidad", c: "WASD/flechas mover en X y profundidad · J/Espacio atacar (arco) · K/Shift esquivar (invulnerable) · 1 Onda · 2 Embestida · R reiniciar", l: "Solo teclado. Formas provisionales de drawShape; sin sonido ni colisión con escenario; enemigos con IA de perseguir y golpear." },
  "3d": { t: "Demo 3D (three.js): tercera persona estilo Epic Conquest", c: "WASD mover · clic/toque o Espacio atacar hacia el cursor · Shift esquivar · 1 Onda · 2 Salto · R reiniciar · táctil: mantén pulsado para ir hacia el dedo + botones", l: "Low-poly con primitivas, sin animación esquelética ni modelos. El juego principal no está conectado: es un prototipo aparte." },
};

export function DemosScreen() {
  const [tab, setTab] = useState<Tab>("25d");
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<((a: Action) => void) | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let off: (() => void) | undefined, dead = false;
    setErr(""); api.current = null;
    const el = host.current!;
    const run = tab === "25d"
      ? import("./Demo25D").then((m) => m.createDemo25D(el))
      : import("./Demo3D").then((m) => { const d = m.createDemo3D(el); api.current = d.press; return d.destroy; });
    run.then((d) => { if (dead) d(); else off = d; }).catch((e) => setErr(String(e)));
    return () => { dead = true; off?.(); api.current = null; };
  }, [tab]);

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-slate-100">
      <div className="mx-auto max-w-4xl space-y-3">
        <div className="flex items-center gap-2">
          {(["25d", "3d"] as Tab[]).map((k) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded px-3 py-1 text-sm ${tab === k ? "bg-sky-600" : "bg-slate-800"}`}>{k === "25d" ? "2.5D" : "3D"}</button>
          ))}
          <a href="#" className="ml-auto text-sm text-slate-400 underline">Volver al juego</a>
        </div>
        <div key={tab} ref={host} className="relative aspect-video w-full overflow-hidden rounded bg-black" />
        {err && <p className="text-red-400">{err}</p>}
        {tab === "3d" && (
          <div className="flex gap-2 sm:hidden">
            {(["atk", "dodge", "s1", "s2"] as Action[]).map((a) => <button key={a} onClick={() => api.current?.(a)} className="flex-1 rounded bg-slate-700 py-3 text-sm">{a}</button>)}
          </div>
        )}
        <h2 className="font-semibold">{INFO[tab].t}</h2>
        <p className="text-sm"><b>Controles:</b> {INFO[tab].c}</p>
        <p className="text-sm text-slate-400"><b>Limitaciones:</b> {INFO[tab].l}</p>
      </div>
    </div>
  );
}
