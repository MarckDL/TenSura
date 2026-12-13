import Phaser from "phaser";
import { useEffect, useRef } from "react";
import { ArenaScene, VIEW_H, VIEW_W } from "../../arena/ArenaScene";
import { buildCompanions } from "../../arena/companions";
import { buildPlayerActor } from "../../arena/fromPlayer";
import { canDevour, clearDevourLog, devourAll, devourCorpse, resolveStage } from "../../arena/outcome";
import { setRecruitCandidates } from "../../arena/recruits";
import { ArenaRunner } from "../../arena/runner";
import { createStageRun } from "../../arena/stage";
import type { CombatRewards } from "../../types/game";
import { herbDropsForStage } from "../../data/potions";
import { consumePotion, pickPotion, potionCount } from "../../store/potionActions";
import { stages } from "../../data/stages";
import { useAllyStore } from "../../store/useAllyStore";
import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";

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

  useEffect(() => {
    const stage = stages.find((candidate) => candidate.id === stageId);
    clearDevourLog(); // registro de absorciones de una etapa anterior (p. ej. si huiste) no debe aparecer en esta
    if (!stage || !container.current) return undefined;

    const player = buildPlayerActor(usePlayerStore.getState().player);
    const allies = useAllyStore.getState().allies;
    const allyNames = Object.fromEntries(allies.map((member) => [member.id, member.name]));
    const runner = new ArenaRunner(
      createStageRun(stage, player, buildCompanions(allies, useCityStore.getState().isUnlocked("ally-power") ? 0.1 : 0, player)),
      (result, state) => {
        const { rewards } = resolveStage(state, stage);
        setRecruitCandidates(rewards ? state : null);
        const herbs = rewards ? herbDropsForStage(stage.id) : [];
        if (rewards && herbs.length > 0) {
          usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: 0, materials: herbs, skillIds: [] });
          rewards.materials = [...rewards.materials, ...herbs];
        }
        finishRef.current(result, rewards);
      },
      (state) => devourCorpse(state, "player", canDevour()),
      (state) => devourAll(state, "player", canDevour()),
      { pick: pickPotion, consume: consumePotion, count: potionCount },
    );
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
  }, [stageId]);

  // Proporción fija: sin ella el contenedor mide 0 al crear Phaser y el lienzo se recoloca tarde y desplazado.
  return <div ref={container} style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }} className="mx-auto w-full max-w-[960px] overflow-hidden rounded-lg border border-slate-700" />;
}
