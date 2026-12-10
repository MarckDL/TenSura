import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SkillLabPanel } from "../src/components/UI/SkillLabPanel";
import { allRacesById } from "../src/data/allRaces";
import { evolutionsById } from "../src/data/evolutions";
import { usePlayerStore } from "../src/store/usePlayerStore";

beforeEach(() => usePlayerStore.getState().resetPlayer());
afterEach(cleanup);

describe("fusion panel visibility", () => {
  it("only appears with Degenerate or Fusionist", () => {
    act(() => usePlayerStore.setState((s) => ({ player: { ...s.player, skillIds: [], intrinsicSkillIds: [] } })));
    const { unmount } = render(<SkillLabPanel />);
    expect(screen.queryByText("Fusión libre")).not.toBeInTheDocument();
    unmount();
    act(() => usePlayerStore.setState((s) => ({ player: { ...s.player, skillIds: ["degenerate"] } })));
    render(<SkillLabPanel />);
    expect(screen.getByText("Fusión libre")).toBeInTheDocument();
  });
});

describe("race evolution power", () => {
  it("Verdadero Rey Demonio multiplies the Demon Slime's power and, above all, its magic reserve", () => {
    const from = allRacesById["demon-slime"].baseStats;
    const to = allRacesById["true-demon-lord"].baseStats;
    expect(to.str.toNumber() / from.str.toNumber()).toBeGreaterThanOrEqual(1.9);
    expect(to.mp.toNumber() / from.mp.toNumber()).toBeGreaterThanOrEqual(4.5);
  });

  it("the bigger the jump, the higher the price", () => {
    const first = evolutionsById["slime-to-demon-slime"];
    const demonLord = evolutionsById["demon-slime-to-true-demon-lord"];
    expect(demonLord.soulCost.gt(first.soulCost.mul(10))).toBe(true);
    expect(demonLord.requiredLevel).toBeGreaterThan(first.requiredLevel);
  });
});
