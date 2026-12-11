export type PlotStage = "empty" | "seed" | "sprout" | "growing" | "ready";

// Ilustración de un bancal por etapa (SVG propio, decorativo). Tierra + planta; «ready» añade destello.
export function PlotArt({ stage, className }: { stage: PlotStage; className?: string }) {
  return (
    <svg viewBox="0 0 120 80" className={className} aria-hidden="true" focusable="false">
      {stage === "ready" && <circle cx="60" cy="38" r="30" fill="#fde68a" className="glow" opacity=".25" />}
      <ellipse cx="60" cy="66" rx="50" ry="11" fill="#3b2a1c" />
      <ellipse cx="60" cy="63" rx="46" ry="9" fill="#5a3f27" />
      <path d="M22 63q10-3 20 0M52 66q12-3 24 0M80 62q8-2 16 0" stroke="#3b2a1c" strokeWidth="2" fill="none" strokeLinecap="round" />
      {stage === "seed" && <ellipse cx="60" cy="60" rx="5" ry="3.5" fill="#d6b27a" stroke="#8a6a3a" />}
      {stage === "sprout" && <g className="sway" stroke="#86efac" strokeWidth="3" strokeLinecap="round" fill="none"><path d="M60 62V48" /><path d="M60 52q-9-1-11-9 9 0 11 9z" fill="#4ade80" /><path d="M60 50q8-1 10-8-8 0-10 8z" fill="#22c55e" /></g>}
      {stage === "growing" && <g className="sway" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" fill="none"><path d="M60 62V34M50 62V44M70 62V42" /><path d="M60 44q-14-2-17-14 13 1 17 14z" fill="#22c55e" /><path d="M60 40q13-2 16-14-13 0-16 14z" fill="#4ade80" /><path d="M50 52q-9 0-11-9 9 0 11 9z" fill="#16a34a" /><path d="M70 50q9 0 11-9-9 0-11 9z" fill="#22c55e" /></g>}
      {stage === "ready" && <g className="sway" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" fill="none"><path d="M60 62V26M48 62V38M72 62V36" /><path d="M60 40q-15-2-18-15 14 1 18 15z" fill="#22c55e" /><path d="M60 34q14-2 17-15-14 0-17 15z" fill="#4ade80" /><path d="M48 50q-10 0-12-10 10 0 12 10z" fill="#16a34a" /><path d="M72 48q10 0 12-10-10 0-12 10z" fill="#22c55e" /><circle cx="60" cy="22" r="4" fill="#fde047" stroke="#facc15" /><circle cx="46" cy="34" r="3" fill="#fde047" stroke="#facc15" /><circle cx="74" cy="32" r="3" fill="#fde047" stroke="#facc15" /></g>}
      {stage === "ready" && <g fill="#fef9c3"><path d="M26 22l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" className="glow" /><path d="M96 16l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z" className="glow" /></g>}
    </svg>
  );
}
