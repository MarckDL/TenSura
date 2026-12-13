import { useState } from "react";
import { practiceRequiredProgress } from "../../data/skillProgression";
import { rankLabel } from "../../data/skillRanks";
import { skills, skillsById } from "../../data/skills";
import { sourceText } from "../../data/skillSources";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { PlayerState, SkillCategory } from "../../types/game";
import { formatDecimal } from "../../utils/decimal";
import { SkillBadge, skillKind } from "../icons/SkillIcons";
import { actionLabels, categoryLabels, ownsSkill as owns, SkillCard } from "./SkillCard";

// Habilidades con práctica o fragmentos parciales que aún no se poseen (o con fragmentos para fusionar).
export const learningSkillIds = (player: PlayerState): string[] => Object.keys(skillsById).filter((id) =>
  (!owns(player, id) && (player.skillPractice[id] ?? 0) > 0) || (player.skillFragments[id] ?? 0) > 0);

function LearningCard({ id }: { id: string }) {
  const player = usePlayerStore((state) => state.player);
  const claim = usePlayerStore((state) => state.claimPracticeSkill);
  const skill = skillsById[id];
  const isOwned = owns(player, id);
  const progress = player.skillPractice[id] ?? 0;
  const required = practiceRequiredProgress[id] ?? 0;
  const fragments = player.skillFragments[id] ?? 0;
  const claimable = required > 0 && progress >= required && !isOwned;
  const percent = required > 0 ? Math.min(100, (progress / required) * 100) : 0;
  return <SkillCard skill={skill} rank={player.skillRanks[id] ?? 0} owned={isOwned} selected={claimable}
    actions={claimable ? <button type="button" onClick={() => claim(id)} className="sk-claim shrink-0 rounded-lg bg-amber-300 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-amber-200">Reclamar</button> : undefined}>
    {required > 0 && !isOwned && <>
      <div role="progressbar" aria-label={`Práctica de ${skill.name}`} aria-valuemin={0} aria-valuemax={required} aria-valuenow={Math.min(progress, required)} className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-200" style={{ width: `${percent}%` }} /></div>
      <p className="mt-1 text-xs text-amber-200">Práctica {progress}/{required}</p>
      {claimable && <p className="text-xs font-semibold text-amber-100">Listo para reclamar la habilidad</p>}
    </>}
    {fragments > 0 && <p className="mt-1 text-xs text-fuchsia-200">Fragmentos ×{fragments} (para fusión)</p>}
    <p className="mt-1 text-xs text-slate-300">{sourceText(id) ?? skill.acquisitionDescription}</p>
  </SkillCard>;
}

const ratio = (player: PlayerState, id: string) => (player.skillPractice[id] ?? 0) / (practiceRequiredProgress[id] || Infinity);

// Pestaña «Aprendiendo»: lo que estás practicando primero y, plegado, el códice completo.
export function SkillLearningPanel() {
  const player = usePlayerStore((state) => state.player);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "ready" | "progress">("all");
  const ids = learningSkillIds(player).sort((a, b) => ratio(player, b) - ratio(player, a));
  const text = query.trim().toLowerCase();
  const isReady = (id: string) => ratio(player, id) >= 1 && !owns(player, id);
  const shown = ids.filter((id) => (!text || skillsById[id].name.toLowerCase().includes(text)) && (filter === "all" || (filter === "ready") === isReady(id)));
  return <div className="space-y-4">
    <section aria-label="En práctica">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto font-semibold text-amber-100">En práctica <span className="text-xs font-normal text-slate-300">({ids.length})</span></h3>
        {ids.length > 0 && <>
          <input type="search" aria-label="Buscar en práctica" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar" className="min-w-0 flex-1 sm:max-w-xs" />
          <select aria-label="Filtrar prácticas" value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}>
            <option value="all">Todas</option><option value="ready">Listas para reclamar</option><option value="progress">En curso</option>
          </select>
        </>}
      </div>
      <p className="mt-1 text-xs text-slate-300">Devora enemigos (toda raza puede; Depredador cura más y roba habilidades) para sumar práctica y fragmentos. Al completar la barra puedes reclamar la habilidad.</p>
      {ids.length === 0
        ? <p className="mt-3 rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">Aún no practicas nada. Devora enemigos en combate para empezar.</p>
        : shown.length === 0
          ? <p className="mt-3 rounded-xl border border-dashed border-slate-700 p-4 text-sm text-slate-400">Ninguna práctica coincide con el filtro.</p>
          : <ul className="mt-3 grid gap-3 md:grid-cols-2 lg:max-h-[34rem] lg:overflow-y-auto lg:pr-1">{shown.map((id) => <LearningCard key={id} id={id} />)}</ul>}
    </section>
    <CodexSection />
  </div>;
}

function CodexSection() {
  const player = usePlayerStore((state) => state.player);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SkillCategory | "all">("all");
  const [status, setStatus] = useState<"all" | "owned" | "locked">("all");
  const text = query.trim().toLowerCase();
  const filtered = skills.filter((skill) => (category === "all" || skill.category === category) && (status === "all" || (status === "owned") === owns(player, skill.id)) && (!text || skill.name.toLowerCase().includes(text) || skill.id.includes(text)));
  return <section aria-label="Códice de habilidades" className="sk-panel p-3">
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between text-left font-semibold text-sky-100">
      <span>{open ? "▾" : "▸"} Códice de habilidades</span><span className="text-xs font-normal text-slate-300">{skills.length} registradas</span>
    </button>
    {open && <>
      <div className="mt-3 flex flex-wrap gap-2">
        <input type="search" aria-label="Buscar en el códice" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar habilidad" className="min-w-0 flex-1" />
        <select aria-label="Categoría del códice" value={category} onChange={(event) => setCategory(event.target.value as SkillCategory | "all")}>
          <option value="all">Todas las categorías</option>
          {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select aria-label="Estado del códice" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
          <option value="all">Todas</option><option value="owned">Poseídas</option><option value="locked">Bloqueadas</option>
        </select>
      </div>
      {filtered.length === 0 && <p className="mt-3 text-sm text-slate-400">Ninguna habilidad coincide.</p>}
      <ul className="mt-3 grid gap-2 md:grid-cols-2 lg:max-h-[28rem] lg:overflow-auto lg:pr-1">
        {filtered.map((skill) => {
          const isOwned = owns(player, skill.id);
          return <li key={skill.id} className={`flex gap-2 rounded-lg border p-2.5 ${isOwned ? "border-emerald-400/30 bg-emerald-400/5" : "border-slate-800 bg-slate-950/50 opacity-90"}`}>
            <SkillBadge kind={skillKind(skill)} size={36} />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2"><div><p className="font-semibold text-white">{isOwned ? rankLabel(skill.name, player.skillRanks[skill.id] ?? 0) : skill.name}</p>
                <p className="text-[11px] text-sky-200">{categoryLabels[skill.category]} · {actionLabels[skill.actionType]} · MP {formatDecimal(skill.mpCost)} · CD {skill.cooldownTurns}</p></div>
                <span className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold ${isOwned ? "bg-emerald-300 text-slate-950" : "border border-slate-600 text-slate-300"}`}>{isOwned ? "Poseída" : "Bloqueada"}</span></div>
              <p className="mt-1 text-xs text-slate-300">{skill.effectDescription}</p>
              <p className="mt-1 text-xs text-slate-400">Adquisición: {sourceText(skill.id) ?? skill.acquisitionDescription}</p>
            </div>
          </li>;
        })}
      </ul>
    </>}
  </section>;
}
