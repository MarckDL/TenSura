import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PlayerDemo } from "../src/components/UI/PlayerDemo";
import { useCityStore } from "../src/store/useCityStore";
import { usePlayerStore } from "../src/store/usePlayerStore";

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
});
afterEach(cleanup);

describe("buildings unlock panels in the character tab", () => {
  it("crafting and the skill lab show a hint until their building exists", () => {
    render(<PlayerDemo />);
    expect(screen.getByText(/Construye la Forja/)).toBeInTheDocument();
    expect(screen.getByText(/Construye el Taller de Habilidades/)).toBeInTheDocument();
  });

  it("the hints disappear once the buildings are built", () => {
    useCityStore.setState({ buildingLevels: { forge: 1, "skill-workshop": 1 } });
    render(<PlayerDemo />);
    expect(screen.queryByText(/Construye la Forja/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Construye el Taller de Habilidades/)).not.toBeInTheDocument();
  });
});
