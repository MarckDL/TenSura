import { useRef, useState } from "react";
import { Tabs } from "../UI/Tabs";
import { canDevour } from "../../arena/outcome";
import { enemiesById } from "../../data/enemies";
import { rankLabel } from "../../data/skillRanks";
import { skillsById } from "../../data/skills";
import { stages, type StageDef } from "../../data/stages";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { CombatRewards, DevourEntry } from "../../types/game";
import { ArenaCanvas } from "../Arena/ArenaCanvas";
import { BestiaryDialog } from "./Bestiary";
import { RecruitSection } from "./RecruitSection";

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

export type DevouredGroup = { enemyId: string; count: number; practice: Record<string, number>; fragments: Record<string, number>; copies: { skillId: string; rank: number; upgraded: boolean; times: number }[]; healFraction: number; mpFraction: number };

// Agrupa lo absorbido por enemigo: «Slime común ×4» suma práctica y fragmentos, junta copias iguales y promedia curación/MP.
export const groupDevoured = (devoured: DevourEntry[]): DevouredGroup[] => {
  const groups = new Map<string, DevouredGroup>();
  for (const entry of devoured) {
    const group = groups.get(entry.enemyId) ?? { enemyId: entry.enemyId, count: 0, practice: {}, fragments: {}, copies: [], healFraction: 0, mpFraction: 0 };
    group.count += 1;
    group.healFraction += entry.healFraction;
    group.mpFraction += entry.mpFraction;
    for (const [id, amount] of Object.entries(entry.practice)) group.practice[id] = (group.practice[id] ?? 0) + amount;
    for (const [id, amount] of Object.entries(entry.fragments)) group.fragments[id] = (group.fragments[id] ?? 0) + amount;
    if (entry.copied) {
      const copy = group.copies.find((other) => other.skillId === entry.copied!.skillId && other.rank === entry.copied!.rank && other.upgraded === entry.copied!.upgraded);
      if (copy) copy.times += 1; else group.copies.push({ ...entry.copied, times: 1 });
    }
    groups.set(entry.enemyId, group);
  }
  return [...groups.values()].map((group) => ({ ...group, healFraction: group.healFraction / group.count, mpFraction: group.mpFraction / group.count }));
};

