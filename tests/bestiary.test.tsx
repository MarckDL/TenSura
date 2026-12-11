import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Bestiary } from "../src/components/City/Bestiary";
import { enemies } from "../src/data/enemies";
import { useGameStore } from "../src/store/useGameStore";

beforeEach(() => useGameStore.getState().resetProgress());
afterEach(cleanup);

describe("bestiary", () => {
  it("hides enemies you never defeated and counts the discovered ones", () => {
    render(<Bestiary />);
    const box = screen.getByLabelText("Bestiario");
    expect(box).toHaveTextContent(`0 / ${enemies.length}`);
    expect(within(box).queryByText("Slime común")).not.toBeInTheDocument();
    expect(within(box).getAllByText("???").length).toBe(enemies.length);
  });

  it("shows level, health, resistances, drops and kills once defeated", () => {
    act(() => useGameStore.getState().recordKills(["common-slime", "common-slime", "ifrit"]));
    render(<Bestiary />);
    const slime = screen.getByText("Slime común").closest("li") as HTMLElement;
    expect(slime).toHaveTextContent("Derrotado 2 veces");
    expect(slime).toHaveTextContent("Gel de Slime");
    expect(slime).toHaveTextContent("Nivel 1");
    const ifrit = screen.getByText("Ifrit").closest("li") as HTMLElement;
    expect(ifrit).toHaveTextContent("Inmune: fuego");
    expect(ifrit).toHaveTextContent("Jefe");
    expect(screen.getByLabelText("Bestiario")).toHaveTextContent(`2 / ${enemies.length}`);
  });
});
