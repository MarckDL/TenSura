import { combatSummary } from "../../data/skillHelp";
import { FusionPanel } from "./FusionPanel";
import { skillFusionRecipes, skillEvolutionDefinitions } from "../../data/skillProgression";
import { skillsById } from "../../data/skills";
import { usePlayerStore } from "../../store/usePlayerStore";
import { useGameStore } from "../../store/useGameStore";
import { formatDecimal } from "../../utils/decimal";

export function SkillLabPanel() {
  const player = usePlayerStore((state) => state.player);
  const fuseSkill = usePlayerStore((state) => state.fuseSkill);
  const decomposeSkill = usePlayerStore((state) => state.decomposeSkill);
  const evolveSkill = usePlayerStore((state) => state.evolveSkill);
  const unlocked = useGameStore((state) => state.evolutionUnlockIds.includes("base-evolution-route"));
  const owns = (id: string) => player.skillIds.includes(id) || player.intrinsicSkillIds.includes(id);

  return <div className="space-y-3"><FusionPanel /><section className="rounded-xl border border-fuchsia-400/20 bg-fuchsia-400/5 p-4">
    <h3 className="font-semibold text-fuchsia-100">Laboratorio de habilidades</h3>
    <p className="mt-1 text-xs text-slate-400">Recetas especiales con resultado fijo, evoluciones y descomposición de híbridas. Las habilidades originales se conservan.</p>
    <div className="mt-4 grid gap-3 md:grid-cols-2">
      {skillFusionRecipes.map((recipe) => {
        const available = (owns(recipe.requiredLabSkillId) || owns("degenerate")) && recipe.requiredSkillIds.every(owns) && Object.entries(recipe.requiredFragments).every(([id, amount]) => (player.skillFragments[id] ?? 0) >= amount) && player.souls.gte(recipe.soulCost);
        return <div key={recipe.id} className="rounded-lg bg-slate-950/60 p-3"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-white">{recipe.name}</p><p className="mt-1 text-xs text-slate-400">{recipe.requiredSkillIds.map((id) => skillsById[id]?.name ?? id).join(" + ")} → {skillsById[recipe.outputSkillId]?.name}</p></div><button type="button" disabled={!available} onClick={() => fuseSkill(recipe.id)} className="rounded bg-fuchsia-300 px-3 py-1 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-30">Fusionar</button></div><p className="mt-2 text-xs text-slate-300">Fragmentos: {Object.entries(recipe.requiredFragments).map(([id, amount]) => `${skillsById[id]?.name ?? id} ${player.skillFragments[id] ?? 0}/${amount}`).join(" · ")} · Coste {formatDecimal(recipe.soulCost)} Almas</p></div>;
      })}
    </div>
    <div className="mt-4 rounded-lg border border-violet-400/20 bg-violet-400/5 p-3"><p className="text-sm font-semibold text-violet-200">Evoluciones lineales</p><div className="mt-2 space-y-2">{skillEvolutionDefinitions.map((evolution) => { const available = unlocked && owns(evolution.fromSkillId) && player.level >= evolution.requiredLevel && player.souls.gte(evolution.soulCost) && !player.skillEvolutionHistory.includes(evolution.id) && Object.entries(evolution.materialCosts).every(([id, amount]) => player.materials[id]?.gte(amount)); return <div key={evolution.id} className="flex flex-col gap-2 rounded bg-slate-950/60 p-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold text-white">{skillsById[evolution.fromSkillId]?.name} → {skillsById[evolution.toSkillId]?.name}</p><p className="text-xs text-slate-300">Antes: {combatSummary(skillsById[evolution.fromSkillId])}</p><p className="text-xs text-emerald-200">Después: {combatSummary(skillsById[evolution.toSkillId])}</p><p className="text-xs text-slate-400">Nivel {evolution.requiredLevel} · {formatDecimal(evolution.soulCost)} Almas · {Object.entries(evolution.materialCosts).map(([id, amount]) => `${id} ${player.materials[id]?.toFixed(0) ?? "0"}/${amount}`).join(" · ")}</p></div><button type="button" disabled={!available} onClick={() => evolveSkill(evolution.id)} className="rounded bg-violet-300 px-3 py-1 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-30">Evolucionar</button></div>; })}</div></div>
    <div className="mt-3 flex flex-wrap gap-2">{player.skillIds.filter((id) => skillFusionRecipes.some((recipe) => recipe.outputSkillId === id) || player.fusedSkills.some((record) => record.id === id)).map((id) => <button key={id} type="button" disabled={!owns("degenerate") && !owns("fusionist")} onClick={() => decomposeSkill(id)} className="rounded border border-fuchsia-300/50 px-3 py-1 text-xs text-fuchsia-100 disabled:opacity-30">Descomponer {skillsById[id]?.name}</button>)}</div>
  </section></div>;
}
