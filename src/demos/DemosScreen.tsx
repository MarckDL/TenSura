import { useEffect, useRef, useState } from "react";

type Tab = "25d" | "3d";
const INFO_25D = {
  t: "Demo 2.5D (Phaser): carriles de profundidad",
  c: "WASD/flechas mover en X y profundidad · J/Espacio atacar (arco) · K/Shift esquivar (invulnerable) · 1 Onda · 2 Embestida · R reiniciar",
  l: "Solo teclado. Formas provisionales de drawShape; sin sonido ni colisión con escenario; enemigos con IA de perseguir y golpear.",
};

export function DemosScreen() {
  const [tab, setTab] = useState<Tab>("3d");
  const host = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let off: (() => void) | undefined, dead = false;
    setErr("");
    const el = host.current!;
    const onExit = (to: "game" | "25d") => { if (to === "25d") setTab("25d"); else location.hash = ""; };
    const run = tab === "25d"
      ? import("./Demo25D").then((m) => m.createDemo25D(el))
      : import("./Demo3D").then((m) => m.createDemo3D(el, { onExit }));
    run.then((d) => { if (dead) d(); else off = d; }).catch((e) => setErr(String(e)));
    return () => { dead = true; off?.(); };
  }, [tab]);

  // La demo 3D ocupa toda la pantalla (móvil apaisado); su menú trae la salida y el acceso a la 2.5D.
  if (tab === "3d") return (
    <div className="fixed inset-0 touch-none select-none bg-black text-slate-100">
      <div key={tab} ref={host} className="relative h-full w-full overflow-hidden" />
      {err && <p role="alert" className="absolute inset-x-0 top-1/2 p-4 text-center text-red-300">No se pudo iniciar la demo 3D (¿WebGL disponible?): {err} <a href="#" className="underline">Volver al juego</a></p>}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-slate-100">
      <div className="mx-auto max-w-4xl space-y-3">
        <div className="flex items-center gap-2">
          <button className="rounded bg-sky-600 px-3 py-1 text-sm">2.5D</button>
          <button onClick={() => setTab("3d")} className="rounded bg-slate-800 px-3 py-1 text-sm">3D</button>
          <a href="#" className="ml-auto text-sm text-slate-400 underline">Volver al juego</a>
        </div>
        <div key={tab} ref={host} className="relative aspect-video w-full overflow-hidden rounded bg-black" />
        {err && <p className="text-red-400">{err}</p>}
        <h2 className="font-semibold">{INFO_25D.t}</h2>
        <p className="text-sm"><b>Controles:</b> {INFO_25D.c}</p>
        <p className="text-sm text-slate-400"><b>Limitaciones:</b> {INFO_25D.l}</p>
      </div>
    </div>
  );
}
