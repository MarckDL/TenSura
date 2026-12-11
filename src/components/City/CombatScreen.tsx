import { useRef, useState, type KeyboardEvent } from "react";
import { canDevour } from "../../arena/outcome";
import { enemiesById } from "../../data/enemies";
import { rankLabel } from "../../data/skillRanks";
import { skillsById } from "../../data/skills";
import { stages, type StageDef } from "../../data/stages";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { CombatRewards, DevourEntry } from "../../types/game";
import { ArenaCanvas } from "../Arena/ArenaCanvas";
import { EnemyPortrait } from "../icons/EnemyPortrait";
import { BookIcon, SwordsIcon } from "../icons/NavIcons";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, LockIcon, TargetIcon } from "../icons/UiIcons";
import { CornerFrame } from "../UI/CornerFrame";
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
  return [...counts.entries()].map(([id, count]) => ({ id, name: enemiesById[id].name, count, boss: enemiesById[id].kind === "boss" }));
};

// Recompensa estimada: suma lo que da cada enemigo de la etapa (arena/outcome.ts hace la misma suma al ganar).
const stageRewards = (stage: StageDef) => stage.waves.reduce((total, wave) => {
  const { rewards } = enemiesById[wave.enemyId];
  return { souls: total.souls + rewards.souls * wave.count, xp: total.xp + rewards.experience * wave.count };
}, { souls: 0, xp: 0 });

export type StageState = "cleared" | "available" | "locked";
const stateInfo: Record<StageState, { label: string; chip: string }> = {
  cleared: { label: "Completada • Repetible", chip: "border-emerald-400/50 bg-emerald-950/70 text-emerald-200" },
  available: { label: "Disponible", chip: "border-cyan-400/50 bg-cyan-950/70 text-cyan-200" },
  locked: { label: "Bloqueado", chip: "border-rose-400/50 bg-rose-950/70 text-rose-200" },
};
const StateIcon = ({ state }: { state: StageState }) => state === "cleared" ? <CheckIcon size={12} /> : state === "locked" ? <LockIcon size={12} /> : <TargetIcon size={12} />;

