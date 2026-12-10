import { activeSynergies } from "../../arena/synergy";
import { MAX_ACTIVE_SKILLS, MAX_PASSIVE_SKILLS } from "../../utils/combatEngine";
import { skillsById } from "../../data/skills";
import { rankLabel } from "../../data/skillRanks";
import { usePlayerStore } from "../../store/usePlayerStore";

// Resumen compacto de lo equipado: 4 activas (con orden de teclas), pasivas, espíritu y sinergias.
export function SkillLoadoutPanel() {
  const player = usePlayerStore((state) => state.player);
  const setActive = usePlayerStore((state) => state.setActiveSkillLoadout);
  const setPassive = usePlayerStore((state) => state.setPassiveSkillLoadout);
  const setSpirit = usePlayerStore((state) => state.setSpiritSkillLoadout);
  const reset = usePlayerStore((state) => state.resetSkillLoadout);
  const passives = player.passiveSkillLoadoutIds;
  const spiritId = player.spiritSkillLoadoutId;
  const nameOf = (id: string) => rankLabel(skillsById[id]?.name ?? id, player.skillRanks[id] ?? 0);

  const moveActive = (from: number, to: number) => {
    const next = [...player.activeSkillLoadoutIds];
    [next[from], next[to]] = [next[to], next[from]];
    setActive(next);
  };

  const synergies = activeSynergies([...player.activeSkillLoadoutIds, ...passives, ...(spiritId ? [spiritId] : [])]);
  const chip = "flex items-center justify-between gap-2 rounded-lg border border-violet-300/30 bg-slate-950/60 px-2 py-1.5 text-xs";
  return (
    <section aria-label="Equipadas en combate" className="rounded-xl border border-violet-400/20 bg-violet-400/5 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-violet-100">Equipadas en combate</h3>
        <button type="button" onClick={reset} className="rounded-lg border border-violet-300/50 px-3 py-1.5 text-xs font-semibold text-violet-100 hover:border-violet-200">Restaurar recomendado</button>
      </div>

      <p className="mt-2 text-xs text-slate-400">Activas <b className="text-slate-200">{player.activeSkillLoadoutIds.length}/{MAX_ACTIVE_SKILLS}</b> (teclas 1-4)</p>
      <ol aria-label="Barra de combate" className="mt-1 grid gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((slot) => {
          const id = player.activeSkillLoadoutIds[slot];
          const name = id ? (skillsById[id]?.name ?? id) : null;
          const filled = player.activeSkillLoadoutIds.length;
          return (
            <li key={slot} className="rounded-lg border border-violet-300/30 bg-slate-950/60 p-2 text-sm">
              <span className="mr-2 rounded bg-violet-300 px-1.5 text-xs font-bold text-slate-950">{slot + 1}</span>
              <span className={name ? "font-semibold text-white" : "text-slate-400"}>{name ?? "Vacío"}</span>
              {name && (
                <span className="mt-1 flex gap-1">
                  {slot > 0 && <button type="button" onClick={() => moveActive(slot, slot - 1)} aria-label={`Mover ${name} a la tecla ${slot}`} className="rounded bg-slate-700 px-2 text-xs hover:bg-slate-600">◀</button>}
                  {slot < filled - 1 && <button type="button" onClick={() => moveActive(slot, slot + 1)} aria-label={`Mover ${name} a la tecla ${slot + 2}`} className="rounded bg-slate-700 px-2 text-xs hover:bg-slate-600">▶</button>}
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div>
          <p className="text-xs text-slate-400">Pasivas <b className="text-slate-200">{passives.length}/{MAX_PASSIVE_SKILLS}</b></p>
          <ul aria-label="Pasivas equipadas" className="mt-1 space-y-1">
            {passives.length === 0 && <li className="text-xs text-slate-400">Ninguna equipada</li>}
            {passives.map((id) => <li key={id} className={chip}><span className="text-white">{nameOf(id)}</span>
              <button type="button" aria-label={`Quitar ${skillsById[id]?.name ?? id}`} onClick={() => setPassive(passives.filter((other) => other !== id))} className="rounded bg-slate-700 px-1.5 hover:bg-slate-600">×</button></li>)}
          </ul>
        </div>
        <div>
          <p className="text-xs text-slate-400">Espíritu <b className="text-slate-200">{spiritId ? "1/1" : "0/1"}</b></p>
          <ul aria-label="Espíritu equipado" className="mt-1 space-y-1">
            {!spiritId && <li className="text-xs text-slate-400">Ninguno equipado</li>}
            {spiritId && <li className={chip}><span className="text-white">{nameOf(spiritId)}</span>
              <button type="button" aria-label={`Quitar ${skillsById[spiritId]?.name ?? spiritId}`} onClick={() => setSpirit(null)} className="rounded bg-slate-700 px-1.5 hover:bg-slate-600">×</button></li>}
          </ul>
        </div>
      </div>

      <div aria-label="Sinergias" className="mt-3 rounded-lg bg-slate-950/60 p-2 text-sm">
        <p className="font-semibold text-amber-200">Sinergias activas ({synergies.length})</p>
        {synergies.length === 0
          ? <p className="mt-1 text-xs text-slate-400">Equipa habilidades que combinen (p. ej. Rayo Negro + Reaper) o que compartan afinidad para ganar bonos.</p>
          : <ul className="mt-1 space-y-1 text-xs text-slate-200">{synergies.map((synergy) => <li key={synergy.id}><span className="font-semibold text-white">{synergy.name}:</span> {synergy.description}</li>)}</ul>}
      </div>
    </section>
  );
}
