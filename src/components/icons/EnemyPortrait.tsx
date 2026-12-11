import type { ReactNode } from "react";
import { arenaEnemyDefs } from "../../data/arenaEnemies";
import type { ShapeKind } from "../../arena/shapes";

const shade = (hex: string, factor: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const c = (shift: number) => Math.min(255, Math.round(((n >> shift) & 255) * factor));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};

// Forma y color con que la arena dibuja a este enemigo (reserva: blob gris para ids sin definición).
export const enemyShape = (enemyId: string): { kind: ShapeKind; color: string } => arenaEnemyDefs[enemyId]?.shape ?? { kind: "blob", color: "#94a3b8" };

const eyes = (y: number, color = "#0f172a", dx = 7, r = 2.4): ReactNode => <><circle cx={32 - dx} cy={y} r={r} fill={color} /><circle cx={32 + dx} cy={y} r={r} fill={color} /></>;
const body = (c: string) => <path d="M6 64c2-12 12-16 26-16s24 4 26 16z" fill={shade(c, 0.6)} />;
const ear = (c: string, side: 1 | -1, h = 16) => <path d={`M${32 + side * 8} 24 ${32 + side * 16} ${24 - h} ${32 + side * 18} 28z`} fill={c} />;

// Busto original (hecho en código) por forma de la arena, con el color del enemigo: cabezas simples y reconocibles.
const bust = (kind: ShapeKind, c: string): ReactNode => {
  const dark = shade(c, 0.55);
  const light = shade(c, 1.25);
  switch (kind) {
    case "slime": case "blob": return <><path d="M32 10c8 10 20 16 20 32a20 20 0 0 1-40 0c0-16 12-22 20-32z" fill={c} /><ellipse cx="24" cy="28" rx="5" ry="3" fill="#fff" opacity=".4" />{eyes(40)}<path d="M26 47q6 4 12 0" stroke={dark} strokeWidth="2" fill="none" /></>;
    case "goblin": return <>{body(c)}<path d="M12 30 2 22l14-4zM52 30l10-8-14-4z" fill={c} /><circle cx="32" cy="32" r="16" fill={c} />{eyes(30, "#fde047", 7, 3)}<path d="M26 40q6 4 12 0" stroke={dark} strokeWidth="2" fill="none" /></>;
    case "wolf": case "beast": case "lycan": case "werewolf": return <>{body(c)}{ear(c, -1, 18)}{ear(c, 1, 18)}<path d="M16 28c0-10 8-14 16-14s16 4 16 14c0 8-6 18-16 22-10-4-16-14-16-22z" fill={c} /><path d="M24 40q8-4 16 0v8q-8 6-16 0z" fill={light} /><circle cx="32" cy="42" r="3" fill="#0f172a" />{eyes(30, "#fde047", 8, 2.6)}</>;
    case "panther": return <>{body(c)}{ear(c, -1, 12)}{ear(c, 1, 12)}<ellipse cx="32" cy="34" rx="16" ry="15" fill={c} /><path d="M24 42q8 6 16 0" stroke={light} strokeWidth="3" fill="none" />{eyes(31, "#fde047", 7, 3)}</>;
    case "rabbit": return <>{body(c)}<ellipse cx="23" cy="12" rx="5" ry="14" fill={c} /><ellipse cx="41" cy="12" rx="5" ry="14" fill={c} /><ellipse cx="23" cy="13" rx="2" ry="9" fill="#fbcfe8" /><circle cx="32" cy="36" r="15" fill={c} />{eyes(34)}<path d="M29 41h6l-3 3z" fill="#fda4af" /></>;
    case "bat": return <><path d="M2 14c10 2 18 8 22 16l-6 4-6-4-4 8-6-14zM62 14c-10 2-18 8-22 16l6 4 6-4 4 8 6-14z" fill={dark} /><path d="M24 22 22 8l8 8zM40 22l2-14-8 8z" fill={c} /><circle cx="32" cy="32" r="13" fill={c} />{eyes(30, "#fca5a5", 6, 2.6)}<path d="M28 39l2 4 2-4 2 4 2-4z" fill="#fff" /></>;
    case "skeleton": return <>{body("#94a3b8")}<path d="M32 8c-12 0-18 8-18 18 0 6 3 9 6 11v7h24v-7c3-2 6-5 6-11 0-10-6-18-18-18z" fill={c} /><ellipse cx="25" cy="27" rx="4.500" ry="5.500" fill="#0f172a" /><ellipse cx="39" cy="27" rx="4.500" ry="5.500" fill="#0f172a" /><path d="M30 36h4l-2 4zM26 44v6M32 44v6M38 44v6" stroke="#0f172a" strokeWidth="1.800" /></>;
    case "spider": return <><path d="M4 18 18 30M60 18 46 30M2 36l16-2M62 36 46 34M6 54l14-12M58 54 44 42" stroke={dark} strokeWidth="3" strokeLinecap="round" /><circle cx="32" cy="34" r="17" fill={c} /><path d="M32 20v8M24 24l3 6M40 24l-3 6" stroke={light} strokeWidth="2" /><circle cx="25" cy="36" r="3" fill="#ef4444" /><circle cx="39" cy="36" r="3" fill="#ef4444" /><circle cx="32" cy="41" r="2" fill="#ef4444" /></>;
    case "snake": return <><path d="M10 62c0-14 10-14 14-24s-2-18 10-22 18 8 12 16" stroke={c} strokeWidth="13" strokeLinecap="round" fill="none" /><ellipse cx="38" cy="28" rx="13" ry="10" fill={c} />{eyes(25, "#ef4444", 6, 2.4)}<path d="M38 38v8l-3 4M38 46l3 4" stroke="#ef4444" strokeWidth="2" fill="none" /></>;
    case "moth": return <><path d="M32 30C20 8 4 10 4 26c0 12 12 18 28 8zM32 30C44 8 60 10 60 26c0 12-12 18-28 8z" fill={c} /><circle cx="16" cy="24" r="5" fill={light} /><circle cx="48" cy="24" r="5" fill={light} /><ellipse cx="32" cy="36" rx="7" ry="14" fill={dark} /><path d="M29 22 22 8M35 22l7-14" stroke={dark} strokeWidth="2" />{eyes(30, "#fde047", 3, 2)}</>;
    case "beetle": return <><path d="M32 6v14M32 6l-7 8M32 6l7 8" stroke={dark} strokeWidth="4" strokeLinecap="round" fill="none" /><ellipse cx="32" cy="38" rx="22" ry="22" fill={c} /><path d="M32 18v44" stroke={dark} strokeWidth="2" /><ellipse cx="32" cy="24" rx="12" ry="8" fill={dark} />{eyes(23, "#fde047", 6, 2.2)}</>;
    case "orc": return <>{body(c)}<rect x="12" y="10" width="40" height="38" rx="12" fill={c} /><rect x="16" y="10" width="32" height="12" rx="6" fill={light} />{eyes(28, "#ef4444", 8, 3)}<path d="M22 42 20 32 26 40zM42 42l2-10-6 8z" fill="#fef9c3" /><path d="M24 44h16" stroke={dark} strokeWidth="3" /></>;
    case "lizard": case "dragonoid": case "wyvern": return <>{body(c)}<path d="M22 22 14 6l12 10zM42 22l8-16-12 10z" fill={kind === "lizard" ? dark : "#fde68a"} /><path d="M16 26c0-8 8-14 16-14s16 6 16 14v10c0 8-6 12-16 12s-16-4-16-12z" fill={c} />{eyes(28, "#fde047", 8, 3)}<path d="M26 40h12M28 44h8" stroke={dark} strokeWidth="2" /><path d="M32 6v10" stroke={light} strokeWidth="3" /></>;
    case "knight": return <>{body("#94a3b8")}<path d="M14 36c0-16 6-26 18-26s18 10 18 26v12H14z" fill={c} /><path d="M20 30h24v6H20z" fill="#0f172a" /><path d="M32 10c-3-6-1-8 4-8-1 4 0 6-4 8z" fill="#dc2626" /><path d="M32 36v12" stroke={dark} strokeWidth="2" /></>;
    case "mage": case "archer": return <>{body(c)}<path d="M32 4c-14 6-20 18-20 34h8v-8c0-6 6-10 12-10s12 4 12 10v8h8C52 22 46 10 32 4z" fill={dark} /><circle cx="32" cy="34" r="11" fill="#0f172a" />{eyes(33, kind === "mage" ? "#a5f3fc" : "#bef264", 4.500, 2.2)}</>;
    case "vampire": return <><path d="M4 64c2-16 12-22 28-22s26 6 28 22zM16 44l-4-18 12 12zM48 44l4-18-12 12z" fill="#450a0a" /><circle cx="32" cy="28" r="15" fill="#e2e8f0" /><path d="M17 24c2-12 10-14 15-14s13 2 15 14c-6-6-12-8-15-8s-9 2-15 8z" fill={c} />{eyes(29, "#dc2626", 6, 2.4)}<path d="M28 37l2 5 2-5M33 37l2 5 2-5" fill="#fff" stroke="#fff" /></>;
    case "puppet": return <><path d="M22 0v14M32 0v10M42 0v14" stroke="#cbd5e1" strokeWidth="1.200" />{body(c)}<circle cx="32" cy="30" r="16" fill="#f5e6d3" /><path d="M16 26c2-10 8-14 16-14s14 4 16 14c-8-2-24-2-32 0z" fill={c} /><circle cx="25" cy="32" r="3" fill="#0f172a" /><circle cx="39" cy="32" r="3" fill="#0f172a" /><circle cx="22" cy="38" r="3" fill="#fda4af" opacity=".7" /><circle cx="42" cy="38" r="3" fill="#fda4af" opacity=".7" /><path d="M32 46v4" stroke={dark} strokeWidth="2" /></>;
    case "demon": return <><path d="M2 20c10-2 16 6 18 16l-10 4zM62 20c-10-2-16 6-18 16l10 4z" fill={dark} />{body(c)}<path d="M18 22C10 14 14 4 22 2c-4 6 0 10 6 12zM46 22C54 14 50 4 42 2c4 6 0 10-6 12z" fill="#fde68a" /><circle cx="32" cy="32" r="15" fill={c} />{eyes(30, "#fde047", 7, 3)}<path d="M26 41q6 4 12 0" stroke="#0f172a" strokeWidth="2" fill="none" /></>;
    case "ifrit": case "flame": return <><path d="M32 2c4 10 16 16 16 32a16 16 0 0 1-32 0c0-8 4-12 8-18 0 6 4 8 6 8-2-8 0-14 2-22z" fill={c} /><path d="M32 22c3 7 9 10 9 20a9 9 0 0 1-18 0c0-6 5-10 9-20z" fill="#fde047" />{eyes(40, "#7f1d1d", 4, 2)}</>;
    case "icespirit": return <><path d="M32 2 50 28 32 62 14 28z" fill={c} /><path d="M32 2 14 28h36z" fill={light} opacity=".7" /><path d="M32 28v34" stroke="#fff" opacity=".5" />{eyes(38, "#0f172a", 5, 2.2)}</>;
    case "harpy": return <><path d="M2 10c14 0 22 12 22 26l-8 2-4 10-6-16zM62 10c-14 0-22 12-22 26l8 2 4 10 6-16z" fill={dark} /><circle cx="32" cy="30" r="13" fill="#f1c9a5" /><path d="M18 28c0-12 6-18 14-18s14 6 14 18c-6-4-22-4-28 0z" fill={c} />{eyes(32, "#0f172a", 5, 2.2)}</>;
    case "mecha": return <>{body("#64748b")}<rect x="14" y="10" width="36" height="38" rx="6" fill={c} /><rect x="18" y="22" width="28" height="10" rx="3" fill="#0f172a" /><rect x="22" y="25" width="20" height="4" fill="#22d3ee" /><path d="M32 10V4" stroke={dark} strokeWidth="3" /><circle cx="32" cy="42" r="3" fill="#22d3ee" /></>;
    case "fighter": return <>{body(c)}<circle cx="11" cy="30" r="6" fill={dark} /><circle cx="53" cy="30" r="6" fill={dark} /><circle cx="32" cy="30" r="15" fill="#f1c9a5" /><path d="M17 28c0-10 6-16 15-16s15 6 15 16c-8-3-22-3-30 0z" fill={dark} />{eyes(32, "#0f172a", 6, 2.2)}<path d="M28 40q4 3 8 0" stroke="#be123c" strokeWidth="2" fill="none" /></>;
    default: return <>{body(c)}<circle cx="32" cy="30" r="16" fill={c} />{eyes(30, "#fff", 6, 3)}<path d="M26 40q6 4 12 0" stroke={dark} strokeWidth="2" fill="none" /></>;
  }
};

// Retrato en cuadro de un enemigo; `hidden` lo deja como silueta gris para el bestiario sin descubrir.
export function EnemyPortrait({ enemyId, size = 56, hidden = false, className = "" }: { enemyId: string; size?: number; hidden?: boolean; className?: string }) {
  const { kind, color } = enemyShape(enemyId);
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" data-testid="enemy-portrait" data-kind={kind} data-hidden={hidden || undefined}
      className={`shrink-0 rounded-lg border border-cyan-300/30 bg-indigo-950 ${className}`}>
      <rect width="64" height="64" fill="#1e1b4b" />
      <g style={hidden ? { filter: "brightness(0) invert(0.3)" } : undefined}>{bust(kind, color)}</g>
      {hidden && <text x="32" y="42" textAnchor="middle" fontSize="26" fontWeight="800" fill="#1e1b4b">?</text>}
    </svg>
  );
}
