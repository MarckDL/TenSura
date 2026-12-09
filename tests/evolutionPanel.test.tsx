import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EvolutionPanel } from "../src/components/UI/EvolutionPanel";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

beforeEach(() => { useGameStore.getState().resetProgress(); usePlayerStore.getState().resetPlayer(); });
afterEach(cleanup);

describe("EvolutionPanel", () => {
  it("explica que falta derrotar a Geld y bloquea el boton", () => {
    render(<EvolutionPanel />);
    expect(screen.getByText(/derrota a Geld/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Evolucionar" })).toBeDisabled();
  });

  it("pide confirmacion irreversible y evoluciona", () => {
    useGameStore.setState({ evolutionUnlockIds: ["base-evolution-route"] });
    usePlayerStore.setState((s) => ({ player: { ...s.player, level: 8, souls: decimal(500), materials: { "Gel de Slime": decimal(5), "Núcleo Ígneo": decimal(1) } } }));
    render(<EvolutionPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Evolucionar" }));
    expect(screen.getByText(/irreversible/)).toBeInTheDocument();
    expect(usePlayerStore.getState().player.raceId).toBe("slime");
    fireEvent.click(screen.getByRole("button", { name: "Confirmar evolución" }));
    expect(usePlayerStore.getState().player.raceId).toBe("demon-slime");
  });

  it("forma final: muestra la razon", () => {
    usePlayerStore.setState((s) => ({ player: { ...s.player, raceId: "divine-slime" } }));
    render(<EvolutionPanel />);
    expect(screen.getByText(/forma final/)).toBeInTheDocument();
  });

  it("muestra el camino completo del linaje", () => {
    render(<EvolutionPanel />);
    expect(screen.getByTestId("evolution-path")).toHaveTextContent("Slime → Demon Slime → Verdadero Rey Demonio → Slime Divino");
  });
});
