import { activeSynergies } from "../../arena/synergy";
import { MAX_ACTIVE_SKILLS, MAX_PASSIVE_SKILLS } from "../../utils/combatEngine";
import { combatSummary } from "../../data/skillHelp";
import { rankLabel } from "../../data/skillRanks";
import { skillsById } from "../../data/skills";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { SkillDefinition } from "../../types/game";
import { formatDecimal } from "../../utils/decimal";

const actionLabels = { active: "Activa", passive: "Pasiva", spirit: "Espíritu" } as const;

const ownedSkills = (ids: string[]) => ids.map((id) => skillsById[id]).filter((skill): skill is SkillDefinition => Boolean(skill));

export function SkillLoadoutPanel() {
  const player = usePlayerStore((state) => state.player);
  const setActive = usePlayerStore((state) => state.setActiveSkillLoadout);
  const setPassive = usePlayerStore((state) => state.setPassiveSkillLoadout);
  const setSpirit = usePlayerStore((state) => state.setSpiritSkillLoadout);
  const reset = usePlayerStore((state) => state.resetSkillLoadout);
  const allOwned = ownedSkills([...player.skillIds, ...player.intrinsicSkillIds]);
  const selected = new Set([...player.activeSkillLoadoutIds, ...player.passiveSkillLoadoutIds, ...(player.spiritSkillLoadoutId ? [player.spiritSkillLoadoutId] : [])]);

  const moveActive = (from: number, to: number) => {
    const next = [...player.activeSkillLoadoutIds];
    [next[from], next[to]] = [next[to], next[from]];
    setActive(next);
  };

  const toggle = (skill: SkillDefinition) => {
    if (skill.actionType === "active") {
      const next = player.activeSkillLoadoutIds.includes(skill.id)
        ? player.activeSkillLoadoutIds.filter((id) => id !== skill.id)
        : [...player.activeSkillLoadoutIds, skill.id];
      setActive(next);
    } else if (skill.actionType === "passive") {
      const next = player.passiveSkillLoadoutIds.includes(skill.id)
        ? player.passiveSkillLoadoutIds.filter((id) => id !== skill.id)
        : [...player.passiveSkillLoadoutIds, skill.id];
      setPassive(next);
    } else {
      setSpirit(player.spiritSkillLoadoutId === skill.id ? null : skill.id);
    }
  };

  const synergies = activeSynergies([...player.activeSkillLoadoutIds, ...player.passiveSkillLoadoutIds, ...(player.spiritSkillLoadoutId ? [player.spiritSkillLoadoutId] : [])]);
  return (
    <section className="rounded-xl border border-violet-400/20 bg-violet-400/5 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="font-semibold text-violet-100">Equipadas en combate</h3>
          <p className="mt-1 text-xs text-slate-400">Elige hasta 4 activas, 2 pasivas y 1 espíritu. El ataque básico siempre está disponible.</p>
        </div>
        <button type="button" onClick={reset} className="rounded-lg border border-violet-300/50 px-3 py-2 text-xs font-semibold text-violet-100 hover:border-violet-200">Restaurar recomendado</button>
      </div>

      <ol aria-label="Barra de combate" className="mt-4 grid gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((slot) => {
          const id = player.activeSkillLoadoutIds[slot];
          const name = id ? (skillsById[id]?.name ?? id) : null;
          const filled = player.activeSkillLoadoutIds.length;
          return (
            <li key={slot} className="rounded-lg border border-violet-300/30 bg-slate-950/60 p-2 text-sm">
              <span className="mr-2 rounded bg-violet-300 px-1.5 text-xs font-bold text-slate-950">{slot + 1}</span>
              <span className={name ? "font-semibold text-white" : "text-slate-500"}>{name ?? "Vacío"}</span>
              {name && (
                <span className="mt-1 flex gap-1">
                  {slot > 0 && <button type="button" onClick={() => moveActive(slot, slot - 1)} aria-label={`Mover ${name} a la tecla ${slot}`} className="rounded bg-slate-700 px-2 text-xs">◀</button>}
                  {slot < filled - 1 && <button type="button" onClick={() => moveActive(slot, slot + 1)} aria-label={`Mover ${name} a la tecla ${slot + 2}`} className="rounded bg-slate-700 px-2 text-xs">▶</button>}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-slate-950/60 p-3 text-sm text-slate-200">Activas: <strong>{player.activeSkillLoadoutIds.length}/{MAX_ACTIVE_SKILLS}</strong></div>
        <div className="rounded-lg bg-slate-950/60 p-3 text-sm text-slate-200">Pasivas: <strong>{player.passiveSkillLoadoutIds.length}/{MAX_PASSIVE_SKILLS}</strong></div>
        <div className="rounded-lg bg-slate-950/60 p-3 text-sm text-slate-200">Espíritu: <strong>{player.spiritSkillLoadoutId ? "1/1" : "0/1"}</strong></div>
      </div>

      <div aria-label="Sinergias" className="mt-4 rounded-lg bg-slate-950/60 p-3 text-sm">
        <p className="font-semibold text-amber-200">Sinergias activas ({synergies.length})</p>
        {synergies.length === 0
          ? <p className="mt-1 text-xs text-slate-400">Equipa habilidades que combinen (p. ej. Rayo Negro + Reaper) o que compartan afinidad para ganar bonos.</p>
          : <ul className="mt-1 space-y-1 text-xs text-slate-200">{synergies.map((synergy) => <li key={synergy.id}><span className="font-semibold text-white">{synergy.name}:</span> {synergy.description}</li>)}</ul>}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {allOwned.length > 0 ? allOwned.map((skill) => {
          const isSelected = selected.has(skill.id);
          return <div key={skill.id} className={`rounded-lg border p-3 ${isSelected ? "border-violet-300/60 bg-violet-300/10" : "border-slate-800 bg-slate-950/50"}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-white">{rankLabel(skill.name, player.skillRanks[skill.id] ?? 0)}</p>
                <p className="mt-1 text-xs text-violet-200">{actionLabels[skill.actionType]} · {skill.origin} · MP {formatDecimal(skill.mpCost)} · CD {skill.cooldownTurns}</p>
              </div>
              <button type="button" onClick={() => toggle(skill)} className={`rounded-lg px-3 py-1 text-xs font-bold ${isSelected ? "bg-violet-300 text-slate-950" : "border border-violet-300/50 text-violet-100"}`}>
                {isSelected ? "Equipado" : "Equipar"}
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-300">{skill.description}</p>
            <p className="mt-1 text-xs text-emerald-200">En combate: {combatSummary(skill, player.skillRanks[skill.id] ?? 0)}</p>
          </div>;
        }) : <p className="text-sm text-slate-400">Todavía no tienes habilidades seleccionables.</p>}
      </div>
    </section>
  );
}
