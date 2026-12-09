import { useMemo, useState } from "react";
import { skills, skillsById } from "../../data/skills";
import { rankLabel } from "../../data/skillRanks";
import { practiceRequiredProgress } from "../../data/skillProgression";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";

const labels = { active: "Activa", passive: "Pasiva", spirit: "Espíritu" } as const;

export function SkillCodexPanel() {
  const player = usePlayerStore((state) => state.player);
  const claimPracticeSkill = usePlayerStore((state) => state.claimPracticeSkill);
  const [query, setQuery] = useState("");
  const owned = useMemo(() => new Set([...player.skillIds, ...player.intrinsicSkillIds]), [player.skillIds, player.intrinsicSkillIds]);
  const filtered = skills.filter((skill) => skill.name.toLowerCase().includes(query.toLowerCase()) || skill.id.includes(query.toLowerCase()));

  return <section className="mt-3 rounded-xl border border-sky-400/20 bg-sky-400/5 p-4">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div><h3 className="font-semibold text-sky-100">Codex de habilidades</h3><p className="mt-1 text-xs text-slate-400">Consulta el efecto, cómo se adquiere y el progreso de cada habilidad.</p></div>
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar habilidad" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
    </div>
    <div className="mt-4 grid max-h-[36rem] gap-3 overflow-auto md:grid-cols-2">
      {filtered.map((skill) => {
        const isOwned = owned.has(skill.id);
        const progress = player.skillPractice[skill.id] ?? 0;
        const required = practiceRequiredProgress[skill.id] ?? 0;
        const claimable = required > 0 && progress >= required && !isOwned;
        return <article key={skill.id} className={`rounded-lg border p-3 ${isOwned ? "border-emerald-400/30 bg-emerald-400/5" : "border-slate-800 bg-slate-950/50"}`}>
          <div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-white">{isOwned ? rankLabel(skill.name, player.skillRanks[skill.id] ?? 0) : skill.name}</p><p className="mt-1 text-xs text-sky-200">{skill.category} · {labels[skill.actionType]} · MP {formatDecimal(skill.mpCost)} · CD {skill.cooldownTurns}</p></div><span className={`rounded px-2 py-1 text-[10px] font-bold ${isOwned ? "bg-emerald-300 text-slate-950" : "border border-slate-700 text-slate-400"}`}>{isOwned ? "Poseída" : "Bloqueada"}</span></div>
          <p className="mt-2 text-xs text-slate-300">{skill.effectDescription}</p>
          <p className="mt-1 text-xs text-slate-400">Adquisición: {skill.acquisitionDescription}</p>
          {required > 0 && <div className="mt-2 flex items-center justify-between text-xs text-amber-200"><span>Práctica {progress}/{required}</span>{claimable && <button type="button" onClick={() => claimPracticeSkill(skill.id)} className="rounded bg-amber-300 px-2 py-1 font-bold text-slate-950">Reclamar</button>}</div>}
        </article>;
      })}
    </div>
  </section>;
}
