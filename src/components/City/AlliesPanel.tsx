import { useState } from "react";
import { allyDefs, allyDefsById, evolutionPrice, evolutionReady, knownAllySkills, MAX_ALLY_NAME, namingPrice, type AllyPrice } from "../../data/allies";
import { allyStats, allyXpToNext, ALLY_MAX_LEVEL } from "../../data/allyGrowth";
import { enemiesById } from "../../data/enemies";
import { stages } from "../../data/stages";
import { buildings, buildingsById } from "../../data/buildings";
import { missionsById } from "../../data/missions";
import { AllyPortrait } from "../icons/AllyPortrait";
import { fmt } from "../UI/PanelParts";
import { MaterialTip } from "../UI/MaterialTip";
import { Select } from "../UI/Select";
import { MagiculeOrbIcon, StatIcon } from "../icons/NavIcons";
import { ArenaSkillIcon } from "../icons/SkillIcons";
import { useAllyStore, type AllyInstance, type AllyRole } from "../../store/useAllyStore";
import { useCityStore } from "../../store/useCityStore";
import { useGameStore } from "../../store/useGameStore";
import { useMissionStore } from "../../store/useMissionStore";
import { usePlayerStore } from "../../store/usePlayerStore";

const roleLabels: Record<AllyRole, string> = { idle: "Descansa", companion: "Compañero de combate", worker: "Trabajador" };
const statLabels = ["hp", "mp", "str", "mag", "def", "spd"] as const;

