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
  item({ id: "spider-silk-cloak", name: "Capa de Seda Negra", slot: "armor", rarity: "common", description: "Seda resistente que amortigua los golpes.", requiredLevel: 3, statBonuses: { hp: 8, spd: 4 }, epBonus: 14, sourceEnemyId: "black-spider" }),
  item({ id: "serpent-fang-ring", name: "Anillo de Colmillo Negro", slot: "accessory", rarity: "uncommon", description: "Un colmillo engastado que sisea al moverse.", requiredLevel: 3, statBonuses: { str: 4, spd: 4 }, epBonus: 16, sourceEnemyId: "black-snake" }),
  item({ id: "moth-scale-charm", name: "Amuleto de Polvo de Polilla", slot: "accessory", rarity: "uncommon", description: "Un polvo brillante que aviva la magia.", requiredLevel: 4, statBonuses: { mag: 5, spd: 5 }, epBonus: 22, sourceEnemyId: "hell-moth" }),
  item({ id: "beetle-carapace", name: "Coraza de Escarabajo", slot: "armor", rarity: "uncommon", description: "Una coraza liviana y muy dura.", requiredLevel: 4, statBonuses: { hp: 8, def: 9 }, epBonus: 26, sourceEnemyId: "armored-beetle" }),
  item({ id: "hobgoblin-cleaver", name: "Cuchilla de Hobgoblin", slot: "weapon", rarity: "uncommon", description: "Un arma tosca pero pesada.", requiredLevel: 5, statBonuses: { str: 9, def: 2 }, epBonus: 30, sourceEnemyId: "hobgoblin" }),
  item({ id: "ogre-club", name: "Garrote de Ogro", slot: "weapon", rarity: "rare", description: "Un tronco reforzado que aplasta armaduras.", requiredLevel: 6, statBonuses: { str: 13, hp: 10 }, epBonus: 42, sourceEnemyId: "ogre" }),
  item({ id: "lizard-spear", name: "Lanza Lizardman", slot: "weapon", rarity: "rare", description: "Una lanza larga de la guardia del pantano.", requiredLevel: 7, statBonuses: { str: 11, spd: 5 }, epBonus: 55, sourceEnemyId: "lizardman-warrior" }),
  item({ id: "officer-insignia", name: "Insignia de Oficial Orc", slot: "accessory", rarity: "rare", description: "Una insignia que impone respeto a la tropa.", requiredLevel: 8, statBonuses: { str: 6, def: 8, hp: 10 }, epBonus: 70, sourceEnemyId: "orc-officer" }),
  item({ id: "black-spider-fang", name: "Colmillo de Araña Negra Gigante", slot: "accessory", rarity: "rare", description: "Un colmillo que aun destila hilo y veneno.", requiredLevel: 4, statBonuses: { str: 5, spd: 6 }, epBonus: 40, sourceEnemyId: "giant-black-spider" }),
  item({ id: "gabil-trident", name: "Tridente de Gabil", slot: "weapon", rarity: "rare", description: "El arma arrojadiza del comandante lizardman.", requiredLevel: 9, statBonuses: { str: 14, spd: 6 }, epBonus: 75, sourceEnemyId: "gabil" }),
  item({ id: "orc-general-blade", name: "Hoja del Orc General", slot: "weapon", rarity: "exceptional", description: "Un espadon brutal que mando a toda una horda.", requiredLevel: 13, statBonuses: { str: 18, hp: 20 }, epBonus: 130, sourceEnemyId: "orc-general" }),
  item({ id: "crafted-gel-sigil", name: "Sello de Gel", slot: "accessory", rarity: "uncommon", description: "Un sello cristalino que concentra la energia vital del slime.", requiredLevel: 1, statBonuses: { hp: 15, mp: 10 }, epBonus: 15, sourceRecipeId: "gel-sigil" }),
  item({ id: "crafted-goblin-blade", name: "Espada Goblin Reforzada", slot: "weapon", rarity: "uncommon", description: "Una espada reforzada con materiales de la frontera orca.", requiredLevel: 8, statBonuses: { str: 10, spd: 3 }, epBonus: 35, sourceRecipeId: "goblin-blade" }),
  item({ id: "crafted-rabbit-greaves", name: "Grebas del Conejo Veloz", slot: "accessory", rarity: "uncommon", description: "Grebas ligeras diseñadas para acelerar cada movimiento.", requiredLevel: 3, statBonuses: { spd: 10, def: 3 }, epBonus: 30, sourceRecipeId: "rabbit-greaves" }),
  item({ id: "crafted-bone-armor", name: "Armadura de Hueso Reforzada", slot: "armor", rarity: "rare", description: "Placas de hueso unidas con piel curtida de orc.", requiredLevel: 4, statBonuses: { hp: 18, def: 12 }, epBonus: 55, sourceRecipeId: "bone-armor" }),
  item({ id: "crafted-scale-mail", name: "Armadura de Malla Escamada", slot: "armor", rarity: "rare", description: "Una malla flexible de escamas y membranas resistentes.", requiredLevel: 5, statBonuses: { hp: 15, def: 15, spd: 2 }, epBonus: 70, sourceRecipeId: "scale-mail" }),
  item({ id: "crafted-wolf-bow", name: "Arco de Colmillo de Lobo", slot: "weapon", rarity: "rare", description: "Un arco veloz construido con piel y colmillos de lobo.", requiredLevel: 8, statBonuses: { str: 8, spd: 10 }, epBonus: 65, sourceRecipeId: "wolf-bow" }),
  item({ id: "crafted-orc-relic", name: "Reliquia del Orc Lord", slot: "accessory", rarity: "exceptional", description: "Una reliquia que conserva el poder del señor orco y el nucleo igneo.", requiredLevel: 18, statBonuses: { mag: 15, def: 10 }, epBonus: 120, sourceRecipeId: "orc-relic" }),
  item({ id: "shop-cloth-armor", name: "Armadura de Tela Reforzada", slot: "armor", rarity: "common", description: "Una armadura sencilla para aventureros que comienzan su camino.", requiredLevel: 2, statBonuses: { hp: 10, def: 5 }, epBonus: 20, sourceShopOfferId: "cloth-armor" }),
  item({ id: "shop-iron-sword", name: "Espada de Hierro", slot: "weapon", rarity: "common", description: "Una espada confiable de manufactura estandar.", requiredLevel: 3, statBonuses: { str: 8, spd: 2 }, epBonus: 25, sourceShopOfferId: "iron-sword" }),
  item({ id: "shop-apprentice-orb", name: "Orbe de Aprendiz", slot: "accessory", rarity: "uncommon", description: "Un orbe sencillo que amplifica el flujo de mana.", requiredLevel: 5, statBonuses: { mp: 12, mag: 8 }, epBonus: 40, sourceShopOfferId: "apprentice-orb" }),
  item({ id: "shop-hunter-cloak", name: "Capa del Cazador", slot: "armor", rarity: "rare", description: "Una capa ligera para quienes viven de la caceria.", requiredLevel: 8, statBonuses: { spd: 10, def: 6 }, epBonus: 60, sourceShopOfferId: "hunter-cloak" }),
  item({ id: "shop-orc-guard-plate", name: "Placa del Guardia Orc", slot: "armor", rarity: "rare", description: "Una placa pesada inspirada en la guardia de la frontera orca.", requiredLevel: 12, statBonuses: { hp: 25, def: 15 }, epBonus: 100, sourceShopOfferId: "orc-guard-plate" }),
];

export const itemsById = Object.fromEntries(items.map((definition) => [definition.id, definition])) as Record<string, ItemDefinition>;
