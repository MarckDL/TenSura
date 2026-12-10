import { useRef, useState } from "react";
import { canDevour } from "../../arena/outcome";
import { enemiesById } from "../../data/enemies";
import { rankLabel } from "../../data/skillRanks";
import { skillsById } from "../../data/skills";
import { stages, type StageDef } from "../../data/stages";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { CombatRewards, DevourEntry } from "../../types/game";
import { ArenaCanvas } from "../Arena/ArenaCanvas";
import { Bestiary } from "./Bestiary";

const stageDrops = (stage: StageDef): string => [...new Set(stage.waves.flatMap((wave) => enemiesById[wave.enemyId].rewards.materials))].join(", ");
const stageLevel = (stage: StageDef): number => Math.max(...stage.waves.map((wave) => enemiesById[wave.enemyId].recommendedLevel));

// Capítulos en orden de campaña, con sus etapas.
const chapters = [...new Set(stages.map((stage) => stage.chapter))].sort((a, b) => a - b).map((chapter) => {
  const inChapter = stages.filter((stage) => stage.chapter === chapter);
  return { chapter, name: inChapter[0].chapterName, stages: inChapter };
});

const stageName = (id: string) => stages.find((stage) => stage.id === id)?.name ?? id;

type Result = { won: boolean; rewards: CombatRewards | null; levelsGained: number };

const groupMaterials = (materials: string[]) => {
  const counts: Record<string, number> = {};
  for (const name of materials) counts[name] = (counts[name] ?? 0) + 1;
  return Object.entries(counts);
};

const skillName = (id: string) => skillsById[id]?.name ?? id;
const listSkills = (record: Record<string, number>, prefix = "") => Object.entries(record).map(([id, amount]) => `${skillName(id)} ${prefix}${amount}`).join(", ");

