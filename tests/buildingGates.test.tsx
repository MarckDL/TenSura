import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TempestScreen } from "../src/components/City/TempestScreen";
import { useCityStore } from "../src/store/useCityStore";
import { usePlayerStore } from "../src/store/usePlayerStore";

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
});
afterEach(cleanup);

describe("buildings open their feature panels", () => {
  it("nothing can be opened before building", () => {
    render(<TempestScreen />);
    for (const button of screen.getAllByRole("button", { name: /^Abrir / })) expect(button).toBeDisabled();
  });

  it("the forge opens crafting, the workshop opens the skill lab", () => {
    useCityStore.setState({ buildingLevels: { forge: 1, "skill-workshop": 1 } });
    render(<TempestScreen />);
    const forge = screen.getByRole("button", { name: "Abrir Forja" });
    const workshop = screen.getByRole("button", { name: "Abrir Taller de Habilidades" });
    fireEvent.click(forge);
    expect(screen.getByText(/Fabricación:/)).toBeInTheDocument();
    fireEvent.click(workshop);
    expect(screen.getByText(/Recetas especiales con resultado fijo/)).toBeInTheDocument();
  });
});
