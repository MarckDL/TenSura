import { useState } from "react";
import { allRacesById } from "../../data/allRaces";
import { evolutions } from "../../data/evolutions";
import { skillsById } from "../../data/skills";
import { stages } from "../../data/stages";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import type { EvolutionDefinition, StatKey } from "../../types/game";
import { evolutionPowerGainPercent } from "../../utils/evolutionPower";
import { costStatus } from "../../utils/costStatus";
import { formatDecimal } from "../../utils/decimal";
import { MaterialTip } from "./MaterialTip";

const statKeys: StatKey[] = ["hp", "mp", "str", "mag", "def", "spd"];
const skillName = (id: string) => skillsById[id]?.name ?? id;
const Mark = ({ ok, children, material }: { ok: boolean; children: string; material?: string }) => material
  ? <MaterialTip as="li" name={material} className={`block ${ok ? "text-emerald-300" : "text-rose-300"}`}>{ok ? "✓" : "✗"} {children}</MaterialTip>
  : <li className={ok ? "text-emerald-300" : "text-rose-300"}>{ok ? "✓" : "✗"} {children}</li>;

function EvolutionOption({ evolution }: { evolution: EvolutionDefinition }) {
  const player = usePlayerStore((state) => state.player);
  const evolve = usePlayerStore((state) => state.evolve);
  const { evolutionUnlockIds, clearedStageIds } = useGameStore();
  const [confirming, setConfirming] = useState(false);
  const from = allRacesById[evolution.fromRaceId];
  const to = allRacesById[evolution.toRaceId];
  const cost = costStatus({ souls: evolution.soulCost.toNumber(), materials: evolution.materialCosts }, player);
  const routeOk = evolutionUnlockIds.includes("base-evolution-route");
  const stageLines = (evolution.requiredStageIds ?? []).map((id) => ({ id, name: stages.find((stage) => stage.id === id)?.name ?? id, ok: clearedStageIds.includes(id) }));
  const levelOk = player.level >= evolution.requiredLevel;
  const ready = routeOk && levelOk && cost.affordable && stageLines.every((line) => line.ok);
  const gained = to.intrinsicSkillIds.filter((id) => !from.intrinsicSkillIds.includes(id));
  const lost = from.intrinsicSkillIds.filter((id) => !to.intrinsicSkillIds.includes(id));

  return (
    <article className="rounded-xl border border-violet-400/20 bg-violet-400/5 p-4">
      <h4 className="font-semibold text-white">{evolution.name}: {from.name} → {to.name}</h4>
      <p className="text-sm text-slate-300">{evolution.description}</p>
      <div className="mt-2 grid grid-cols-3 gap-1 text-xs tabular-nums text-slate-200 sm:grid-cols-6">
        {statKeys.map((key) => <span key={key}>{key.toUpperCase()} {formatDecimal(from.baseStats[key])} → <b className="text-violet-200">{formatDecimal(to.baseStats[key])}</b></span>)}
      </div>
      <p className="mt-1 text-sm font-semibold text-amber-200">Poder total +{evolutionPowerGainPercent(evolution.fromRaceId, evolution.toRaceId)} %</p>
      <p className="mt-2 text-xs text-slate-300">
        Habilidades intrínsecas nuevas: <b>{gained.length ? gained.map(skillName).join(", ") : "ninguna"}</b>.
        {lost.length > 0 && <> Se pierden: <b>{lost.map(skillName).join(", ")}</b>.</>} Tus habilidades aprendidas y tu equipo se conservan.
      </p>
      <ul className="mt-2 space-y-0.5 text-sm">
        <Mark ok={routeOk}>{routeOk ? "Ruta de evolución desbloqueada" : "Ruta de evolución bloqueada: derrota a Geld, el Orc Lord"}</Mark>
        <Mark ok={levelOk}>{`Nivel ${player.level} / ${evolution.requiredLevel}`}</Mark>
        {stageLines.map((line) => <Mark key={line.id} ok={line.ok}>{line.ok ? `Has superado ${line.name}` : `Supera la etapa «${line.name}»`}</Mark>)}
        {cost.lines.map((line) => <Mark key={line.label} ok={line.ok} material={line.material}>{`${line.label}: ${line.have} / ${line.need}`}</Mark>)}
      </ul>
      {!confirming ? (
        <button type="button" disabled={!ready} onClick={() => setConfirming(true)} className="mt-3 rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">Evolucionar</button>
      ) : (
        <div role="alertdialog" className="mt-3 rounded-lg border border-rose-400/40 bg-rose-400/10 p-3 text-sm text-rose-100">
          <p>Vas a evolucionar a <b>{to.name}</b>. Es <b>irreversible</b>: no podrás volver a {from.name} y se gastarán las almas y materiales indicados.</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => { evolve(evolution.id); setConfirming(false); }} className="rounded-lg bg-rose-500 px-3 py-1.5 font-semibold text-white">Confirmar evolución</button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-slate-500 px-3 py-1.5 text-slate-200">Cancelar</button>
          </div>
        </div>
      )}
    </article>
  );
}

// Camino completo hasta la(s) forma(s) final(es); marca las ramas cuando hay mas de una opcion.
const pathFrom = (id: string): string => {
  const next = allRacesById[id].evolutionIds;
  if (next.length === 0) return allRacesById[id].name;
  const tails = next.map(pathFrom);
  return `${allRacesById[id].name} → ${tails.length > 1 ? `(${tails.join(" | ")})` : tails[0]}`;
};

export function EvolutionPanel() {
  const raceId = usePlayerStore((state) => state.player.raceId);
  const race = allRacesById[raceId];
  const options = evolutions.filter((evolution) => evolution.fromRaceId === raceId);

  return (
    <section>
      <h3 className="font-semibold text-white">Evolución</h3>
      <p className="mt-1 text-sm text-slate-300">Raza actual: <b className="text-white">{race?.name ?? raceId}</b>. La evolución es permanente.</p>
      {race && <p data-testid="evolution-path" className="mt-1 text-xs text-slate-400">Linaje: {pathFrom(race.id)}</p>}
      {options.length === 0 ? (
        <p className="mt-3 rounded-xl border border-slate-600/40 p-3 text-sm text-slate-300">Has alcanzado la forma final de tu linaje: no hay más evoluciones disponibles.</p>
      ) : (
        <div className="mt-3 grid gap-3 lg:grid-cols-2">{options.map((evolution) => <EvolutionOption key={evolution.id} evolution={evolution} />)}</div>
      )}
    </section>
  );
}
