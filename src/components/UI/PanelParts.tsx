import type { ReactNode } from "react";
import type { DecimalSource } from "break_eternity.js";
import type { EquipmentSlot } from "../../types/game";
import { decimal } from "../../utils/decimal";
import { MaterialTip } from "./MaterialTip";

// Número con separador de miles (es-ES); desde 100 000 se abrevia (1,2 M) para que los chips no se desborden.
const grouped = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" as unknown as boolean });
const compact = new Intl.NumberFormat("es-ES", { notation: "compact", maximumFractionDigits: 1 });
export const fmt = (value: DecimalSource): string => {
  const d = decimal(value);
  if (!d.lt(1e15)) return d.toString();
  const n = Math.floor(d.toNumber());
  return n >= 100_000 ? compact.format(n) : grouped.format(n);
};

export const slotLabel: Record<EquipmentSlot, string> = { weapon: "Arma", armor: "Armadura", accessory: "Accesorio" };

// Chip de requisito/coste: ✓ verde si se cumple, ✗ rojo si no (el texto va en un solo nodo para lectores de pantalla).
// material: nombre del material del chip; añade el globo «dónde conseguirlo» (MaterialTip) sin cambiar el texto.
export const Chip = ({ ok, children, material }: { ok: boolean; children: ReactNode; material?: string }) => {
  const className = `inline-flex items-center rounded border px-2 py-0.5 text-xs leading-5 ${ok ? "border-emerald-500/40 bg-emerald-950/70 text-emerald-200" : "border-rose-500/40 bg-rose-950/70 text-rose-200"}`;
  const body = <>{ok ? "✓" : "✗"}&nbsp;{children}</>;
  return material ? <MaterialTip name={material} className={className}>{body}</MaterialTip> : <span className={className}>{body}</span>;
};

export const ChipList = ({ label, children }: { label: string; children: ReactNode }) => <div role="group" aria-label={label} className="flex flex-wrap gap-1">{children}</div>;

// Cinta informativa bajo las pestañas de un panel.
export const Banner = ({ icon, children, tone = "border-cyan-400/30 bg-cyan-400/5 text-slate-200" }: { icon?: ReactNode; children: ReactNode; tone?: string }) => (
  <p className={`flex items-start gap-2 rounded-md border px-3 py-2 text-xs ${tone}`}>{icon && <span aria-hidden="true" className="mt-px shrink-0">{icon}</span>}<span>{children}</span></p>
);

// Columna con título; solo scrollea por dentro cuando hay dos columnas (lg), así en móvil no hay doble scroll.
// wide: la columna ocupa todo el ancho y reparte sus tarjetas en rejilla de 2 columnas (1 en móvil), sin scroll interno.
export const Column = ({ title, aside, children, className = "", wide = false }: { title: string; aside?: ReactNode; children: ReactNode; className?: string; wide?: boolean }) => (
  <section aria-label={title} className={`min-w-0 ${className}`}>
    <h4 className="mb-2 flex items-baseline justify-between gap-2 text-xs font-bold uppercase tracking-wider text-cyan-100"><span>{title}</span>{aside && <span className="font-normal normal-case tracking-normal text-slate-300">{aside}</span>}</h4>
    <div className={wide ? "grid gap-3 md:grid-cols-2 [&>p]:md:col-span-2" : "space-y-2 lg:max-h-[34rem] lg:overflow-y-auto lg:pr-1"}>{children}</div>
  </section>
);

// Estado vacío común.
export const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-md border border-dashed border-slate-700 px-3 py-4 text-center text-xs text-slate-300">{children}</p>;

export const goldButton = "rounded-md bg-amber-300 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-300 disabled:ring-1 disabled:ring-inset disabled:ring-slate-600";
