import { useState } from "react";
import { skillsById } from "../../data/skills";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { SkillActionType, SkillCategory, SkillDefinition } from "../../types/game";
import { categoryLabels, SkillCard, SkillDetail } from "./SkillCard";

export { categoryLabels };
const emptyText: Record<SkillActionType, string> = {
  active: "Todavía no tienes habilidades activas.",
  passive: "Todavía no tienes habilidades pasivas.",
  spirit: "Todavía no tienes habilidades de espíritu.",
};
const titles: Record<SkillActionType, string> = { active: "Habilidades activas", passive: "Habilidades pasivas", spirit: "Habilidades de espíritu" };

// Habilidades poseídas de un tipo: rejilla de tarjetas con buscador, filtro por categoría y detalle desplegable.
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

  if (all.length === 0) return <p className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">{emptyText[kind]} Consíguelas en combate o desde «Aprendiendo».</p>;
  return (
    <section aria-label={titles[kind]}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto font-semibold text-violet-100">{titles[kind]} <span className="text-xs font-normal text-slate-300">({shown.length}/{all.length})</span></h3>
        <input type="search" aria-label="Buscar habilidad" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar habilidad" className="min-w-0 flex-1 sm:max-w-xs" />
        {categories.length > 1 && (
          <select aria-label="Categoría" value={category} onChange={(event) => setCategory(event.target.value as SkillCategory | "all")}>
            <option value="all">Todas las categorías</option>
            {categories.map((value) => <option key={value} value={value}>{categoryLabels[value]}</option>)}
          </select>
        )}
      </div>
      {shown.length === 0 && <p className="mt-3 rounded-xl border border-dashed border-slate-700 p-4 text-sm text-slate-400">Ninguna habilidad coincide con el filtro.</p>}
      <ul className="mt-3 grid gap-3 md:grid-cols-2 lg:max-h-[38rem] lg:overflow-y-auto lg:pr-1">
        {shown.map((skill) => {
          const isSelected = equipped.has(skill.id);
          const rank = player.skillRanks[skill.id] ?? 0;
          const expanded = open.includes(skill.id);
          return <SkillCard key={skill.id} skill={skill} rank={rank} selected={isSelected}
            actions={<button type="button" aria-pressed={isSelected} aria-label={`${isSelected ? "Quitar" : "Equipar"} ${skill.name}`} onClick={() => toggle(skill)} className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${isSelected ? "bg-violet-300 text-slate-950" : "border border-violet-300/60 text-violet-100 hover:bg-violet-300/10"}`}>{isSelected ? "Equipado" : "Equipar"}</button>}>
            <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? open.filter((id) => id !== skill.id) : [...open, skill.id])} className="mt-1 text-[11px] text-sky-300 hover:underline">{expanded ? "Ocultar detalle" : "Ver detalle"}</button>
            {expanded && <SkillDetail skill={skill} rank={rank} player={player} />}
          </SkillCard>;
        })}
      </ul>
    </section>
  );
}
