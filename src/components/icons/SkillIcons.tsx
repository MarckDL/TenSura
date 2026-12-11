import { useId, type ReactNode } from "react";
import type { ArenaSkillSpec } from "../../arena/types";
import type { SkillDefinition } from "../../types/game";
import { Svg, type IconProps } from "./NavIcons";

export type SkillKind = "fire" | "water" | "wind" | "earth" | "shadow" | "light" | "poison" | "bolt" | "mind" | "spirit" | "devour" | "summon" | "shield" | "heal" | "strike" | "passive" | "star" | "rank";

// Etiqueta en español y degradado (claro → oscuro) por tipo; el brillo de las tarjetas usa los mismos colores.
export const kindTheme: Record<SkillKind, { label: string; from: string; to: string }> = {
  fire: { label: "Fuego", from: "#fdba74", to: "#f97316" },
  water: { label: "Agua", from: "#7dd3fc", to: "#2563eb" },
  wind: { label: "Viento", from: "#a7f3d0", to: "#22d3ee" },
  earth: { label: "Tierra", from: "#e7c27d", to: "#b45309" },
  shadow: { label: "Sombra", from: "#c4b5fd", to: "#7c3aed" },
  light: { label: "Luz", from: "#fef3c7", to: "#fbbf24" },
  poison: { label: "Veneno", from: "#bef264", to: "#16a34a" },
  bolt: { label: "Rayo", from: "#a5f3fc", to: "#6366f1" },
  mind: { label: "Mente", from: "#f5d0fe", to: "#c026d3" },
  spirit: { label: "Espíritu", from: "#99f6e4", to: "#0d9488" },
  devour: { label: "Devoración", from: "#fda4af", to: "#e11d48" },
  summon: { label: "Invocación", from: "#fbcfe8", to: "#db2777" },
  shield: { label: "Defensa", from: "#e2e8f0", to: "#64748b" },
  heal: { label: "Curación", from: "#a7f3d0", to: "#10b981" },
  strike: { label: "Golpe", from: "#fecaca", to: "#dc2626" },
  passive: { label: "Pasiva", from: "#c7d2fe", to: "#6366f1" },
  star: { label: "Habilidad", from: "#e2e8f0", to: "#94a3b8" },
  rank: { label: "Rango", from: "#fde68a", to: "#f59e0b" },
};

const has = (text: string, re: RegExp) => re.test(text);

// Tipo visual de una habilidad: pistas por nombre/etiquetas, luego efecto de combate y por último tipo de acción.
export const skillKind = (skill?: SkillDefinition): SkillKind => {
  if (!skill) return "star";
  const text = `${skill.id} ${skill.name}`.toLowerCase();
  const tags = skill.compatibilityTags;
  const first = (effect?: SkillDefinition["combatEffect"]): NonNullable<SkillDefinition["combatEffect"]> | undefined => effect?.kind === "multi" ? first(effect.effects[0]) : effect;
  const effect = first(skill.combatEffect);
  const kind = effect?.kind;
  if (has(text, /gluttony|predator|depredador|devor|hunger|hambre|engorger|gourmand|beelzebuth|greed/)) return "devour";
  if (has(text, /poison|veneno/)) return "poison";
  if (kind === "heal" || kind === "regeneration" || has(text, /regenera|healer|sanador/)) return "heal";
  if (has(text, /ifrit/) || tags.includes("fire") || skill.element === "fire" || (effect?.kind === "damage" && effect.element === "fire")) return "fire";
  if (tags.includes("water") || has(text, /water|agua|aqua/)) return "water";
  if (tags.includes("sky") || has(text, /wind|viento/)) return "wind";
  if (tags.includes("stone") || has(text, /earth|tierra/)) return "earth";
  if (has(text, /sagrado|uriel|raguel|celestial|divin|holy|light/)) return "light";
  if (kind === "summon") return "summon";
  if (skill.element === "dark" || tags.includes("shadow") || tags.includes("undead")) return "shadow";
  if (has(text, /rayo|ray\b|tormenta|storm|trueno|lightning/)) return "bolt";
  if (kind === "advisor" || kind === "analysis" || has(text, /ojo|eye|analy|sage|sabio|observer|seer|panopt|logos|sense|percep/)) return "mind";
  if (kind === "resistance" || kind === "survive" || kind === "reflect" || kind === "control-immunity" || has(text, /shield|escudo|armor|armadura|fortress/)) return "shield";
  if (kind === "lifesteal") return "devour";
  if (skill.actionType === "spirit" || tags.includes("spirit")) return "spirit";
  if (skill.element === "magic" && (kind === "damage" || kind === "fusion")) return "bolt";
  if (skill.element === "physical" && (kind === "damage" || kind === "damage-modifier" || kind === "fusion")) return "strike";
  return skill.actionType === "passive" ? "passive" : "star";
};