// Sección «Absorbido con Depredador» de la ventana de victoria (lee rewards.devoured, que llena arena/outcome.ts).
function DevouredSection({ devoured }: { devoured: DevourEntry[] }) {
  if (devoured.length === 0) return null;
  return (
    <section className="mt-4 rounded-lg border border-violet-400/30 bg-violet-400/5 p-3" aria-label="Absorbido con Depredador">
      <h4 className="text-sm font-semibold text-violet-200">Absorbido con Depredador</h4>
      <ul className="mt-2 max-h-48 space-y-2 overflow-auto text-xs text-slate-200">
        {groupDevoured(devoured).map((group) => (
          <li key={group.enemyId}>
            <span className="font-semibold text-white">{enemiesById[group.enemyId]?.name ?? group.enemyId}</span>
            {group.count > 1 && <span className="ml-1 rounded bg-violet-300 px-1 font-bold text-slate-950">×{group.count}</span>}
            {Object.keys(group.practice).length > 0 && <span className="block">Práctica: {listSkills(group.practice, "+")}</span>}
            {Object.keys(group.fragments).length > 0 && <span className="block text-amber-200">Fragmentos: {listSkills(group.fragments, "×")}</span>}
            {group.copies.map((copy) => <span key={`${copy.skillId}-${copy.rank}-${copy.upgraded}`} className="block text-emerald-300">{copy.upgraded ? "Mejoraste" : "Copiaste"} {rankLabel(skillName(copy.skillId), copy.rank)}{copy.times > 1 ? ` ×${copy.times}` : ""}</span>)}
            <span className="block text-slate-400">Curación {Math.round(group.healFraction * 100)} %{group.mpFraction > 0 ? ` · MP ${Math.round(group.mpFraction * 100)} %` : ""}{group.count > 1 ? " cada una" : ""}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ResultDialog({ result, onClose }: { result: Result; onClose: () => void }) {
  const { rewards } = result;
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/80 p-4" onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={result.won ? "Victoria" : "Derrota"} className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-xl border border-slate-600 bg-slate-900 p-6">
        <h3 className={`text-2xl font-bold ${result.won ? "text-emerald-300" : "text-rose-300"}`}>{result.won ? "Victoria" : "Derrota"}</h3>
        {result.won && rewards ? (
          <ul className="mt-3 space-y-1 text-sm text-slate-200">
            <li>+{rewards.souls} almas</li>
            <li>+{rewards.experience} XP{result.levelsGained > 0 ? ` · ¡subes ${result.levelsGained} nivel${result.levelsGained > 1 ? "es" : ""}!` : ""}</li>
            {groupMaterials(rewards.materials).map(([name, count]) => <li key={name}>{count}× {name}</li>)}
            {rewards.skillIds.length > 0 && <li>Habilidades nuevas: {rewards.skillIds.map(skillName).join(", ")}</li>}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-300">No ganaste recompensas. Puedes volver a intentarlo.</p>
        )}
        {result.won && <DevouredSection devoured={rewards?.devoured ?? []} />}
        {result.won && <RecruitSection />}
        <button type="button" autoFocus onClick={onClose} className="mt-5 w-full rounded-lg bg-emerald-400 px-3 py-2 text-sm font-semibold text-slate-950">Continuar</button>
      </div>
    </div>
  );
}

const objectiveText = (stage: StageDef): string => {
  const objective = stage.objective ?? { type: "defeat" as const };
  if (objective.type === "survive") return `Sobrevive ${objective.seconds} s.`;
  if (objective.type === "escape") return "Llega a la salida del escenario.";
  return "Derrota a todos los enemigos.";
};

const stageEnemies = (stage: StageDef) => {
  const counts = new Map<string, number>();
  for (const wave of stage.waves) counts.set(wave.enemyId, (counts.get(wave.enemyId) ?? 0) + wave.count);
  return [...counts.entries()].map(([id, count]) => ({ name: enemiesById[id].name, count, boss: enemiesById[id].kind === "boss" }));
};

export function CombatScreen() {
  const clearedStageIds = useGameStore((state) => state.clearedStageIds);
  const [stageId, setStageId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [chapterId, setChapterId] = useState<number | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [bestiaryOpen, setBestiaryOpen] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const levelBefore = useRef(1);

  const isLocked = (stage: StageDef) => Boolean(stage.requiresStageId) && !clearedStageIds.includes(stage.requiresStageId ?? "");
  const current = chapters.find((chapter) => chapter.stages.some((stage) => !clearedStageIds.includes(stage.id) && !isLocked(stage)))?.chapter ?? chapters[chapters.length - 1].chapter;
  const chapter = chapters.find((candidate) => candidate.chapter === (chapterId ?? current)) ?? chapters[0];
  const picked = chapter.stages.find((stage) => stage.id === pickedId) ?? chapter.stages.find((stage) => !isLocked(stage) && !clearedStageIds.includes(stage.id)) ?? chapter.stages[0];
  const doneTotal = stages.filter((stage) => clearedStageIds.includes(stage.id)).length;
  const done = chapter.stages.filter((stage) => clearedStageIds.includes(stage.id)).length;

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
        <ArenaCanvas stageId={stageId} onFinish={finish} onExit={() => { setStageId(null); setMessage("Huiste del combate: no ganaste recompensas."); }} />
      </div>
    );
  }

  const header = (
    <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-2">
      <h2 className="text-xl font-bold text-white">Salir a combatir</h2>
      <div className="flex min-w-[10rem] flex-1 items-center gap-2" title="Progreso global de la campaña">
        <div role="progressbar" aria-label="Progreso de la campaña" aria-valuemin={0} aria-valuemax={stages.length} aria-valuenow={doneTotal} className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-emerald-400" style={{ width: `${(doneTotal / stages.length) * 100}%` }} /></div>
        <span className="text-xs tabular-nums text-slate-300">{doneTotal}/{stages.length} etapas</span>
      </div>
      <button type="button" onClick={() => setBestiaryOpen(true)} className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm font-semibold text-slate-100 hover:bg-slate-800">Bestiario</button>
    </div>
  );

  const locked = isLocked(picked);
  const cleared = clearedStageIds.includes(picked.id);
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
      {message && <p role="status" className="rounded-lg bg-slate-800 p-3 text-sm text-slate-100">{message}</p>}
      {result && <ResultDialog result={result} onClose={() => setResult(null)} />}
      {bestiaryOpen && <BestiaryDialog onClose={() => setBestiaryOpen(false)} />}
      <Tabs sticky header={header} label="Capítulos" value={String(chapter.chapter)} onChange={(id) => { setChapterId(Number(id)); setPickedId(null); }} tone="bg-sky-300 text-slate-950"
        tabs={chapters.map((item) => ({ id: String(item.chapter), label: `${item.chapter}. ${item.name}` }))}>
        <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
          <section aria-label={`Capítulo ${chapter.chapter}`}>
            <div className="flex items-center justify-between gap-3 text-sm"><h3 className="font-semibold text-white">Capítulo {chapter.chapter}: {chapter.name}</h3><span className="text-xs tabular-nums text-sky-200">{done}/{chapter.stages.length} completadas</span></div>
            <div role="progressbar" aria-label={`Progreso del capítulo ${chapter.chapter}`} aria-valuemin={0} aria-valuemax={chapter.stages.length} aria-valuenow={done} className="mt-2 h-2 overflow-hidden rounded-full bg-slate-950"><div className="h-full bg-sky-400" style={{ width: `${(done / chapter.stages.length) * 100}%` }} /></div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {chapter.stages.map((stage) => {
                const stageLocked = isLocked(stage);
                const isPicked = stage.id === picked.id;
                return (
                  <button key={stage.id} type="button" disabled={stageLocked} aria-pressed={isPicked} onClick={() => setPickedId(stage.id)}
                    className={`rounded-xl border p-3 text-left transition hover:border-sky-300/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-not-allowed disabled:opacity-50 ${isPicked ? "border-sky-300 bg-sky-400/15" : "border-sky-400/30 bg-sky-400/5"}`}>
                    <span className="block font-semibold text-white">{stage.name}</span>
                    <span className="mt-1 block text-xs text-slate-400">
                      {stageLocked ? `Bloqueada: completa «${stageName(stage.requiresStageId ?? "")}»` : clearedStageIds.includes(stage.id) ? "Completada · repetible" : "Disponible"}
                    </span>
                    <span className="mt-1 block text-xs text-slate-300">Nv. {stageLevel(stage)}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <aside aria-label="Detalle de la etapa" className="h-fit rounded-xl border border-slate-700 bg-slate-900/60 p-4 lg:sticky lg:top-40">
            <h3 className="text-lg font-bold text-white">{picked.name}</h3>
            <p className="text-xs text-slate-400">{locked ? "Bloqueada" : cleared ? "Completada · repetible" : "Disponible"}</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="text-xs uppercase text-slate-400">Nivel recomendado</dt><dd className="text-slate-100">{stageLevel(picked)}</dd></div>
              <div><dt className="text-xs uppercase text-slate-400">Objetivo</dt><dd className="text-slate-100">{objectiveText(picked)}</dd></div>
              <div><dt className="text-xs uppercase text-slate-400">Enemigos</dt><dd className="text-slate-200">{stageEnemies(picked).map((enemy) => `${enemy.name}${enemy.count > 1 ? ` ×${enemy.count}` : ""}${enemy.boss ? " (jefe)" : ""}`).join(", ")}</dd></div>
              <div><dt className="text-xs uppercase text-slate-400">Botín</dt><dd className="text-emerald-200">{stageDrops(picked) || "—"}</dd></div>
              <div><dt className="text-xs uppercase text-slate-400">Requisito</dt><dd className={locked ? "text-rose-300" : "text-slate-200"}>{picked.requiresStageId ? `Completar «${stageName(picked.requiresStageId)}»${locked ? "" : " ✓"}` : "Ninguno"}</dd></div>
            </dl>
            <button type="button" disabled={locked} onClick={() => start(picked.id)} className="mt-4 w-full rounded-lg bg-emerald-400 px-3 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40">Entrar</button>
            <p className="mt-2 text-[11px] text-slate-400">Las recompensas solo se ganan al ganar la etapa.</p>
          </aside>
        </div>
      </Tabs>
      <details className="rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-sm text-slate-400">
        <summary className="cursor-pointer font-semibold text-slate-200">Controles</summary>
        <p className="mt-2">A/D mover · W o Espacio saltar · J atacar · K esquivar · 1-4 habilidades{canDevour() ? " · L devorar un cadáver" : ""}.</p>
      </details>
    </div>
  );
}
