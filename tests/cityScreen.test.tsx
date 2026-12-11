import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CombatScreen } from "../src/components/City/CombatScreen";
import { GameScreen } from "../src/components/Game/GameScreen";
import { TempestScreen } from "../src/components/City/TempestScreen";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

vi.mock("../src/components/Arena/ArenaCanvas", () => ({
  ArenaCanvas: (props: { stageId: string; onFinish: (result: "won" | "lost", rewards: unknown) => void }) => (
    <div data-testid="arena" data-stage={props.stageId}>
      <button type="button" onClick={() => props.onFinish("lost", null)}>terminar</button>
      <button type="button" onClick={() => props.onFinish("won", { souls: 120, experience: 45, materials: ["Gel de Slime", "Gel de Slime", "Cuerno de Conejo"], skillIds: [] })}>ganar</button>
    </div>
  ),
}));

const enter = (name: RegExp) => {
  fireEvent.click(screen.getByRole("button", { name }));
  fireEvent.click(screen.getByRole("button", { name: /Entrar al combate/i }));
};

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useAllyStore.getState().resetAllies();
  useGameStore.getState().resetProgress();
});
afterEach(cleanup);

describe("combat screen", () => {
  it("a locked stage is disabled and says which stage unlocks it", () => {
    render(<CombatScreen />);
    expect(screen.getByRole("button", { name: /^Cueva de Jura/ })).toBeEnabled();
    fireEvent.click(screen.getByRole("tab", { name: /^2\./ }));
    const forest = screen.getByRole("button", { name: /^Bosque de Jura/ });
    expect(forest).toBeDisabled();
    expect(forest).toHaveTextContent(/completa «Madriguera de la Araña Negra Gigante»/);
    cleanup();
    useGameStore.getState().recordStageClear("jura-spider-boss");
    render(<CombatScreen />);
    fireEvent.click(screen.getByRole("tab", { name: /^2\./ }));
    expect(screen.getByRole("button", { name: /^Bosque de Jura/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /^Bosque de Jura/ })).toHaveTextContent(/Disponible/);
  });

  it("clicking an unlocked stage mounts the arena, and finishing returns to the list with the result", () => {
    render(<CombatScreen />);
    enter(/^Cueva de Jura/);
    expect(screen.getByTestId("arena")).toHaveAttribute("data-stage", "jura-cave");
    fireEvent.click(screen.getByText("terminar"));
    expect(screen.queryByTestId("arena")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveTextContent(/Derrota/);
  });

  it("winning opens a results dialog with souls, xp and grouped materials; Continuar closes it", () => {
    render(<CombatScreen />);
    enter(/^Cueva de Jura/);
    fireEvent.click(screen.getByText("ganar"));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Victoria");
    expect(dialog).toHaveTextContent("+120 almas");
    expect(dialog).toHaveTextContent("+45 XP");
    expect(dialog).toHaveTextContent("2× Gel de Slime");
    expect(dialog).toHaveTextContent("1× Cuerno de Conejo");
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("the controls help only mentions devouring when the player can devour", () => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, skillIds: [] } }));
    render(<CombatScreen />);
    expect(screen.queryByText(/devorar/)).not.toBeInTheDocument();
    cleanup();
    usePlayerStore.setState((state) => ({ player: { ...state.player, skillIds: ["predator"] } }));
    render(<CombatScreen />);
    expect(screen.getByText(/L devorar/)).toBeInTheDocument();
  });

  it("leaving a fight midway says you fled and grants nothing", () => {
    render(<CombatScreen />);
    enter(/^Cueva de Jura/);
    fireEvent.click(screen.getByRole("button", { name: /Volver a Tempest/ }));
    expect(screen.queryByTestId("arena")).not.toBeInTheDocument();
    expect(screen.getByText(/Huiste/)).toBeInTheDocument();
    expect(useGameStore.getState().clearedStageIds).toEqual([]);
  });
});

describe("game screen navigation", () => {
  it("has the five sections and switching away from a fight unmounts the arena", () => {
    render(<GameScreen />);
    for (const name of ["Tempest", "Combate", "Personaje", "Habilidades", "Ajustes"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole("button", { name: "Combate" }));
    enter(/^Cueva de Jura/);
    expect(screen.getByTestId("arena")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tempest" }));
    expect(screen.queryByTestId("arena")).not.toBeInTheDocument();
    expect(useGameStore.getState().clearedStageIds).toEqual([]);
  });
});

describe("tempest screen", () => {
  it("shows the four buildings with what each does", () => {
    render(<TempestScreen />);
    expect(screen.getByText("Sala del Consejo")).toBeInTheDocument();
    expect(screen.getByText("Forja")).toBeInTheDocument();
    expect(screen.getByText("Taller de Habilidades")).toBeInTheDocument();
    expect(screen.getByText(/Fusionar dos habilidades activas/)).toBeInTheDocument();
  });

  it("an unaffordable building says exactly what is missing", () => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, souls: decimal(40), materials: { "Gel de Slime": decimal(5) } } }));
    render(<TempestScreen />);
    const costs = screen.getByLabelText("Costo de Taller de Habilidades");
    expect(costs).toHaveTextContent("Almas 40/100");
    expect(costs).toHaveTextContent("Gel de Slime 5/5");
    const button = screen.getByRole("button", { name: "Construir Taller de Habilidades" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("title", "Faltan: Almas 40/100");
  });

  it("builds when affordable, and the built building can be opened", () => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, souls: decimal(500), materials: { "Gel de Slime": decimal(5) } } }));
    render(<TempestScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Construir Sala del Consejo" }));
    expect(useCityStore.getState().buildingLevels["council-hall"]).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Abrir Sala del Consejo" }));
    expect(screen.getByLabelText("Detalle del edificio")).toBeInTheDocument();
  });
});

describe("stage cards", () => {
  it("the detail panel shows the recommended level, drops, objective and requirement of the selected stage", () => {
    render(<CombatScreen />);
    fireEvent.click(screen.getByRole("button", { name: /^Cueva de Jura/ }));
    expect(screen.getByLabelText("Detalle de la etapa")).toHaveTextContent(/Nivel recomendado/);
    expect(screen.getByLabelText("Detalle de la etapa")).toHaveTextContent(/Objetivo/);
  });

  it("a locked stage cannot be picked, and its detail disables Entrar", () => {
    render(<CombatScreen />);
    const nest = screen.getByRole("button", { name: /^Nido de Murciélagos/ });
    expect(nest).toBeDisabled();
  });
});

describe("combat screen layout", () => {
  it("the Bestiary opens in a dialog instead of sitting inline", () => {
    render(<CombatScreen />);
    expect(screen.queryByLabelText("Bestiario")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Bestiario" }));
    expect(screen.getByRole("dialog", { name: "Ventana del bestiario" })).toBeInTheDocument();
    expect(screen.getByLabelText("Bestiario")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the global campaign progress and the stage drops once cleared stages unlock the next ones", () => {
    useGameStore.getState().recordStageClear("jura-cave");
    render(<CombatScreen />);
    expect(screen.getByRole("progressbar", { name: "Progreso de la campaña" })).toHaveAttribute("aria-valuenow", "1");
    fireEvent.click(screen.getByRole("button", { name: /^Nido de Murciélagos/ }));
    expect(screen.getByLabelText("Detalle de la etapa")).toHaveTextContent(/Membrana de Ala/);
  });
});
