import type { StatKey } from "../types/game";

export type ItemSet = { id: string; name: string; itemIds: string[]; bonuses: { 2: Partial<Record<StatKey, number>>; 3: Partial<Record<StatKey, number>> } };

// Bonos fijos (no escalan con la mejora) al llevar 2 o 3 piezas del conjunto.
export const itemSets: ItemSet[] = [
  { id: "arcane", name: "Conjunto Arcano", itemIds: ["shop-arcane-staff", "shop-mana-robe", "shop-focus-amulet"], bonuses: { 2: { mag: 8, mp: 20 }, 3: { mag: 20, mp: 60 } } },
  { id: "archmage", name: "Conjunto del Archimago", itemIds: ["shop-moon-staff", "shop-archmage-robe", "shop-star-ring"], bonuses: { 2: { mag: 15, mp: 40 }, 3: { mag: 40, mp: 120, hp: 50 } } },
  { id: "shadow", name: "Conjunto de Sombra", itemIds: ["crafted-windstep-dagger", "shop-shadow-cloak", "crafted-carrion-feather"], bonuses: { 2: { spd: 12 }, 3: { spd: 30, str: 10 } } },
  { id: "guardian", name: "Conjunto del Guardián", itemIds: ["crafted-guardian-hammer", "crafted-sacred-plate", "crafted-commander-seal"], bonuses: { 2: { def: 12, hp: 40 }, 3: { def: 30, hp: 120 } } },
  { id: "healer", name: "Conjunto del Sanador", itemIds: ["shop-healer-staff", "crafted-herb-robe", "crafted-saint-charm"], bonuses: { 2: { hp: 40, mp: 15 }, 3: { hp: 120, mp: 50, mag: 10 } } },
  { id: "tempest", name: "Conjunto de Tempest", itemIds: ["legend-demon-lord-sword", "legend-gazel-armor", "legend-shizu-mask"], bonuses: { 2: { str: 10, mag: 10 }, 3: { str: 15, mag: 15, def: 15, hp: 100 } } },
];
