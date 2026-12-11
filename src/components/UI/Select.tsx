import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type SelectOption = { value: string; label: string; hint?: string };

type Props = {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  id?: string; // permite enlazar un <label htmlFor>
  "aria-label"?: string;
  className?: string;
};

// Desplegable propio (combobox + listbox) con teclado: flechas, Inicio/Fin, Intro/Espacio, Esc y letra inicial.
export function Select({ value, options, onChange, id, className = "", "aria-label": ariaLabel }: Props) {
  const auto = useId();
  const uid = id ?? auto;
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const current = Math.max(0, options.findIndex((option) => option.value === value));
  const [active, setActive] = useState(current);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  useEffect(() => { if (open) document.getElementById(`${uid}-o${active}`)?.scrollIntoView?.({ block: "nearest" }); }, [open, active, uid]);

  const choose = (index: number) => { onChange(options[index].value); setOpen(false); };
  const toggle = () => { setActive(current); setOpen(!open); };
  const onKey = (event: KeyboardEvent) => {
    const last = options.length - 1;
    if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); return; }
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (open) choose(active); else toggle(); return; }
    const move = event.key === "ArrowDown" ? Math.min(last, (open ? active : current) + 1) : event.key === "ArrowUp" ? Math.max(0, (open ? active : current) - 1) : event.key === "Home" ? 0 : event.key === "End" ? last : null;
    if (move !== null) { event.preventDefault(); if (!open) { setActive(move); setOpen(true); } else setActive(move); return; }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      const from = open ? active : current;
      const hit = [...options.slice(from + 1), ...options.slice(0, from + 1)].find((option) => option.label.toLowerCase().startsWith(event.key.toLowerCase()));
      if (hit) { setActive(options.indexOf(hit)); setOpen(true); }
    }
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <button type="button" id={uid} role="combobox" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${uid}-list`} aria-activedescendant={open ? `${uid}-o${active}` : undefined}
        onClick={toggle} onKeyDown={onKey}
        className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-cyan-400/35 bg-slate-950/80 px-3 py-1.5 text-left text-sm text-slate-100 transition hover:border-sky-300/70 hover:bg-slate-900 focus-visible:border-cyan-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cyan-400/25">
        <span className="min-w-0 truncate">{options[current]?.label}</span>
        <svg aria-hidden="true" viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 text-sky-300 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 7.5l5 5 5-5" /></svg>
      </button>
      {open && (
        <ul id={`${uid}-list`} role="listbox" aria-label={ariaLabel} className="absolute left-0 right-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-lg border border-cyan-400/50 bg-[#0a1226] p-1 shadow-[0_12px_32px_rgba(0,0,0,0.6),0_0_16px_rgba(34,211,238,0.15)]">
          {options.map((option, index) => (
            <li key={option.value} id={`${uid}-o${index}`} role="option" aria-selected={option.value === value} onPointerEnter={() => setActive(index)} onClick={() => choose(index)}
              className={`flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-1.5 text-sm ${index === active ? "bg-cyan-400/20 text-white" : "text-slate-200"} ${option.value === value ? "font-semibold" : ""}`}>
              <span className="min-w-0">{option.label}{option.hint && <span className="block text-xs font-normal text-slate-300">{option.hint}</span>}</span>
              {option.value === value && <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-cyan-300" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10.5l4 4 8-9" /></svg>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
