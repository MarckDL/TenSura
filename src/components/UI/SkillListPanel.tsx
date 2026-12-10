import { useState } from "react";
import { combatSummary } from "../../data/skillHelp";
import { rankLabel } from "../../data/skillRanks";
import { skillsById } from "../../data/skills";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { SkillActionType, SkillCategory, SkillDefinition } from "../../types/game";
import { formatDecimal } from "../../utils/decimal";

export const categoryLabels: Record<SkillCategory, string> = { intrinsic: "Intrínseca", support: "Apoyo", unique: "Única", ultimate: "Definitiva" };
const emptyText: Record<SkillActionType, string> = {
  active: "Todavía no tienes habilidades activas.",
  passive: "Todavía no tienes habilidades pasivas.",
  spirit: "Todavía no tienes habilidades de espíritu.",
};

// Lista de habilidades poseídas de un tipo, con buscador, filtro por categoría y detalle desplegable.
export function SkillListPanel({ kind }: { kind: SkillActionType }) {
  const player = usePlayerStore((state) => state.player);
  const setActive = usePlayerStore((state) => state.setActiveSkillLoadout);
  const setPassive = usePlayerStore((state) => state.setPassiveSkillLoadout);
  const setSpirit = usePlayerStore((state) => state.setSpiritSkillLoadout);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SkillCategory | "all">("all");
  const [open, setOpen] = useState<string[]>([]);

  const equipped = new Set([...player.activeSkillLoadoutIds, ...player.passiveSkillLoadoutIds, ...(player.spiritSkillLoadoutId ? [player.spiritSkillLoadoutId] : [])]);
  const all = [...new Set([...player.skillIds, ...player.intrinsicSkillIds])].map((id) => skillsById[id]).filter((skill): skill is SkillDefinition => Boolean(skill) && skill.actionType === kind);
  const text = query.trim().toLowerCase();
  const shown = all.filter((skill) => (category === "all" || skill.category === category) && (!text || skill.name.toLowerCase().includes(text) || skill.id.includes(text)));
  const categories = [...new Set(all.map((skill) => skill.category))];

  const toggle = (skill: SkillDefinition) => {
    if (kind === "active") setActive(player.activeSkillLoadoutIds.includes(skill.id) ? player.activeSkillLoadoutIds.filter((id) => id !== skill.id) : [...player.activeSkillLoadoutIds, skill.id]);
    else if (kind === "passive") setPassive(player.passiveSkillLoadoutIds.includes(skill.id) ? player.passiveSkillLoadoutIds.filter((id) => id !== skill.id) : [...player.passiveSkillLoadoutIds, skill.id]);
    else setSpirit(player.spiritSkillLoadoutId === skill.id ? null : skill.id);
  };

  if (all.length === 0) return <p className="rounded-lg border border-dashed border-slate-700 p-4 text-sm text-slate-400">{emptyText[kind]} Consíguelas en combate o desde «Aprendiendo».</p>;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <input type="search" aria-label="Buscar habilidad" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar habilidad" className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300" />
        {categories.length > 1 && (
          <select aria-label="Categoría" value={category} onChange={(event) => setCategory(event.target.value as SkillCategory | "all")} className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-white">
            <option value="all">Todas las categorías</option>
            {categories.map((value) => <option key={value} value={value}>{categoryLabels[value]}</option>)}
          </select>
        )}
        <span className="text-xs text-slate-400">{shown.length}/{all.length}</span>
      </div>
      {shown.length === 0 && <p className="mt-3 text-sm text-slate-400">Ninguna habilidad coincide con el filtro.</p>}
      <ul className="mt-3 grid gap-2 md:grid-cols-2">
        {shown.map((skill) => {
          const isSelected = equipped.has(skill.id);
          const rank = player.skillRanks[skill.id] ?? 0;
          const expanded = open.includes(skill.id);
          return <li key={skill.id} className={`rounded-lg border p-2.5 ${isSelected ? "border-violet-300/60 bg-violet-300/10" : "border-slate-800 bg-slate-950/50"}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-white">{rankLabel(skill.name, rank)}</p>
                <p className="text-[11px] text-violet-200">{categoryLabels[skill.category]} · MP {formatDecimal(skill.mpCost)} · CD {skill.cooldownTurns}</p>
              </div>
              <button type="button" aria-pressed={isSelected} aria-label={`${isSelected ? "Quitar" : "Equipar"} ${skill.name}`} onClick={() => toggle(skill)} className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${isSelected ? "bg-violet-300 text-slate-950" : "border border-violet-300/50 text-violet-100 hover:bg-violet-300/10"}`}>
                {isSelected ? "Equipado" : "Equipar"}
              </button>
            </div>
            <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? open.filter((id) => id !== skill.id) : [...open, skill.id])} className="mt-1 text-[11px] text-sky-300 hover:underline">{expanded ? "Ocultar detalle" : "Ver detalle"}</button>
            {expanded && <div className="mt-1 space-y-1">
              <p className="text-xs text-slate-300">{skill.description}</p>
              <p className="text-xs text-emerald-200">En combate: {combatSummary(skill, rank)}</p>
            </div>}
          </li>;
        })}
      </ul>
    </div>
  );
}