const art: Record<SkillKind, ReactNode> = {
  strike: <><path d="M6 26 22 10M22 10l-1-6 7 7-6-1z" /><path d="M8 8l4 4M4 14l5 1M14 4l1 5" /></>,
  mind: <><path d="M3 16C7 9 11 7 16 7s9 2 13 9c-4 7-8 9-13 9S7 23 3 16z" /><circle cx="16" cy="16" r="4" /></>,
  shield: <path d="M16 4 6 8v8c0 6 4 10 10 12 6-2 10-6 10-12V8zM16 10v10M11 15h10" />,
  fire: <path d="M16 3c1 5 8 9 8 16a8 8 0 0 1-16 0c0-4 2-6 4-8 .3 2 1.2 3 2.5 3.5C13.5 10 14 6 16 3z" />,
  shadow: <><path d="M20 4a11 11 0 1 0 8 15 9 9 0 0 1-8-15z" /><path d="M9 12l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" strokeWidth={1.2} /></>,
  summon: <><circle cx="16" cy="16" r="11" /><path d="m16 7 8 14H8z" /><circle cx="16" cy="16" r="2" /></>,
  heal: <path d="M16 27C6 20 4 14 4 10a6 6 0 0 1 12-1 6 6 0 0 1 12 1c0 4-2 10-12 17zM16 11v8M12 15h8" />,
  bolt: <path d="M18 3 7 18h8l-2 11 12-16h-8z" />,
  devour: <path d="M5 8c4 3 8 3 11 3s7 0 11-3c0 8-3 12-6 12-1 0-2-1-2-3-1 2-2 4-3 4s-2-2-3-4c0 2-1 3-2 3-3 0-6-4-6-12z" />,
  wind: <path d="M4 11h15a4 4 0 1 0-4-4M4 17h21a4 4 0 1 1-4 4M4 23h9" />,
  water: <path d="M16 4c5 7 9 11 9 16a9 9 0 0 1-18 0c0-5 4-9 9-16zM11 20a5 5 0 0 0 4 4" />,
  earth: <path d="M3 27 12 9l5 8 3-4 9 14zM12 9l-2 4 3 2" />,
  light: <><circle cx="16" cy="16" r="5" /><path d="M16 3v4M16 25v4M3 16h4M25 16h4M7 7l3 3M22 22l3 3M25 7l-3 3M10 22l-3 3" /></>,
  poison: <><path d="M12 4h8M14 4v8L6.5 25a2.2 2.2 0 0 0 2 3.5h15a2.2 2.2 0 0 0 2-3.5L18 12V4" /><circle cx="14" cy="21" r="1.4" /><circle cx="19" cy="23" r="1" /></>,
  spirit: <><path d="M7 28V14a9 9 0 0 1 18 0v14l-4.5-3-4.5 3-4.5-3z" /><circle cx="12.5" cy="14" r="1.3" /><circle cx="19.5" cy="14" r="1.3" /></>,
  passive: <><path d="M16 4 26 10v12L16 28 6 22V10z" /><circle cx="16" cy="16" r="3.5" /></>,
  star: <path d="m16 4 3 9 9 3-9 3-3 9-3-9-9-3 9-3z" />,
  rank: <path d="M6 13l10-8 10 8M6 20l10-8 10 8M6 27l10-8 10 8" />,
};

export const SkillIcon = ({ skill, size = 32, className }: IconProps & { skill?: SkillDefinition }) => <Svg size={size} className={className}>{art[skillKind(skill)]}</Svg>;

// Icono monocromo por tipo (usa currentColor), p. ej. para pestañas.
export const KindIcon = ({ kind, size = 20, className }: IconProps & { kind: SkillKind }) => <Svg size={size} className={className}>{art[kind]}</Svg>;

// Icono con trazo en degradado del color del tipo, sobre un recuadro con brillo radial (puramente CSS/SVG).
export function SkillBadge({ kind, size = 48, className = "" }: { kind: SkillKind; size?: number; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const { label, from, to } = kindTheme[kind];
  const glyph = Math.round(size * 0.62);
  return (
    <span role="img" aria-label={label} title={label} className={`sk-badge inline-grid shrink-0 place-items-center rounded-xl ${className}`}
      style={{ width: size, height: size, background: `radial-gradient(circle at 30% 22%, ${to}66, transparent 70%), #0a1122`, boxShadow: `inset 0 0 0 1px ${to}80, 0 0 16px ${to}40` }}>
      <svg viewBox="0 0 32 32" width={glyph} height={glyph} fill="none" stroke={`url(#${uid})`} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <defs><linearGradient id={uid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient></defs>
        {art[kind]}
      </svg>
    </span>
  );
}

// Habilidades de aliados (specs de arena): cura/refuerzo/invocación o por elemento.
export const arenaIconKind = (spec: ArenaSkillSpec): SkillKind => spec.kind === "heal" ? "heal" : spec.kind === "buff" ? "shield" : spec.kind === "summon" ? "summon" : spec.element === "fire" ? "fire" : spec.element === "dark" ? "shadow" : spec.element === "magic" ? "star" : "strike";
export const ArenaSkillIcon = ({ spec, size = 24, className }: IconProps & { spec: ArenaSkillSpec }) => <Svg size={size} className={className}>{art[arenaIconKind(spec)]}</Svg>;
