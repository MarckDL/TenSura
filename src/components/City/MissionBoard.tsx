import { useState, type ReactNode } from "react";
import { allyDefsById } from "../../data/allies";
import { enemiesById } from "../../data/enemies";
import { missions, type MissionDef } from "../../data/missions";
import { skillsById } from "../../data/skills";
import { stages } from "../../data/stages";
import { useCityStore } from "../../store/useCityStore";
import { useGameStore } from "../../store/useGameStore";
import { useMissionStore } from "../../store/useMissionStore";
import { MagiculeOrbIcon, SoulFlameIcon } from "../icons/NavIcons";
import { fmt } from "../UI/PanelParts";

const Reward = ({ mission }: { mission: MissionDef }) => {
  const { reward } = mission;
  const parts: ReactNode[] = [
    reward.souls ? <span key="s" className="inline-flex items-center gap-1"><SoulFlameIcon size={14} />{fmt(reward.souls)} almas</span> : null,
    reward.magicules ? <span key="m" className="inline-flex items-center gap-1"><MagiculeOrbIcon size={14} />{fmt(reward.magicules)} magículas</span> : null,
    ...Object.entries(reward.materials ?? {}).map(([name, amount]) => <span key={name} className="inline-flex items-center gap-1 rounded bg-slate-900/70 px-1.5">{amount}× {name}</span>),
    reward.skillId ? <span key="k" className="inline-flex items-center gap-1 rounded bg-slate-900/70 px-1.5">Habilidad: {skillsById[reward.skillId]?.name ?? reward.skillId}</span> : null,
    reward.recruit ? <span key="r" className="inline-flex items-center gap-1 rounded bg-slate-900/70 px-1.5">Permite reclutar: {allyDefsById[reward.recruit].name}</span> : null,
  ].filter(Boolean);
  return <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-emerald-200"><span className="font-semibold">Recompensa:</span>{parts}</p>;
};

const typeOf = (mission: MissionDef) => mission.reward.recruit ? { label: "Reclutamiento", tone: "bg-emerald-900/70 text-emerald-200" } : enemiesById[mission.enemyId]?.kind === "boss" ? { label: "Jefe", tone: "bg-rose-900/70 text-rose-200" } : { label: "Caza", tone: "bg-sky-900/70 text-sky-200" };

export function MissionBoard() {
  const missionsUnlocked = useCityStore((state) => state.isUnlocked("missions"));
  const clearedStageIds = useGameStore((state) => state.clearedStageIds);
  const killCounts = useGameStore((state) => state.killCounts);
  const { accepted, completed, accept, claim, progress } = useMissionStore();
  const [message, setMessage] = useState<string | null>(null);
  void killCounts; // se lee para que el tablón se actualice con cada baja

  const state = (mission: MissionDef) => {
    const isDone = completed.includes(mission.id);
    const isActive = accepted[mission.id] !== undefined;
    const stageMissing = Boolean(mission.requiresStageId && !clearedStageIds.includes(mission.requiresStageId));
    return { isDone, isActive, stageMissing, ready: isActive && !isDone && progress(mission.id).done >= progress(mission.id).goal };
  };
  const groups = [
    { id: "ready", title: "Listas para reclamar", items: missions.filter((m) => state(m).ready), collapsed: false },
    { id: "active", title: "En curso", items: missions.filter((m) => state(m).isActive && !state(m).isDone && !state(m).ready), collapsed: false },
    { id: "open", title: "Disponibles para aceptar", items: missions.filter((m) => !state(m).isDone && !state(m).isActive && !state(m).stageMissing), collapsed: false },
    { id: "locked", title: "Bloqueadas por progreso", items: missions.filter((m) => !state(m).isDone && !state(m).isActive && state(m).stageMissing), collapsed: true },
    { id: "done", title: "Completadas", items: missions.filter((m) => state(m).isDone), collapsed: true },
  ];
  const renderCard = (mission: MissionDef) => {
    const { isDone, isActive, stageMissing } = state(mission);
    const { done, goal } = progress(mission.id);
    const needed = stages.find((stage) => stage.id === mission.requiresStageId)?.name;
return (
            <article key={mission.id} className={`relative flex flex-col rounded-lg border p-3 ${isDone ? "border-emerald-400/70 bg-emerald-950/30" : stageMissing ? "border-slate-700 bg-slate-950/50 opacity-90" : "border-amber-300/25 bg-amber-300/5"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold text-white">{mission.title}</h4><span className={`rounded px-1.5 py-0.5 text-xs font-bold ${typeOf(mission).tone}`}>{typeOf(mission).label}</span></div>
              <p className="mt-1 text-xs text-slate-300">{mission.description} ({enemiesById[mission.enemyId].name} ×{mission.count})</p>
              <Reward mission={mission} />
              {isActive && (
                <div className="mt-2">
                  <div role="progressbar" aria-label={`Progreso de ${mission.title}`} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={done} className="h-2 overflow-hidden rounded-full bg-slate-700"><div className="h-full rounded-full bg-amber-300" style={{ width: `${(done / goal) * 100}%` }} /></div>
                  <p className="mt-1 text-xs tabular-nums text-slate-200">{done}/{goal}</p>
                </div>
              )}
              <div className="mt-auto pt-3">
                {isDone && <p className="inline-block -rotate-2 rounded border-2 border-emerald-400 px-2 py-0.5 text-xs font-extrabold uppercase tracking-widest text-emerald-300">Completada</p>}
                {!isDone && stageMissing && <p className="text-xs text-slate-300">Completa «{needed}» para desbloquearla.</p>}
                {!isDone && !stageMissing && !isActive && missionsUnlocked && (
                  <button type="button" onClick={() => setMessage(accept(mission.id) ? null : "No se pudo aceptar.")} className="rounded-md bg-amber-300 px-4 py-2 text-xs font-bold text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">Aceptar</button>
                )}
                {isActive && done >= goal && (
                  <button type="button" onClick={() => setMessage(claim(mission.id) ? `Misión «${mission.title}» completada.` : "Aún no puedes reclamarla.")} className="rounded-md bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">Reclamar</button>
                )}
              </div>
            </article>
    );
  };

  return (
    <div>
      <p className="max-w-prose text-sm text-slate-200">
        Acepta una misión, caza en Combate y reclama la recompensa aquí. Las bajas solo cuentan en etapas que ganas, y solo las que haces después de aceptar.
      </p>
      {!missionsUnlocked && <p className="mt-2 text-sm text-amber-200">Construye la Sala del Consejo para aceptar misiones.</p>}
      {message && <p role="status" className="mt-2 text-xs text-slate-200">{message}</p>}
      <p className="mt-3 text-xs font-semibold text-slate-200" aria-label="Resumen de misiones">Disponibles ({missions.length - completed.length}) · Completadas ({completed.length})</p>
      {groups.map((group) => {
        const list = group.items;
        if (list.length === 0) return null;
        const grid = <div className="grid gap-3 md:grid-cols-2">{list.map(renderCard)}</div>;
        return group.collapsed
          ? <details key={group.id} className="mt-3 rounded-lg border border-slate-700/70 p-2"><summary className="cursor-pointer text-xs font-semibold text-slate-200">{group.title} ({list.length})</summary><div className="mt-2">{grid}</div></details>
          : <section key={group.id} aria-label={group.title} className="mt-3"><h5 className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-100">{group.title} ({list.length})</h5>{grid}</section>;
      })}
    </div>
  );
}