export function StateChip({ state }: { state: StageState }) {
  return <span data-state={state} className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${stateInfo[state].chip}`}><StateIcon state={state} />{stateInfo[state].label}</span>;
}

// Tarjeta de etapa: nombre, estado (chip) y «Nv. N • objetivo»; si está bloqueada, qué etapa la abre.
export function StageCard({ stage, state, picked, requiresName, onPick }: { stage: StageDef; state: StageState; picked: boolean; requiresName?: string; onPick: () => void }) {
  return (
    <button type="button" disabled={state === "locked"} aria-pressed={picked} onClick={onPick}
      className={`flex min-h-[4.5rem] w-full flex-col gap-1 rounded-lg border p-3 text-left transition hover:border-amber-200/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-not-allowed disabled:opacity-80 ${picked ? "border-amber-300 bg-amber-300/10" : "border-slate-700 bg-slate-950/60"}`}>
      <span className="flex items-start justify-between gap-2"><span className="font-semibold text-white">{stage.name}</span><StateChip state={state} /></span>
      <span className="text-xs text-slate-300">{state === "locked" ? `Bloqueado: completa «${requiresName ?? ""}»` : `Nv. ${stageLevel(stage)} • ${objectiveText(stage)}`}</span>
    </button>
  );
}

export type ChapterInfo = { chapter: number; name: string; stages: StageDef[] };

// Carrusel horizontal de capítulos: pestañas con flechas ‹ ›, scroll táctil y el seleccionado con borde dorado.
export function ChapterCarousel({ items, value, doneBy, onChange }: { items: ChapterInfo[]; value: number; doneBy: (chapter: ChapterInfo) => number; onChange: (chapter: number) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrollBy = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * (track.current.clientWidth * 0.8) });
  const onKey = (event: KeyboardEvent, index: number) => {
    const last = items.length - 1;
    const next = event.key === "ArrowRight" ? Math.min(last, index + 1) : event.key === "ArrowLeft" ? Math.max(0, index - 1) : event.key === "Home" ? 0 : event.key === "End" ? last : null;
    if (next === null) return;
    event.preventDefault();
    onChange(items[next].chapter);
    refs.current[next]?.focus();
  };
  const arrow = "hidden h-9 w-9 shrink-0 items-center justify-center self-center rounded-full border border-slate-600 text-slate-100 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 sm:inline-flex";
  return (
    <div className="flex items-stretch gap-2">
      <button type="button" aria-label="Capítulos anteriores" onClick={() => scrollBy(-1)} className={arrow}><ChevronLeftIcon size={18} /></button>
      <div ref={track} role="tablist" aria-label="Capítulos" className="flex min-w-0 flex-1 snap-x gap-2 overflow-x-auto scroll-smooth pb-2 motion-reduce:scroll-auto">
        {items.map((item, index) => {
          const active = item.chapter === value;
          const done = doneBy(item);
          return (
            <button key={item.chapter} ref={(node) => { refs.current[index] = node; }} type="button" role="tab" aria-selected={active} tabIndex={active ? 0 : -1} onClick={() => onChange(item.chapter)} onKeyDown={(event) => onKey(event, index)}
              className={`w-44 shrink-0 snap-start rounded-lg border-2 p-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${active ? "border-amber-300 bg-amber-300/10 shadow-[0_0_12px_rgba(252,211,77,0.25)]" : "border-slate-700 bg-slate-950/60 hover:border-slate-500"}`}>
              <span className={`block truncate text-sm font-bold ${active ? "text-amber-100" : "text-slate-100"}`}>{item.chapter}. {item.name}</span>
              <span className={`mt-0.5 block text-xs tabular-nums ${done === item.stages.length ? "text-emerald-300" : "text-slate-300"}`}>{done} / {item.stages.length} completadas</span>
            </button>
          );
        })}
      </div>
      <button type="button" aria-label="Capítulos siguientes" onClick={() => scrollBy(1)} className={arrow}><ChevronRightIcon size={18} /></button>
    </div>
  );
}

const Label = ({ children }: { children: string }) => <dt className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">{children}</dt>;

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
  const doneIn = (item: ChapterInfo) => item.stages.filter((stage) => clearedStageIds.includes(stage.id)).length;
  const done = doneIn(chapter);
  const stateOf = (stage: StageDef): StageState => isLocked(stage) ? "locked" : clearedStageIds.includes(stage.id) ? "cleared" : "available";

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

  const state = stateOf(picked);
  const rewards = stageRewards(picked);
  const drops = [...new Set(picked.waves.flatMap((wave) => enemiesById[wave.enemyId].rewards.materials))];
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
      {message && <p role="status" className="rounded-lg bg-slate-800 p-3 text-sm text-slate-100">{message}</p>}
      {result && <ResultDialog result={result} onClose={() => setResult(null)} />}
      {bestiaryOpen && <BestiaryDialog onClose={() => setBestiaryOpen(false)} />}

      <header className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <h2 className="flex items-center gap-2 text-xl font-extrabold uppercase tracking-wider text-amber-100"><SwordsIcon size={28} className="text-amber-300" />Salir a combatir</h2>
        <div className="flex min-w-[12rem] flex-1 items-center gap-3" title="Progreso global de la campaña">
          <div role="progressbar" aria-label="Progreso de la campaña" aria-valuemin={0} aria-valuemax={stages.length} aria-valuenow={doneTotal} className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${(doneTotal / stages.length) * 100}%` }} /></div>
          <span className="text-xs tabular-nums text-slate-200"><b className="text-white">{doneTotal} / {stages.length}</b> Etapas completadas</span>
        </div>
        <button type="button" onClick={() => setBestiaryOpen(true)} className="inline-flex items-center gap-2 rounded-lg border border-amber-300/50 px-3 py-1.5 text-sm font-semibold text-amber-100 hover:bg-amber-300/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"><BookIcon size={18} />Bestiario</button>
      </header>

      <div>
        <ChapterCarousel items={chapters} value={chapter.chapter} doneBy={doneIn} onChange={(id) => { setChapterId(id); setPickedId(null); }} />
        <div role="progressbar" aria-label={`Progreso del capítulo ${chapter.chapter}`} aria-valuemin={0} aria-valuemax={chapter.stages.length} aria-valuenow={done} className="h-1 overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-sky-400" style={{ width: `${(done / chapter.stages.length) * 100}%` }} /></div>
      </div>

      <div role="tabpanel" aria-label={`Capítulo ${chapter.chapter}`} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <section aria-label={`Etapas del capítulo ${chapter.chapter}`} className="min-w-0">
          <h3 className="mb-2 text-sm font-bold text-white">Etapas del Capítulo {chapter.chapter}: <span className="text-amber-200">{chapter.name}</span></h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {chapter.stages.map((stage) => <StageCard key={stage.id} stage={stage} state={stateOf(stage)} picked={stage.id === picked.id} requiresName={stage.requiresStageId ? stageName(stage.requiresStageId) : undefined} onPick={() => setPickedId(stage.id)} />)}
          </div>
        </section>

        <CornerFrame as="section" aria-label="Detalle de la etapa" className="h-fit border-amber-300/40 p-4 lg:sticky lg:top-20">
          <h3 className="text-lg font-bold text-white">{picked.name}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-2"><StateChip state={state} /><span className="text-xs text-slate-200">Nivel recomendado: <b className="text-white">{stageLevel(picked)}</b></span></div>
          <dl className="mt-4 space-y-3 text-sm">
            <div><Label>Objetivo</Label><dd className="text-slate-100">{objectiveText(picked)}</dd></div>
            <div><Label>Enemigos</Label><dd><ul className="mt-1 flex flex-wrap gap-1.5">{stageEnemies(picked).map((enemy) => (
              <li key={enemy.id} className="inline-flex items-center gap-1.5 rounded-full border border-slate-600 bg-slate-950/70 py-0.5 pl-0.5 pr-2 text-xs text-slate-100"><EnemyPortrait enemyId={enemy.id} size={22} className="rounded-full" />{enemy.name}{enemy.count > 1 ? ` ×${enemy.count}` : ""}{enemy.boss ? " (jefe)" : ""}</li>
            ))}</ul></dd></div>
            <div><Label>Botín probable</Label><dd><ul className="mt-1 flex flex-wrap gap-1.5">{drops.map((drop) => <li key={drop} className="rounded border border-emerald-400/30 bg-emerald-950/60 px-1.5 py-0.5 text-xs text-emerald-200">{drop}</li>)}{drops.length === 0 && <li className="text-slate-300">—</li>}</ul>
              <p className="mt-1.5 text-xs text-amber-200">Almas +{rewards.souls} • XP +{rewards.xp}</p></dd></div>
            <div><Label>Requisito</Label><dd className={state === "locked" ? "text-rose-300" : "text-slate-100"}>{picked.requiresStageId ? `Completar «${stageName(picked.requiresStageId)}»${state === "locked" ? "" : " ✓"}` : "Ninguno"}</dd></div>
          </dl>
          <button type="button" disabled={state === "locked"} onClick={() => start(picked.id)} className="mt-5 w-full rounded-lg bg-emerald-400 px-3 py-3 text-base font-extrabold uppercase tracking-wider text-slate-950 shadow-[0_0_18px_rgba(52,211,153,0.45)] hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300 disabled:shadow-none">Entrar al combate</button>
          <p className="mt-2 text-center text-xs text-slate-300">Las recompensas solo se ganan al ganar la etapa.</p>
        </CornerFrame>
      </div>

      <details className="rounded-lg border border-slate-700 bg-slate-900/50 p-3 text-sm text-slate-300">
        <summary className="cursor-pointer font-semibold text-slate-100">Controles: J (Atacar) • 1-4 (Habilidades) • Q, E, R (Consumibles)</summary>
        <p className="mt-2">A/D mover • W o Espacio saltar • J atacar • K esquivar • 1-4 habilidades • Q, E, R pociones de HP, MP y cura{canDevour() ? " • L devorar un cadáver" : ""}.</p>
      </details>
    </div>
  );
}
