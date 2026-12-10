type StatCardProps = {
  label: string;
  value: string;
  automaticValue?: string;
  allocated?: number;
  canAllocate?: boolean;
  onAllocate?: () => void;
  help?: string;
};

export function StatCard({ label, value, automaticValue, allocated, canAllocate, onAllocate, help }: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-100">{value}</p>
        </div>
        {onAllocate && <button type="button" onClick={onAllocate} disabled={!canAllocate} aria-label={`Asignar punto a ${label}`} className="rounded-lg bg-emerald-400 px-3 py-1 text-lg font-black text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-30">+</button>}
      </div>
      {help && <p className="mt-2 text-xs text-slate-300">{help}</p>}
      {automaticValue !== undefined && <p className="mt-2 text-xs text-slate-400">Racial: {automaticValue} · Manual: +{allocated ?? 0}</p>}
    </div>
  );
}
