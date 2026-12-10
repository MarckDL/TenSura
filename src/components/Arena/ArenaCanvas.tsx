import Phaser from "phaser";
import { useEffect, useRef } from "react";
import { ArenaScene, VIEW_H, VIEW_W } from "../../arena/ArenaScene";
import { buildCompanions } from "../../arena/companions";
import { buildPlayerActor } from "../../arena/fromPlayer";
import { canDevour, devourAll, devourCorpse, resolveStage } from "../../arena/outcome";
import { ArenaRunner } from "../../arena/runner";
import { createStageRun } from "../../arena/stage";
import type { CombatRewards } from "../../types/game";
import { stages } from "../../data/stages";
import { useAllyStore } from "../../store/useAllyStore";
import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";

type ArenaCanvasProps = {
  stageId: string;
  onFinish: (result: "won" | "lost", rewards: CombatRewards | null) => void;
};

export function ArenaCanvas({ stageId, onFinish }: ArenaCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;

  useEffect(() => {
    const stage = stages.find((candidate) => candidate.id === stageId);
    if (!stage || !container.current) return undefined;

    const player = buildPlayerActor(usePlayerStore.getState().player);
    const runner = new ArenaRunner(
      createStageRun(stage, player, buildCompanions(useAllyStore.getState().allies, useCityStore.getState().isUnlocked("ally-power") ? 0.1 : 0)),
      (result, state) => finishRef.current(result, resolveStage(state, stage).rewards),
      (state) => devourCorpse(state, "player", canDevour()),
      (state) => devourAll(state, "player", canDevour()),
    );
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container.current,
      width: VIEW_W,
      height: VIEW_H,
      backgroundColor: "#0f172a",
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: new ArenaScene(runner, stage.name),
    });
    return () => game.destroy(true);
  }, [stageId]);

  // Proporción fija: sin ella el contenedor mide 0 al crear Phaser y el lienzo se recoloca tarde y desplazado.
  return <div ref={container} style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }} className="mx-auto w-full max-w-[960px] overflow-hidden rounded-lg border border-slate-700" />;
}
