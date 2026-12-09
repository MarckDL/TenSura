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
  return {
    "council-hall": `Sala del Consejo: +${Math.round(10 + (member.level - 1))} % de magículas`,
    forge: `Forja: produce ${def.workerMaterial} cada ${Math.round((def.workerPeriodMin / speed) * 10) / 10} min`,
    "skill-workshop": "Taller: fusiones un 5 % más baratas",
  } as Record<string, string>;
};

const destinations = [
  { value: "idle", label: "Descansa" },
  { value: "companion", label: "Compañero de combate" },
  ...buildings.map((building) => ({ value: building.id, label: `Trabaja en ${building.name}` })),
];

function AllyDetail({ member, powerBonus, report }: { member: AllyInstance; powerBonus: number; report: (ok: boolean, error: string) => void }) {
  const assign = useAllyStore((state) => state.assign);
  const def = allyDefsById[member.defId];
  const stats = allyStats(member.defId, member.level, powerBonus);
  const maxed = member.level >= ALLY_MAX_LEVEL;
  const next = allyXpToNext(member.level);
  const current = member.role === "worker" && member.buildingId ? member.buildingId : member.role;
  const benefit = member.role === "worker" && member.buildingId ? workText(member)[member.buildingId] : undefined;

  return (
    <div className="text-sm text-slate-100" aria-label={`Ficha de ${member.name}`}>
      <p><span className="font-semibold">{member.name}</span> <span className="text-xs text-slate-400">{def.name} · Nivel {member.level}{maxed ? " (máx.)" : ""}</span></p>
      {!maxed && (
        <div className="mt-1">
          <div className="h-1 overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-amber-300" style={{ width: `${Math.min(100, (member.xp / next) * 100)}%` }} /></div>
          <p className="mt-0.5 text-xs tabular-nums text-slate-400">{member.xp}/{next} XP</p>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-6">
        <dl className="w-48 tabular-nums">
          {statLabels.map((key) => (
            <div key={key} className="flex justify-between border-b border-dotted border-slate-800 py-0.5"><dt className="text-slate-400">{key.toUpperCase()}</dt><dd className="font-semibold">{Math.round(stats[key])}</dd></div>
          ))}
        </dl>
        <div className="min-w-56 flex-1">
          <label className="text-xs text-slate-400" htmlFor={`dest-${member.id}`}>Destino</label>
          <select id={`dest-${member.id}`} value={current} onChange={(event) => {
            const value = event.target.value;
            if (value === "idle" || value === "companion") report(assign(member.id, value), "No hay plazas de compañero libres.");
            else report(assign(member.id, "worker", value), "Ese edificio aún no está construido.");
          }} className="mt-1 block rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-sm text-white">
            {destinations.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <p className="mt-2 text-xs text-slate-400">{benefit ?? "Elige un edificio para ver qué aporta. Gana 2 XP por minuto trabajando."}</p>
        </div>
      </div>
    </div>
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = allies.find((member) => member.id === selectedId) ?? allies[0];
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
      {selected && (
        <div className="mt-4 grid gap-6 md:grid-cols-[220px_1fr]">
          <ul aria-label="Aliados" className="space-y-1">
            {allies.map((member) => (
              <li key={member.id}>
                <button type="button" aria-current={member.id === selected.id} onClick={() => setSelectedId(member.id)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm ${member.id === selected.id ? "bg-slate-800 text-white" : "text-slate-400 hover:bg-slate-900"}`}>
                  {member.name} <span className="text-xs">· {allyDefsById[member.defId].name} · Nv {member.level}</span>
                </button>
              </li>
            ))}
          </ul>
          <AllyDetail key={selected.id} member={selected} powerBonus={powerBonus} report={report} />
        </div>
      )}
    </div>
  );
}
