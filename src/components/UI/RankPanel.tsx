import type { CSSProperties } from "react";
import { toActorStats } from "../../arena/sim";
import { combatSummary, damageComparison } from "../../data/skillHelp";
import { clampRank, MAX_RANK, rankCost, RANK_NAMES } from "../../data/skillRanks";
import { skillsById } from "../../data/skills";
import { stageSource } from "../../utils/skillEvolutionStatus";
import { stages } from "../../data/stages";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { costStatus } from "../../utils/costStatus";
import { kindTheme, SkillBadge, skillKind } from "../icons/SkillIcons";
import { categoryAccent } from "./SkillCard";
import "./skills.css";
import { MaterialTip } from "./MaterialTip";

const Req = ({ ok, children, material }: { ok: boolean; children: string; material?: string }) => {
  const body = <><span aria-hidden="true">{ok ? "✓" : "✗"} </span><span className="sr-only">{ok ? "Cumple: " : "Falta: "}</span>{children}</>;
  const className = `rounded-full border px-2 py-0.5 ${ok ? "border-emerald-400/40 text-emerald-300" : "border-rose-400/40 text-rose-300"}`;
  return material ? <MaterialTip as="li" name={material} className={className}>{body}</MaterialTip> : <li className={className}>{body}</li>;
};

// Rangos de habilidad: barra de 4 pasos, comparación Ahora/Después, requisitos y botón Mejorar.
export function RankPanel() {
  const player = usePlayerStore((state) => state.player);
  const rankUp = usePlayerStore((state) => state.rankUpSkill);
  const cleared = useGameStore((state) => state.clearedStageIds);
  const owned = [...new Set([...player.skillIds, ...player.intrinsicSkillIds])].map((id) => skillsById[id]).filter(Boolean);
  const stats = toActorStats(player.stats);

  return <section className="sk-panel p-4">
    <h3 className="font-semibold text-amber-100">Rangos de habilidad <span className="text-xs font-normal text-slate-300">({owned.length})</span></h3>
    <p className="mt-1 text-xs text-slate-300">Base → Avanzada → Superior → Trascendida. Compara «Ahora» y «Después».</p>
    <details className="mt-1 text-xs text-slate-300"><summary className="cursor-pointer text-sky-300">Reglas de rango</summary><p className="mt-1">Cada rango: activas ×2 de poder por rango (y el poder escala con tu fuerza o magia), +25 % de área, -12 % de recarga y +20 % de MP; exige nivel 5, 15 y 25; pasivas y mejoras +30 % de su efecto; buffs e invocaciones duran +20 %. Trascendida: cada mecánica gana su extra (más proyectiles, saltos, perforación, drenaje, pulsos más rápidos) y los golpes aturden un instante; los ataques simples añaden un eco con el 50 % del poder. Sentidos, Depredador, utilidades y Superviviente mejoran con cifras propias (alcance del análisis, curación y copia al devorar, regeneración…): compara «Ahora» y «Después». El rango Definitiva exige haber derrotado al Orc Lord; las habilidades definitivas piden además jefes y materiales de capítulos posteriores en cada rango.</p></details>
    {owned.length === 0 && <p className="mt-3 rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">Aún no tienes habilidades que mejorar.</p>}
    <ul className="mt-3 grid gap-3 md:grid-cols-2 lg:max-h-[40rem] lg:overflow-y-auto lg:pr-1">
      {owned.map((skill) => {
        const rank = clampRank(player.skillRanks[skill.id]);
        const maxed = rank >= MAX_RANK;
        const cost = maxed ? null : rankCost(skill, rank + 1);
        const status = cost ? costStatus(cost, player) : null;
        const locked = cost?.requiresStageId ? !cleared.includes(cost.requiresStageId) : false;
        const levelOk = cost ? player.level >= cost.requiresLevel : true;
        const kind = skillKind(skill);
        return <li key={skill.id} className="sk-card p-3" data-tier={maxed ? "ultimate" : undefined} style={{ "--sk": kindTheme[kind].to, "--cat": categoryAccent[skill.category] } as CSSProperties}>
          <div className="flex items-center gap-3">
            <SkillBadge kind={kind} size={44} />
            <div className="min-w-0 flex-1"><p className="font-semibold leading-snug text-white">{skill.name} · {RANK_NAMES[rank]}</p>
              <ol aria-label={`Rango de ${skill.name}: ${RANK_NAMES[rank]}`} className="mt-1 grid grid-cols-4 gap-1">
                {RANK_NAMES.map((name, step) => <li key={name} className="text-center"><span className={`block h-1.5 rounded-full ${step <= rank ? "bg-gradient-to-r from-amber-400 to-amber-200" : "bg-slate-700"}`} /><span className={`text-[10px] ${step === rank ? "font-bold text-amber-200" : "text-slate-400"}`}>{name}</span></li>)}
              </ol></div>
          </div>
          {damageComparison(skill, rank, stats) && <p className="mt-2 text-xs font-semibold text-amber-200">{damageComparison(skill, rank, stats)}</p>}
          <p className="mt-2 text-xs text-slate-300">Ahora: {combatSummary(skill, rank, stats)}</p>
          {!maxed && <p className="text-xs text-emerald-200">Después: {combatSummary(skill, rank + 1, stats)}</p>}
          {status && cost && <ul aria-label="Requisitos" className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
            {status.lines.map((line) => <Req key={line.label} ok={line.ok} material={line.material}>{`${line.label} ${line.have}/${line.need}`}</Req>)}
            <Req ok={levelOk}>{`Nivel ${player.level}/${cost.requiresLevel}`}</Req>
            {cost.requiresStageId && <Req ok={!locked}>{`Derrotar: ${stages.find((stage) => stage.id === cost.requiresStageId)?.name ?? cost.requiresStageId}`}</Req>}
          </ul>}
          {cost?.requiresStageId && <p className="mt-1 text-[11px] text-amber-200">Se consigue tras: {stageSource([cost.requiresStageId])}</p>}
          <button type="button" disabled={maxed || locked || !status?.affordable || !levelOk} onClick={() => rankUp(skill.id)} className="mt-2 rounded-lg bg-amber-300 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-40">{maxed ? "Trascendida" : "Mejorar"}</button>
        </li>;
      })}
    </ul>
  </section>;
}
