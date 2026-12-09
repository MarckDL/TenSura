import { useState } from "react";
import { stages } from "../../data/stages";
import { useGameStore } from "../../store/useGameStore";
import type { CombatRewards } from "../../types/game";
import { ArenaCanvas } from "../Arena/ArenaCanvas";

const stageName = (id: string) => stages.find((stage) => stage.id === id)?.name ?? id;

export function CombatScreen() {
  const clearedStageIds = useGameStore((state) => state.clearedStageIds);
  const [stageId, setStageId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const finish = (result: "won" | "lost", rewards: CombatRewards | null) => {
    setStageId(null);
    setMessage(result === "won" && rewards
      ? `Victoria: +${rewards.souls} almas, +${rewards.experience} XP.`
      : "Derrota: no ganaste recompensas. Puedes volver a intentarlo.");
  };

  if (stageId) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6">
        <button type="button" onClick={() => { setStageId(null); setMessage("Huiste del combate: no ganaste recompensas."); }} className="mb-3 rounded-lg bg-slate-800 px-3 py-1 text-sm text-slate-200 hover:bg-slate-700">Volver a Tempest</button>
        <ArenaCanvas stageId={stageId} onFinish={finish} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <h2 className="text-xl font-bold text-white">Salir a combatir</h2>
      <p className="max-w-prose text-sm text-slate-400">
        Controles: A/D mover · W o Espacio saltar · J atacar · K esquivar · 1-4 habilidades · L devorar un cadáver (con Depredador).
        Las recompensas solo se ganan al ganar la etapa.
      </p>
      {message && <p role="status" className="rounded-lg bg-slate-800 p-3 text-sm text-slate-100">{message}</p>}
      <div className="grid gap-3 md:grid-cols-3">
        {stages.map((stage) => {
          const locked = Boolean(stage.requiresStageId) && !clearedStageIds.includes(stage.requiresStageId ?? "");
          return (
            <button key={stage.id} type="button" disabled={locked} onClick={() => { setMessage(null); setStageId(stage.id); }}
              className="rounded-xl border border-sky-400/30 bg-sky-400/5 p-4 text-left transition hover:border-sky-300/60 disabled:cursor-not-allowed disabled:opacity-50">
              <span className="block font-semibold text-white">{stage.name}</span>
              <span className="mt-1 block text-xs text-slate-400">
                {locked ? `Bloqueada: completa «${stageName(stage.requiresStageId ?? "")}»` : clearedStageIds.includes(stage.id) ? "Completada" : "Disponible"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
