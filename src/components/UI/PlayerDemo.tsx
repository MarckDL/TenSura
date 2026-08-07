import { races } from "../../data/races";
import { skillsById } from "../../data/skills";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";
import { experienceToNextLevel } from "../../utils/progression";
import { StatCard } from "./StatCard";

const tierLabels = {
  common: "Común",
  uncommon: "Poco común",
  rare: "Rara",
  exceptional: "Excepcional",
  mythic: "Mítica",
} as const;

export function PlayerDemo() {
  const player = usePlayerStore((state) => state.player);
  const resetPlayer = usePlayerStore((state) => state.resetPlayer);
  const race = races.find((candidate) => candidate.id === player.raceId) ?? races[0];
  const playerSkills = player.skillIds
    .map((skillId) => skillsById[skillId])
    .filter(Boolean);
  const intrinsicSkills = player.intrinsicSkillIds
    .map((skillId) => skillsById[skillId])
    .filter(Boolean);
  const nextLevelExperience = experienceToNextLevel(player.level);
  const experiencePercent = Math.min(100, player.experience.div(nextLevelExperience).mul(100).toNumber());

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-sky-300">
            Sprint 4 · Progresión del personaje
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-white">
            TenSura Incremental RPG
          </h1>
          <p className="mt-3 max-w-2xl text-slate-400">
            Catálogo de razas base, estadísticas y cálculo de Puntos de Existencia.
          </p>
        </div>
        <button
          type="button"
          onClick={resetPlayer}
          className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-sky-400 hover:text-sky-300"
        >
          Restablecer demo
        </button>
      </header>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-2xl shadow-slate-950/40">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm text-slate-400">Raza actual</p>
              <h2 className="mt-1 text-3xl font-bold text-white">{race.name}</h2>
              <p className="mt-1 text-sm text-sky-300">
                {race.family} · Tier {tierLabels[race.tier]}
              </p>
            </div>
            <div className="rounded-xl border border-violet-400/30 bg-violet-400/10 px-5 py-3 text-right">
              <p className="text-xs uppercase tracking-[0.18em] text-violet-200">EP total</p>
              <p className="mt-1 text-3xl font-black text-violet-100">
                {formatDecimal(player.ep)}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard label="HP" value={formatDecimal(player.stats.hp)} />
            <StatCard label="MP" value={formatDecimal(player.stats.mp)} />
            <StatCard label="STR" value={formatDecimal(player.stats.str)} />
            <StatCard label="MAG" value={formatDecimal(player.stats.mag)} />
            <StatCard label="DEF" value={formatDecimal(player.stats.def)} />
            <StatCard label="SPD" value={formatDecimal(player.stats.spd)} />
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-950/70 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Nivel</p>
              <p className="mt-1 text-lg font-bold text-white">{player.level}</p>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Experiencia</p>
              <p className="mt-1 text-lg font-bold text-white">{formatDecimal(player.experience)}</p>
            </div>
            <div className="rounded-xl bg-slate-950/70 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Almas</p>
              <p className="mt-1 text-lg font-bold text-white">{formatDecimal(player.souls)}</p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4">
            <div className="flex justify-between gap-4 text-sm">
              <span className="font-semibold text-emerald-100">Experiencia hacia nivel {player.level + 1}</span>
              <span className="text-emerald-200">{formatDecimal(player.experience)} / {formatDecimal(nextLevelExperience)}</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-950"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${experiencePercent}%` }} /></div>
          </div>

          <div className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">
              Rasgos
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {race.traits.map((trait) => (
                <span
                  key={trait}
                  className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-sm text-sky-100"
                >
                  {trait}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-violet-400/20 bg-violet-400/10 p-4">
              <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-200">
                Habilidades obtenidas
              </h3>
              <div className="mt-3 space-y-3">
                {playerSkills.length > 0 ? playerSkills.map((skill) => (
                  <div key={skill.id}>
                    <p className="font-semibold text-slate-100">{skill.name}</p>
                    <p className="mt-1 text-sm text-slate-400">{skill.description}</p>
                  </div>
                )) : <p className="text-sm text-slate-400">Sin habilidades elegidas.</p>}
              </div>
            </div>
            <div className="rounded-xl border border-sky-400/20 bg-sky-400/10 p-4">
              <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-200">
                Habilidades intrínsecas
              </h3>
              <div className="mt-3 space-y-3">
                {intrinsicSkills.map((skill) => (
                  <div key={skill.id}>
                    <p className="font-semibold text-slate-100">{skill.name}</p>
                    <p className="mt-1 text-sm text-slate-400">{skill.description}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-4">
              <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-amber-200">Materiales</h3>
              <div className="mt-3 space-y-2 text-sm text-slate-200">
                {Object.keys(player.materials).length > 0 ? Object.entries(player.materials).map(([material, amount]) => <div key={material} className="flex justify-between gap-4"><span>{material}</span><strong>{formatDecimal(amount)}</strong></div>) : <p className="text-slate-400">Todavía no hay materiales.</p>}
              </div>
            </div>
          </div>
        </div>

        <aside className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="text-lg font-bold text-white">Estado de la partida</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            La raza y las habilidades iniciales fueron determinadas por el quiz de reencarnación.
          </p>
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Bonos EP</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Equipamiento</dt>
                <dd className="font-semibold text-slate-200">{formatDecimal(player.equipmentEp)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Pasivas</dt>
                <dd className="font-semibold text-slate-200">{formatDecimal(player.passiveEp)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Habilidades</dt>
                <dd className="font-semibold text-slate-200">{formatDecimal(player.skillEp)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </section>
    </main>
  );
}
