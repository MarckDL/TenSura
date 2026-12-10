import { toActorStats } from "../../arena/sim";
import { combatSummary } from "../../data/skillHelp";
import { rankLabel } from "../../data/skillRanks";
import { skillEvolutionRequirements } from "../../utils/skillEvolutionStatus";
import { FusionPanel } from "./FusionPanel";
import { skillFusionRecipes, skillEvolutionDefinitions, evolutionRoutes } from "../../data/skillProgression";
import { skillsById } from "../../data/skills";
import { usePlayerStore } from "../../store/usePlayerStore";
import { useGameStore } from "../../store/useGameStore";
import { formatDecimal } from "../../utils/decimal";

export function SkillLabPanel() {
  const player = usePlayerStore((state) => state.player);
  const fuseSkill = usePlayerStore((state) => state.fuseSkill);
  const decomposeSkill = usePlayerStore((state) => state.decomposeSkill);
  const evolveSkill = usePlayerStore((state) => state.evolveSkill);
  const evolutionUnlockIds = useGameStore((state) => state.evolutionUnlockIds);
  const cleared = useGameStore((state) => state.clearedStageIds);
  const owns = (id: string) => player.skillIds.includes(id) || player.intrinsicSkillIds.includes(id);

  const routes = [...new Set([...player.skillIds, ...player.intrinsicSkillIds])].flatMap((id) => evolutionRoutes(id).map((route) => ({ id, route })));

  return <div className="space-y-3">{(owns("degenerate") || owns("fusionist")) && <FusionPanel />}<section className="rounded-xl border border-fuchsia-400/20 bg-fuchsia-400/5 p-4">
    <h3 className="font-semibold text-fuchsia-100">Laboratorio de habilidades</h3>
    <p className="mt-1 text-xs text-slate-400">Recetas especiales con resultado fijo, evoluciones y descomposición de híbridas. Las habilidades originales se conservan.</p>
    <div className="mt-4 grid gap-3 md:grid-cols-2">
      {skillFusionRecipes.map((recipe) => {
        const available = (owns(recipe.requiredLabSkillId) || owns("degenerate")) && recipe.requiredSkillIds.every(owns) && Object.entries(recipe.requiredFragments).every(([id, amount]) => (player.skillFragments[id] ?? 0) >= amount) && player.souls.gte(recipe.soulCost);
        return <div key={recipe.id} className="rounded-lg bg-slate-950/60 p-3"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-white">{recipe.name}</p><p className="mt-1 text-xs text-slate-400">{recipe.requiredSkillIds.map((id) => skillsById[id]?.name ?? id).join(" + ")} → {skillsById[recipe.outputSkillId]?.name}</p></div><button type="button" disabled={!available} onClick={() => fuseSkill(recipe.id)} className="rounded bg-fuchsia-300 px-3 py-1 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-30">Fusionar</button></div><p className="mt-2 text-xs text-slate-300">Fragmentos: {Object.entries(recipe.requiredFragments).map(([id, amount]) => `${skillsById[id]?.name ?? id} ${player.skillFragments[id] ?? 0}/${amount}`).join(" · ")} · Coste {formatDecimal(recipe.soulCost)} Almas</p><p className="text-xs text-slate-400">Rangos conservados: {recipe.requiredSkillIds.map((id) => rankLabel(skillsById[id]?.name ?? id, player.skillRanks[id] ?? 0)).join(", ")}. La nueva empieza en Base.</p></div>;
      })}
    </div>
    {routes.length > 0 && <div className="mt-4 rounded-lg border border-amber-400/20 bg-amber-400/5 p-3"><p className="text-sm font-semibold text-amber-200">Rutas hacia la definitiva (opcionales)</p><div className="mt-2 space-y-2">{routes.map(({ id, route }) => <div key={`${id}-${route[route.length - 1].id}`} className="rounded bg-slate-950/60 p-3 text-xs"><p className="font-semibold text-white">{[id, ...route.map((step) => step.toSkillId)].map((skillId) => skillsById[skillId]?.name ?? skillId).join(" → ")}</p>{route.map((step) => <p key={step.id} className="mt-1 text-slate-300">{skillsById[step.toSkillId]?.name}: {skillEvolutionRequirements(player, { evolutionUnlockIds, clearedStageIds: cleared }, step).filter((requirement) => requirement.key !== "owns" && requirement.key !== "new").map((requirement) => <span key={requirement.key} className={`mr-2 ${requirement.ok ? "text-emerald-300" : "text-rose-300"}`}>{requirement.ok ? "✓" : "✗"} {requirement.label}</span>)}</p>)}</div>)}</div></div>}
    <div className="mt-4 rounded-lg border border-violet-400/20 bg-violet-400/5 p-3"><p className="text-sm font-semibold text-violet-200">Evoluciones lineales</p><div className="mt-2 space-y-2">{skillEvolutionDefinitions.map((evolution) => {
      const requirements = skillEvolutionRequirements(player, { evolutionUnlockIds, clearedStageIds: cleared }, evolution);
      const from = skillsById[evolution.fromSkillId];
      const rank = player.skillRanks[evolution.fromSkillId] ?? 0;
      const available = requirements.every((requirement) => requirement.ok);
      const tone = (ok: boolean) => ok ? "text-emerald-300" : "text-rose-300";
      return <div key={evolution.id} className="flex flex-col gap-2 rounded bg-slate-950/60 p-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold text-white">{rankLabel(from?.name ?? evolution.fromSkillId, rank)} → {skillsById[evolution.toSkillId]?.name}</p><p className="text-xs text-slate-300">Antes: {combatSummary(from, rank, toActorStats(player.stats))}</p><p className="text-xs text-emerald-200">Después: {combatSummary(skillsById[evolution.toSkillId], 0, toActorStats(player.stats))}</p>{rank > 0 && owns(evolution.fromSkillId) && <p className="text-xs text-amber-200">El rango {rankLabel("", rank).replace(" · ", "")} de {from?.name} se pierde al evolucionar.</p>}<p className="text-xs">{requirements.map((requirement) => <span key={requirement.key} className={`mr-2 ${tone(requirement.ok)}`}>{requirement.ok ? "✓" : "✗"} {requirement.label}</span>)}</p></div><button type="button" disabled={!available} onClick={() => evolveSkill(evolution.id)} className="rounded bg-violet-300 px-3 py-1 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-30">Evolucionar</button></div>;
    })}</div></div>
    <div className="mt-3 flex flex-wrap gap-2">{player.skillIds.filter((id) => skillFusionRecipes.some((recipe) => recipe.outputSkillId === id) || player.fusedSkills.some((record) => record.id === id)).map((id) => <button key={id} type="button" disabled={!owns("degenerate") && !owns("fusionist")} onClick={() => decomposeSkill(id)} className="rounded border border-fuchsia-300/50 px-3 py-1 text-xs text-fuchsia-100 disabled:opacity-30">Descomponer {skillsById[id]?.name}</button>)}</div>
  </section></div>;
}
