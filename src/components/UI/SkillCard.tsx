import type { CSSProperties, ReactNode } from "react";
import { toActorStats } from "../../arena/sim";
import { combatSummary, damageComparison } from "../../data/skillHelp";
import { namedSynergies } from "../../data/synergies";
import { rankLabel } from "../../data/skillRanks";
import { skillsById } from "../../data/skills";
import type { PlayerState, SkillActionType, SkillCategory, SkillDefinition } from "../../types/game";
import { formatDecimal } from "../../utils/decimal";
import { kindTheme, SkillBadge, skillKind } from "../icons/SkillIcons";
import "./skills.css";

export const categoryLabels: Record<SkillCategory, string> = { intrinsic: "Intrínseca", support: "Apoyo", unique: "Única", ultimate: "Definitiva" };
export const actionLabels: Record<SkillActionType, string> = { active: "Activa", passive: "Pasiva", spirit: "Espíritu" };
// Acento por categoría: borde de la tarjeta y chip (definitiva en dorado).
export const categoryAccent: Record<SkillCategory, string> = { unique: "#a78bfa", intrinsic: "#34d399", support: "#38bdf8", ultimate: "#fbbf24" };
const categoryText: Record<SkillCategory, string> = { unique: "text-violet-200", intrinsic: "text-emerald-200", support: "text-sky-200", ultimate: "text-amber-200" };

export const ownsSkill = (player: PlayerState, id: string) => player.skillIds.includes(id) || player.intrinsicSkillIds.includes(id);

// Tarjeta de habilidad: icono grande por tipo, brillo de su color, borde por categoría.
export function SkillCard({ skill, rank, owned = true, selected = false, actions, children }: { skill: SkillDefinition; rank?: number; owned?: boolean; selected?: boolean; actions?: ReactNode; children?: ReactNode }) {
  const kind = skillKind(skill);
  const style = { "--sk": kindTheme[kind].to, "--cat": categoryAccent[skill.category] } as CSSProperties;
  return (
    <li className="sk-card p-3" style={style} data-selected={selected} data-tier={skill.category === "ultimate" ? "ultimate" : undefined} title={skill.description}>
      <div className="flex items-start gap-3">
        <SkillBadge kind={kind} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-0 font-semibold leading-snug text-white">{owned && rank !== undefined ? rankLabel(skill.name, rank) : skill.name}</p>
            {actions}
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
            <span className={`font-semibold ${categoryText[skill.category]}`}>{categoryLabels[skill.category]} · {actionLabels[skill.actionType]}</span>
            <span className="rounded-full border border-white/15 px-1.5 text-slate-300">{kindTheme[kind].label}</span>
          </p>
          {children}
        </div>
      </div>
    </li>
  );
}

// Detalle desplegable: efecto/daño estimado con tus estadísticas, coste, recarga y sinergias.
export function SkillDetail({ skill, rank, player }: { skill: SkillDefinition; rank: number; player: PlayerState }) {
  const synergies = namedSynergies.filter((synergy) => synergy.skillIds.includes(skill.id));
  return (
    <div className="mt-2 space-y-1.5 rounded-lg bg-slate-950/60 p-2 text-xs">
      <p className="text-slate-300">{skill.description}</p>
      {damageComparison(skill, rank, toActorStats(player.stats)) && <p className="font-semibold text-amber-200">{damageComparison(skill, rank, toActorStats(player.stats))}</p>}
      <p className="text-emerald-200">En combate: {combatSummary(skill, rank, toActorStats(player.stats))}</p>
      <p className="text-slate-300">Coste <b className="text-white">{formatDecimal(skill.mpCost)} MP</b> · Recarga <b className="text-white">{skill.cooldownTurns}</b></p>
      {synergies.length > 0 && (
        <p className="flex flex-wrap items-center gap-1 text-slate-300">Sinergias:
          {synergies.map((synergy) => <span key={synergy.id} title={synergy.description} className="rounded-full bg-amber-300/15 px-2 py-0.5 text-amber-100">{synergy.name} ({synergy.skillIds.filter((id) => id !== skill.id).map((id) => skillsById[id]?.name ?? id).slice(0, 2).join(", ")})</span>)}
        </p>
      )}
    </div>
  );
}
