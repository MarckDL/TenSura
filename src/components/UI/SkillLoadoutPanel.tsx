import type { CSSProperties } from "react";
import { activeSynergies } from "../../arena/synergy";
import { MAX_ACTIVE_SKILLS, MAX_PASSIVE_SKILLS } from "../../utils/combatEngine";
import { skillsById } from "../../data/skills";
import { namedSynergies } from "../../data/synergies";
import { clampRank, RANK_NAMES, rankPowerMult } from "../../data/skillRanks";
import { usePlayerStore } from "../../store/usePlayerStore";
import { kindTheme, SkillBadge, skillKind } from "../icons/SkillIcons";
import { categoryAccent } from "./SkillCard";
import "./skills.css";

const small = "rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-100 hover:bg-slate-700";

// Resumen de lo equipado: 4 activas (con orden de teclas), pasivas, espíritu y sinergias.
export function SkillLoadoutPanel() {
  const player = usePlayerStore((state) => state.player);
  const setActive = usePlayerStore((state) => state.setActiveSkillLoadout);
  const setPassive = usePlayerStore((state) => state.setPassiveSkillLoadout);
  const setSpirit = usePlayerStore((state) => state.setSpiritSkillLoadout);
  const reset = usePlayerStore((state) => state.resetSkillLoadout);
  const actives = player.activeSkillLoadoutIds;
  const passives = player.passiveSkillLoadoutIds;
  const spiritId = player.spiritSkillLoadoutId;
  const rankName = (id: string) => RANK_NAMES[clampRank(player.skillRanks[id])];
  const styleOf = (id: string) => { const skill = skillsById[id]; return { "--sk": kindTheme[skillKind(skill)].to, "--cat": categoryAccent[skill?.category ?? "unique"] } as CSSProperties; };

  const moveActive = (from: number, to: number) => {
    const next = [...actives];
    [next[from], next[to]] = [next[to], next[from]];
    setActive(next);
  };

  const equippedIds = [...actives, ...passives, ...(spiritId ? [spiritId] : [])];
  const synergies = activeSynergies(equippedIds);
  const smallRow = "sk-card flex items-center gap-2 px-2 py-1.5 text-xs";
  const passiveRow = (id: string, remove: () => void) => {
    const skill = skillsById[id];
    return <li key={id} className={smallRow} style={styleOf(id)} title={skill?.description}>
      <SkillBadge kind={skillKind(skill)} size={28} />
      <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-white">{skill?.name ?? id}</span><span className="text-[10px] text-slate-300">{rankName(id)}</span></span>
      <button type="button" aria-label={`Quitar ${skill?.name ?? id}`} onClick={remove} className={small}>✕</button>
    </li>;
  };
  return (
    <section aria-label="Equipadas en combate" className="sk-panel p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-violet-100">Equipadas en combate</h3>
        <button type="button" onClick={reset} className="rounded-lg border border-violet-300/60 px-3 py-1.5 text-xs font-semibold text-violet-100 hover:bg-violet-300/10">Restaurar recomendado</button>
      </div>

      <p className="mt-3 text-xs text-slate-300">Activas <b className="text-white">{actives.length}/{MAX_ACTIVE_SKILLS}</b> (teclas 1-4)</p>
      <ol aria-label="Barra de combate" className="mt-1.5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((slot) => {
          const id = actives[slot];
          const skill = id ? skillsById[id] : undefined;
          const name = skill ? skill.name : null;
          return (
            <li key={slot} className={`${name ? "sk-card" : "sk-card sk-slot-empty"} p-2.5 text-sm`} style={id ? styleOf(id) : undefined} title={skill?.description}>
              <div className="flex items-center gap-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-violet-300 text-xs font-bold text-slate-950" aria-hidden="true">{slot + 1}</span>
                {skill ? <SkillBadge kind={skillKind(skill)} size={40} /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-dashed border-slate-600 text-slate-500" aria-hidden="true">+</span>}
                <span className="min-w-0 flex-1">
                  <span className={`block truncate ${name ? "font-semibold text-white" : "text-slate-400"}`}>{name ?? "Vacío"}</span>
                  {id && <span className="text-[11px] text-slate-300">{rankName(id)} <span className="rounded-full bg-amber-300/15 px-1.5 font-semibold text-amber-200" title="Multiplicador de poder por rango">×{rankPowerMult(player.skillRanks[id])}</span></span>}
                </span>
              </div>
              {name && (
                <span className="mt-2 flex items-center gap-1">
                  {slot > 0 && <button type="button" onClick={() => moveActive(slot, slot - 1)} aria-label={`Mover ${name} a la tecla ${slot}`} className={small}>◀</button>}
                  {slot < actives.length - 1 && <button type="button" onClick={() => moveActive(slot, slot + 1)} aria-label={`Mover ${name} a la tecla ${slot + 2}`} className={small}>▶</button>}
                  <button type="button" onClick={() => setActive(actives.filter((other) => other !== id))} aria-label={`Desequipar ${name}`} className={`${small} ml-auto`}>✕</button>
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div>
          <p className="text-xs text-slate-300">Pasivas <b className="text-white">{passives.length}/{MAX_PASSIVE_SKILLS}</b></p>
          <ul aria-label="Pasivas equipadas" className="mt-1.5 space-y-1.5">
            {passives.length === 0 && <li className="text-xs text-slate-400">Ninguna equipada</li>}
            {passives.map((id) => passiveRow(id, () => setPassive(passives.filter((other) => other !== id))))}
          </ul>
        </div>
        <div>
          <p className="text-xs text-slate-300">Espíritu <b className="text-white">{spiritId ? "1/1" : "0/1"}</b></p>
          <ul aria-label="Espíritu equipado" className="mt-1.5 space-y-1.5">
            {!spiritId && <li className="text-xs text-slate-400">Ninguno equipado</li>}
            {spiritId && passiveRow(spiritId, () => setSpirit(null))}
          </ul>
        </div>
      </div>

      <div aria-label="Sinergias" className="mt-4 rounded-xl border border-amber-300/20 bg-slate-950/50 p-3">
        <p className="font-semibold text-amber-200">Sinergias activas ({synergies.length})</p>
        {synergies.length === 0
          ? <p className="mt-1 text-xs text-slate-400">Equipa habilidades que combinen (p. ej. Rayo Negro + Reaper) o que compartan afinidad para ganar bonos.</p>
          : <ul className="mt-2 grid gap-2 sm:grid-cols-2">{synergies.map((synergy) => {
            const parts = namedSynergies.find((named) => named.id === synergy.id)?.skillIds.filter((id) => equippedIds.includes(id)) ?? [];
            return <li key={synergy.id} className="rounded-lg border border-amber-300/20 bg-amber-300/5 p-2 text-xs text-slate-200">
              <span className="font-semibold text-white">{synergy.name}:</span> {synergy.description}
              {parts.length > 0 && <span className="mt-1 flex flex-wrap gap-1">{parts.map((id) => <span key={id} className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-amber-100">{skillsById[id]?.name ?? id}</span>)}</span>}
            </li>;
          })}</ul>}
      </div>
    </section>
  );
}
