import { toActorStats } from "../../arena/sim";
import { combatSummary } from "../../data/skillHelp";
import { MAX_RANK, rankCost, rankLabel } from "../../data/skillRanks";
import { skillsById } from "../../data/skills";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { costStatus } from "../../utils/costStatus";

export function RankPanel() {
  const player = usePlayerStore((state) => state.player);
  const rankUp = usePlayerStore((state) => state.rankUpSkill);
  const cleared = useGameStore((state) => state.clearedStageIds);
  const owned = [...new Set([...player.skillIds, ...player.intrinsicSkillIds])].map((id) => skillsById[id]).filter(Boolean);

  return <section className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
    <h3 className="font-semibold text-amber-100">Rangos de habilidad</h3>
    <p className="mt-1 text-xs text-slate-400">Base → Avanzada → Superior → Definitiva. Compara «Ahora» y «Después».</p>
    <details className="mt-1 text-xs text-slate-400"><summary className="cursor-pointer text-sky-300">Reglas de rango</summary><p className="mt-1">Base → Avanzada → Superior → Definitiva. Cada rango: activas ×2 de poder por rango (y el poder escala con tu fuerza o magia), -8 % de recarga y +20 % de MP; exige nivel 5, 15 y 25; pasivas y mejoras +30 % de su efecto; buffs e invocaciones duran +20 %. Definitiva: los ataques añaden un eco con el 50 % del poder. Sentidos, Depredador, utilidades y Superviviente mejoran con cifras propias (alcance del análisis, curación y copia al devorar, regeneración…): compara «Ahora» y «Después». El rango Definitiva exige haber derrotado al Orc Lord.</p></details>
    <div className="mt-3 grid gap-2 md:grid-cols-2">
      {owned.length === 0 && <p className="text-sm text-slate-400">Aún no tienes habilidades que mejorar.</p>}
      {owned.map((skill) => {
        const rank = player.skillRanks[skill.id] ?? 0;
        const maxed = rank >= MAX_RANK;
        const cost = maxed ? null : rankCost(skill, rank + 1);
        const status = cost ? costStatus(cost, player) : null;
        const locked = cost?.requiresStageId ? !cleared.includes(cost.requiresStageId) : false;
        return <article key={skill.id} className="rounded-lg bg-slate-950/60 p-3">
          <p className="font-semibold text-white">{rankLabel(skill.name, rank)}</p>
          <p className="mt-1 text-xs text-slate-300">Ahora: {combatSummary(skill, rank, toActorStats(player.stats))}</p>
          {!maxed && <p className="text-xs text-emerald-200">Después: {combatSummary(skill, rank + 1, toActorStats(player.stats))}</p>}
          {status && <p className="mt-1 text-xs">{status.lines.map((line) => <span key={line.label} className={`mr-2 ${line.ok ? "text-emerald-300" : "text-rose-300"}`}>{line.label} {line.have}/{line.need}</span>)}{cost && <span className={`mr-2 ${player.level >= cost.requiresLevel ? "text-emerald-300" : "text-rose-300"}`}>Nivel {player.level}/{cost.requiresLevel}</span>}{locked && <span className="text-rose-300">Requiere derrotar al Orc Lord</span>}</p>}
          <button type="button" disabled={maxed || locked || !status?.affordable || (cost ? player.level < cost.requiresLevel : false)} onClick={() => rankUp(skill.id)} className="mt-2 rounded bg-amber-300 px-3 py-1 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-30">{maxed ? "Definitiva" : "Mejorar"}</button>
        </article>;
      })}
    </div>
  </section>;
}
