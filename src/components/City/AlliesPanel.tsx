import { useState } from "react";
import { allyDefs, allyDefsById, type AllyDef } from "../../data/allies";
import { allyStats, allyXpToNext, ALLY_MAX_LEVEL } from "../../data/allyGrowth";
import { buildings, buildingsById } from "../../data/buildings";
import { missionsById } from "../../data/missions";
import { useAllyStore, type AllyInstance, type AllyRole } from "../../store/useAllyStore";
import { useCityStore } from "../../store/useCityStore";
import { useMissionStore } from "../../store/useMissionStore";

const roleLabels: Record<AllyRole, string> = { idle: "Descansa", companion: "Compañero de combate", worker: "Trabajador" };
const statLabels = ["hp", "mp", "str", "mag", "def", "spd"] as const;

const workText = (member: AllyInstance) => {
  const def = allyDefsById[member.defId];
  const speed = 1 + 0.05 * (member.level - 1);
  return [
    `Sala del Consejo: +${Math.round(10 + (member.level - 1))} % de magículas`,
    `Forja: produce ${def.workerMaterial} cada ${Math.round((def.workerPeriodMin / speed) * 10) / 10} min`,
    "Taller: fusiones un 5 % más baratas",
  ];
};

function AllyCard({ member, powerBonus, report }: { member: AllyInstance; powerBonus: number; report: (ok: boolean, error: string) => void }) {
  const assign = useAllyStore((state) => state.assign);
  const def = allyDefsById[member.defId];
  const stats = allyStats(member.defId, member.level, powerBonus);
  const maxed = member.level >= ALLY_MAX_LEVEL;
  const next = allyXpToNext(member.level);
  const role = member.role === "worker" && member.buildingId ? `Trabaja en ${buildingsById[member.buildingId as keyof typeof buildingsById]?.name ?? member.buildingId}` : roleLabels[member.role];

  return (
    <li className="rounded-lg bg-slate-900 p-3 text-sm text-slate-100">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p><span className="font-semibold">{member.name}</span> <span className="text-xs text-slate-400">{def.name} · Nivel {member.level}{maxed ? " (máx.)" : ""}</span></p>
        <p className="text-xs text-emerald-200">{role}</p>
      </div>
      {!maxed && (
        <div className="mt-1">
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-950"><div className="h-full bg-sky-400" style={{ width: `${Math.min(100, (member.xp / next) * 100)}%` }} /></div>
          <p className="mt-0.5 text-xs tabular-nums text-slate-400">{member.xp}/{next} XP</p>
        </div>
      )}
      <p className="mt-2 flex flex-wrap gap-x-3 text-xs tabular-nums text-slate-200">
        {statLabels.map((key) => <span key={key}>{key.toUpperCase()} {Math.round(stats[key])}</span>)}
      </p>
      <ul className="mt-2 space-y-0.5 text-xs text-slate-400">{workText(member).map((line) => <li key={line}>{line}</li>)}</ul>
      <div className="mt-2 flex flex-wrap gap-1">
        <button type="button" onClick={() => report(assign(member.id, "idle"), "No se pudo asignar.")} className="rounded bg-slate-700 px-2 py-1 text-xs">Descansar</button>
        <button type="button" onClick={() => report(assign(member.id, "companion"), "No hay plazas de compañero libres.")} className="rounded bg-slate-700 px-2 py-1 text-xs">Compañero</button>
        {buildings.map((building) => (
          <button key={building.id} type="button" onClick={() => report(assign(member.id, "worker", building.id), "Ese edificio aún no está construido.")} className="rounded bg-slate-700 px-2 py-1 text-xs">
            Trabajar en {building.name}
          </button>
        ))}
      </div>
    </li>
  );
}

export function AlliesPanel() {
  const { allies, nameAlly, companionSlots } = useAllyStore();
  const completed = useMissionStore((state) => state.completed);
  const powerBonus = useCityStore((state) => (state.isUnlocked("ally-power") ? 0.1 : 0));
  const recruited = allyDefs.filter((def) => completed.some((id) => missionsById[id]?.reward.recruit === def.id));
  const locked = allyDefs.filter((def) => !recruited.includes(def));
  const [allyDefId, setAllyDefId] = useState<AllyDef["id"] | "">("");
  const [allyName, setAllyName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const report = (ok: boolean, error: string) => setMessage(ok ? null : error);
  const chosen = allyDefId && recruited.some((def) => def.id === allyDefId) ? allyDefId : recruited[0]?.id;

  return (
    <div>
      <p className="text-sm text-slate-400">
        Nombra monstruos con magículas. Un compañero pelea a tu lado y gana experiencia al ganar etapas; un trabajador gana experiencia con el tiempo y ayuda en un edificio. Plazas de compañero: {companionSlots()}.
      </p>
      {recruited.length > 0 ? (
        <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => {
          event.preventDefault();
          if (chosen) report(nameAlly(chosen, allyName), "No se pudo nombrar: revisa el nombre, las magículas y los requisitos.");
          setAllyName("");
        }}>
          <select value={chosen} onChange={(event) => setAllyDefId(event.target.value as AllyDef["id"])} aria-label="Tipo de aliado" className="rounded-lg bg-slate-800 px-2 py-1 text-sm text-white">
            {recruited.map((def) => <option key={def.id} value={def.id}>{def.name} ({def.namingCost} magículas)</option>)}
          </select>
          <input value={allyName} onChange={(event) => setAllyName(event.target.value)} placeholder="Nombre" aria-label="Nombre del aliado" className="rounded-lg bg-slate-800 px-2 py-1 text-sm text-white" />
          <button type="submit" className="rounded-lg bg-rose-400 px-3 py-1 text-sm font-semibold text-slate-950">Nombrar</button>
        </form>
      ) : (
        <p className="mt-3 text-sm text-amber-200">Aún no puedes reclutar a nadie: completa una misión de reclutamiento en el tablón.</p>
      )}
      {locked.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-xs text-slate-400">
          {locked.map((def) => <li key={def.id}>{def.name}: completa «{missionsById[def.recruitMissionId].title}» en el tablón. {def.trait}</li>)}
        </ul>
      )}
      {message && <p role="status" className="mt-2 text-xs text-rose-300">{message}</p>}
      <ul className="mt-3 grid gap-2 lg:grid-cols-2">
        {allies.map((member) => <AllyCard key={member.id} member={member} powerBonus={powerBonus} report={report} />)}
      </ul>
    </div>
  );
}
