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

describe("allies panel", () => {
  it("each ally card shows level, xp progress and its six stats so you can choose who to take", () => {
    useAllyStore.setState({ allies: [ally(), ally({ id: "ally-2", name: "Ran", defId: "storm-wolf", level: 4 })] });
    render(<AlliesPanel />);
    const gobta = screen.getByText("Gobta").closest("li") as HTMLElement;
    expect(gobta).toHaveTextContent("Nivel 1");
    expect(gobta).toHaveTextContent("40/100 XP");
    const stats = allyStats("goblin-clan", 1);
    expect(gobta).toHaveTextContent(`STR ${Math.round(stats.str)}`);
    expect(gobta).toHaveTextContent(`HP ${Math.round(stats.hp)}`);
    const ran = screen.getByText("Ran").closest("li") as HTMLElement;
    expect(ran).toHaveTextContent(`STR ${Math.round(allyStats("storm-wolf", 4).str)}`);
  });

  it("shows what the ally would do in each building, with the species material for the forge", () => {
    useAllyStore.setState({ allies: [ally()] });
    render(<AlliesPanel />);
    const card = screen.getByText("Gobta").closest("li") as HTMLElement;
    expect(card).toHaveTextContent(/Forja: produce Oreja Goblin/);
    expect(card).toHaveTextContent(/Sala del Consejo: \+10 % de magículas/);
    expect(card).toHaveTextContent(/Taller: fusiones un 5 % más baratas/);
  });

  it("only recruited species can be named; the rest list the mission to unlock them", () => {
    render(<AlliesPanel />);
    expect(screen.getByText(/Reclutar al Clan Goblin/)).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Clan Goblin/ })).not.toBeInTheDocument();
    cleanup();
    useMissionStore.setState({ completed: ["recruit-goblin"] });
    render(<AlliesPanel />);
    expect(screen.getByRole("option", { name: /Clan Goblin/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Nombre del aliado"), { target: { value: "Gobta" } });
    fireEvent.click(screen.getByRole("button", { name: "Nombrar" }));
    expect(useAllyStore.getState().allies[0]).toMatchObject({ name: "Gobta", level: 1, xp: 0 });
  });

  it("assigning a worker shows where it works", () => {
    useAllyStore.setState({ allies: [ally()] });
    render(<AlliesPanel />);
    const card = screen.getByText("Gobta").closest("li") as HTMLElement;
    fireEvent.click(within(card).getByRole("button", { name: "Trabajar en Forja" }));
    expect(card).toHaveTextContent("Trabaja en Forja");
  });
});
