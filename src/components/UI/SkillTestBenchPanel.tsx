import { useMemo, useState } from "react";
import { skills } from "../../data/skills";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";
import { calculateDamage } from "../../utils/combatEngine";
import { createStats } from "../../utils/stats";

export function SkillTestBenchPanel() {
  const player = usePlayerStore((state) => state.player);
  const [skillId, setSkillId] = useState(player.skillIds[0] ?? skills[0].id);
  const [dummyHp, setDummyHp] = useState(1000);
  const [infiniteMp, setInfiniteMp] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const skill = skills.find((candidate) => candidate.id === skillId) ?? skills[0];
  const owned = useMemo(() => new Set([...player.skillIds, ...player.intrinsicSkillIds]), [player.skillIds, player.intrinsicSkillIds]);
  const dummy = createStats({ hp: 1000, mp: 100, str: 20, mag: 20, def: 20, spd: 10 });

  const reset = () => { setDummyHp(1000); setLog([]); };
  const test = () => {
    if (skill.actionType === "passive" || skill.actionType === "spirit") {
      setLog((entries) => [`${skill.name}: ${skill.effectDescription}`, ...entries]);
      return;
    }
    const cost = infiniteMp ? 0 : skill.mpCost.toNumber();
    const power = skill.power.toNumber();
    if (power <= 0) {
      setLog((entries) => [`${skill.name}: ${skill.effectDescription}`, ...entries]);
      return;
    }
    const damage = calculateDamage(player.stats, dummy, { element: skill.element ?? "physical", power: skill.power });
    setDummyHp((current) => Math.max(0, current - damage.toNumber()));
    setLog((entries) => [`${skill.name}: ${damage.toFixed(0)} daño de prueba · coste MP ${cost}`, ...entries]);
  };

  return <section className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-amber-200">Banco de pruebas</h3><p className="mt-1 text-xs text-slate-400">Simula habilidades sin alterar recompensas ni progreso.</p></div><div className="flex gap-2"><button type="button" onClick={reset} className="rounded-lg border border-slate-600 px-3 py-2 text-xs text-slate-200">Reiniciar</button><label className="flex items-center gap-2 text-xs text-amber-100"><input type="checkbox" checked={infiniteMp} onChange={(event) => setInfiniteMp(event.target.checked)} /> MP infinito</label></div></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end"><label className="text-xs text-slate-400">Habilidad<select value={skillId} onChange={(event) => setSkillId(event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">{skills.map((candidate) => <option key={candidate.id} value={candidate.id}>{owned.has(candidate.id) ? "✓ " : "◇ "}{candidate.name}</option>)}</select></label><div className="rounded-lg bg-slate-950/60 p-3 text-sm text-rose-200">Muñeco HP: {dummyHp}/1000</div><button type="button" onClick={test} className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-bold text-slate-950">Probar</button></div>
    <p className="mt-3 text-xs text-slate-300">{skill.effectDescription} · MP {formatDecimal(skill.mpCost)} · cooldown {skill.cooldownTurns} · {owned.has(skill.id) ? "Habilidad poseída" : "Simulación de catálogo"}</p>
    <div className="mt-3 max-h-32 space-y-1 overflow-auto rounded-lg bg-slate-950/70 p-3 text-xs text-slate-300">{log.length > 0 ? log.map((entry, index) => <p key={`${entry}-${index}`}>› {entry}</p>) : <p className="text-slate-500">Todavía no hay pruebas.</p>}</div>
  </section>;
}
