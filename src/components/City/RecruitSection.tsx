import { useState } from "react";
import { allyDefForEnemy, MAX_ALLY_NAME } from "../../data/allies";
import { recruitChance, recruitCost } from "../../data/allyRecruit";
import { enemiesById } from "../../data/enemies";
import { getRecruitCandidates } from "../../arena/recruits";
import { useAllyStore, type RecruitResult } from "../../store/useAllyStore";
import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";

const reasons: Record<NonNullable<RecruitResult["reason"]>, string> = {
  unavailable: "Necesitas la Sala del Consejo (nivel 1) para nombrar monstruos.",
  name: `Elige un nombre distinto (1-${MAX_ALLY_NAME} caracteres).`,
  limit: "Ya tienes demasiados aliados: despide a alguno.",
  souls: "No tienes almas suficientes.",
  failed: "No quiso unirse esta vez. Las almas del ritual se gastaron.",
};

function Candidate({ enemyId }: { enemyId: string }) {
  const recruitEnemy = useAllyStore((state) => state.recruitEnemy);
  const level = usePlayerStore((state) => state.player.level);
  useCityStore((state) => state.buildingLevels);
  const [name, setName] = useState("");
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const def = allyDefForEnemy(enemyId)!;
  const enemy = enemiesById[enemyId.replace(/-elite$/, "")];
  const done = message?.ok === true;
  return (
    <li className="rounded-lg border border-emerald-400/20 p-2">
      <form onSubmit={(event) => {
        event.preventDefault();
        const result = recruitEnemy(enemyId, name);
        setMessage(result.ok ? { text: `¡${name.trim()} se unió a tu aldea!`, ok: true } : { text: reasons[result.reason ?? "failed"], ok: false });
      }}>
        <p className="text-xs text-slate-200"><span className="font-semibold text-white">{enemy?.name ?? enemyId}{enemyId.endsWith("-elite") ? " (élite)" : ""}</span> → {def.name} · {recruitCost(enemyId)} almas · {Math.round(recruitChance(enemyId, level) * 100)} % de éxito</p>
        <div className="mt-1 flex flex-wrap gap-2">
          <input value={name} maxLength={MAX_ALLY_NAME} disabled={done} onChange={(event) => setName(event.target.value)} placeholder="Nombre" aria-label={`Nombre para ${enemy?.name ?? enemyId}`} className="min-w-0 flex-1 rounded-lg bg-slate-800 px-2 py-1 text-sm text-white disabled:opacity-50" />
          <button type="submit" disabled={done} className="rounded-lg bg-emerald-300 px-3 py-1 text-sm font-semibold text-slate-950 disabled:opacity-40">Nombrar y reclutar</button>
        </div>
        {message && <p role="status" className={`mt-1 text-xs ${message.ok ? "text-emerald-300" : "text-rose-300"}`}>{message.text}</p>}
      </form>
    </li>
  );
}

// Tras ganar una etapa: los enemigos reclutables vencidos pueden unirse a la aldea con un nombre propio (cuesta almas y no es seguro).
export function RecruitSection() {
  const [candidates] = useState(getRecruitCandidates);
  if (candidates.length === 0) return null;
  return (
    <section className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-400/5 p-3" aria-label="Reclutar enemigos vencidos">
      <h4 className="text-sm font-semibold text-emerald-200">Reclutar a un enemigo vencido</h4>
      <ul className="mt-2 max-h-56 space-y-2 overflow-auto">{candidates.map((id) => <Candidate key={id} enemyId={id} />)}</ul>
    </section>
  );
}
