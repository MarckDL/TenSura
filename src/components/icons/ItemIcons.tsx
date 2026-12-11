import type { ReactNode } from "react";
import type { EquipmentSlot } from "../../types/game";
import { Svg, type IconProps } from "./NavIcons";

type Kind = "sword" | "dagger" | "hammer" | "bow" | "staff" | "tome" | "shield" | "armor" | "robe" | "boots" | "ring" | "amulet" | "crown" | "hat" | "orb";

// Elige el dibujo por palabras del nombre y, si no hay pista, por ranura (todo en español: los nombres del juego).
export const itemKind = (name: string, slot: EquipmentSlot): Kind => {
  const n = name.toLowerCase();
  if (/grebas|botas|paso/.test(n) && slot !== "weapon") return "boots";
  if (/\barco\b/.test(n)) return "bow";
  if (/bast[oó]n|varita/.test(n)) return "staff";
  if (/tomo|grimorio/.test(n)) return "tome";
  if (/sombrero/.test(n)) return "hat";
  if (/orbe/.test(n)) return "orb";
  if (/martillo/.test(n)) return "hammer";
  if (/daga/.test(n)) return "dagger";
  if (/escudo|baluarte/.test(n)) return "shield";
  if (/corona/.test(n)) return "crown";
  if (/sello|anillo/.test(n) && slot === "accessory") return "ring";
  if (/t[uú]nica|velo|manto|capa/.test(n)) return "robe";
  return slot === "weapon" ? "sword" : slot === "armor" ? "armor" : "amulet";
};

const art: Record<Kind, ReactNode> = {
  sword: <><path d="M26 5 12 19M26 5v6M26 5h-6" /><path d="m9 17 6 6M7 25l4-4M5 27l2-2" /></>,
  dagger: <><path d="M25 7 14 18l2 2L27 9zM14 18l-6 6M9 22l2 2" /></>,
  hammer: <><path d="M6 26 18 14" /><rect x="14" y="4" width="14" height="8" rx="1.500" transform="rotate(40 21 8)" /></>,
  bow: <><path d="M8 4c11 1 19 9 20 20M8 4 28 24" /><path d="M5 27 21 11M21 11v5M21 11h-5" /></>,
  staff: <><path d="M7 27 21 13" /><circle cx="24" cy="10" r="4" /><path d="M24 3v2M30 10h-2M19 5l1.500 1.500" /></>,
  tome: <><path d="M6 5h17a3 3 0 0 1 3 3v19H9a3 3 0 0 1-3-3z" /><path d="M10 5v22M14 11h8M14 16h6" /></>,
  shield: <path d="M16 4 6 8v8c0 6 4 10 10 12 6-2 10-6 10-12V8zM16 4v24" />,
  armor: <path d="M11 4 4 8l3 6 4-1v15h10V13l4 1 3-6-7-4c-1 3-3 4-5 4s-4-1-5-4z" />,
  robe: <><path d="M12 4h8l4 6-3 3v15H11V13L8 10z" /><path d="m12 4 4 6 4-6M11 21h10" /></>,
  boots: <path d="M10 4h8v12l8 4c2 1 2 5 0 5H8c-2 0-2-2-2-3zM10 10h8" />,
  ring: <><circle cx="16" cy="19" r="8" /><path d="m12 8 4-4 4 4-4 4z" /></>,
  amulet: <><path d="M8 4c0 8 4 10 8 10s8-2 8-10" /><path d="m16 14 5 6-5 8-5-8z" /></>,
  hat: <><path d="M4 22h24M9 22c0-8 3-16 7-16s7 8 7 16" /><path d="M10 17h12" /></>,
  orb: <><circle cx="16" cy="15" r="9" /><path d="M11 12a6 6 0 0 1 5-3M9 27h14M12 24h8" /></>,
  crown: <><path d="M5 24 4 10l7 6 5-9 5 9 7-6-1 14z" /><path d="M5 28h22" /></>,
};

// Icono propio por tipo de objeto (decorativo: el nombre ya va escrito al lado).
export const ItemIcon = ({ name, slot, size = 32, className }: IconProps & { name: string; slot: EquipmentSlot }) => (
  <Svg size={size} className={className}>{art[itemKind(name, slot)]}</Svg>
);
