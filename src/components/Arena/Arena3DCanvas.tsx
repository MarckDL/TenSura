import { useEffect, useRef } from "react";
import { usePlayerStore } from "../../store/usePlayerStore";
import { createRunner, type FinishHandler } from "./createRunner";

type Props = { stageId: string; onFinish: FinishHandler; onExit: () => void; onUnavailable: () => void };

// Combate 3D a pantalla completa. three se carga aparte.
export function Arena3DCanvas({ stageId, onFinish, onExit, onUnavailable }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onFinish, onExit, onUnavailable });
  handlers.current = { onFinish, onExit, onUnavailable };

  useEffect(() => {
    let off: (() => void) | undefined, dead = false;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // pantalla completa: sin barra de scroll de la página
    document.body.classList.add("a3-full");
    import("../../arena3d/Arena3D").then(({ createArena3D }) => {
      if (dead || !host.current) return;
      const fight = createRunner(stageId, (result, rewards) => handlers.current.onFinish(result, rewards), true);
      if (!fight) return;
      off = createArena3D(host.current, fight.runner, { basicMode: usePlayerStore.getState().player.basicAttackMode, allyNames: fight.allyNames, onExit: () => handlers.current.onExit() });
    }).catch((error) => { console.warn("Combate 3D no disponible:", error); if (!dead) handlers.current.onUnavailable(); });
    return () => { dead = true; off?.(); document.body.style.overflow = overflow; document.body.classList.remove("a3-full"); };
  }, [stageId]);

  return <div ref={host} className="fixed inset-0 z-10 touch-none select-none overflow-hidden bg-black text-slate-100" />;
}
