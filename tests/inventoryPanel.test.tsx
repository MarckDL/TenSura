import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { InventoryPanel } from "../src/components/UI/InventoryPanel";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  usePlayerStore.setState((state) => ({
    player: {
      ...state.player,
      level: 10,
      inventory: { "goblin-short-sword": 1, "wolf-fang-dagger": 1, "bat-leather-armor": 1, "slime-gel-charm": 1, "potion-hp-low": 3 },
      equippedItemIds: { weapon: "goblin-short-sword", armor: null, accessory: null },
      materials: { "Gel de Slime": decimal(4) },
    },
  }));
});
afterEach(cleanup);

const names = () => within(screen.getByRole("list", { name: "Objetos" })).getAllByRole("listitem").map((li) => li.textContent);

describe("mochila", () => {
  it("«Todo» lista todo y los filtros separan materiales, armas, armaduras, accesorios y pociones", () => {
    render(<InventoryPanel />);
    expect(names()).toHaveLength(6);
    const filter = (label: RegExp) => fireEvent.click(within(screen.getByRole("group", { name: "Filtrar mochila" })).getByRole("button", { name: label }));
    filter(/^Materiales/);
    expect(names()).toHaveLength(1);
    filter(/^Armas/);
    expect(names()).toHaveLength(2);
    filter(/^Armaduras/);
    expect(names()).toHaveLength(1);
    filter(/^Accesorios/);
    expect(names()).toHaveLength(1);
    filter(/^Pociones/);
    expect(names()[0]).toContain("Poción de recuperación baja");
    filter(/^Equipo/);
    expect(names()).toHaveLength(4);
  });

  it("el buscador filtra y avisa cuando nada coincide", () => {
    render(<InventoryPanel />);
    fireEvent.change(screen.getByLabelText("Buscar en la mochila"), { target: { value: "daga" } });
    expect(names()).toHaveLength(1);
    fireEvent.change(screen.getByLabelText("Buscar en la mochila"), { target: { value: "zzz" } });
    expect(screen.getByText(/Nada coincide/)).toBeInTheDocument();
  });

  it("seleccionar un arma compara con la equipada (+/- por estadística) y se puede equipar", () => {
    render(<InventoryPanel />);
    fireEvent.click(screen.getByRole("button", { name: /Daga de Colmillo de Lobo/ }));
    const diff = within(screen.getByLabelText("Detalle del objeto")).getByLabelText("Comparación con lo equipado");
    expect(diff).toHaveTextContent("STR +2");
    expect(diff).toHaveTextContent("SPD +2");
    fireEvent.click(screen.getByRole("button", { name: "Equipar" }));
    expect(usePlayerStore.getState().player.equippedItemIds.weapon).toBe("wolf-fang-dagger");
    expect(within(screen.getByLabelText("Equipado")).getByText("Daga de Colmillo de Lobo")).toBeInTheDocument();
  });

  it("el panel Equipado muestra las ranuras y permite retirar", () => {
    render(<InventoryPanel />);
    const panel = screen.getByLabelText("Equipado");
    expect(panel).toHaveTextContent("Espada Corta Goblin");
    expect(panel).toHaveTextContent("Vacío");
    fireEvent.click(within(panel).getByRole("button", { name: "Retirar Espada Corta Goblin" }));
    expect(usePlayerStore.getState().player.equippedItemIds.weapon).toBeNull();
  });

  it("mochila vacía muestra un estado vacío", () => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, inventory: {}, materials: {} } }));
    render(<InventoryPanel />);
    expect(screen.getByText(/Tu mochila está vacía/)).toBeInTheDocument();
  });
});
