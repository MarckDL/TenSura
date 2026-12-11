import { StatIcon } from "../icons/NavIcons";
import { PlusIcon } from "../icons/UiIcons";

type StatCardProps = {
  label: string;
  value: string;
  statKey?: string; // icono de la estadística (hp, mp, str, mag, def, spd)
  automaticValue?: string;
  allocated?: number;
  canAllocate?: boolean;
  onAllocate?: () => void;
  help?: string;
};

export function StatCard({ label, value, statKey, automaticValue, allocated, canAllocate, onAllocate, help }: StatCardProps) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-700 bg-slate-900/70 p-4 transition-colors hover:border-cyan-400/40">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-cyan-200">{statKey && <span className="text-cyan-300"><StatIcon stat={statKey} size={18} /></span>}{label}</p>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-white">{value}</p>
        </div>
        {onAllocate && <button type="button" onClick={onAllocate} disabled={!canAllocate} aria-label={`Asignar punto a ${label}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-cyan-400 text-slate-950 transition hover:bg-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400"><PlusIcon size={20} /></button>}
      </div>
      {help && <p className="mt-2 text-xs text-slate-200">{help}</p>}
      {automaticValue !== undefined && <p className="mt-auto pt-3 text-xs tabular-nums text-slate-300">Racial: {automaticValue} • Manual: +{allocated ?? 0}</p>}
    </div>
  );
}
