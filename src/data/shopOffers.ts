import type { ShopOfferDefinition } from "../types/game";
import { decimal } from "../utils/decimal";

const offer = (definition: Omit<ShopOfferDefinition, "price"> & { price: number }): ShopOfferDefinition => ({
  ...definition,
  price: decimal(definition.price),
});

export const shopOffers: ShopOfferDefinition[] = [
  offer({ id: "cloth-armor", itemId: "shop-cloth-armor", price: 150, requiredLevel: 2 }),
  offer({ id: "iron-sword", itemId: "shop-iron-sword", price: 250, requiredLevel: 3 }),
  offer({ id: "apprentice-orb", itemId: "shop-apprentice-orb", price: 450, requiredLevel: 5 }),
  offer({ id: "hunter-cloak", itemId: "shop-hunter-cloak", price: 700, requiredLevel: 8 }),
  offer({ id: "orc-guard-plate", itemId: "shop-orc-guard-plate", price: 1100, requiredLevel: 12, requiredEnemyId: "orc-soldier" }),
  offer({ id: "apprentice-staff", itemId: "shop-apprentice-staff", price: 200, requiredLevel: 2 }),
  offer({ id: "linen-robe", itemId: "shop-linen-robe", price: 220, requiredLevel: 3 }),
  offer({ id: "oak-wand", itemId: "shop-oak-wand", price: 600, requiredLevel: 6 }),
  offer({ id: "focus-amulet", itemId: "shop-focus-amulet", price: 800, requiredLevel: 7 }),
  offer({ id: "mana-robe", itemId: "shop-mana-robe", price: 1000, requiredLevel: 10 }),
  offer({ id: "arcane-staff", itemId: "shop-arcane-staff", price: 2400, requiredLevel: 15, requiredEnemyId: "ifrit" }),
  offer({ id: "novice-hat", itemId: "shop-novice-hat", price: 300, requiredLevel: 4 }),
  offer({ id: "grimoire-basic", itemId: "shop-grimoire-basic", price: 850, requiredLevel: 9 }),
  offer({ id: "silver-ring", itemId: "shop-silver-ring", price: 1500, requiredLevel: 12 }),
  offer({ id: "crystal-staff", itemId: "shop-crystal-staff", price: 3400, requiredLevel: 18, requiredEnemyId: "ifrit" }),
  offer({ id: "sage-hat", itemId: "shop-sage-hat", price: 4200, requiredLevel: 20, requiredEnemyId: "ifrit" }),
  offer({ id: "silk-robe", itemId: "shop-silk-robe", price: 5000, requiredLevel: 22, requiredEnemyId: "ifrit" }),
  offer({ id: "runic-grimoire", itemId: "shop-runic-grimoire", price: 6600, requiredLevel: 25, requiredEnemyId: "phobio" }),
  offer({ id: "moon-staff", itemId: "shop-moon-staff", price: 8200, requiredLevel: 28, requiredEnemyId: "phobio" }),
  offer({ id: "archmage-robe", itemId: "shop-archmage-robe", price: 10800, requiredLevel: 32, requiredEnemyId: "falmuth-commander" }),
  offer({ id: "star-ring", itemId: "shop-star-ring", price: 12800, requiredLevel: 35, requiredEnemyId: "falmuth-commander" }),
  offer({ id: "void-grimoire", itemId: "shop-void-grimoire", price: 16800, requiredLevel: 40, requiredEnemyId: "clayman" }),
  offer({ id: "light-boots", itemId: "shop-light-boots", price: 400, requiredLevel: 5 }),
  offer({ id: "shadow-cloak", itemId: "shop-shadow-cloak", price: 2700, requiredLevel: 16, requiredEnemyId: "leader-wolf" }),
  offer({ id: "gale-bow", itemId: "shop-gale-bow", price: 4200, requiredLevel: 20, requiredEnemyId: "ifrit" }),
  offer({ id: "tower-shield", itemId: "shop-tower-shield", price: 2000, requiredLevel: 14, requiredEnemyId: "orc-soldier" }),
  offer({ id: "healer-staff", itemId: "shop-healer-staff", price: 700, requiredLevel: 8 }),
  offer({ id: "pilgrim-ring", itemId: "shop-pilgrim-ring", price: 3000, requiredLevel: 18, requiredEnemyId: "ifrit" }),
];

export const shopOffersById = Object.fromEntries(shopOffers.map((definition) => [definition.id, definition])) as Record<string, ShopOfferDefinition>;
