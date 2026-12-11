import type { ReactNode } from "react";
import { playerShape } from "../../arena/actorShapes";
import type { ShapeKind } from "../../arena/shapes";
import { allRacesById } from "../../data/allRaces";

const tierStyle: Record<string, { label: string; border: string; text: string }> = {
  common: { label: "Común", border: "border-slate-400/50", text: "text-slate-200" },
  uncommon: { label: "Poco común", border: "border-emerald-400/60", text: "text-emerald-200" },
  rare: { label: "Rara", border: "border-sky-400/60", text: "text-sky-200" },
  exceptional: { label: "Excepcional", border: "border-violet-400/70", text: "text-violet-200" },
  mythic: { label: "Mítica", border: "border-amber-300/80", text: "text-amber-200" },
};

const shade = (hex: string, factor: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const c = (shift: number) => Math.min(255, Math.round(((n >> shift) & 255) * factor));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};

// Equivalente SVG de drawShape (src/arena/shapes.ts): (0,0) = pies, mirando a la derecha (f = 1).
const silhouette = (kind: ShapeKind, w: number, h: number, color: string): ReactNode => {
  const f = 1;
  const dark = shade(color, 0.6);
  const light = shade(color, 1.15);
  switch (kind) {
    case "slime":
      return <><ellipse cx={0} cy={-h * 0.45} rx={w / 2} ry={h * 0.45} fill={color} /><rect x={-w / 2} y={-h * 0.2} width={w} height={h * 0.2} rx={6} fill={color} /><ellipse cx={-w * 0.18} cy={-h * 0.68} rx={w * 0.14} ry={h * 0.1} fill="#fff" opacity={0.35} /><circle cx={w * 0.1 - 6} cy={-h * 0.5} r={3} fill="#0f172a" /><circle cx={w * 0.1 + 8} cy={-h * 0.5} r={3} fill="#0f172a" /></>;
    case "goblin":
      return <><rect x={-w * 0.32} y={-h * 0.62} width={w * 0.64} height={h * 0.62} rx={5} fill={color} /><circle cx={0} cy={-h * 0.8} r={h * 0.2} fill={color} /><polygon points={`${-h * 0.18},${-h * 0.85} ${-h * 0.42},${-h * 0.8} ${-h * 0.2},${-h * 0.7}`} fill={color} /><polygon points={`${h * 0.18},${-h * 0.85} ${h * 0.42},${-h * 0.8} ${h * 0.2},${-h * 0.7}`} fill={color} /><circle cx={5} cy={-h * 0.82} r={3} fill="#fef08a" /><line x1={w * 0.4} y1={-h * 0.3} x2={w * 0.75} y2={-h * 0.75} stroke="#78350f" strokeWidth={4} /></>;
    case "wolf":
      return <><rect x={-w * 0.4} y={-h * 0.72} width={w * 0.8} height={h * 0.45} rx={8} fill={color} />{[-0.34, -0.14, 0.14, 0.34].map((lx) => <rect key={lx} x={lx * w - 3} y={-h * 0.3} width={6} height={h * 0.3} fill={dark} />)}<rect x={f * w * 0.28 - w * 0.17} y={-h * 0.92} width={w * 0.34} height={h * 0.36} rx={6} fill={color} /><polygon points={`${w * 0.5},${-h * 0.8} ${w * 0.5},${-h * 0.62} ${w * 0.68},${-h * 0.64}`} fill={color} /><polygon points={`${w * 0.2},${-h * 0.9} ${w * 0.3},${-h * 0.9} ${w * 0.26},${-h * 1.08}`} fill={color} /><polygon points={`${-w * 0.4},${-h * 0.7} ${-w * 0.4},${-h * 0.55} ${-w * 0.62},${-h * 0.4}`} fill={color} /><circle cx={w * 0.36} cy={-h * 0.78} r={2.5} fill="#fde047" /></>;
    case "skeleton":
      return <><circle cx={0} cy={-h * 0.86} r={h * 0.14} fill={color} /><rect x={-2} y={-h * 0.72} width={4} height={h * 0.34} fill={color} />{[0.68, 0.58, 0.48].map((ry) => <rect key={ry} x={-w * 0.28} y={-h * ry} width={w * 0.56} height={3} fill={color} />)}<rect x={-w * 0.2} y={-h * 0.38} width={4} height={h * 0.38} fill={color} /><rect x={w * 0.2 - 4} y={-h * 0.38} width={4} height={h * 0.38} fill={color} /><circle cx={-4} cy={-h * 0.87} r={2.5} fill="#0f172a" /><circle cx={4} cy={-h * 0.87} r={2.5} fill="#0f172a" /><line x1={w * 0.4} y1={-h * 0.5} x2={w * 0.7} y2={-h * 0.8} stroke="#94a3b8" strokeWidth={3} /></>;
    case "orc":
      return <><rect x={-w * 0.5} y={-h * 0.7} width={w} height={h * 0.7} rx={8} fill={color} /><rect x={-w * 0.28} y={-h} width={w * 0.56} height={h * 0.34} rx={6} fill={light} /><polygon points={`4,${-h * 0.68} 11,${-h * 0.68} 8,${-h * 0.8}`} fill="#fef9c3" /><polygon points={`-6,${-h * 0.68} -13,${-h * 0.68} -9,${-h * 0.8}`} fill="#fef9c3" /><circle cx={6} cy={-h * 0.88} r={3} fill="#ef4444" /><circle cx={-6} cy={-h * 0.88} r={3} fill="#ef4444" /></>;
    case "lizard":
      return <><rect x={-w * 0.3} y={-h * 0.65} width={w * 0.6} height={h * 0.65} rx={6} fill={color} /><rect x={w * 0.05 - w * 0.2} y={-h} width={w * 0.4} height={h * 0.3} rx={6} fill={shade(color, 1.1)} /><polygon points={`${w * 0.25},${-h * 0.95} ${w * 0.25},${-h * 0.78} ${w * 0.55},${-h * 0.85}`} fill={color} /><polygon points={`${-w * 0.3},${-h * 0.2} ${-w * 0.3},${-h * 0.05} ${-w * 0.75},0`} fill={color} /><circle cx={w * 0.2} cy={-h * 0.88} r={3} fill="#fde047" /></>;
    case "spider": {
      const legs = [0, 1, 2, 3].flatMap((i) => [
        [-(w * 0.5 + i * 3) + i * 8, -h * 0.9 + i * 5], [w * 0.5 + i * 3 - i * 8, -h * 0.9 + i * 5],
      ].map(([x2, y2], k) => <g key={`${i}-${k}`}><line x1={w * 0.15 - i * w * 0.12} y1={-h * 0.55} x2={x2} y2={y2} stroke={dark} strokeWidth={3} /><line x1={k ? w * 0.5 - i * 8 : -w * 0.5 + i * 8} y1={-h * 0.9 + i * 5} x2={k ? w * 0.55 - i * 8 : -w * 0.55 + i * 8} y2={0} stroke={dark} strokeWidth={3} /></g>));
      return <>{legs}<ellipse cx={-w * 0.1} cy={-h * 0.55} rx={w * 0.25} ry={h * 0.3} fill={color} /><circle cx={w * 0.22} cy={-h * 0.55} r={h * 0.2} fill={color} /><circle cx={w * 0.28} cy={-h * 0.6} r={2.5} fill="#ef4444" /><circle cx={w * 0.28} cy={-h * 0.5} r={2.5} fill="#ef4444" /></>;
    }
    case "snake":
      return <>{Array.from({ length: 9 }, (_, i) => { const t = i / 8; return <circle key={i} cx={-w * (0.5 - t)} cy={-h * 0.5 + Math.sin(t * Math.PI * 3) * h * 0.25} r={h * (0.28 - 0.1 * (1 - t))} fill={color} />; })}<circle cx={w * 0.46} cy={-h * 0.55} r={2.5} fill="#ef4444" /></>;
    default: // hero: también es la silueta de reserva para el resto de razas
      return <><rect x={-w * 0.3} y={-h * 0.62} width={w * 0.6} height={h * 0.62} rx={6} fill={color} /><circle cx={0} cy={-h * 0.8} r={h * 0.17} fill={color} /><rect x={-w * 0.22} y={-h * 0.3} width={6} height={h * 0.3} fill={dark} /><rect x={w * 0.22 - 6} y={-h * 0.3} width={6} height={h * 0.3} fill={dark} /><circle cx={5} cy={-h * 0.82} r={3} fill="#fff" /><line x1={w * 0.4} y1={-h * 0.45} x2={w * 0.85} y2={-h * 0.85} stroke="#e2e8f0" strokeWidth={4} /></>;
  }
};

