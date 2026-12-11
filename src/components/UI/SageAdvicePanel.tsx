import { hasSage, sageAdvice } from "../../data/sageAdvice";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { KindIcon } from "../icons/SkillIcons";
import "./skills.css";

// Consejos del Gran Sabio, plegados para no empujar la lista de rangos.
export function SageAdvicePanel() {
  const player = usePlayerStore((state) => state.player);
  const cleared = useGameStore((state) => state.clearedStageIds);
  if (!hasSage(player)) return null;
  const rank = Math.max(player.skillRanks["great-sage"] ?? 0, player.skillRanks.raphael ?? 0);
  const tips = sageAdvice(player, cleared, rank);
  return <details aria-label="Consejos del Gran Sabio" className="sk-panel group p-3">
    <summary className="flex cursor-pointer items-center gap-2 font-semibold text-violet-100"><KindIcon kind="mind" size={20} className="text-fuchsia-300" />Consejos del Gran Sabio <span className="text-xs font-normal text-slate-300">({tips.length})</span></summary>
    <p className="mt-2 text-xs text-slate-300">Análisis de tu personaje. Sube el rango del Gran Sabio para desbloquear más recomendaciones.</p>
    <ul className="mt-3 grid gap-2 md:grid-cols-2">
      {tips.map((tip) => <li key={tip.title} className="rounded-lg bg-slate-950/60 p-3 text-xs text-slate-300"><span className="font-semibold text-white">{tip.title}: </span>{tip.text}</li>)}
    </ul>
  </details>;
}
