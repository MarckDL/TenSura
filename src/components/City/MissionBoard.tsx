import { useState, type ReactNode } from "react";
import { allyDefsById } from "../../data/allies";
import { itemsById } from "../../data/items";
import { goalText, missionKind, missionKindLabel, missions, rewardKindLabel, rewardKinds, type MissionDef, type MissionKind, type RewardKind } from "../../data/missions";
import { potionsById } from "../../data/potions";
import { skillsById } from "../../data/skills";
import { stages } from "../../data/stages";
import { useCityStore } from "../../store/useCityStore";
import { useGameStore } from "../../store/useGameStore";
import { useMissionStore } from "../../store/useMissionStore";
import { rankLabel, rankOf, rankText } from "../../utils/itemRank";
import { AnvilIcon, BookIcon, BustIcon, FlaskIcon, HammerIcon, MagiculeOrbIcon, SoulFlameIcon, UpArrowIcon } from "../icons/NavIcons";
import { fmt } from "../UI/PanelParts";
import { MaterialTip } from "../UI/MaterialTip";
import { ChapterCarousel } from "../UI/ChapterCarousel";

const chip = "inline-flex items-center gap-1 rounded bg-slate-900/70 px-1.5";
const Chip = ({ icon, children, tone = "", material }: { icon: ReactNode; children: ReactNode; tone?: string; material?: string }) => {
  const body = <><span aria-hidden="true">{icon}</span>{children}</>;
  return material ? <MaterialTip name={material} className={`${chip} ${tone}`}>{body}</MaterialTip> : <span className={`${chip} ${tone}`}>{body}</span>;
};

const Reward = ({ mission }: { mission: MissionDef }) => {
  const { reward } = mission;
  const parts: ReactNode[] = [
    reward.souls ? <span key="s" className="inline-flex items-center gap-1"><SoulFlameIcon size={14} />{fmt(reward.souls)} almas</span> : null,
    reward.magicules ? <span key="m" className="inline-flex items-center gap-1"><MagiculeOrbIcon size={14} />{fmt(reward.magicules)} magículas</span> : null,
    ...Object.entries(reward.materials ?? {}).map(([name, amount]) => <Chip key={name} icon={<HammerIcon size={12} />} material={name}>{amount}× {name}</Chip>),
    ...Object.entries(reward.items ?? {}).map(([id, amount]) => {
      const item = itemsById[id];
      return <Chip key={id} icon={<AnvilIcon size={12} />} tone={item ? rankText[rankOf(item)] : ""}>{amount > 1 ? `${amount}× ` : ""}{item?.name ?? id}{item ? ` · ${rankLabel[rankOf(item)]}` : ""}</Chip>;
    }),
    reward.attributePoints ? <Chip key="p" icon={<UpArrowIcon size={12} />}>{reward.attributePoints} puntos de atributo</Chip> : null,
    reward.skillId ? <Chip key="k" icon={<BookIcon size={12} />}>Habilidad: {skillsById[reward.skillId]?.name ?? reward.skillId}</Chip> : null,
    ...Object.entries(reward.fragments ?? {}).map(([id, amount]) => <Chip key={`f-${id}`} icon={<BookIcon size={12} />}>{amount}× fragmento de {skillsById[id]?.name ?? id}</Chip>),
    reward.recruit ? <Chip key="r" icon={<BustIcon size={12} />}>Permite reclutar: {allyDefsById[reward.recruit]?.name ?? reward.recruit}</Chip> : null,
    reward.allyXp ? <Chip key="a" icon={<BustIcon size={12} />}>+{fmt(reward.allyXp)} XP a cada aliado</Chip> : null,
    ...Object.entries(reward.potions ?? {}).map(([id, amount]) => <Chip key={id} icon={<FlaskIcon size={12} />}>{amount}× {potionsById[id]?.name ?? id}</Chip>),
  ].filter(Boolean);
  return <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-emerald-200"><span className="font-semibold">Recompensa:</span>{parts}</p>;
};

const kindTone: Record<MissionKind, string> = {
  hunt: "bg-sky-900/70 text-sky-200", boss: "bg-rose-900/70 text-rose-200", stage: "bg-cyan-900/70 text-cyan-200", challenge: "bg-fuchsia-900/70 text-fuchsia-200", gather: "bg-lime-900/70 text-lime-200",
  recruit: "bg-emerald-900/70 text-emerald-200", collect: "bg-violet-900/70 text-violet-200", craft: "bg-orange-900/70 text-orange-200", growth: "bg-amber-900/70 text-amber-200",
};

