import { useEffect, useState } from "react";
import { allyDefs, allyDefsById } from "../../data/allies";
import { buildings, type BuildingCost } from "../../data/buildings";
import { stages } from "../../data/stages";
import { useAllyStore, type AllyRole } from "../../store/useAllyStore";
import { useCityStore } from "../../store/useCityStore";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";
import type { CombatRewards } from "../../types/game";
import { ArenaCanvas } from "../Arena/ArenaCanvas";

const costText = (cost: BuildingCost) =>
  [`${cost.souls} almas`, ...Object.entries(cost.materials).map(([name, amount]) => `${amount}× ${name}`)].join(", ");

const roleLabels: Record<AllyRole, string> = { idle: "Descansa", companion: "Compañero de combate", worker: "Trabajador" };

export function CityScreen() {
  const souls = usePlayerStore((state) => state.player.souls);
  const { buildingLevels, magicules, build, upgrade, collect } = useCityStore();
  const { allies, nameAlly, assign, companionSlots } = useAllyStore();
  const clearedStageIds = useGameStore((state) => state.clearedStageIds);
  const namingUnlocked = useCityStore((state) => state.isUnlocked("naming"));
  const [stageId, setStageId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [allyDefId, setAllyDefId] = useState(allyDefs[0].id);
  const [allyName, setAllyName] = useState("");

  const workers = allies.filter((member) => member.role === "worker").length;
  useEffect(() => {
    collect(Date.now(), workers);
    const timer = setInterval(() => collect(Date.now(), workers), 30_000);
    return () => clearInterval(timer);
  }, [collect, workers]);

  const finish = (result: "won" | "lost", rewards: CombatRewards | null) => {
    setStageId(null);
    setMessage(result === "won" && rewards
      ? `Victoria: +${rewards.souls} almas, +${rewards.experience} XP.`
      : "Derrota: no ganaste recompensas. Puedes volver a intentarlo.");
  };

  if (stageId) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6">
        <button type="button" onClick={() => { setStageId(null); setMessage("Huiste del combate: no ganaste recompensas."); }} className="mb-3 rounded-lg bg-slate-800 px-3 py-1 text-sm text-slate-200">Volver a Tempest</button>
        <ArenaCanvas stageId={stageId} onFinish={finish} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-white">Tempest</h2>
        <p className="text-sm text-slate-300">Almas {formatDecimal(souls)} · Magículas {Math.floor(magicules)}</p>
      </header>
      {message && <p className="rounded-lg bg-slate-800 p-3 text-sm text-slate-100">{message}</p>}

      <section>
        <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-200">Salir a combatir</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {stages.map((stage) => {
            const locked = Boolean(stage.requiresStageId) && !clearedStageIds.includes(stage.requiresStageId ?? "");
            return (
              <button key={stage.id} type="button" disabled={locked} onClick={() => { setMessage(null); setStageId(stage.id); }}
                className="rounded-xl border border-sky-400/30 bg-sky-400/5 p-4 text-left disabled:opacity-40">
                <span className="block font-semibold text-white">{stage.name}</span>
                <span className="mt-1 block text-xs text-slate-400">
                  {locked ? "Bloqueada: completa la etapa anterior" : clearedStageIds.includes(stage.id) ? "Completada" : "Disponible"}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-200">Edificios</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {buildings.map((building) => {
            const level = buildingLevels[building.id] ?? 0;
            const next = level < building.maxLevel ? building.costs[level] : null;
            return (
              <div key={building.id} className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4">
                <p className="font-semibold text-white">{building.name}</p>
                <p className="mt-1 text-xs text-slate-400">{building.description}</p>
                <p className="mt-2 text-xs text-slate-300">Nivel {level}/{building.maxLevel}</p>
                {next && (
                  <button type="button" onClick={() => setMessage((level === 0 ? build(building.id) : upgrade(building.id)) ? null : "Te faltan recursos.")}
                    className="mt-2 w-full rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-slate-950">
                    {level === 0 ? "Construir" : "Mejorar"} · {costText(next)}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-rose-200">Aliados</h3>
        {namingUnlocked ? (
          <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => {
            event.preventDefault();
            setMessage(nameAlly(allyDefId, allyName) ? null : "No se pudo nombrar: revisa el nombre, las magículas y los requisitos.");
            setAllyName("");
          }}>
            <select value={allyDefId} onChange={(event) => setAllyDefId(event.target.value as typeof allyDefId)} className="rounded-lg bg-slate-800 px-2 py-1 text-sm text-white">
              {allyDefs.map((def) => <option key={def.id} value={def.id}>{def.name} ({def.namingCost} magículas)</option>)}
            </select>
            <input value={allyName} onChange={(event) => setAllyName(event.target.value)} placeholder="Nombre" aria-label="Nombre del aliado" className="rounded-lg bg-slate-800 px-2 py-1 text-sm text-white" />
            <button type="submit" className="rounded-lg bg-rose-400 px-3 py-1 text-sm font-semibold text-slate-950">Nombrar</button>
          </form>
        ) : (
          <p className="mt-2 text-xs text-slate-400">Construye la Sala del Consejo para nombrar aliados.</p>
        )}
        <p className="mt-2 text-xs text-slate-400">Plazas de compañero: {companionSlots()}</p>
        <ul className="mt-3 space-y-2">
          {allies.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-900 p-3 text-sm text-slate-100">
              <span className="font-semibold">{member.name}</span>
              <span className="text-xs text-slate-400">{allyDefsById[member.defId].name} · {roleLabels[member.role]}{member.buildingId ? ` (${member.buildingId})` : ""}</span>
              <button type="button" onClick={() => setMessage(assign(member.id, "idle") ? null : "No se pudo asignar.")} className="rounded bg-slate-700 px-2 py-1 text-xs">Descansar</button>
              <button type="button" onClick={() => setMessage(assign(member.id, "companion") ? null : "No hay plazas de compañero libres.")} className="rounded bg-slate-700 px-2 py-1 text-xs">Compañero</button>
              {buildings.map((building) => (
                <button key={building.id} type="button" onClick={() => setMessage(assign(member.id, "worker", building.id) ? null : "Ese edificio aún no está construido.")} className="rounded bg-slate-700 px-2 py-1 text-xs">
                  Trabajar en {building.name}
                </button>
              ))}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
