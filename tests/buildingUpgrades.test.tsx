import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildCompanions } from "../src/arena/companions";
import { CraftingPanel } from "../src/components/UI/CraftingPanel";
import { ShopPanel } from "../src/components/UI/ShopPanel";
import { offerForgeLevel, recipeForgeLevel, sellBonusFor } from "../src/data/forgeTiers";
import { recipes } from "../src/data/recipes";
import { shopOffers } from "../src/data/shopOffers";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useAllyStore.getState().resetAllies();
  useGameStore.getState().resetProgress();
});
afterEach(cleanup);

describe("Council Hall levels", () => {
  it("level 1/2/3 give 1/2/3 companion slots and level 3 adds the ally power bonus", () => {
    const slots = (level: number) => {
      useCityStore.setState({ buildingLevels: { "council-hall": level } });
      return useAllyStore.getState().companionSlots();
    };
    expect([slots(1), slots(2), slots(3)]).toEqual([1, 2, 3]);
    expect(useCityStore.getState().isUnlocked("ally-power")).toBe(true);
    useCityStore.setState({ buildingLevels: { "council-hall": 2 } });
    expect(useCityStore.getState().isUnlocked("ally-power")).toBe(false);
  });

  it("buildCompanions applies a power bonus to hp, str, mag and def", () => {
    const allies = [{ id: "ally-1", defId: "goblin-clan", name: "G", level: 1, role: "companion", buildingId: null }] as never;
    const base = buildCompanions(allies)[0];
    const boosted = buildCompanions(allies, 0.1)[0];
    expect(boosted.maxHp).toBeCloseTo(base.maxHp * 1.1);
    expect(boosted.stats.str).toBeCloseTo(base.stats.str * 1.1);
    expect(boosted.stats.spd).toBe(base.stats.spd);
  });
});

describe("Forge tiers", () => {
  it("every recipe and offer has a tier from 1 to 3, and every tier is used", () => {
    const tiers = [...recipes.map((recipe) => recipeForgeLevel(recipe.id)), ...shopOffers.map((offer) => offerForgeLevel(offer.id))];
    expect(tiers.every((tier) => tier >= 1 && tier <= 3)).toBe(true);
    expect(new Set(tiers)).toEqual(new Set([1, 2, 3]));
  });

  it("selling bonus is +20 % only at forge level 3", () => {
    expect([0, 1, 2, 3].map(sellBonusFor)).toEqual([1, 1, 1, 1.2]);
  });

  it("with a level 1 forge, a tier 2 shop offer is locked and says what to upgrade", () => {
    useCityStore.setState({ buildingLevels: { forge: 1 } });
    usePlayerStore.setState((state) => ({ player: { ...state.player, level: 30, souls: decimal(99999) } }));
    render(<ShopPanel />);
    const orb = screen.getByText("Orbe de Aprendiz").closest("div.rounded-lg") as HTMLElement;
    expect(within(orb).getByRole("button", { name: "Comprar" })).toBeDisabled();
    expect(orb).toHaveTextContent("Requiere Forja nivel 2");
  });

  it("with a level 2 forge the same offer is available", () => {
    useCityStore.setState({ buildingLevels: { forge: 2 } });
    usePlayerStore.setState((state) => ({ player: { ...state.player, level: 30, souls: decimal(99999) } }));
    render(<ShopPanel />);
    const orb = screen.getByText("Orbe de Aprendiz").closest("div.rounded-lg") as HTMLElement;
    expect(within(orb).getByRole("button", { name: "Comprar" })).toBeEnabled();
  });

  it("a tier 3 recipe says it needs forge level 3 even when everything else is ready", () => {
    useCityStore.setState({ buildingLevels: { forge: 2 } });
    useGameStore.setState({ defeatedEnemyIds: ["geld", "common-slime"] });
    usePlayerStore.setState((state) => ({ player: { ...state.player, level: 40, souls: decimal(99999), materials: { "Piel de Orc": decimal(9), "Núcleo Ígneo": decimal(3), "Núcleo de Orc Lord": decimal(3) } } }));
    render(<CraftingPanel />);
    const card = screen.getByText("Reliquia del Orc Lord").closest("div.rounded-lg") as HTMLElement;
    expect(card).toHaveTextContent("Requiere Forja nivel 3");
    expect(within(card).getByRole("button", { name: "Fabricar" })).toBeDisabled();
  });
});

describe("selling with a bonus", () => {
  it("sellMaterial multiplies the souls by the bonus", () => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, souls: decimal(0), materials: { "Cuerno de Conejo": decimal(10) } } }));
    usePlayerStore.getState().sellMaterial("Cuerno de Conejo", 2, 1.2);
    expect(usePlayerStore.getState().player.souls.toNumber()).toBe(12); // 2 * 5 * 1.2
  });
});
