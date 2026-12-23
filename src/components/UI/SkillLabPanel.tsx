import { useState } from "react";
import { toActorStats } from "../../arena/sim";
import { combatSummary } from "../../data/skillHelp";
import { rankLabel } from "../../data/skillRanks";
import { evolutionRevealed, skillEvolutionRequirements, stageSource } from "../../utils/skillEvolutionStatus";
import { FusionPanel } from "./FusionPanel";
import { skillFusionRecipes, skillEvolutionDefinitions, evolutionRoutes } from "../../data/skillProgression";
import { skillsById } from "../../data/skills";
import { chainBaseSkillIds, hiddenRouteHint } from "../../data/skillSources";
import { usePlayerStore } from "../../store/usePlayerStore";
import { useGameStore } from "../../store/useGameStore";
import { useMissionStore } from "../../store/useMissionStore";
import { ORIGIN_MANAS_ID, originManasRequirements, originManasRevealed } from "../../data/originManas";
import { CrownIcon, FlaskFuseIcon, UpArrowIcon } from "../icons/NavIcons";
import { SkillIcon } from "../icons/SkillIcons";
import { Banner, Chip, ChipList, Empty, fmt } from "./PanelParts";
import { Tabs } from "./Tabs";

type Tab = "fusion" | "routes" | "evolutions";
const cardBase = "flex flex-col rounded-lg border p-3";
const actionButton = "mt-auto w-full rounded-md px-3 py-2 text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-not-allowed";

// Manas del Origen: línea secreta universal. «???» hasta tener una definitiva Trascendida; después muestra la prueba y los requisitos.
function OriginManasCard() {
  const player = usePlayerStore((state) => state.player);
  const awaken = usePlayerStore((state) => state.awakenOriginManas);
  const cleared = useGameStore((state) => state.clearedStageIds);
  const runs = useMissionStore((state) => state.runs);
  if (player.skillIds.includes(ORIGIN_MANAS_ID)) return null;
  if (!originManasRevealed(player)) return <div className={`${cardBase} border-dashed border-fuchsia-400/50 bg-slate-950/60`}><p className="font-semibold text-fuchsia-100">??? · Línea secreta</p><p className="mt-1 text-xs text-slate-300">Solo quien domine por completo una habilidad definitiva podrá oír su llamada.</p></div>;
  const requirements = originManasRequirements(player, cleared, runs);
  const ready = requirements.every((requirement) => requirement.ok);
  const seed = skillsById[ORIGIN_MANAS_ID];
  return <div className={`${cardBase} border-amber-300 bg-slate-950/60`}>
    <div className="flex items-start gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-amber-300/60 bg-slate-900 text-amber-200"><SkillIcon skill={seed} size={30} /></span>
      <div className="min-w-0"><p className="font-semibold text-white">{seed.name}</p><p className="text-xs font-semibold text-amber-200">Línea secreta universal · Manas</p></div>
    </div>
    <p className="mt-2 text-xs text-slate-200">{seed.description} No consume tus definitivas. La Semilla de Voluntad la sueltan Veldora (cap. 13) y Leon (cap. 14) con poca probabilidad: tras 15 derrotas seguidas sin ella cae segura.</p>
    <div className="mb-3 mt-2"><ChipList label={`Requisitos de ${seed.name}`}>{requirements.map((requirement) => <Chip key={requirement.key} ok={requirement.ok} material={requirement.material}>{requirement.label}</Chip>)}</ChipList></div>
    <button type="button" disabled={!ready} aria-label={`Despertar ${seed.name}`} onClick={() => awaken()} className={`${actionButton} ${ready ? "bg-amber-300 text-slate-950 hover:bg-amber-200" : "bg-slate-800 text-slate-300"}`}>Despertar</button>
  </div>;
}

