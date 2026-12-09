import { useState } from "react";
import { allyDefs, allyDefsById } from "../../data/allies";
import { buildings } from "../../data/buildings";
import { useAllyStore, type AllyRole } from "../../store/useAllyStore";

const roleLabels: Record<AllyRole, string> = { idle: "Descansa", companion: "Compañero de combate", worker: "Trabajador" };

export function AlliesPanel() {
  const { allies, nameAlly, assign, companionSlots } = useAllyStore();
  const [allyDefId, setAllyDefId] = useState(allyDefs[0].id);
  const [allyName, setAllyName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const report = (ok: boolean, error: string) => setMessage(ok ? null : error);

  return (
    <div>
      <p className="text-sm text-slate-400">
        Nombra monstruos con magículas. Un compañero pelea a tu lado; un trabajador produce magículas en un edificio. Plazas de compañero: {companionSlots()}.
      </p>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => {
        event.preventDefault();
        report(nameAlly(allyDefId, allyName), "No se pudo nombrar: revisa el nombre, las magículas y los requisitos.");
        setAllyName("");
      }}>
        <select value={allyDefId} onChange={(event) => setAllyDefId(event.target.value as typeof allyDefId)} aria-label="Tipo de aliado" className="rounded-lg bg-slate-800 px-2 py-1 text-sm text-white">
          {allyDefs.map((def) => <option key={def.id} value={def.id}>{def.name} ({def.namingCost} magículas)</option>)}
        </select>
        <input value={allyName} onChange={(event) => setAllyName(event.target.value)} placeholder="Nombre" aria-label="Nombre del aliado" className="rounded-lg bg-slate-800 px-2 py-1 text-sm text-white" />
        <button type="submit" className="rounded-lg bg-rose-400 px-3 py-1 text-sm font-semibold text-slate-950">Nombrar</button>
      </form>
      {message && <p role="status" className="mt-2 text-xs text-rose-300">{message}</p>}
      <ul className="mt-3 space-y-2">
        {allies.map((member) => (
          <li key={member.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-900 p-3 text-sm text-slate-100">
            <span className="font-semibold">{member.name}</span>
            <span className="text-xs text-slate-400">{allyDefsById[member.defId].name} · {roleLabels[member.role]}{member.buildingId ? ` (${member.buildingId})` : ""}</span>
            <button type="button" onClick={() => report(assign(member.id, "idle"), "No se pudo asignar.")} className="rounded bg-slate-700 px-2 py-1 text-xs">Descansar</button>
            <button type="button" onClick={() => report(assign(member.id, "companion"), "No hay plazas de compañero libres.")} className="rounded bg-slate-700 px-2 py-1 text-xs">Compañero</button>
            {buildings.map((building) => (
              <button key={building.id} type="button" onClick={() => report(assign(member.id, "worker", building.id), "Ese edificio aún no está construido.")} className="rounded bg-slate-700 px-2 py-1 text-xs">
                Trabajar en {building.name}
              </button>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
