import { useState } from "react";
import { evolutions } from "../../data/evolutions";
import { allRacesById } from "../../data/allRaces";
import { skillsById } from "../../data/skills";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";
import { summarizeEquipment } from "../../utils/equipment";
import { statsForLevel } from "../../utils/progression";

const tierLabels = {
  common: "Comun",
  uncommon: "Poco comun",
  rare: "Raro",
  exceptional: "Excepcional",
  mythic: "Mitico",
} as const;

const statLabels = {
  hp: "HP",
  mp: "MP",
  str: "STR",
  mag: "MAG",
  def: "DEF",
  spd: "SPD",
} as const;

const previewStats = (stats: ReturnType<typeof statsForLevel>) =>
  (["hp", "mp", "str", "mag", "def", "spd"] as const).map((stat) => `${statLabels[stat]} ${formatDecimal(stats[stat])}`).join(" · ");

export function EvolutionPanel() {
  const player = usePlayerStore((state) => state.player);
  const evolve = usePlayerStore((state) => state.evolve);
  const evolutionUnlockIds = useGameStore((state) => state.evolutionUnlockIds);
  const [message, setMessage] = useState<string | null>(null);
  const currentRace = allRacesById[player.raceId];
  const routeUnlocked = evolutionUnlockIds.includes("base-evolution-route");
  const equipment = summarizeEquipment(player.equippedItemIds);

  return (
    <section className="mt-6 rounded-xl border border-fuchsia-400/20 bg-fuchsia-400/10 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-fuchsia-200">Ruta de evolucion</h3>
          <p className="mt-1 text-sm text-slate-300">Raza actual: <strong className="text-white">{currentRace?.name ?? player.raceId}</strong> · {routeUnlocked ? "Ruta desbloqueada" : "Derrota a Geld para desbloquearla"}</p>
        </div>
        {player.evolutionHistory.length > 0 && <span className="text-xs text-fuchsia-100">Transformaciones: {player.evolutionHistory.length}</span>}
      </div>

      {message && <p className="mt-3 rounded-lg bg-emerald-950/50 px-3 py-2 text-sm font-semibold text-emerald-100">{message}</p>}

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {evolutions.map((evolution) => {
          const sourceRace = allRacesById[evolution.fromRaceId];
          const targetRace = allRacesById[evolution.toRaceId];
          if (!sourceRace || !targetRace) return null;

          const isCurrentRace = player.raceId === evolution.fromRaceId;
          const alreadyUsed = player.evolutionHistory.includes(evolution.id);
          const hasSouls = player.souls.gte(evolution.soulCost);
          const missingMaterials = Object.entries(evolution.materialCosts).filter(([material, required]) => !(player.materials[material]?.gte(required) ?? false));
          const levelReady = player.level >= evolution.requiredLevel;
          const canEvolve = routeUnlocked && isCurrentRace && !alreadyUsed && levelReady && hasSouls && missingMaterials.length === 0;
          const targetStats = statsForLevel(targetRace.id, player.level, player.attributeBonuses, equipment.statBonuses);
          const reason = !routeUnlocked
            ? "Ruta bloqueada"
            : alreadyUsed
              ? "Evolucion ya realizada"
              : !isCurrentRace
                ? `Requiere ser ${sourceRace.name}`
                : !levelReady
                  ? `Requiere nivel ${evolution.requiredLevel}`
                  : !hasSouls
                    ? "Almas insuficientes"
                    : missingMaterials.length > 0
                      ? "Materiales insuficientes"
                      : "Lista para evolucionar";
          const intrinsicNames = targetRace.intrinsicSkillIds.map((skillId) => skillsById[skillId]?.name ?? skillId).join(", ");

          return <article key={evolution.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-fuchsia-300">{sourceRace.name} → {targetRace.name}</p>
                <h4 className="mt-1 text-lg font-bold text-white">{evolution.name}</h4>
                <p className="mt-1 text-xs text-slate-400">Tier {tierLabels[targetRace.tier]} · Nivel actual {player.level}</p>
              </div>
              <span className={`rounded-full px-2 py-1 text-xs font-semibold ${canEvolve ? "bg-emerald-400/20 text-emerald-200" : "bg-slate-800 text-slate-400"}`}>{reason}</span>
            </div>
            <p className="mt-3 text-sm text-slate-300">{evolution.description}</p>
            <p className="mt-2 text-xs text-cyan-200">Vista previa: {previewStats(targetStats)}</p>
            <p className="mt-2 text-xs text-slate-400">Intrinsecas: {intrinsicNames}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-amber-200">
              <span className="rounded bg-amber-400/10 px-2 py-1">Almas: {formatDecimal(evolution.soulCost)} / {formatDecimal(player.souls)}</span>
              {Object.entries(evolution.materialCosts).map(([material, required]) => <span key={material} className="rounded bg-amber-400/10 px-2 py-1">{material}: {player.materials[material]?.toFixed(0) ?? "0"} / {required}</span>)}
            </div>
            <button type="button" disabled={!canEvolve} onClick={() => { evolve(evolution.id); setMessage(`${sourceRace.name} evoluciono a ${targetRace.name}.`); }} className="mt-4 w-full rounded-lg bg-fuchsia-400 px-3 py-2 text-sm font-bold text-slate-950 transition hover:bg-fuchsia-300 disabled:cursor-not-allowed disabled:opacity-30">Evolucionar</button>
          </article>;
        })}
      </div>

      {player.evolutionHistory.length > 0 && <div className="mt-4 border-t border-fuchsia-400/20 pt-3 text-xs text-fuchsia-100">Historial: {player.evolutionHistory.join(", ")}</div>}
    </section>
  );
}