// Sección «Absorbido con Depredador» de la ventana de victoria (lee rewards.devoured, que llena arena/outcome.ts).
function DevouredSection({ devoured }: { devoured: DevourEntry[] }) {
  if (devoured.length === 0) return null;
  return (
    <section className="mt-4 rounded-lg border border-violet-400/30 bg-violet-400/5 p-3" aria-label="Absorbido con Depredador">
      <h4 className="text-sm font-semibold text-violet-200">Absorbido con Depredador</h4>
      <ul className="mt-2 max-h-48 space-y-2 overflow-auto text-xs text-slate-200">
        {devoured.map((entry, index) => (
          <li key={index}>
            <span className="font-semibold text-white">{enemiesById[entry.enemyId]?.name ?? entry.enemyId}</span>
            {Object.keys(entry.practice).length > 0 && <span className="block">Práctica: {listSkills(entry.practice, "+")}</span>}
            {Object.keys(entry.fragments).length > 0 && <span className="block text-amber-200">Fragmentos: {listSkills(entry.fragments, "×")}</span>}
            {entry.copied && <span className="block text-emerald-300">{entry.copied.upgraded ? "Mejoraste" : "Copiaste"} {rankLabel(skillName(entry.copied.skillId), entry.copied.rank)}</span>}
            <span className="block text-slate-400">Curación {Math.round(entry.healFraction * 100)} %{entry.mpFraction > 0 ? ` · MP ${Math.round(entry.mpFraction * 100)} %` : ""}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ResultDialog({ result, onClose }: { result: Result; onClose: () => void }) {
  const { rewards } = result;
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/80 p-4">
      <div role="dialog" aria-modal="true" aria-label={result.won ? "Victoria" : "Derrota"} className="w-full max-w-sm rounded-xl border border-slate-600 bg-slate-900 p-6">
        <h3 className={`text-2xl font-bold ${result.won ? "text-emerald-300" : "text-rose-300"}`}>{result.won ? "Victoria" : "Derrota"}</h3>
        {result.won && rewards ? (
          <ul className="mt-3 space-y-1 text-sm text-slate-200">
            <li>+{rewards.souls} almas</li>
            <li>+{rewards.experience} XP{result.levelsGained > 0 ? ` · ¡subes ${result.levelsGained} nivel${result.levelsGained > 1 ? "es" : ""}!` : ""}</li>
            {groupMaterials(rewards.materials).map(([name, count]) => <li key={name}>{count}× {name}</li>)}
            {rewards.skillIds.length > 0 && <li>Habilidades nuevas: {rewards.skillIds.join(", ")}</li>}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-300">No ganaste recompensas. Puedes volver a intentarlo.</p>
        )}
        {result.won && <DevouredSection devoured={rewards?.devoured ?? []} />}
        <button type="button" autoFocus onClick={onClose} className="mt-5 w-full rounded-lg bg-emerald-400 px-3 py-2 text-sm font-semibold text-slate-950">Continuar</button>
      </div>
    </div>
  );
}

export function CombatScreen() {
  const clearedStageIds = useGameStore((state) => state.clearedStageIds);
  const [stageId, setStageId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<number[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const levelBefore = useRef(1);

  const start = (id: string) => {
    levelBefore.current = usePlayerStore.getState().player.level;
    setMessage(null);
    setStageId(id);
  };

  const finish = (outcome: "won" | "lost", rewards: CombatRewards | null) => {
    setStageId(null);
    setResult({ won: outcome === "won", rewards, levelsGained: usePlayerStore.getState().player.level - levelBefore.current });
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
        Controles: A/D mover · W o Espacio saltar · J atacar · K esquivar · 1-4 habilidades{canDevour() ? " · L devorar un cadáver" : ""}.
        Las recompensas solo se ganan al ganar la etapa.
      </p>
      {message && <p role="status" className="rounded-lg bg-slate-800 p-3 text-sm text-slate-100">{message}</p>}
      {result && <ResultDialog result={result} onClose={() => setResult(null)} />}
      {chapters.map((chapter) => {
        const done = chapter.stages.filter((stage) => clearedStageIds.includes(stage.id)).length;
        const open = !collapsed.includes(chapter.chapter);
        return (
          <section key={chapter.chapter} aria-label={`Capítulo ${chapter.chapter}`} className="rounded-xl border border-slate-700 bg-slate-900/40 p-3">
            <button type="button" aria-expanded={open} onClick={() => setCollapsed((current) => open ? [...current, chapter.chapter] : current.filter((id) => id !== chapter.chapter))} className="flex w-full items-center justify-between gap-3 text-left">
              <span className="font-semibold text-white">{open ? "▾" : "▸"} Capítulo {chapter.chapter}: {chapter.name}</span>
              <span className="text-xs tabular-nums text-sky-200">{done}/{chapter.stages.length} completadas</span>
            </button>
            <div role="progressbar" aria-label={`Progreso del capítulo ${chapter.chapter}`} aria-valuemin={0} aria-valuemax={chapter.stages.length} aria-valuenow={done} className="mt-2 h-2 overflow-hidden rounded-full bg-slate-950"><div className="h-full bg-sky-400" style={{ width: `${(done / chapter.stages.length) * 100}%` }} /></div>
            {open && <div className="mt-3 grid gap-3 md:grid-cols-3">
              {chapter.stages.map((stage) => {
                const locked = Boolean(stage.requiresStageId) && !clearedStageIds.includes(stage.requiresStageId ?? "");
                return (
                  <button key={stage.id} type="button" disabled={locked} onClick={() => start(stage.id)}
                    className="rounded-xl border border-sky-400/30 bg-sky-400/5 p-4 text-left transition hover:border-sky-300/60 disabled:cursor-not-allowed disabled:opacity-50">
                    <span className="block font-semibold text-white">{stage.name}</span>
                    <span className="mt-1 block text-xs text-slate-400">
                      {locked ? `Bloqueada: completa «${stageName(stage.requiresStageId ?? "")}»` : clearedStageIds.includes(stage.id) ? "Completada · repetible" : "Disponible"}
                    </span>
                    <span className="mt-2 block text-xs text-slate-300">Nivel recomendado {stageLevel(stage)}</span>
                    <span className="block text-xs text-emerald-200">Botín: {stageDrops(stage)}</span>
                  </button>
                );
              })}
            </div>}
          </section>
        );
      })}
      <Bestiary />
    </div>
  );
}
