import { useRef, type KeyboardEvent } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "../icons/UiIcons";

// Carrusel horizontal de capítulos: pestañas con flechas ‹ ›, scroll táctil y el seleccionado con borde dorado.
export function ChapterCarousel<T extends { chapter: number; name: string; stages: { length: number } }>({ items, value, doneBy, onChange, unit = "completadas" }: { items: T[]; value: number; doneBy: (chapter: T) => number; onChange: (chapter: number) => void; unit?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const scrollBy = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * (track.current.clientWidth * 0.8) });
  const onKey = (event: KeyboardEvent, index: number) => {
    const last = items.length - 1;
    const next = event.key === "ArrowRight" ? Math.min(last, index + 1) : event.key === "ArrowLeft" ? Math.max(0, index - 1) : event.key === "Home" ? 0 : event.key === "End" ? last : null;
    if (next === null) return;
    event.preventDefault();
    onChange(items[next].chapter);
    refs.current[next]?.focus();
  };
  const arrow = "hidden h-9 w-9 shrink-0 items-center justify-center self-center rounded-full border border-slate-600 text-slate-100 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 sm:inline-flex";
  return (
    <div className="flex items-stretch gap-2">
      <button type="button" aria-label="Capítulos anteriores" onClick={() => scrollBy(-1)} className={arrow}><ChevronLeftIcon size={18} /></button>
      <div ref={track} role="tablist" aria-label="Capítulos" className="flex min-w-0 flex-1 snap-x gap-2 overflow-x-auto scroll-smooth pb-2 motion-reduce:scroll-auto">
        {items.map((item, index) => {
          const active = item.chapter === value;
          const done = doneBy(item);
          return (
            <button key={item.chapter} ref={(node) => { refs.current[index] = node; }} type="button" role="tab" aria-selected={active} tabIndex={active ? 0 : -1} onClick={() => onChange(item.chapter)} onKeyDown={(event) => onKey(event, index)}
              className={`w-44 shrink-0 snap-start rounded-lg border-2 p-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${active ? "border-amber-300 bg-amber-300/10 shadow-[0_0_12px_rgba(252,211,77,0.25)]" : "border-slate-700 bg-slate-950/60 hover:border-slate-500"}`}>
              <span className={`block truncate text-sm font-bold ${active ? "text-amber-100" : "text-slate-100"}`}>{item.chapter}. {item.name}</span>
              <span className={`mt-0.5 block text-xs tabular-nums ${done === item.stages.length ? "text-emerald-300" : "text-slate-300"}`}>{done} / {item.stages.length} {unit}</span>
            </button>
          );
        })}
      </div>
      <button type="button" aria-label="Capítulos siguientes" onClick={() => scrollBy(1)} className={arrow}><ChevronRightIcon size={18} /></button>
    </div>
  );
}