// Pastilla de filtro con contador (aria-pressed).
const Pill = ({ on, label, count, onClick }: { on: boolean; label: string; count: number; onClick: () => void }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${on ? "border-amber-300 bg-amber-300/10 text-amber-100" : "border-slate-700 bg-slate-950/60 text-slate-200 hover:border-slate-500"}`}>
    {label} <span className="tabular-nums text-slate-300">{count}</span>
  </button>
);

const chapterList = [...new Map(stages.map((stage) => [stage.chapter, stage.chapterName])).entries()].map(([chapter, name]) => ({ chapter, name, stages: missions.filter((mission) => mission.chapter === chapter) }));

export function MissionBoard() {
  const missionsUnlocked = useCityStore((state) => state.isUnlocked("missions"));
  const clearedStageIds = useGameStore((state) => state.clearedStageIds);
  useGameStore((state) => state.killCounts); // se lee para que el tablón se actualice con cada baja
  const { accepted, completed, accept, claim, progress } = useMissionStore();
  const [message, setMessage] = useState<string | null>(null);
  const [chapterId, setChapterId] = useState<number | null>(null);
  const [kind, setKind] = useState<MissionKind | "all">("all");
  const [rewardType, setRewardType] = useState<RewardKind | "all">("all");

  const state = (mission: MissionDef) => {
    const isDone = completed.includes(mission.id);
    const isActive = accepted[mission.id] !== undefined;
    const stageMissing = Boolean(mission.requiresStageId && !clearedStageIds.includes(mission.requiresStageId));
    const { done, goal } = progress(mission.id);
    return { isDone, isActive, stageMissing, ready: isActive && !isDone && done >= goal };
  };
  const hasWork = (mission: MissionDef) => { const s = state(mission); return !s.isDone && !s.stageMissing; };
  const current = chapterList.find((item) => item.stages.some(hasWork))?.chapter ?? chapterList[0].chapter;
  const chapter = chapterList.find((item) => item.chapter === (chapterId ?? current)) ?? chapterList[0];
  const doneIn = (item: { stages: MissionDef[] }) => item.stages.filter((mission) => completed.includes(mission.id)).length;

  const inChapter = chapter.stages;
  const byKind = (mission: MissionDef) => kind === "all" || missionKind(mission) === kind;
  const byReward = (mission: MissionDef) => rewardType === "all" || rewardKinds(mission).includes(rewardType);
  const visible = inChapter.filter((mission) => byKind(mission) && byReward(mission));
  const kindsHere = (Object.keys(missionKindLabel) as MissionKind[]).filter((k) => inChapter.some((mission) => missionKind(mission) === k));
  const rewardsHere = (Object.keys(rewardKindLabel) as RewardKind[]).filter((k) => inChapter.some((mission) => rewardKinds(mission).includes(k)));

  const groups = [
    { id: "ready", title: "Listas para reclamar", items: visible.filter((m) => state(m).ready), collapsed: false },
    { id: "active", title: "En curso", items: visible.filter((m) => state(m).isActive && !state(m).isDone && !state(m).ready), collapsed: false },
    { id: "open", title: "Disponibles para aceptar", items: visible.filter((m) => !state(m).isDone && !state(m).isActive && !state(m).stageMissing), collapsed: false },
    { id: "locked", title: "Bloqueadas por progreso", items: visible.filter((m) => !state(m).isDone && !state(m).isActive && state(m).stageMissing), collapsed: true },
    { id: "done", title: "Completadas", items: visible.filter((m) => state(m).isDone), collapsed: true },
  ];
  const ready = inChapter.filter((m) => state(m).ready).length;
  const active = inChapter.filter((m) => state(m).isActive && !state(m).isDone).length;

  const renderCard = (mission: MissionDef) => {
    const { isDone, isActive, stageMissing } = state(mission);
    const { done, goal } = progress(mission.id);
    const needed = stages.find((stage) => stage.id === mission.requiresStageId)?.name;
    const k = missionKind(mission);
    return (
      <article key={mission.id} className={`relative flex flex-col rounded-lg border p-3 ${isDone ? "border-emerald-400/70 bg-emerald-950/30" : stageMissing ? "border-slate-700 bg-slate-950/50 opacity-90" : "border-amber-300/25 bg-amber-300/5"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-semibold text-white">{mission.title}{mission.approx && <abbr title="Aproximación propia: no es un hecho de la novela" className="ml-1.5 text-[11px] font-bold text-slate-300 no-underline">[A]</abbr>}</h4>
          <span className={`rounded px-1.5 py-0.5 text-xs font-bold ${kindTone[k]}`}>{missionKindLabel[k]}</span>
        </div>
        <p className="mt-1 text-xs text-slate-300">{mission.description} <span className="text-slate-200">({goalText(mission.goal)})</span></p>
        <Reward mission={mission} />
        {isActive && (
          <div className="mt-2">
            <div role="progressbar" aria-label={`Progreso de ${mission.title}`} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={done} className="h-2 overflow-hidden rounded-full bg-slate-700"><div className="h-full rounded-full bg-amber-300" style={{ width: `${(done / goal) * 100}%` }} /></div>
            <p className="mt-1 text-xs tabular-nums text-slate-200">{done}/{goal}</p>
          </div>
        )}
        <div className="mt-auto pt-3">
          {isDone && <p className="inline-block -rotate-2 rounded border-2 border-emerald-400 px-2 py-0.5 text-xs font-extrabold uppercase tracking-widest text-emerald-300">Completada</p>}
          {!isDone && stageMissing && <p className="text-xs text-slate-300">Completa «{needed}» para desbloquearla.{mission.minLevel ? ` Nivel ${mission.minLevel}+.` : ""}</p>}
          {!isDone && !stageMissing && !isActive && mission.minLevel && <p className="mb-2 text-xs text-slate-300">Requiere nivel {mission.minLevel}.</p>}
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
        Acepta una misión, caza en Combate y reclama la recompensa aquí. Las bajas solo cuentan en etapas que ganas, y solo las que haces después de aceptar. Las marcadas [A] son aproximaciones propias, no escenas de la novela.
      </p>
      {!missionsUnlocked && <p className="mt-2 text-sm text-amber-200">Construye la Sala del Consejo para aceptar misiones.</p>}
      {message && <p role="status" className="mt-2 text-xs text-slate-200">{message}</p>}
      <p className="mt-3 text-xs font-semibold text-slate-200" aria-label="Resumen de misiones">Disponibles ({missions.length - completed.length}) · Completadas ({completed.length})</p>

      <div className="mt-3">
        <ChapterCarousel items={chapterList} value={chapter.chapter} doneBy={doneIn} unit="misiones" onChange={(id) => { setChapterId(id); setKind("all"); setRewardType("all"); }} />
        <div role="progressbar" aria-label={`Misiones del capítulo ${chapter.chapter}`} aria-valuemin={0} aria-valuemax={inChapter.length} aria-valuenow={doneIn(chapter)} className="h-1 overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-sky-400" style={{ width: `${(doneIn(chapter) / inChapter.length) * 100}%` }} /></div>
        <p className="mt-2 text-xs text-slate-300">Capítulo {chapter.chapter}: <span className="text-amber-200">{chapter.name}</span> · {ready} por reclamar · {active} en curso</p>
      </div>

      <div className="mt-3 space-y-2">
        <div role="group" aria-label="Filtrar por tipo de misión" className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">Tipo</span>
          <Pill on={kind === "all"} label="Todas" count={inChapter.filter(byReward).length} onClick={() => setKind("all")} />
          {kindsHere.map((k) => <Pill key={k} on={kind === k} label={missionKindLabel[k]} count={inChapter.filter((m) => missionKind(m) === k && byReward(m)).length} onClick={() => setKind(kind === k ? "all" : k)} />)}
        </div>
        <div role="group" aria-label="Filtrar por recompensa" className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">Premio</span>
          <Pill on={rewardType === "all"} label="Todos" count={inChapter.filter(byKind).length} onClick={() => setRewardType("all")} />
          {rewardsHere.map((k) => <Pill key={k} on={rewardType === k} label={rewardKindLabel[k]} count={inChapter.filter((m) => rewardKinds(m).includes(k) && byKind(m)).length} onClick={() => setRewardType(rewardType === k ? "all" : k)} />)}
        </div>
      </div>

      {visible.length === 0 && <p className="mt-3 rounded-md border border-dashed border-slate-700 px-3 py-4 text-center text-xs text-slate-300">Ninguna misión de este capítulo cumple los filtros.</p>}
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