export function SkillLabPanel() {
  const [tab, setTab] = useState<Tab>("fusion");
  const player = usePlayerStore((state) => state.player);
  const fuseSkill = usePlayerStore((state) => state.fuseSkill);
  const decomposeSkill = usePlayerStore((state) => state.decomposeSkill);
  const evolveSkill = usePlayerStore((state) => state.evolveSkill);
  const evolutionUnlockIds = useGameStore((state) => state.evolutionUnlockIds);
  const cleared = useGameStore((state) => state.clearedStageIds);
  const owns = (id: string) => player.skillIds.includes(id) || player.intrinsicSkillIds.includes(id);
  const game = { evolutionUnlockIds, clearedStageIds: cleared };

  const allRoutes = [...new Set([...player.skillIds, ...player.intrinsicSkillIds])].flatMap((id) => evolutionRoutes(id).map((route) => ({ id, route }))).filter(({ route }) => route.every((step) => evolutionRevealed(step, cleared)));
  // Una ruta que es el tramo final de otra (mismo destino) se descarta: se muestra solo la más larga.
  const routes = allRoutes.filter((entry) => !allRoutes.some((other) => other !== entry && other.route.length > entry.route.length && other.route[other.route.length - 1].id === entry.route[entry.route.length - 1].id));
  // Solo se muestran rutas cuya habilidad de partida posees; el resto se resume en un contador.
  const hiddenRoutes = new Set(skillEvolutionDefinitions.filter((evolution) => skillsById[evolution.toSkillId]?.category === "ultimate" && !evolution.secret).map((evolution) => evolution.id)).size - new Set(routes.map((entry) => entry.route[entry.route.length - 1].id)).size;
  const fusionStatus = (recipe: (typeof skillFusionRecipes)[number]) => {
    const lab = owns(recipe.requiredLabSkillId) || owns("degenerate");
    const skills = recipe.requiredSkillIds.map((id) => ({ id, ok: owns(id) }));
    const fragments = Object.entries(recipe.requiredFragments).map(([id, need]) => ({ id, need, have: player.skillFragments[id] ?? 0 }));
    const souls = player.souls.gte(recipe.soulCost);
    return { lab, skills, fragments, souls, available: lab && skills.every((entry) => entry.ok) && fragments.every((entry) => entry.have >= entry.need) && souls };
  };
  const statuses = skillFusionRecipes.map((recipe) => ({ recipe, status: fusionStatus(recipe) }));
  const availableCount = statuses.filter((entry) => entry.status.available).length;
  const stats = toActorStats(player.stats);
  // Primero las que puedes evolver ya, luego las de habilidades que posees y al final el resto.
  const secretTeasers = skillEvolutionDefinitions.filter((evolution) => !evolutionRevealed(evolution, cleared) && owns(evolution.fromSkillId));
  const sortedEvolutions = skillEvolutionDefinitions.filter((evolution) => evolutionRevealed(evolution, cleared)).map((evolution) => {
    const requirements = skillEvolutionRequirements(player, game, evolution);
    return { evolution, requirements, available: requirements.every((requirement) => requirement.ok), owned: owns(evolution.fromSkillId) };
  }).sort((a, b) => Number(b.available) - Number(a.available) || Number(b.owned) - Number(a.owned));

  return (
    <Tabs label="Taller de habilidades" value={tab} onChange={setTab} tone="bg-fuchsia-300 text-slate-950" tabs={[
      { id: "fusion", label: "Fusión de habilidades", icon: <FlaskFuseIcon size={18} /> },
      { id: "routes", label: "Rutas definitivas", icon: <CrownIcon size={18} /> },
      { id: "evolutions", label: "Evoluciones lineales", icon: <UpArrowIcon size={18} /> },
    ]}>
      {tab === "fusion" && <div className="space-y-3">
        <Banner icon={<FlaskFuseIcon size={18} />} tone="border-fuchsia-400/30 bg-fuchsia-400/5 text-slate-200">Recetas especiales con resultado fijo. Las habilidades originales se conservan; la nueva empieza en Base.</Banner>
        {(owns("degenerate") || owns("fusionist")) && <FusionPanel />}
        <h4 className="flex items-baseline justify-between gap-2 text-xs font-bold uppercase tracking-wider text-cyan-100"><span>Habilidades híbridas (Fusión)</span><span className="font-normal normal-case tracking-normal text-slate-300">Disponibles: {availableCount} / {skillFusionRecipes.length}</span></h4>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {statuses.map(({ recipe, status }) => (
            <div key={recipe.id} className={`${cardBase} ${status.available ? "border-fuchsia-300/60 bg-fuchsia-950/30" : "border-slate-700 bg-slate-950/60"}`}>
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-fuchsia-400/40 bg-slate-900 text-fuchsia-200"><SkillIcon skill={skillsById[recipe.outputSkillId]} size={30} /></span>
                <div className="min-w-0"><p className="font-semibold text-white">{recipe.name}</p><p className="text-xs text-slate-300">{recipe.requiredSkillIds.map((id) => skillsById[id]?.name ?? id).join(" + ")} → {skillsById[recipe.outputSkillId]?.name}</p></div>
              </div>
              <div className="mb-3 mt-2">
                <ChipList label={`Requisitos de ${recipe.name}`}>
                  {status.fragments.map((entry) => <Chip key={entry.id} ok={entry.have >= entry.need}>{`${skillsById[entry.id]?.name ?? entry.id} ${fmt(entry.have)}/${fmt(entry.need)}`}</Chip>)}
                  <Chip ok={status.souls}>{`Almas ${fmt(player.souls)}/${fmt(recipe.soulCost)}`}</Chip>
                  {status.skills.filter((entry) => !entry.ok).map((entry) => <Chip key={entry.id} ok={false}>{`Posees ${skillsById[entry.id]?.name ?? entry.id}`}</Chip>)}
                  {!status.lab && <Chip ok={false}>{`Requiere ${skillsById[recipe.requiredLabSkillId]?.name ?? recipe.requiredLabSkillId}`}</Chip>}
                </ChipList>
              </div>
              <button type="button" disabled={!status.available} aria-label={`Fusionar ${recipe.name}`} onClick={() => fuseSkill(recipe.id)} className={`${actionButton} bg-fuchsia-300 text-slate-950 hover:bg-fuchsia-200 disabled:bg-slate-800 disabled:text-slate-300`}>{status.available ? "Fusionar" : "Faltan requisitos"}</button>
              <p className="mt-2 text-xs text-slate-300">Rangos conservados: {recipe.requiredSkillIds.map((id) => rankLabel(skillsById[id]?.name ?? id, player.skillRanks[id] ?? 0)).join(", ")}.</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">{player.skillIds.filter((id) => skillFusionRecipes.some((recipe) => recipe.outputSkillId === id) || player.fusedSkills.some((record) => record.id === id)).map((id) => <button key={id} type="button" disabled={!owns("degenerate") && !owns("fusionist")} onClick={() => decomposeSkill(id)} className="rounded-md border border-fuchsia-300/60 px-3 py-2 text-xs text-fuchsia-100 hover:bg-fuchsia-300/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-not-allowed disabled:border-slate-700 disabled:text-slate-400">Descomponer {skillsById[id]?.name}</button>)}</div>
      </div>}

      {tab === "routes" && <div className="space-y-3">
        <Banner icon={<CrownIcon size={18} />} tone="border-amber-400/30 bg-amber-400/5 text-slate-200">Rutas hacia la habilidad definitiva (opcionales): cada paso pide sus propios requisitos.</Banner>
        {routes.length === 0 && <Empty>Aún no tienes habilidades con ruta definitiva: consigue la habilidad base de una cadena para ver su ruta.</Empty>}
        <div className="grid gap-3 md:grid-cols-2">
          {routes.map(({ id, route }) => {
            const last = route[route.length - 1];
            const steps = route.map((step) => ({ step, requirements: skillEvolutionRequirements(player, game, step).filter((requirement) => requirement.key !== "new") }));
            const ready = steps.every((entry) => entry.requirements.every((requirement) => requirement.ok));
            return <div key={`${id}-${last.id}`} className={`${cardBase} border-amber-300/60 bg-slate-950/60`}>
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-amber-300/50 bg-slate-900 text-amber-200"><SkillIcon skill={skillsById[last.toSkillId]} size={30} /></span>
                <div className="min-w-0"><p className="font-semibold text-white">{[id, ...route.map((step) => step.toSkillId)].map((skillId) => skillsById[skillId]?.name ?? skillId).join(" → ")}</p><p className="text-xs font-semibold text-amber-200">Ruta definitiva · {ready ? "Lista para avanzar" : `${steps.filter((entry) => entry.requirements.every((requirement) => requirement.ok)).length}/${steps.length} pasos listos`}</p></div>
              </div>
              {steps.map(({ step, requirements }) => <div key={step.id} className="mt-3"><p className="mb-1 text-xs font-semibold text-slate-100">{skillsById[step.toSkillId]?.name}</p><ChipList label={`Requisitos de ${skillsById[step.toSkillId]?.name}`}>{requirements.map((requirement) => <Chip key={requirement.key} ok={requirement.ok} material={requirement.material}>{requirement.label}</Chip>)}</ChipList>{stageSource(step.requiredStageIds) && <p className="mt-1 text-[11px] text-amber-200">Se consigue tras: {stageSource(step.requiredStageIds)}</p>}</div>)}
            </div>;
          })}
        </div>
        {hiddenRoutes > 0 && <p className="text-xs text-slate-300">{hiddenRoutes} rutas ocultas hasta que obtengas su habilidad base.</p>}
        <ul aria-label="Cómo conseguir las habilidades base" className="space-y-1 text-xs text-slate-300">{chainBaseSkillIds.filter((id) => !owns(id) && hiddenRouteHint(id)).map((id) => <li key={id}>{hiddenRouteHint(id)}</li>)}</ul>
      </div>}

      {tab === "evolutions" && <div className="space-y-3">
        <Banner icon={<UpArrowIcon size={18} />} tone="border-violet-400/30 bg-violet-400/5 text-slate-200">La habilidad cambia de forma y pierde su rango actual; la nueva empieza en Base.</Banner>
        <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-100">Evoluciones lineales <span className="font-normal normal-case tracking-normal text-slate-300">({skillEvolutionDefinitions.length} caminos)</span></h4>
        {(() => {
          const card = ({ evolution, requirements, available }: (typeof sortedEvolutions)[number]) => {
            const from = skillsById[evolution.fromSkillId];
            const to = skillsById[evolution.toSkillId];
            const rank = player.skillRanks[evolution.fromSkillId] ?? 0;
            const ultimate = to?.category === "ultimate";
            const tone = ultimate ? "border-amber-300 bg-slate-950/60" : available ? "border-violet-300/70 bg-violet-950/30" : "border-rose-500/40 bg-rose-950/20";
            return <div key={evolution.id} className={`${cardBase} ${tone}`}>
              <div className="flex items-start gap-3">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-md border bg-slate-900 ${ultimate ? "border-amber-300/60 text-amber-200" : "border-violet-400/40 text-violet-200"}`}><SkillIcon skill={to} size={30} /></span>
                <div className="min-w-0"><p className="font-semibold text-white">{rankLabel(from?.name ?? evolution.fromSkillId, rank)} → {to?.name}</p>{ultimate && <p className="text-xs font-semibold text-amber-200">{evolution.secret ? "Línea secreta · Manas" : "Definitiva"}</p>}{!owns(evolution.fromSkillId) && <p className="text-xs text-slate-300">Aún no posees {from?.name}</p>}</div>
              </div>
              <div className="mt-2 space-y-1 text-xs">
                <p className="line-clamp-4 text-slate-200" title={combatSummary(from, rank, stats)}><span className="font-bold text-sky-300">Antes:</span> {combatSummary(from, rank, stats)}</p>
                <p className="line-clamp-4 text-slate-200" title={combatSummary(to, 0, stats)}><span className="font-bold text-emerald-300">Después:</span> {combatSummary(to, 0, stats)}</p>
                {rank > 0 && owns(evolution.fromSkillId) && <p className="text-amber-200">El rango {rankLabel("", rank).replace(" · ", "")} de {from?.name} se pierde al evolucionar.</p>}
              </div>
              <div className="mb-3 mt-2"><ChipList label={`Requisitos de ${to?.name}`}>{requirements.map((requirement) => <Chip key={requirement.key} ok={requirement.ok} material={requirement.material}>{requirement.label}</Chip>)}</ChipList>{stageSource(evolution.requiredStageIds) && <p className="mt-1 text-[11px] text-amber-200">Se consigue tras: {stageSource(evolution.requiredStageIds)}</p>}</div>
              <button type="button" disabled={!available} aria-label={`Evolucionar ${to?.name}`} onClick={() => evolveSkill(evolution.id)} className={`${actionButton} ${available ? "bg-violet-300 text-slate-950 hover:bg-violet-200" : "bg-slate-800 text-slate-300 ring-1 ring-inset ring-slate-600"}`}>{available ? "Evolucionar" : "Faltan requisitos"}</button>
            </div>;
          };
          const mine = sortedEvolutions.filter((entry) => entry.available || entry.owned);
          const others = sortedEvolutions.filter((entry) => !(entry.available || entry.owned));
          return <>
            <OriginManasCard />
            {secretTeasers.map((evolution) => <div key={evolution.id} className={`${cardBase} border-dashed border-fuchsia-400/50 bg-slate-950/60`}><p className="font-semibold text-fuchsia-100">??? · Línea secreta</p><p className="mt-1 text-xs text-slate-300">Algo despierta en lo más profundo de tu sabiduría. Avanza en la historia para descubrirlo.</p></div>)}
            {mine.length === 0 && secretTeasers.length === 0 && <Empty>Aún no posees habilidades que puedan evolucionar.</Empty>}
            <div className="grid gap-3 md:grid-cols-2">{mine.map(card)}</div>
            {others.length > 0 && <p className="text-xs text-slate-300">{others.length} evoluciones ocultas hasta que obtengas su habilidad de partida.</p>}
          </>;
        })()}
      </div>}
    </Tabs>
  );
}
