import { useState } from "react";
import { combatSummary, fusionComparison } from "../../data/skillHelp";
import { skillsById } from "../../data/skills";
import { useAllyStore } from "../../store/useAllyStore";
import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { fusionLimit, planFusion, workshopWorkerDiscount } from "../../utils/skillFusion";

export function FusionPanel() {
  const player = usePlayerStore((state) => state.player);
  const fuseSkills = usePlayerStore((state) => state.fuseSkills);
  const workshopLevel = useCityStore((state) => state.buildingLevels["skill-workshop"] ?? 0);
  const workerDiscount = useAllyStore((state) => workshopWorkerDiscount(state.allies));
  const [aId, setAId] = useState("");
  const [bId, setBId] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const options = [...player.skillIds, ...player.intrinsicSkillIds]
    .map((id) => skillsById[id])
    .filter((skill) => skill && (skill.actionType === "active" || skill.actionType === "passive") && skill.id !== "degenerate" && skill.id !== "fusionist");
  const plan = aId && bId ? planFusion(player, aId, bId, workshopLevel, name, workerDiscount) : null;

  const select = (label: string, value: string, set: (id: string) => void) => (
    <select aria-label={label} value={value} onChange={(event) => { set(event.target.value); setMessage(null); }} className="rounded-lg bg-slate-800 px-2 py-1 text-sm text-white">
      <option value="">{label}…</option>
      {options.map((skill) => <option key={skill.id} value={skill.id}>{skill.name} ({skill.actionType === "active" ? "activa" : "pasiva"})</option>)}
    </select>
  );

  return (
    <section className="rounded-xl border border-fuchsia-400/20 bg-fuchsia-400/5 p-4">
      <h3 className="font-semibold text-fuchsia-100">Fusión libre</h3>
      <p className="mt-1 text-xs text-slate-400">
        Combina dos habilidades activas (o dos pasivas desde el Taller nivel 2) en una híbrida que hace lo de ambas. Las originales se conservan, y una híbrida puede fusionarse otra vez con cualquier habilidad (cada generación cuesta ×1,5; no evolucionan por la ruta lineal).
        Cada parte pierde un 20 % de poder, pero la híbrida gasta un solo hueco y un solo enfriamiento. Híbridas: {player.fusedSkills.length}/{fusionLimit(workshopLevel)}.{workerDiscount > 0 ? ` Tus aliados del Taller abaratan un ${Math.round(workerDiscount * 100)} %.` : ""}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {select("Habilidad A", aId, setAId)}
        <span className="self-center text-slate-400">+</span>
        {select("Habilidad B", bId, setBId)}
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nombre (opcional)" aria-label="Nombre de la híbrida" maxLength={40} className="rounded-lg bg-slate-800 px-2 py-1 text-sm text-white" />
      </div>
      <div aria-label="Vista previa" className="mt-3 rounded-lg bg-slate-950/60 p-3 text-sm">
        {!plan && <p className="text-slate-400">Elige dos habilidades para ver el resultado.</p>}
        {plan && !plan.ok && <p className="text-rose-300">{plan.reason}</p>}
        {plan?.ok && (
          <>
            <p className="font-semibold text-white">{plan.def.name}</p>
            <p className="mt-1 text-xs text-emerald-200">{combatSummary(plan.def)}</p>
            {plan.def.actionType === "active" && (
              <>
                <ul className="mt-2 space-y-0.5 text-xs text-slate-300">
                  {fusionComparison(skillsById[plan.record.parentIds[0]], skillsById[plan.record.parentIds[1]], plan.def).map((text) => <li key={text}>{text}</li>)}
                </ul>
                <p className="mt-1 text-xs text-slate-400">Cada parte conserva el 80 % de su poder, pero la suma supera a cualquiera de las dos y se lanza con una sola recarga (el promedio de ambas) y un MP moderado: la más cara más el 40 % de la otra.</p>
              </>
            )}
            <p className={`mt-1 text-xs ${plan.affordable ? "text-emerald-300" : "text-rose-300"}`}>
              Costo: {plan.soulCost} almas (tienes {Math.floor(player.souls.toNumber())}){plan.def.actionType === "active" ? ` · ${plan.def.mpCost.toNumber()} MP` : ""}
            </p>
          </>
        )}
      </div>
      <button type="button" disabled={!plan?.ok || !plan.affordable} onClick={() => {
        const result = fuseSkills(aId, bId, workshopLevel, name, workerDiscount);
        setMessage(result.ok ? `Creaste «${result.name}». Equípala en Habilidades.` : result.reason);
        if (result.ok) { setAId(""); setBId(""); setName(""); }
      }} className="mt-3 rounded-lg bg-fuchsia-300 px-4 py-2 text-sm font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">Fusionar</button>
      {message && <p role="status" className="mt-2 text-xs text-fuchsia-100">{message}</p>}
    </section>
  );
}
