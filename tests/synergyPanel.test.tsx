import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SkillLoadoutPanel } from "../src/components/UI/SkillLoadoutPanel";
import { usePlayerStore } from "../src/store/usePlayerStore";

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  usePlayerStore.setState((state) => ({ player: { ...state.player, skillIds: ["black-ray", "reaper", "fire-resistance"], intrinsicSkillIds: [], activeSkillLoadoutIds: ["black-ray"], passiveSkillLoadoutIds: [] } }));
});
afterEach(cleanup);

describe("synergy panel", () => {
  it("explains when there are none, then lists the synergy when you equip the pair", () => {
    render(<SkillLoadoutPanel />);
    const box = screen.getByLabelText("Sinergias");
    expect(box).toHaveTextContent("Sinergias activas (0)");
    act(() => usePlayerStore.getState().setActiveSkillLoadout(["black-ray", "reaper"]));
    expect(screen.getByLabelText("Sinergias")).toHaveTextContent("Segador oscuro");
    expect(screen.getByLabelText("Sinergias")).toHaveTextContent("+12 % de daño");
  });
});
