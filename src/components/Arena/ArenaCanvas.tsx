import Phaser from "phaser";
import { useEffect, useRef, useState } from "react";
import { ArenaScene, VIEW_H, VIEW_W } from "../../arena/ArenaScene";
import { stages } from "../../data/stages";
import { useHudSettings } from "../../store/useHudSettings";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { CombatRewards } from "../../types/game";
import { Arena3DCanvas } from "./Arena3DCanvas";
import { createRunner } from "./createRunner";

const MAX_3D_CHAPTER = 5;

type ArenaCanvasProps = {
  stageId: string;
  onFinish: (result: "won" | "lost", rewards: CombatRewards | null) => void;
  onExit?: () => void; // «Salir del combate» del menú de pausa
};

export function ArenaCanvas({ stageId, onFinish, onExit }: ArenaCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const exitRef = useRef(onExit);
  exitRef.current = onExit;

  const combat3d = useHudSettings((state) => state.combat3d);
  const [no3d, setNo3d] = useState(false); // sin WebGL se vuelve al 2D
  const three = combat3d && !no3d && (stages.find((candidate) => candidate.id === stageId)?.chapter ?? 99) <= MAX_3D_CHAPTER;

  useEffect(() => {
    if (three || !container.current) return undefined;
    const fight = createRunner(stageId, (result, rewards) => finishRef.current(result, rewards));
    if (!fight) return undefined;
    const { runner, stage, allyNames } = fight;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container.current,
      width: VIEW_W,
      height: VIEW_H,
      backgroundColor: "#0f172a",
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: new ArenaScene(runner, stage.name, usePlayerStore.getState().player.basicAttackMode, { allyNames, onExit: () => exitRef.current?.() }),
    });
    return () => game.destroy(true);
  }, [stageId, three]);

  if (three) return <Arena3DCanvas stageId={stageId} onFinish={(result, rewards) => finishRef.current(result, rewards)} onExit={() => exitRef.current?.()} onUnavailable={() => setNo3d(true)} />;

  // Proporción fija: sin ella el contenedor mide 0 al crear Phaser y el lienzo se recoloca tarde y desplazado.
  return <div ref={container} style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }} className="mx-auto w-full max-w-[960px] overflow-hidden rounded-lg border border-slate-700" />;
}
