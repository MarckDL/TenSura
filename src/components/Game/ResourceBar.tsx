import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";

export function ResourceBar() {
  const level = usePlayerStore((state) => state.player.level);
  const souls = usePlayerStore((state) => state.player.souls);
  const magicules = useCityStore((state) => state.magicules);
  return (
    <p className="ml-auto flex flex-wrap gap-x-4 text-sm text-slate-300" aria-label="Recursos">
      <span>Nivel <b className="tabular-nums text-white">{level}</b></span>
      <span>Almas <b className="tabular-nums text-white">{formatDecimal(souls)}</b></span>
      <span>Magículas <b className="tabular-nums text-white">{Math.floor(magicules)}</b></span>
    </p>
  );
}
