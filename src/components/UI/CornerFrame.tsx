import type { ReactNode } from "react";

const corner = "pointer-events-none absolute h-3.5 w-3.5 border-cyan-200";

// Marco reutilizable: borde cian con esquinas decoradas (puramente visual).
export function CornerFrame({ children, className = "", as: Tag = "div", ...rest }: { children: ReactNode; className?: string; as?: "div" | "article" | "section" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`relative rounded-md border border-cyan-400/40 bg-slate-950/70 shadow-[0_0_18px_rgba(34,211,238,0.12)] ${className}`} {...rest}>
      <span aria-hidden="true" className={`${corner} -left-px -top-px rounded-tl-md border-l-2 border-t-2`} />
      <span aria-hidden="true" className={`${corner} -right-px -top-px rounded-tr-md border-r-2 border-t-2`} />
      <span aria-hidden="true" className={`${corner} -bottom-px -left-px rounded-bl-md border-b-2 border-l-2`} />
      <span aria-hidden="true" className={`${corner} -bottom-px -right-px rounded-br-md border-b-2 border-r-2`} />
      {children}
    </Tag>
  );
}
