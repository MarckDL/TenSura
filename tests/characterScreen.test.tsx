import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { statHelp } from "../src/data/statHelp";
import { CharacterScreen } from "../src/components/UI/CharacterScreen";
import { usePlayerStore } from "../src/store/usePlayerStore";

beforeEach(() => usePlayerStore.getState().resetPlayer());
afterEach(cleanup);

describe("character screen", () => {
  it("every stat has a non-empty explanation", () => {
    for (const key of ["hp", "mp", "str", "mag", "def", "spd"] as const) expect(statHelp[key].length).toBeGreaterThan(10);
  });

  it("shows each stat with its explanation and the level progress", () => {
    render(<CharacterScreen />);
    expect(screen.getByText(statHelp.str)).toBeInTheDocument();
    expect(screen.getByText(statHelp.def)).toBeInTheDocument();
    expect(screen.getByText(/Experiencia hacia nivel/)).toBeInTheDocument();
  });
});
