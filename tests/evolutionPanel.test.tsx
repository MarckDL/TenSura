import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EvolutionPanel } from "../src/components/UI/EvolutionPanel";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";
import { evolutionsById } from "../src/data/evolutions";

beforeEach(() => { useGameStore.getState().resetProgress(); usePlayerStore.getState().resetPlayer(); });
afterEach(cleanup);

describe("EvolutionPanel", () => {
  it("explica que falta derrotar a Geld y bloquea el boton", () => {
    render(<EvolutionPanel />);
    expect(screen.getByText(/derrota a Geld/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Evolucionar" })).toBeDisabled();
  });

  it("pide confirmacion irreversible y evoluciona", () => {
    const e = evolutionsById["slime-to-demon-slime"];
    useGameStore.setState({ evolutionUnlockIds: ["base-evolution-route"], clearedStageIds: e.requiredStageIds });
    usePlayerStore.setState((s) => ({ player: { ...s.player, level: e.requiredLevel, souls: e.soulCost, materials: Object.fromEntries(Object.entries(e.materialCosts).map(([k, v]) => [k, decimal(v)])) } }));
    render(<EvolutionPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Evolucionar" }));
    expect(screen.getByText(/irreversible/)).toBeInTheDocument();
    expect(usePlayerStore.getState().player.raceId).toBe("slime");
    fireEvent.click(screen.getByRole("button", { name: "Confirmar evolución" }));
    expect(usePlayerStore.getState().player.raceId).toBe("demon-slime");
  });

  it("resume el poder total ganado en texto", () => {
    render(<EvolutionPanel />);
    expect(screen.getByText(/Poder total \+\d+ %/)).toBeInTheDocument();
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
