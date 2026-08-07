import type Decimal from "break_eternity.js";
import type { DecimalSource } from "break_eternity.js";
import type { ItemDefinition, StatKey } from "../types/game";
import { decimal } from "../utils/decimal";

const statBonuses = (values: Partial<Record<StatKey, DecimalSource>>): Partial<Record<StatKey, Decimal>> =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, decimal(value)])) as Partial<Record<StatKey, Decimal>>;

const item = (definition: Omit<ItemDefinition, "epBonus" | "statBonuses"> & {
  statBonuses?: Partial<Record<StatKey, DecimalSource>>;
  epBonus?: DecimalSource;
}): ItemDefinition => ({
  ...definition,
  statBonuses: statBonuses(definition.statBonuses ?? {}),
  epBonus: decimal(definition.epBonus ?? 0),
});

export const items: ItemDefinition[] = [
  item({ id: "slime-gel-charm", name: "Amuleto de Gel", slot: "accessory", rarity: "common", description: "Un amuleto humedo que conserva energia vital.", requiredLevel: 1, statBonuses: { hp: 10, mp: 5 }, epBonus: 5, sourceEnemyId: "common-slime" }),
  item({ id: "goblin-short-sword", name: "Espada Corta Goblin", slot: "weapon", rarity: "common", description: "Una hoja sencilla, ligera y facil de manejar.", requiredLevel: 1, statBonuses: { str: 4, spd: 2 }, epBonus: 8, sourceEnemyId: "goblin-scout" }),
  item({ id: "horned-rabbit-boots", name: "Botas de Conejo Cornudo", slot: "accessory", rarity: "common", description: "Aumentan la velocidad de desplazamiento.", requiredLevel: 2, statBonuses: { spd: 5 }, epBonus: 10, sourceEnemyId: "horn-rabbit" }),
  item({ id: "bat-leather-armor", name: "Armadura de Murcielago", slot: "armor", rarity: "common", description: "Cuero flexible que protege sin entorpecer el movimiento.", requiredLevel: 2, statBonuses: { hp: 8, def: 3 }, epBonus: 10, sourceEnemyId: "giant-bat" }),
  item({ id: "wolf-fang-dagger", name: "Daga de Colmillo de Lobo", slot: "weapon", rarity: "uncommon", description: "Una daga veloz hecha con un colmillo resistente.", requiredLevel: 3, statBonuses: { str: 6, spd: 4 }, epBonus: 20, sourceEnemyId: "forest-wolf" }),
  item({ id: "bone-plate", name: "Placa Osea", slot: "armor", rarity: "uncommon", description: "Una proteccion dura fabricada con huesos antiguos.", requiredLevel: 4, statBonuses: { hp: 5, def: 8 }, epBonus: 25, sourceEnemyId: "skeleton-soldier" }),
  item({ id: "scale-shield", name: "Escudo de Escamas", slot: "armor", rarity: "rare", description: "Un escudo resistente a impactos y calor moderado.", requiredLevel: 5, statBonuses: { hp: 10, def: 12 }, epBonus: 35, sourceEnemyId: "lizardman-scout" }),
  item({ id: "orc-war-axe", name: "Hacha de Guerra Orc", slot: "weapon", rarity: "rare", description: "Una pesada hacha para combatientes de gran fuerza.", requiredLevel: 6, statBonuses: { str: 12, def: 3 }, epBonus: 45, sourceEnemyId: "orc-soldier" }),
  item({ id: "black-ray-talisman", name: "Taliman del Rayo Negro", slot: "accessory", rarity: "rare", description: "Un talisman que conserva el eco de una tecnica oscura.", requiredLevel: 8, statBonuses: { mag: 8, spd: 5 }, epBonus: 80, sourceEnemyId: "leader-wolf" }),
  item({ id: "ifrit-core", name: "Nucleo de Ifrit", slot: "accessory", rarity: "exceptional", description: "Un nucleo ardiente con una enorme concentracion magica.", requiredLevel: 12, statBonuses: { mp: 20, mag: 15 }, epBonus: 150, sourceEnemyId: "ifrit" }),
  item({ id: "orc-lord-armor", name: "Armadura del Orc Lord", slot: "armor", rarity: "exceptional", description: "Una armadura pesada que simboliza la fuerza del lider orco.", requiredLevel: 18, statBonuses: { hp: 30, str: 10, def: 20 }, epBonus: 250, sourceEnemyId: "geld" }),
];

export const itemsById = Object.fromEntries(items.map((definition) => [definition.id, definition])) as Record<string, ItemDefinition>;
