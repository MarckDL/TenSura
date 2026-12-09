import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SkillLoadoutPanel } from "../src/components/UI/SkillLoadoutPanel";
import { usePlayerStore } from "../src/store/usePlayerStore";

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  usePlayerStore.setState((state) => ({
    player: { ...state.player, skillIds: ["black-ray", "flame-breath", "ultrasonic-waves"], intrinsicSkillIds: [], activeSkillLoadoutIds: ["black-ray", "flame-breath"] },
  }));
});
afterEach(cleanup);

describe("combat bar", () => {
  it("shows the equipped actives in key order with empty slots", () => {
    render(<SkillLoadoutPanel />);
    const bar = screen.getByLabelText("Barra de combate");
    const slots = within(bar).getAllByRole("listitem");
    expect(slots).toHaveLength(4);
    expect(slots[0]).toHaveTextContent("1");
    expect(slots[0]).toHaveTextContent("Rayo Negro");
    expect(slots[1]).toHaveTextContent("Aliento de Llamas");
    expect(slots[2]).toHaveTextContent("Vacío");
  });

  it("moving a skill right swaps its key with the next one", () => {
    render(<SkillLoadoutPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Mover Rayo Negro a la tecla 2" }));
    expect(usePlayerStore.getState().player.activeSkillLoadoutIds).toEqual(["flame-breath", "black-ray"]);
  });

  it("the first slot cannot move left and the last filled slot cannot move right", () => {
    render(<SkillLoadoutPanel />);
    expect(screen.queryByRole("button", { name: /Mover Rayo Negro a la tecla 0/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mover Aliento de Llamas a la tecla 3/ })).not.toBeInTheDocument();
  });
});
