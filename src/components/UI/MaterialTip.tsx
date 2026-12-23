import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { materialSources } from "../../data/materialSources";
import { usePlayerStore } from "../../store/usePlayerStore";
import { fmt } from "./PanelParts";

const MARGIN = 8;

// Envuelve el nombre (o el chip) de un material: al pasar el ratón, enfocar con teclado o tocar muestra dónde conseguirlo y cuántos tienes.
// Siempre disponible (no requiere Gran Sabio). El globo solo existe en el DOM mientras está abierto, así no altera los textos de los chips.
export function MaterialTip({ name, as: Tag = "span", className = "", children }: { name: string; as?: "span" | "li"; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ left: MARGIN, top: MARGIN });
  const id = useId();
  const anchor = useRef<HTMLElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const owned = usePlayerStore((state) => state.player.materials[name]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    const onOutside = (event: Event) => { if (!anchor.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("touchstart", onOutside);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("touchstart", onOutside); };
  }, [open]);

  // Debajo del elemento; arriba si no cabe; sin salirse de la pantalla.
  useLayoutEffect(() => {
    if (!open || !anchor.current || !tip.current) return;
    const a = anchor.current.getBoundingClientRect();
    const t = tip.current.getBoundingClientRect();
    const left = Math.max(MARGIN, Math.min(a.left, window.innerWidth - t.width - MARGIN));
    const top = a.bottom + 6 + t.height > window.innerHeight - MARGIN ? Math.max(MARGIN, a.top - 6 - t.height) : a.bottom + 6;
    setPos({ left, top });
  }, [open]);

  return (
    <>
      <Tag
        ref={anchor as never}
        tabIndex={0}
        aria-describedby={open ? id : undefined}
        className={`${className} cursor-help decoration-dotted underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300`}
        onMouseEnter={() => { if (!touched.current) setOpen(true); }}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onTouchStart={() => { touched.current = true; }}
        onClick={() => { if (touched.current) { touched.current = false; setOpen((value) => !value); } }}
      >{children}</Tag>
      {open && createPortal(
        <div ref={tip} id={id} role="tooltip" style={{ left: pos.left, top: pos.top, maxWidth: 280 }} className="pointer-events-none fixed z-[100] rounded-md border border-cyan-300/60 bg-slate-950 px-3 py-2 text-xs leading-5 text-slate-100 shadow-lg shadow-black/60">
          <p className="font-semibold text-cyan-100">{name}</p>
          <p className="mt-0.5">{materialSources(name)}</p>
          <p className="mt-1 text-amber-200">Tú tienes {fmt(owned ?? 0)}</p>
        </div>,
        document.body,
      )}
    </>
  );
}
