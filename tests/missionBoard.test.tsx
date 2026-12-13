import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MissionBoard } from "../src/components/City/MissionBoard";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { useMissionStore } from "../src/store/useMissionStore";
import { usePlayerStore } from "../src/store/usePlayerStore";

const card = (title: string) => screen.getByText(title).closest("article") as HTMLElement;

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useCityStore.setState({ buildingLevels: { "council-hall": 1 } });
  useGameStore.getState().resetProgress();
  useMissionStore.getState().resetMissions();
});
afterEach(cleanup);

describe("mission board", () => {
  it("explains how it works", () => {
    render(<MissionBoard />);
    expect(screen.getByText(/Acepta una misión, caza en Combate y reclama/)).toBeInTheDocument();
  });

  it("a locked mission names the stage you must clear first and cannot be accepted", () => {
    render(<MissionBoard />);
    const bats = card("Plaga de murciélagos");
    expect(bats).toHaveTextContent("Completa «Cueva de Jura»");
    expect(within(bats).queryByRole("button", { name: "Aceptar" })).not.toBeInTheDocument();
  });

  it("accept → progress → claim, showing the reward and the final state", () => {
    render(<MissionBoard />);
    const slimes = card("Limpieza de la cueva");
    expect(slimes).toHaveTextContent("60 almas");
    fireEvent.click(within(slimes).getByRole("button", { name: "Aceptar" }));
    const accepted = card("Limpieza de la cueva"); // al aceptar pasa al grupo «En curso»
    expect(accepted).toHaveTextContent("0/10");
    expect(within(accepted).queryByRole("button", { name: "Reclamar" })).not.toBeInTheDocument();

    act(() => useGameStore.getState().recordKills(Array(10).fill("common-slime")));
    cleanup();
    render(<MissionBoard />);
    const ready = card("Limpieza de la cueva");
    expect(ready).toHaveTextContent("10/10");
    fireEvent.click(within(ready).getByRole("button", { name: "Reclamar" }));
    expect(card("Limpieza de la cueva")).toHaveTextContent("Completada");
    expect(usePlayerStore.getState().player.souls.toNumber()).toBeGreaterThanOrEqual(60);
  });

  it("without a council hall nothing can be accepted and it says so", () => {
    useCityStore.getState().resetCity();
    render(<MissionBoard />);
    expect(screen.getByText(/Construye la Sala del Consejo/)).toBeInTheDocument();
  });

  it("a recruiting mission says which species it unlocks", () => {
    render(<MissionBoard />);
    fireEvent.click(screen.getByRole("tab", { name: /2\. Bosque de Jura/ }));
    expect(card("Reclutar al Clan Goblin")).toHaveTextContent("Permite reclutar: Clan Goblin");
  });
});
