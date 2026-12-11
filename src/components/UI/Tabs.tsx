import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";

export type TabItem<T extends string> = { id: T; label: string; badge?: number; icon?: ReactNode };

type Props<T extends string> = {
  label: string;
  tabs: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  children: ReactNode;
  tone?: string; // clases del tab activo
  header?: ReactNode; // bloque fijo sobre las pestañas (con sticky)
  sticky?: boolean; // deja header + pestañas pegados bajo la navegación
};

// Pestañas accesibles: role=tablist, flechas/Inicio/Fin y un único tabpanel.
export function Tabs<T extends string>({ label, tabs, value, onChange, children, tone = "bg-emerald-300 text-slate-950", header, sticky = false }: Props<T>) {
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (event: KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const next = event.key === "ArrowRight" ? (index === last ? 0 : index + 1) : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1) : event.key === "Home" ? 0 : event.key === "End" ? last : null;
    if (next === null) return;
    event.preventDefault();
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };
  return (
    <div>
      <div className={sticky ? "sticky top-[3.25rem] z-[5] -mx-1 bg-slate-950/95 px-1 pt-1 backdrop-blur" : undefined}>
      {header}
      <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-slate-800 pb-2">
        {tabs.map((tab, index) => {
          const active = tab.id === value;
          return (
            <button key={tab.id} ref={(node) => { refs.current[index] = node; }} type="button" role="tab" id={`${base}-t-${tab.id}`} aria-selected={active} aria-controls={`${base}-p`}
              tabIndex={active ? 0 : -1} title={tab.label} onClick={() => onChange(tab.id)} onKeyDown={(event) => onKey(event, index)}
              className={`shrink-0 min-h-10 rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${active ? tone : "text-slate-300 hover:bg-slate-800"}`}>
              {tab.icon ? <span className="inline-flex items-center gap-1.5"><span aria-hidden="true">{tab.icon}</span><span className="sr-only sm:not-sr-only">{tab.label}</span></span> : tab.label}
              {tab.badge !== undefined && tab.badge > 0 && <span className="ml-1.5 rounded-full bg-slate-950/70 px-1.5 text-[11px] tabular-nums text-amber-200">{tab.badge}</span>}
            </button>
          );
        })}
      </div>
      </div>
      <div role="tabpanel" id={`${base}-p`} aria-labelledby={`${base}-t-${value}`} className="pt-4">{children}</div>
    </div>
  );
}
