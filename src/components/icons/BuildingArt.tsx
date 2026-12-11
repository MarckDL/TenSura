import type { ReactElement } from "react";
import type { BuildingId } from "../../data/buildings";

type Props = { className?: string };
const frame = (id: string, defs: ReactElement, body: ReactElement, className?: string) => (
  <svg viewBox="0 0 160 110" className={className} role="img" aria-hidden="true" focusable="false">
    <defs>{defs}</defs>
    <ellipse cx="80" cy="102" rx="62" ry="6" fill="#020617" opacity=".5" />
    {body}
  </svg>
);

// Salón de piedra con tejado azul.
export const CouncilHallArt = ({ className }: Props) => frame("ch",
  <><linearGradient id="ch-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#94a3b8" /><stop offset="1" stopColor="#475569" /></linearGradient>
    <linearGradient id="ch-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#1d4ed8" /></linearGradient>
    <radialGradient id="ch-l" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fde68a" /><stop offset="1" stopColor="#f59e0b" /></radialGradient></>,
  <>
    <rect x="22" y="50" width="116" height="48" fill="url(#ch-w)" stroke="#334155" />
    {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="22" x2="138" y1={58 + i * 9} y2={58 + i * 9} stroke="#334155" opacity=".5" />)}
    <path d="M14 52 80 14l66 38z" fill="url(#ch-r)" stroke="#1e3a8a" strokeWidth="1.5" />
    <path d="M80 14v38M47 33v19M113 33v19" stroke="#1e3a8a" opacity=".5" />
    <rect x="66" y="66" width="28" height="32"  fill="#1e293b" /><path d="M66 82a14 14 0 0 1 28 0v16H66z" fill="#1e293b" stroke="#0f172a" />
    <circle cx="80" cy="84" r="5" fill="url(#ch-l)" opacity=".8" />
    {[34, 112].map((x) => <rect key={x} x={x} y="64" width="14" height="16" fill="url(#ch-l)" stroke="#334155" />)}
    <path d="M80 14V4l9 3-9 3" fill="#38bdf8" stroke="#0369a1" />
  </>, className);

// Forja con yunque y brasas.
export const ForgeArt = ({ className }: Props) => frame("fg",
  <><linearGradient id="fg-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#78716c" /><stop offset="1" stopColor="#44403c" /></linearGradient>
    <radialGradient id="fg-f" cx=".5" cy=".7" r=".6"><stop offset="0" stopColor="#fef08a" /><stop offset=".5" stopColor="#fb923c" /><stop offset="1" stopColor="#b91c1c" /></radialGradient></>,
  <>
    <rect x="20" y="48" width="84" height="50" fill="url(#fg-w)" stroke="#292524" />
    <path d="M14 50 62 22l48 28z" fill="#57534e" stroke="#292524" />
    <rect x="86" y="10" width="14" height="30" fill="#57534e" stroke="#292524" />
    <circle cx="93" cy="8" r="4" fill="#94a3b8" opacity=".5" /><circle cx="97" cy="1" r="3" fill="#94a3b8" opacity=".3" />
    <path d="M36 98V70a16 16 0 0 1 32 0v28z" fill="#1c1917" /><path d="M42 98V76a10 10 0 0 1 20 0v22z" fill="url(#fg-f)" />
    <path d="M104 86h42l-6 6h-8v6h-14v-6h-8z" fill="#475569" stroke="#0f172a" /><path d="M104 86h30l6-6h-36z" fill="#64748b" stroke="#0f172a" />
    {[[112, 76], [124, 70], [132, 78], [108, 64]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.5 : 2} fill="#fb923c" />)}
  </>, className);

// Torre de cristal con runas.
export const CrystalTowerArt = ({ className }: Props) => frame("ct",
  <><linearGradient id="ct-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e0f2fe" /><stop offset=".5" stopColor="#38bdf8" /><stop offset="1" stopColor="#6d28d9" /></linearGradient>
    <linearGradient id="ct-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6366f1" /><stop offset="1" stopColor="#312e81" /></linearGradient></>,
  <>
    <path d="M52 98 60 46h40l8 52z" fill="url(#ct-b)" stroke="#1e1b4b" />
    <path d="M80 4 98 30 80 52 62 30z" fill="url(#ct-c)" stroke="#bae6fd" />
    <path d="M80 4v48M62 30h36" stroke="#fff" opacity=".4" />
    {["M72 62l8 6-8 6", "M88 62v12", "M70 82h20", "M76 90l4 4 4-4"].map((d) => <path key={d} d={d} fill="none" stroke="#a5f3fc" strokeWidth="2" strokeLinecap="round" />)}
    <path d="M40 98l10-22 10 22zM100 98l10-18 10 18z" fill="url(#ct-c)" opacity=".7" stroke="#bae6fd" />
    {[[30, 40], [130, 36], [124, 66], [38, 70]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" fill="#a5f3fc" />)}
  </>, className);

// Invernadero con plantas luminosas.
export const GreenhouseArt = ({ className }: Props) => frame("gh",
  <><linearGradient id="gh-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#99f6e4" stopOpacity=".5" /><stop offset="1" stopColor="#0f766e" stopOpacity=".5" /></linearGradient>
    <radialGradient id="gh-p" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#d9f99d" /><stop offset="1" stopColor="#22c55e" /></radialGradient></>,
  <>
    <path d="M18 98V56L80 14l62 42v42z" fill="url(#gh-g)" stroke="#5eead4" strokeWidth="1.5" />
    <path d="M18 56h124M50 98V40M80 98V14M110 98V40" stroke="#5eead4" opacity=".6" />
    {[[34, 86], [64, 90], [96, 88], [126, 86]].map(([x, y], i) => <g key={i}><path d={`M${x} ${y + 10}V${y - 10}`} stroke="#15803d" strokeWidth="2" /><ellipse cx={x - 6} cy={y - 6} rx="7" ry="4" fill="#22c55e" transform={`rotate(-30 ${x - 6} ${y - 6})`} /><ellipse cx={x + 6} cy={y - 10} rx="7" ry="4" fill="#4ade80" transform={`rotate(30 ${x + 6} ${y - 10})`} /><circle cx={x} cy={y - 14} r="4" fill="url(#gh-p)" /></g>)}
    <rect x="14" y="96" width="132" height="6" rx="2" fill="#44403c" />
  </>, className);

export const buildingArt: Record<BuildingId, (p: Props) => ReactElement> = {
  "council-hall": CouncilHallArt, forge: ForgeArt, "skill-workshop": CrystalTowerArt, garden: GreenhouseArt,
};
