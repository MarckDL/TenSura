import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GettingStarted, getStartedSteps } from "../src/components/Game/GettingStarted";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";

beforeEach(() => {
  useCityStore.getState().resetCity();
  useAllyStore.getState().resetAllies();
  useGameStore.getState().resetProgress();
});
afterEach(cleanup);

describe("getting started", () => {
  it("marks steps done from the real state", () => {
    expect(getStartedSteps({ clearedStageIds: [], buildingLevels: {}, allyCount: 0 }).map((step) => step.done)).toEqual([false, false, false]);
    expect(getStartedSteps({ clearedStageIds: ["jura-cave"], buildingLevels: { forge: 1 }, allyCount: 1 }).map((step) => step.done)).toEqual([true, true, true]);
  });

  it("is shown for a new game and disappears when everything is done", () => {
    render(<GettingStarted />);
    expect(screen.getByText(/Primeros pasos/)).toBeInTheDocument();
    cleanup();
    useGameStore.getState().recordStageClear("jura-cave");
    useCityStore.setState({ buildingLevels: { forge: 1 } });
    useAllyStore.setState({ allies: [{ id: "ally-1", defId: "goblin-clan", name: "Ran", role: "idle", buildingId: null }] as never });
    render(<GettingStarted />);
    expect(screen.queryByText(/Primeros pasos/)).not.toBeInTheDocument();
  });
});
