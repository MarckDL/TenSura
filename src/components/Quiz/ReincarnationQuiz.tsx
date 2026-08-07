import { quizQuestions } from "../../data/quizQuestions";
import { racesById } from "../../data/races";
import { skillsById } from "../../data/skills";
import { useQuizStore } from "../../store/useQuizStore";

const tierLabels = {
  common: "Común",
  uncommon: "Poco común",
  rare: "Rara",
  exceptional: "Excepcional",
  mythic: "Mítica",
} as const;

const percent = (value: number | undefined) => `${(value ?? 0).toFixed(1)}%`;

export function ReincarnationQuiz() {
  const status = useQuizStore((state) => state.status);
  const questionIndex = useQuizStore((state) => state.currentQuestionIndex);
  const result = useQuizStore((state) => state.currentResult);
  const rerollsUsed = useQuizStore((state) => state.rerollsUsed);
  const answerQuestion = useQuizStore((state) => state.answerQuestion);
  const reroll = useQuizStore((state) => state.reroll);
  const confirmResult = useQuizStore((state) => state.confirmResult);

  if (status === "result" && result) {
    const race = racesById[result.raceId];
    const support = skillsById[result.supportSkillId];
    const unique = skillsById[result.uniqueSkillId];
    const intrinsicSkills = race.intrinsicSkillIds
      .map((skillId) => skillsById[skillId])
      .filter(Boolean);

    return (
      <main className="mx-auto min-h-screen max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-sky-400/20 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/50 sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-sky-300">
            Resultado de reencarnación
          </p>
          <h1 className="mt-3 text-4xl font-black text-white">El mundo te ha respondido</h1>
          <p className="mt-3 max-w-2xl text-slate-400">
            Este resultado combina tus respuestas, las afinidades de cada raza y la rareza base.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-sky-400/30 bg-sky-400/10 p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-sky-200">Raza obtenida</p>
              <h2 className="mt-2 text-3xl font-bold text-white">{race.name}</h2>
              <p className="mt-1 text-sm text-sky-200">
                {race.family} · {tierLabels[race.tier]}
              </p>
              <p className="mt-3 text-sm text-slate-300">
                Probabilidad: {percent(result.raceProbability)}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-emerald-200">Soporte inicial</p>
              <h2 className="mt-2 text-2xl font-bold text-white">{support.name}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">{support.description}</p>
            </div>
            <div className="rounded-2xl border border-violet-400/30 bg-violet-400/10 p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-violet-200">Habilidad única</p>
              <h2 className="mt-2 text-2xl font-bold text-white">{unique.name}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">{unique.description}</p>
              <p className="mt-3 text-sm text-violet-200">
                Probabilidad: {percent(result.uniqueProbabilities[result.uniqueSkillId])}
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">
              Habilidades intrínsecas de la raza
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {intrinsicSkills.map((skill) => (
                <div key={skill.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                  <p className="font-semibold text-slate-100">{skill.name}</p>
                  <p className="mt-1 text-sm leading-5 text-slate-400">{skill.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 border-t border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-400">Rerolls usados: {rerollsUsed} / 3</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={reroll}
                disabled={rerollsUsed >= 3}
                className="rounded-xl border border-slate-600 px-5 py-3 font-semibold text-slate-200 transition hover:border-violet-400 hover:text-violet-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Volver a sortear
              </button>
              <button
                type="button"
                onClick={confirmResult}
                className="rounded-xl bg-sky-400 px-5 py-3 font-bold text-slate-950 transition hover:bg-sky-300"
              >
                Confirmar reencarnación
              </button>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const question = quizQuestions[questionIndex];
  if (!question) return null;

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl items-center px-4 py-8 sm:px-6">
      <section className="w-full rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/50 sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-sky-300">
            Quiz de reencarnación
          </p>
          <p className="text-sm font-semibold text-slate-400">
            Pregunta {questionIndex + 1} de {quizQuestions.length}
          </p>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-sky-400 transition-all duration-500"
            style={{ width: `${((questionIndex + 1) / quizQuestions.length) * 100}%` }}
          />
        </div>

        <div className="mt-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-300">
            {question.title}
          </p>
          <h1 className="mt-3 text-3xl font-black text-white sm:text-4xl">{question.prompt}</h1>
          <p className="mt-3 text-slate-400">
            Elige la respuesta que más se parezca a lo que deseas llevar a tu nueva vida.
          </p>
        </div>

        <div className="mt-8 grid gap-4">
          {question.answers.map((answer, index) => (
            <button
              key={answer.id}
              type="button"
              onClick={() => answerQuestion(answer.id)}
              className="group rounded-2xl border border-slate-700 bg-slate-950/50 p-5 text-left transition hover:-translate-y-0.5 hover:border-sky-400/70 hover:bg-sky-400/10"
            >
              <span className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-600 text-sm font-bold text-slate-300 transition group-hover:border-sky-300 group-hover:text-sky-200">
                  {String.fromCharCode(65 + index)}
                </span>
                <span>
                  <span className="block text-lg font-bold text-slate-100">{answer.label}</span>
                  <span className="mt-2 block text-sm leading-6 text-slate-400">{answer.description}</span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
