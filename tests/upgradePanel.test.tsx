import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { CraftingPanel } from "../src/components/UI/CraftingPanel";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

beforeEach(() => { useGameStore.getState().resetProgress(); usePlayerStore.getState().resetPlayer(); });
afterEach(cleanup);

it("Mejorar equipo muestra antes→después, costes y mejora al pulsar", () => {
  useCityStore.setState((s) => ({ buildingLevels: { ...s.buildingLevels, forge: 1 } }));
  usePlayerStore.setState((s) => ({ player: { ...s.player, level: 10, souls: decimal(1000), materials: { "Gel de Slime": decimal(10) }, inventory: { "shop-iron-sword": 1 } } }));
  render(<CraftingPanel />);
  expect(screen.getByText(/STR 8 → 8/)).toBeTruthy();
  expect(screen.getByText(/Almas: .*\/ 76$/).className).toContain("emerald");
  fireEvent.click(screen.getByRole("button", { name: "Mejorar a +1" }));
  expect(usePlayerStore.getState().player.itemLevels?.["shop-iron-sword"]).toBe(1);
});
