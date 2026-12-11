import type { ShapeKind } from "../../arena/shapes";

const pointy: ShapeKind[] = ["wolf", "goblin", "lycan", "werewolf", "beast", "panther", "rabbit", "vampire"];
const horned: ShapeKind[] = ["orc", "demon", "dragonoid", "lizard", "wyvern", "ifrit"];
const blobby: ShapeKind[] = ["slime", "blob", "icespirit", "flame", "puppet"];

// Retrato original y geométrico: color de la especie + orejas, cuernos o gota según la forma de arena.
export function AllyPortrait({ kind, color, size = 48 }: { kind: ShapeKind; color: string; size?: number }) {
  const head = blobby.includes(kind)
    ? <path d="M32 14c6 8 14 12 14 22a14 14 0 0 1-28 0c0-10 8-14 14-22z" fill={color} />
    : <circle cx="32" cy="34" r="14" fill={color} />;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className="shrink-0 rounded-full border-2 border-cyan-300/60 bg-slate-900" role="img" aria-label={`Retrato (${kind})`} data-kind={kind}>
      <circle cx="32" cy="32" r="32" fill="#1e1b4b" />
      <path d="M8 64c2-12 12-16 24-16s22 4 24 16z" fill={color} opacity=".75" />
      {pointy.includes(kind) && <path d="M19 26 16 10l12 8zM45 26l3-16-12 8z" fill={color} />}
      {horned.includes(kind) && <path d="M20 26 14 12l12 8zM44 26l6-14-12 8z" fill="#fde68a" />}
      {head}
      <circle cx="26" cy="34" r="2.2" fill="#0f172a" /><circle cx="38" cy="34" r="2.2" fill="#0f172a" />
      <ellipse cx="27" cy="27" rx="4" ry="2" fill="#fff" opacity=".3" />
    </svg>
  );
}
