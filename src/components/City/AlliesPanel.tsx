import { useState } from "react";
import { allyDefs, allyDefsById, knownAllySkills, MAX_ALLY_NAME } from "../../data/allies";
import { allyStats, allyXpToNext, ALLY_MAX_LEVEL } from "../../data/allyGrowth";
import { enemiesById } from "../../data/enemies";
import { stages } from "../../data/stages";
import { buildings, buildingsById } from "../../data/buildings";
import { missionsById } from "../../data/missions";
import { AllyPortrait } from "../icons/AllyPortrait";
import { StatIcon } from "../icons/NavIcons";
import { useAllyStore, type AllyInstance, type AllyRole } from "../../store/useAllyStore";
import { useCityStore } from "../../store/useCityStore";
import { useGameStore } from "../../store/useGameStore";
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

function AllyDetail({ member, powerBonus, report, onDismissed }: { member: AllyInstance; powerBonus: number; report: (ok: boolean, error: string) => void; onDismissed: () => void }) {
  const { assign, renameAlly, dismissAlly, evolveAlly } = useAllyStore();
  const [newName, setNewName] = useState(member.name);
  const def = allyDefsById[member.defId];
  const stats = allyStats(member.defId, member.level, powerBonus);
  const maxed = member.level >= ALLY_MAX_LEVEL;
  const next = allyXpToNext(member.level);
  const current = member.role === "worker" && member.buildingId ? member.buildingId : member.role;
  const benefit = member.role === "worker" && member.buildingId ? workText(member)[member.buildingId] : undefined;
  const known = knownAllySkills(def, member.level);
  const upcoming = def.skills.filter((skill) => skill.level > member.level).slice(0, 1);
  const evolution = def.evolvesTo ? { ...def.evolvesTo, target: allyDefsById[def.evolvesTo.defId] } : null;

  return (
    <div className="text-sm text-slate-100" aria-label={`Ficha de ${member.name}`}>
      <div className="flex items-center gap-3"><AllyPortrait kind={def.shape.kind} color={def.shape.color} size={56} /><p><span className="font-semibold">{member.name}</span> <span className="text-xs text-slate-400">{def.name} · Nivel {member.level}{maxed ? " (máx.)" : ""}{member.origin ? ` · reclutado: ${enemiesById[member.origin]?.name ?? member.origin}` : ""}</span></p></div>
      {!maxed && (
        <div className="mt-1">
          <div className="h-1 overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-amber-300" style={{ width: `${Math.min(100, (member.xp / next) * 100)}%` }} /></div>
          <p className="mt-0.5 text-xs tabular-nums text-slate-400">{member.xp}/{next} XP</p>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-6">
        <dl className="w-48 tabular-nums">
          {statLabels.map((key) => (
            <div key={key} className="flex justify-between border-b border-dotted border-slate-800 py-0.5"><dt className="flex items-center gap-1 text-slate-300"><StatIcon stat={key} />{key.toUpperCase()}</dt><dd className="font-semibold">{Math.round(stats[key])}</dd></div>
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
      <section className="mt-3" aria-label={`Habilidades de ${member.name}`}>
        <h4 className="text-xs font-semibold uppercase text-slate-400">Habilidades (en combate, hasta 4)</h4>
        <ul className="mt-1 space-y-0.5 text-xs">
          {known.map((skill) => <li key={skill.spec.id} className="text-slate-200">{skill.label} <span className="text-slate-400">· {skill.spec.kind === "heal" ? "cura" : skill.spec.kind === "buff" ? "potencia" : "ataque"} · {Math.round(skill.spec.cooldownMs / 100) / 10} s</span></li>)}
          {upcoming.map((skill) => <li key={skill.spec.id} className="text-slate-400">Nv {skill.level}: {skill.label}</li>)}
        </ul>
      </section>
      {evolution?.target && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <button type="button" disabled={member.level < evolution.level} onClick={() => report(evolveAlly(member.id), "No se pudo evolucionar: faltan magículas.")}
            className="rounded-lg bg-violet-300 px-3 py-1 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">Evolucionar a {evolution.target.name} ({evolution.cost} magículas)</button>
          {member.level < evolution.level && <span className="text-slate-400">Requiere nivel {evolution.level}.</span>}
        </div>
      )}
      <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); report(renameAlly(member.id, newName), "Nombre no válido o repetido."); }}>
        <div>
          <label className="block text-xs text-slate-400" htmlFor={`rename-${member.id}`}>Nombre</label>
          <input id={`rename-${member.id}`} value={newName} maxLength={MAX_ALLY_NAME} disabled={Boolean(def.canonName)} onChange={(event) => setNewName(event.target.value)} className="mt-1 rounded-lg bg-slate-800 px-2 py-1 text-sm text-white disabled:opacity-50" />
        </div>
        <button type="submit" disabled={Boolean(def.canonName)} className="rounded-lg border border-slate-600 px-3 py-1 text-sm text-slate-100 disabled:opacity-40">Renombrar</button>
        <button type="button" onClick={() => { if (window.confirm(`¿Despedir a ${member.name}? No se puede deshacer.`)) { dismissAlly(member.id); onDismissed(); } }} className="rounded-lg border border-rose-400/60 px-3 py-1 text-sm text-rose-200 hover:bg-rose-400/10">Despedir</button>
      </form>
    </div>
  );
}

export function AlliesPanel() {
  const { allies, nameAlly, companionSlots, unlockedDefIds } = useAllyStore();
  // El resto de la ficha se vuelve a calcular al cambiar misiones o etapas ganadas.
  useMissionStore((state) => state.completed);
  useGameStore((state) => state.clearedStageIds);
  const powerBonus = useCityStore((state) => (state.isUnlocked("ally-power") ? 0.1 : 0));
  const unlocked = new Set(unlockedDefIds());
  const recruited = allyDefs.filter((def) => unlocked.has(def.id) && !(def.canonName && allies.some((member) => member.defId === def.id)));
  const locked = allyDefs.filter((def) => !def.evolvedOnly && !unlocked.has(def.id) && (def.recruitMissionId || def.joinStageId));
  const [allyDefId, setAllyDefId] = useState("");
  const [allyName, setAllyName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = allies.find((member) => member.id === selectedId) ?? allies[0];
  const report = (ok: boolean, error: string) => setMessage(ok ? null : error);
  const chosen = allyDefId && recruited.some((def) => def.id === allyDefId) ? allyDefId : recruited[0]?.id;
  const chosenDef = chosen ? allyDefsById[chosen] : undefined;
  const inTeam = allies.filter((member) => member.role === "companion").length;
  const requirement = (def: (typeof allyDefs)[number]) => def.recruitMissionId ? `completa «${missionsById[def.recruitMissionId]?.title}» en el tablón` : `gana la etapa «${stages.find((stage) => stage.id === def.joinStageId)?.name ?? def.joinStageId}»`;

  return (
    <div>
      <p className="text-sm text-slate-400">
        Nombra monstruos con magículas y recluta enemigos vencidos tras ganar una etapa. Un compañero pelea a tu lado y gana experiencia al ganar etapas (hasta el nivel {ALLY_MAX_LEVEL}); un trabajador gana experiencia con el tiempo y ayuda en un edificio. Plazas de compañero: {companionSlots()} (equipo: {inTeam}). Las plazas 4 y 5 llegan con el nivel del jugador (30 y 50) tras mejorar la Sala del Consejo al máximo.
      </p>
      {recruited.length > 0 ? (
        <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => {
          event.preventDefault();
          if (chosen) report(nameAlly(chosen, allyName), "No se pudo nombrar: revisa el nombre, las magículas y los requisitos.");
          setAllyName("");
        }}>
          <select value={chosen} onChange={(event) => setAllyDefId(event.target.value)} aria-label="Tipo de aliado" className="rounded-lg bg-slate-800 px-2 py-1 text-sm text-white">
            {recruited.map((def) => <option key={def.id} value={def.id}>{def.name} ({def.namingCost} magículas)</option>)}
          </select>
          <input value={chosenDef?.canonName ?? allyName} disabled={Boolean(chosenDef?.canonName)} maxLength={MAX_ALLY_NAME} onChange={(event) => setAllyName(event.target.value)} placeholder="Nombre" aria-label="Nombre del aliado" className="rounded-lg bg-slate-800 px-2 py-1 text-sm text-white disabled:opacity-60" />
          <button type="submit" className="rounded-lg bg-rose-400 px-3 py-1 text-sm font-semibold text-slate-950">Nombrar</button>
          {chosenDef && <p className="w-full text-xs text-slate-400">{chosenDef.trait}</p>}
        </form>
      ) : (
        <p className="mt-3 text-sm text-amber-200">Aún no puedes nombrar a nadie: completa una misión de reclutamiento en el tablón o gana la etapa de un personaje.</p>
      )}
      {locked.length > 0 && (
        <details className="mt-2 text-xs text-slate-400">
          <summary className="cursor-pointer text-slate-300">Por desbloquear ({locked.length})</summary>
          <ul className="mt-1 space-y-0.5">
            {locked.map((def) => <li key={def.id}>{def.name}: {requirement(def)}. {def.trait}</li>)}
          </ul>
        </details>
      )}
      {message && <p role="status" className="mt-2 text-xs text-rose-300">{message}</p>}
      {selected && (
        <div className="mt-4 grid gap-6 md:grid-cols-[220px_1fr]">
          <ul aria-label="Aliados" className="max-h-96 space-y-1 overflow-y-auto">
            {allies.map((member) => (
              <li key={member.id}>
                <button type="button" aria-current={member.id === selected.id} onClick={() => setSelectedId(member.id)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm ${member.id === selected.id ? "bg-slate-800 text-white" : "text-slate-400 hover:bg-slate-900"}`}>
                  <span className="flex items-center gap-2"><AllyPortrait kind={allyDefsById[member.defId].shape.kind} color={allyDefsById[member.defId].shape.color} size={32} /><span>{member.name} <span className="text-xs">· {allyDefsById[member.defId]?.name} · Nv {member.level}{member.role === "companion" ? " · equipo" : ""}</span></span></span>
                </button>
              </li>
            ))}
          </ul>
          <AllyDetail key={selected.id} member={selected} powerBonus={powerBonus} report={report} onDismissed={() => setSelectedId(null)} />
        </div>
      )}
    </div>
  );
}
