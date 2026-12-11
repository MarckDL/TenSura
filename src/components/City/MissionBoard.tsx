import { useState } from "react";
import { allyDefsById } from "../../data/allies";
import { enemiesById } from "../../data/enemies";
import { missions, type MissionDef } from "../../data/missions";
import { skillsById } from "../../data/skills";
import { stages } from "../../data/stages";
import { useCityStore } from "../../store/useCityStore";
import { useGameStore } from "../../store/useGameStore";
import { useMissionStore } from "../../store/useMissionStore";

const rewardText = (mission: MissionDef): string => {
  const { reward } = mission;
  const parts = [
    reward.souls ? `${reward.souls} almas` : null,
    reward.magicules ? `${reward.magicules} magículas` : null,
    ...Object.entries(reward.materials ?? {}).map(([name, amount]) => `${amount}× ${name}`),
    reward.skillId ? `Habilidad: ${skillsById[reward.skillId]?.name ?? reward.skillId}` : null,
    reward.recruit ? `Permite reclutar: ${allyDefsById[reward.recruit].name}` : null,
  ];
  return parts.filter(Boolean).join(" · ");
};

export function MissionBoard() {
  const missionsUnlocked = useCityStore((state) => state.isUnlocked("missions"));
  const clearedStageIds = useGameStore((state) => state.clearedStageIds);
  const killCounts = useGameStore((state) => state.killCounts);
  const { accepted, completed, accept, claim, progress } = useMissionStore();
  const [message, setMessage] = useState<string | null>(null);
  void killCounts; // se lee para que el tablón se actualice con cada baja

  return (
    <div>
      <p className="max-w-prose text-sm text-slate-400">
        Acepta una misión, caza en Combate y reclama la recompensa aquí. Las bajas solo cuentan en etapas que ganas, y solo las que haces después de aceptar.
      </p>
      {!missionsUnlocked && <p className="mt-2 text-sm text-amber-200">Construye la Sala del Consejo para aceptar misiones.</p>}
      {message && <p role="status" className="mt-2 text-xs text-slate-200">{message}</p>}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {missions.map((mission) => {
          const isDone = completed.includes(mission.id);
          const isActive = accepted[mission.id] !== undefined;
          const { done, goal } = progress(mission.id);
          const stageMissing = mission.requiresStageId && !clearedStageIds.includes(mission.requiresStageId);
          const needed = stages.find((stage) => stage.id === mission.requiresStageId)?.name;
          return (
            <article key={mission.id} className={`rounded-lg border p-3 ${isDone ? "border-emerald-500/40" : "border-amber-300/25 bg-amber-300/5"}`}>
              <h4 className="font-semibold text-white">{mission.title}</h4>
              <p className="mt-1 text-xs text-slate-400">{mission.description} ({enemiesById[mission.enemyId].name} ×{mission.count})</p>
              <p className="mt-1 text-xs text-emerald-200">Recompensa: {rewardText(mission)}</p>
              {isActive && (
                <div className="mt-2">
                  <div className="h-2 overflow-hidden rounded-full bg-slate-950"><div className="h-full bg-amber-300" style={{ width: `${(done / goal) * 100}%` }} /></div>
                  <p className="mt-1 text-xs tabular-nums text-slate-300">{done}/{goal}</p>
                </div>
              )}
              <div className="mt-2">
                {isDone && <p className="inline-block rounded bg-emerald-900/70 px-2 py-0.5 text-xs font-bold uppercase text-emerald-200">Completada</p>}
                {!isDone && stageMissing && <p className="text-xs text-rose-300">Completa «{needed}» para desbloquearla.</p>}
                {!isDone && !stageMissing && !isActive && missionsUnlocked && (
                  <button type="button" onClick={() => setMessage(accept(mission.id) ? null : "No se pudo aceptar.")} className="rounded-lg bg-amber-300 px-3 py-1 text-xs font-bold text-slate-950">Aceptar</button>
                )}
                {isActive && done >= goal && (
                  <button type="button" onClick={() => setMessage(claim(mission.id) ? `Misión «${mission.title}» completada.` : "Aún no puedes reclamarla.")} className="rounded-lg bg-emerald-400 px-3 py-1 text-xs font-bold text-slate-950">Reclamar</button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
