import { useState } from "react";
import { allRaces } from "../../data/allRaces";
import { statHelp } from "../../data/statHelp";
import type { StatKey } from "../../types/game";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";
import { experienceToNextLevel, statsForLevel } from "../../utils/progression";
import { EvolutionPanel } from "./EvolutionPanel";
import { EquippedPanel } from "./EquippedPanel";
import { InventoryPanel } from "./InventoryPanel";
import { RaceAvatar } from "./RaceAvatar";
import { StatCard } from "./StatCard";
import { Tabs } from "./Tabs";

const statLabels: Record<StatKey, string> = { hp: "HP", mp: "MP", str: "STR", mag: "MAG", def: "DEF", spd: "SPD" };
const statKeys = Object.keys(statLabels) as StatKey[];

export function CharacterScreen() {
  const player = usePlayerStore((state) => state.player);
  const allocateAttribute = usePlayerStore((state) => state.allocateAttribute);
  const [lastStat, setLastStat] = useState<StatKey | null>(null);
  const [tab, setTab] = useState<"stats" | "evolution" | "gear">("stats");
  const race = allRaces.find((candidate) => candidate.id === player.raceId) ?? allRaces[0];
  const racial = statsForLevel(race.id, player.level);
  const nextXp = experienceToNextLevel(player.level);
  const percent = Math.min(100, player.experience.div(nextXp).mul(100).toNumber());

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex items-start gap-4">
        <RaceAvatar raceId={race.id} />
        <div>
        <h2 className="text-2xl font-bold text-white">{race.name}</h2>
        <p className="text-sm text-sky-300">{race.family} · Nivel {player.level} · EP {formatDecimal(player.ep)}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {race.traits.map((trait) => <span key={trait} className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs text-sky-100">{trait}</span>)}
        </div>
        </div>
      </header>

      <section className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4">
        <div className="flex justify-between gap-4 text-sm">
          <span className="font-semibold text-emerald-100">Experiencia hacia nivel {player.level + 1}</span>
          <span className="tabular-nums text-emerald-200">{formatDecimal(player.experience)} / {formatDecimal(nextXp)}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-950"><div className="h-full bg-emerald-400" style={{ width: `${percent}%` }} /></div>
        <p className="mt-3 text-sm text-slate-300">
          Puntos de atributo: <b className="text-white">{player.attributePoints}</b>. Cada nivel da 2; gástalos con «+» en la estadística que quieras reforzar.
          {lastStat && ` Último punto: ${statLabels[lastStat]}.`}
        </p>
      </section>

      <Tabs label="Secciones del personaje" value={tab} onChange={setTab} tabs={[{ id: "stats", label: "Atributos" }, { id: "evolution", label: "Evolución" }, { id: "gear", label: "Equipo y mochila" }]}>
        {tab === "stats" && (
          <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
            <section>
              <h3 className="font-semibold text-white">Estadísticas</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {statKeys.map((key) => (
                  <StatCard key={key} label={statLabels[key]} value={formatDecimal(player.stats[key])} automaticValue={formatDecimal(racial[key])}
                    allocated={player.attributeBonuses[key]} canAllocate={player.attributePoints > 0} help={statHelp[key]}
                    onAllocate={() => { allocateAttribute(key); setLastStat(key); }} />
                ))}
              </div>
            </section>
            <EquippedPanel compact />
          </div>
        )}
        {tab === "evolution" && <EvolutionPanel />}
        {tab === "gear" && <InventoryPanel />}
      </Tabs>
    </div>
  );
}