// Costes con ✓/✗ según lo que tienes ahora: magículas, almas y materiales.
function PriceChips({ price, label }: { price: AllyPrice; label: string }) {
  const magicules = useCityStore((state) => state.magicules);
  const souls = usePlayerStore((state) => state.player.souls);
  const materials = usePlayerStore((state) => state.player.materials);
  const rows: [boolean, string, string?][] = [
    [magicules >= price.magicules, `${fmt(price.magicules)} magículas`],
    ...(price.souls > 0 ? [[souls.gte(price.souls), `${fmt(price.souls)} almas`] as [boolean, string]] : []),
    ...Object.entries(price.materials).map(([name, amount]) => [(materials[name]?.toNumber() ?? 0) >= amount, `${amount} × ${name} (tienes ${fmt(materials[name]?.toNumber() ?? 0)})`, name] as [boolean, string, string]),
  ];
  return <ul aria-label={label} className="flex flex-wrap gap-1 text-xs">{rows.map(([ok, text, material]) => {
    const className = `rounded border px-1.5 py-0.5 ${ok ? "border-emerald-400/50 text-emerald-200" : "border-rose-400/50 text-rose-200"}`;
    return material ? <MaterialTip key={text} as="li" name={material} className={className}>{ok ? "✓" : "✗"} {text}</MaterialTip> : <li key={text} className={className}>{ok ? "✓" : "✗"} {text}</li>;
  })}</ul>;
}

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
  const cleared = useGameStore((state) => state.clearedStageIds);
  const evolution = def.evolvesTo ? { ...def.evolvesTo, target: allyDefsById[def.evolvesTo.defId] } : null;
  const ready = evolution ? evolutionReady(evolution, member.level, cleared) : false;

  return (
    <div className="rounded-lg border border-cyan-400/30 bg-slate-950/60 p-3 text-sm text-slate-100" aria-label={`Ficha de ${member.name}`}>
      <div className="flex items-center gap-3"><span className="rounded-lg border border-cyan-400/30 bg-slate-900 p-1"><AllyPortrait kind={def.shape.kind} color={def.shape.color} size={80} /></span><p><span className="text-base font-bold">{member.name}</span> <span className="block text-xs text-slate-300">{member.name === def.name ? "" : `${def.name} · `}Nivel {member.level}{maxed ? " (máx.)" : ""}{member.origin ? ` · reclutado: ${enemiesById[member.origin]?.name ?? member.origin}` : ""}</span></p></div>
      {!maxed && (
        <div className="mt-2">
          <div role="progressbar" aria-label={`Experiencia de ${member.name}`} aria-valuemin={0} aria-valuemax={next} aria-valuenow={member.xp} className="h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full bg-amber-300" style={{ width: `${Math.min(100, (member.xp / next) * 100)}%` }} /></div>
          <p className="mt-0.5 text-xs tabular-nums text-slate-300">{member.xp}/{next} XP</p>
        </div>
      )}
      <dl className="mt-3 grid grid-cols-2 gap-x-4 tabular-nums sm:grid-cols-3">
        {statLabels.map((key) => (
          <div key={key} className="flex justify-between border-b border-dotted border-slate-700 py-0.5"><dt className="flex items-center gap-1 text-slate-300"><StatIcon stat={key} />{key.toUpperCase()}</dt><dd className="font-semibold">{Math.round(stats[key])}</dd></div>
        ))}
      </dl>
      <div className="mt-3">
        <label className="text-xs font-semibold text-slate-300" htmlFor={`dest-${member.id}`}>Destino</label>
        <Select id={`dest-${member.id}`} className="mt-1" value={current} options={destinations} onChange={(value) => {
          if (value === "idle" || value === "companion") report(assign(member.id, value), "No hay plazas de compañero libres.");
          else report(assign(member.id, "worker", value), "Ese edificio aún no está construido.");
        }} />
        <p className="mt-1.5 text-xs text-slate-300">{benefit ?? "Elige un edificio para ver qué aporta. Gana 2 XP por minuto trabajando."}</p>
      </div>
      <section className="mt-3" aria-label={`Habilidades de ${member.name}`}>
        <h4 className="text-xs font-semibold uppercase text-slate-300">Habilidades (en combate, hasta 4)</h4>
        <ul className="mt-1 grid gap-1 text-xs sm:grid-cols-2">
          {known.map((skill) => <li key={skill.spec.id} className="flex items-center gap-2 rounded border border-slate-700 bg-slate-900/60 px-2 py-1 text-slate-100"><ArenaSkillIcon spec={skill.spec} className="shrink-0 text-cyan-300" /><span>{skill.label} <span className="text-slate-300">· {skill.spec.kind === "heal" ? "cura" : skill.spec.kind === "buff" ? "potencia" : "ataque"} · {Math.round(skill.spec.cooldownMs / 100) / 10} s</span></span></li>)}
          {upcoming.map((skill) => <li key={skill.spec.id} className="px-2 py-1 text-slate-300">Nv {skill.level}: {skill.label}</li>)}
        </ul>
      </section>
      {evolution?.target && (
        <section className="mt-3 text-xs" aria-label={`Evolución de ${member.name}`}>
          <button type="button" disabled={!ready} onClick={() => report(evolveAlly(member.id), "No se pudo evolucionar: faltan magículas.")}
            className="flex items-center gap-2 rounded-lg bg-violet-300 px-4 py-2 text-sm font-bold text-slate-950 shadow-[0_0_12px_rgba(167,139,250,0.4)] hover:bg-violet-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-300 disabled:shadow-none"><MagiculeOrbIcon size={18} />Evolucionar a {evolution.target.name} ({fmt(evolution.cost)} magículas{evolution.souls ? ` + ${fmt(evolution.souls)} almas` : ""})</button>
          <ul aria-label="Requisitos de evolución" className="mt-1.5 space-y-0.5 text-slate-300">
            <li>{member.level >= evolution.level ? "✓" : "✗"} Nivel {evolution.level} (ahora {member.level})</li>
            {evolution.stageId && <li>{cleared.includes(evolution.stageId) ? "✓" : "✗"} Se desbloquea tras: ganar «{stages.find((stage) => stage.id === evolution.stageId)?.name ?? evolution.stageId}»</li>}
          </ul>
          <div className="mt-1"><PriceChips price={evolutionPrice(evolution)} label="Coste de evolución" /></div>
        </section>
      )}
      <form className="mt-3 flex flex-wrap items-end gap-2 border-t border-slate-800 pt-3" onSubmit={(event) => { event.preventDefault(); report(renameAlly(member.id, newName), "Nombre no válido o repetido."); }}>
        <div>
          <label className="block text-xs text-slate-300" htmlFor={`rename-${member.id}`}>Nombre</label>
          <input id={`rename-${member.id}`} value={newName} maxLength={MAX_ALLY_NAME} disabled={Boolean(def.canonName)} onChange={(event) => setNewName(event.target.value)} className="mt-1 w-48" />
        </div>
        <button type="submit" disabled={Boolean(def.canonName)} className="min-h-10 rounded-lg border border-slate-500 px-3 py-1 text-sm text-slate-100 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:opacity-40">Renombrar</button>
        <button type="button" onClick={() => { if (window.confirm(`¿Despedir a ${member.name}? No se puede deshacer.`)) { dismissAlly(member.id); onDismissed(); } }} className="min-h-10 rounded-lg border border-rose-400/60 px-3 py-1 text-sm text-rose-200 hover:bg-rose-400/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">Despedir</button>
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
  const recruited = allyDefs.filter((def) => unlocked.has(def.id) && !(def.canonName && allies.some((member) => allyDefsById[member.defId]?.canonName === def.canonName)));
  const locked = allyDefs.filter((def) => !def.evolvedOnly && !unlocked.has(def.id) && (def.recruitMissionId || def.joinStageId));
  const [allyDefId, setAllyDefId] = useState("");
  const [allyName, setAllyName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showLocked, setShowLocked] = useState(false);
  const selected = allies.find((member) => member.id === selectedId) ?? allies[0];
  const report = (ok: boolean, error: string) => setMessage(ok ? null : error);
  const chosen = allyDefId && recruited.some((def) => def.id === allyDefId) ? allyDefId : recruited[0]?.id;
  const chosenDef = chosen ? allyDefsById[chosen] : undefined;
  const inTeam = allies.filter((member) => member.role === "companion").length;
  const requirement = (def: (typeof allyDefs)[number]) => def.recruitMissionId ? `completa «${missionsById[def.recruitMissionId]?.title}» en el tablón` : `gana la etapa «${stages.find((stage) => stage.id === def.joinStageId)?.name ?? def.joinStageId}»`;

  const status = (member: AllyInstance) => member.role === "worker" && member.buildingId ? `Trabaja en ${buildings.find((building) => building.id === member.buildingId)?.name ?? member.buildingId}` : member.role === "companion" ? "En combate" : "Descansa";

  return (
    <div className="space-y-4">
      <section aria-label="Nombrar monstruo" className="rounded-lg border border-cyan-400/30 bg-slate-950/60 p-3">
        <h4 className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-cyan-100"><span>Nombrar monstruo</span><span className="font-normal normal-case tracking-normal text-slate-300">Plazas de compañeros: {companionSlots()}</span></h4>
        {recruited.length > 0 ? (
          <form className="mt-2 flex flex-wrap gap-2 [&>select]:min-w-[10rem] [&>input]:min-w-[8rem]" onSubmit={(event) => {
            event.preventDefault();
            if (chosen) report(nameAlly(chosen, allyName), "No se pudo nombrar: revisa el nombre, las magículas y los requisitos.");
            setAllyName("");
          }}>
            <Select aria-label="Tipo de aliado" className="min-w-[12rem] flex-1" value={chosen ?? ""} onChange={setAllyDefId} options={recruited.map((def) => ({ value: def.id, label: `${def.name} (${fmt(def.namingCost)} magículas${def.namingSouls ? ` + ${fmt(def.namingSouls)} almas` : ""})` }))} />
            <input value={chosenDef?.canonName ?? allyName} disabled={Boolean(chosenDef?.canonName)} maxLength={MAX_ALLY_NAME} onChange={(event) => setAllyName(event.target.value)} placeholder="Nombre" aria-label="Nombre del aliado" className="min-w-[8rem] flex-1" />
            <button type="submit" className="flex min-h-10 items-center gap-1.5 rounded-lg bg-rose-400 px-4 py-1.5 text-sm font-semibold text-slate-950 hover:bg-rose-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"><MagiculeOrbIcon size={16} />Nombrar</button>
            {chosenDef && <p className="w-full text-xs text-slate-300">{chosenDef.trait}</p>}
            {chosenDef && <div className="w-full"><PriceChips price={namingPrice(chosenDef)} label="Coste de nombrar" /></div>}
          </form>
        ) : (
          <p className="mt-2 text-sm text-amber-200">Aún no puedes nombrar a nadie: completa una misión de reclutamiento en el tablón o gana la etapa de un personaje.</p>
        )}
        <p className="mt-2 text-xs text-slate-300">Un compañero pelea a tu lado y gana experiencia al ganar etapas (hasta el nivel {ALLY_MAX_LEVEL}); un trabajador gana experiencia con el tiempo y ayuda en un edificio. Compañeros en equipo: {inTeam}/{companionSlots()}. Las plazas 4 y 5 llegan con el nivel del jugador (30 y 50) tras mejorar la Sala del Consejo al máximo.</p>
        {message && <p role="status" className="mt-2 text-xs text-rose-300">{message}</p>}
      </section>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <section aria-label="Lista de aliados" className="min-w-0">
        <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-100">Lista de aliados</h4>
        <ul aria-label="Aliados" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {allies.map((member) => {
            const def = allyDefsById[member.defId];
            return (
              <li key={member.id}>
                <button type="button" aria-current={member.id === selected?.id} onClick={() => setSelectedId(member.id)}
                  className={`flex h-full w-full flex-col items-center gap-0.5 rounded-lg border p-2 text-center text-xs min-h-[7.5rem] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${member.id === selected?.id ? "border-cyan-300 bg-slate-800 text-white" : "border-slate-700 bg-slate-900/60 text-slate-200 hover:bg-slate-800"}`}>
                  <AllyPortrait kind={def.shape.kind} color={def.shape.color} size={44} />
                  <span className="font-semibold">{member.name}</span>
                  <span className="text-slate-300">{member.name === def?.name ? "" : `${def?.name} · `}Nv {member.level}</span>
                  <span className={member.role === "idle" ? "text-slate-300" : "text-emerald-300"}>{status(member)}</span>
                </button>
              </li>
            );
          })}
          {locked.length > 0 && <li><button type="button" aria-expanded={showLocked} onClick={() => setShowLocked(!showLocked)} className="flex h-full min-h-[7.5rem] w-full items-center justify-center rounded-lg border border-dashed border-slate-500 p-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300">{showLocked ? "Ocultar" : `+ Desbloquear (${locked.length})`}</button></li>}
        </ul>
        {locked.length > 0 && showLocked && (
          <ul aria-label="Por desbloquear" className="mt-2 space-y-1.5 rounded-lg border border-slate-700 bg-slate-950/50 p-3 text-xs text-slate-300">
            {locked.map((def) => <li key={def.id}><span className="font-semibold text-slate-100">{def.name}</span>: {requirement(def)}. {def.trait}</li>)}
          </ul>
        )}
      </section>
      {selected && <div className="min-w-0 lg:sticky lg:top-24"><AllyDetail key={selected.id} member={selected} powerBonus={powerBonus} report={report} onDismissed={() => setSelectedId(null)} /></div>}
      </div>
    </div>
  );
}
