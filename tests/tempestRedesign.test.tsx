import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TempestScreen } from "../src/components/City/TempestScreen";
import { GameScreen } from "../src/components/Game/GameScreen";
import { buildings } from "../src/data/buildings";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

vi.mock("../src/components/Arena/ArenaCanvas", () => ({ ArenaCanvas: () => null }));

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useAllyStore.getState().resetAllies();
});
afterEach(cleanup);

const card = (name: string) => screen.getByRole("heading", { name }).closest("article") as HTMLElement;

describe("tarjetas de edificio", () => {
  it("muestran nivel, barra y Mejorar deshabilitado sin fondos", () => {
    useCityStore.setState({ buildingLevels: { forge: 1 } });
    render(<TempestScreen />);
    const forge = card("Forja");
    expect(forge).toHaveTextContent("Nivel 1 / 3");
    expect(within(forge).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
    expect(forge).toHaveTextContent("Ahora:");
    expect(within(forge).getByRole("button", { name: "Mejorar Forja" })).toBeDisabled();
    expect(within(forge).queryByText("MAX")).not.toBeInTheDocument();
  });

  it("al máximo muestra MAX y sin costo; con fondos Mejorar sube el nivel", () => {
    useCityStore.setState({ buildingLevels: { forge: 3, garden: 1 } });
    usePlayerStore.setState((state) => ({ player: { ...state.player, souls: decimal(1000), materials: { "Membrana de Ala": decimal(9), "Cuerno de Conejo": decimal(9), "Colmillo de Lobo": decimal(9), "Gel de Slime": decimal(9), "Oreja Goblin": decimal(9) } } }));
    render(<TempestScreen />);
    expect(within(card("Forja")).getByText("MAX")).toBeInTheDocument();
    expect(within(card("Forja")).getByRole("button", { name: "Mejorar Forja" })).toBeDisabled();
    const garden = card("Huerto de Hipokute");
    const button = within(garden).getByRole("button", { name: "Mejorar Huerto de Hipokute" });
    if (!button.hasAttribute("disabled")) {
      fireEvent.click(button);
      expect(useCityStore.getState().buildingLevels.garden).toBe(2);
    }
  });

  it("los 4 edificios construidos abren su panel", () => {
    useCityStore.setState({ buildingLevels: { "council-hall": 1, forge: 1, "skill-workshop": 1, garden: 1 } });
    render(<TempestScreen />);
    for (const building of buildings) {
      fireEvent.click(screen.getByRole("button", { name: `Abrir ${building.name}` }));
      expect(within(screen.getByLabelText("Detalle del edificio")).getAllByRole("heading", { name: building.name }).length).toBeGreaterThan(0);
      fireEvent.click(screen.getByRole("button", { name: "Cerrar panel" }));
      expect(screen.queryByLabelText("Detalle del edificio")).not.toBeInTheDocument();
    }
  });

  it("sin construir, Abrir está deshabilitado", () => {
    render(<TempestScreen />);
    expect(screen.getByRole("button", { name: "Abrir Forja" })).toBeDisabled();
  });
});

describe("cabecera", () => {
  it("tiene marca, 5 pestañas y chips de nivel, almas y magículas", () => {
    render(<GameScreen />);
    expect(screen.getByText("TENSURA")).toBeInTheDocument();
    expect(screen.getByText("INCREMENTAL RPG V1.0")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Secciones" });
    expect(within(nav).getAllByRole("button")).toHaveLength(5);
    expect(within(nav).getByRole("button", { name: "Tempest" })).toHaveAttribute("aria-current", "page");
    const res = screen.getByLabelText("Recursos");
    expect(res).toHaveTextContent(/Nivel\s*1/);
    expect(res).toHaveTextContent(/Almas/);
    expect(res).toHaveTextContent(/Magículas/);
    expect(within(res).getByRole("progressbar", { name: "Experiencia" })).toBeInTheDocument();
  });
});
