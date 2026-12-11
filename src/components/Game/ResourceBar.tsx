import { useCityStore } from "../../store/useCityStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";
import { experienceToNextLevel } from "../../utils/progression";
import { MagiculeOrbIcon, SoulFlameIcon } from "../icons/NavIcons";

const chip = "flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-slate-950/60 px-3 py-1.5 text-sm text-slate-200";

export function ResourceBar() {
  const level = usePlayerStore((state) => state.player.level);
  const experience = usePlayerStore((state) => state.player.experience);
  const souls = usePlayerStore((state) => state.player.souls);
  const magicules = useCityStore((state) => state.magicules);
  const pct = Math.max(0, Math.min(100, experience.div(experienceToNextLevel(level)).toNumber() * 100)) || 0;
  return (
    <ul className="flex flex-wrap items-center justify-end gap-2" aria-label="Recursos">
      <li className={`${chip} flex-col !items-stretch !gap-1`}>
        <span>Nivel <b className="tabular-nums text-white">{level}</b></span>
        <span role="progressbar" aria-label="Experiencia" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} className="block h-1 w-20 overflow-hidden rounded-full bg-slate-700">
          <span className="block h-full bg-cyan-300" style={{ width: `${pct}%` }} />
        </span>
      </li>
      <li className={chip}><SoulFlameIcon size={22} /><span>Almas <b className="tabular-nums text-white">{formatDecimal(souls)}</b></span></li>
      <li className={chip}><MagiculeOrbIcon size={22} /><span>Magículas <b className="tabular-nums text-white">{Math.floor(magicules)}</b></span></li>
    </ul>
  );
}