// `golden` = tarjeta de retrato grande con marco dorado (pantalla de Personaje).
export function RaceAvatar({ raceId, golden = false }: { raceId: string; golden?: boolean }) {
  const race = allRacesById[raceId];
  const shape = playerShape(raceId);
  const style = tierStyle[race?.tier ?? "common"] ?? tierStyle.common;
  const scale = 78 / Math.max(shape.w, shape.h, 40);
  return (
    <figure data-testid="race-avatar" data-kind={shape.kind} className={`flex shrink-0 flex-col items-center rounded-xl border-2 p-2 ${golden ? "w-44 border-amber-300 bg-gradient-to-b from-indigo-950 to-slate-950 p-3 shadow-[0_0_20px_rgba(252,211,77,0.25)] ring-1 ring-amber-200/30 ring-offset-2 ring-offset-slate-950" : `w-36 bg-slate-950/70 ${style.border}`}`}>
      <svg viewBox="-60 -100 120 110" role="img" aria-label={`Silueta de ${race?.name ?? raceId}`} className={golden ? "h-36 w-full" : "h-28 w-full"}>
        <g transform={`scale(${scale})`}>{silhouette(shape.kind, shape.w, shape.h, shape.color)}</g>
      </svg>
      <figcaption className="mt-1 text-center text-xs">
        <b className="block text-white">{race?.name ?? raceId}</b>
        <span className={style.text}>{style.label}</span>
      </figcaption>
    </figure>
  );
}
