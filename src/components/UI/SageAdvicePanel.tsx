import { hasSage, sageAdvice } from "../../data/sageAdvice";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";

export function SageAdvicePanel() {
  const player = usePlayerStore((state) => state.player);
  const cleared = useGameStore((state) => state.clearedStageIds);
  if (!hasSage(player)) return null;
  const rank = Math.max(player.skillRanks["great-sage"] ?? 0, player.skillRanks.raphael ?? 0);
  return <section aria-label="Consejos del Gran Sabio" className="rounded-xl border border-violet-400/25 bg-violet-400/5 p-4">
    <h3 className="font-semibold text-violet-100">Consejos del Gran Sabio</h3>
    <p className="mt-1 text-xs text-slate-400">Análisis de tu personaje. Sube el rango del Gran Sabio para desbloquear más recomendaciones.</p>
    <ul className="mt-3 space-y-2">
      {sageAdvice(player, cleared, rank).map((tip) => <li key={tip.title} className="rounded-lg bg-slate-950/60 p-3 text-xs text-slate-300"><span className="font-semibold text-white">{tip.title}: </span>{tip.text}</li>)}
    </ul>
  </section>;
}
