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
];

export const shopOffersById = Object.fromEntries(shopOffers.map((definition) => [definition.id, definition])) as Record<string, ShopOfferDefinition>;
