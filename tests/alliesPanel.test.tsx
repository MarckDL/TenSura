import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AlliesPanel } from "../src/components/City/AlliesPanel";
import { allyStats } from "../src/data/allyGrowth";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useMissionStore } from "../src/store/useMissionStore";

const ally = (patch: Record<string, unknown> = {}) => ({ id: "ally-1", defId: "goblin-clan", name: "Gobta", level: 1, xp: 40, role: "idle", buildingId: null, ...patch }) as never;

beforeEach(() => {
  useCityStore.getState().resetCity();
  useCityStore.setState({ buildingLevels: { "council-hall": 1, forge: 1 }, magicules: 500 });
  useAllyStore.getState().resetAllies();
  useMissionStore.getState().resetMissions();
});
afterEach(cleanup);

// Desplegable propio: se abre el combobox y se pulsa la opción.
const pickDestino = (label: string) => { fireEvent.click(screen.getByLabelText("Destino")); fireEvent.click(screen.getByRole("option", { name: label })); };

describe("allies panel", () => {
  it("the detail shows level, xp and the six stats of the selected ally", () => {
    useAllyStore.setState({ allies: [ally(), ally({ id: "ally-2", name: "Ran", defId: "storm-wolf", level: 4 })] });
    render(<AlliesPanel />);
    const gobta = screen.getByLabelText("Ficha de Gobta");
    expect(gobta).toHaveTextContent("Nivel 1");
    expect(gobta).toHaveTextContent("40/100 XP");
    const stats = allyStats("goblin-clan", 1);
    expect(gobta).toHaveTextContent(`STR${Math.round(stats.str)}`);
    expect(gobta).toHaveTextContent(`HP${Math.round(stats.hp)}`);
    fireEvent.click(within(screen.getByRole("list", { name: "Aliados" })).getByRole("button", { name: /Ran/ }));
    expect(screen.getByLabelText("Ficha de Ran")).toHaveTextContent(`STR${Math.round(allyStats("storm-wolf", 4).str)}`);
  });

  it("the destination select shows only the benefit of the chosen building", () => {
    useAllyStore.setState({ allies: [ally()] });
    render(<AlliesPanel />);
    pickDestino("Trabaja en Forja");
    const card = screen.getByLabelText("Ficha de Gobta");
    expect(card).toHaveTextContent(/Forja: produce Oreja Goblin/);
    expect(card).not.toHaveTextContent(/Sala del Consejo: \+10 %/);
  });

  it("only recruited species can be named; the rest list the mission to unlock them", () => {
    render(<AlliesPanel />);
    fireEvent.click(screen.getByRole("button", { name: /Desbloquear/ }));
    expect(screen.getByText(/Reclutar al Clan Goblin/)).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Tipo de aliado" })).not.toBeInTheDocument();
    cleanup();
    useMissionStore.setState({ completed: ["recruit-goblin"] });
    render(<AlliesPanel />);
    expect(screen.getByRole("combobox", { name: "Tipo de aliado" })).toHaveTextContent(/Clan Goblin/);
    fireEvent.change(screen.getByLabelText("Nombre del aliado"), { target: { value: "Gobta" } });
    fireEvent.click(screen.getByRole("button", { name: "Nombrar" }));
    expect(useAllyStore.getState().allies[0]).toMatchObject({ name: "Gobta", level: 1, xp: 0 });
  });

  it("choosing a building as destination makes the ally a worker there", () => {
    useAllyStore.setState({ allies: [ally()] });
    render(<AlliesPanel />);
    pickDestino("Trabaja en Forja");
    expect(useAllyStore.getState().allies[0]).toMatchObject({ role: "worker", buildingId: "forge" });
    expect(screen.getByLabelText("Destino")).toHaveTextContent("Trabaja en Forja");
  });

  it("an unbuilt building is refused with a message", () => {
    useCityStore.setState({ buildingLevels: { "council-hall": 1 } });
    useAllyStore.setState({ allies: [ally()] });
    render(<AlliesPanel />);
    pickDestino("Trabaja en Forja");
    expect(screen.getByRole("status")).toHaveTextContent("aún no está construido");
    expect(useAllyStore.getState().allies[0].role).toBe("idle");
  });
});
