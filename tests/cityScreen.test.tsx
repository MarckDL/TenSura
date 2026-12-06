import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CityScreen } from "../src/components/City/CityScreen";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

vi.mock("../src/components/Arena/ArenaCanvas", () => ({
  ArenaCanvas: (props: { stageId: string; onFinish: (result: "won" | "lost", rewards: null) => void }) => (
    <div data-testid="arena" data-stage={props.stageId}>
      <button type="button" onClick={() => props.onFinish("lost", null)}>terminar</button>
    </div>
  ),
}));

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useAllyStore.getState().resetAllies();
  useGameStore.getState().resetProgress();
});
afterEach(cleanup);

describe("city screen", () => {
  it("shows the three buildings", () => {
    render(<CityScreen />);
    expect(screen.getByText("Sala del Consejo")).toBeInTheDocument();
    expect(screen.getByText("Forja")).toBeInTheDocument();
    expect(screen.getByText("Taller de Habilidades")).toBeInTheDocument();
  });

  it("a locked stage is disabled until the required stage is cleared", () => {
    render(<CityScreen />);
    expect(screen.getByRole("button", { name: /Cueva de Jura/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Bosque de Jura/ })).toBeDisabled();
    cleanup();
    useGameStore.getState().recordStageClear("jura-cave");
    render(<CityScreen />);
    expect(screen.getByRole("button", { name: /Bosque de Jura/ })).toBeEnabled();
  });

  it("clicking an unlocked stage mounts the arena with that stage, and finishing returns to the city", () => {
    render(<CityScreen />);
    fireEvent.click(screen.getByRole("button", { name: /Cueva de Jura/ }));
    expect(screen.getByTestId("arena")).toHaveAttribute("data-stage", "jura-cave");
    expect(screen.queryByText("Sala del Consejo")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("terminar"));
    expect(screen.queryByTestId("arena")).not.toBeInTheDocument();
    expect(screen.getByText("Sala del Consejo")).toBeInTheDocument();
    expect(screen.getByText(/Derrota/)).toBeInTheDocument();
  });

  it("leaving a fight midway says you fled and grants nothing", () => {
    render(<CityScreen />);
    fireEvent.click(screen.getByRole("button", { name: /Cueva de Jura/ }));
    fireEvent.click(screen.getByRole("button", { name: /Volver a Tempest/ }));
    expect(screen.queryByTestId("arena")).not.toBeInTheDocument();
    expect(screen.getByText(/Huiste/)).toBeInTheDocument();
    expect(useGameStore.getState().clearedStageIds).toEqual([]);
  });

  it("building needs resources: the button builds when affordable", () => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, souls: decimal(500), materials: { "Gel de Slime": decimal(5) } } }));
    render(<CityScreen />);
    fireEvent.click(screen.getAllByRole("button", { name: /Construir/ })[0]);
    expect(useCityStore.getState().buildingLevels["council-hall"]).toBe(1);
  });
});
