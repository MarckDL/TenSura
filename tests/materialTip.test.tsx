import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Chip } from "../src/components/UI/PanelParts";
import { MaterialTip } from "../src/components/UI/MaterialTip";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  usePlayerStore.setState((state) => ({ player: { ...state.player, materials: { "Núcleo de Zegion": decimal(2) } } }));
});
afterEach(cleanup);

const renderChip = () => render(<Chip ok={false} material="Núcleo de Zegion">{"Núcleo de Zegion 2/3"}</Chip>);
const anchor = () => screen.getByText(/Núcleo de Zegion 2\/3/);

describe("MaterialTip: dónde conseguir un material", () => {
  it("no altera el texto del chip y no hay globo hasta interactuar", () => {
    renderChip();
    expect(anchor()).toBeInTheDocument();
    expect(anchor()).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("al pasar el ratón muestra la fuente y cuántos tienes; al salir se oculta", () => {
    renderChip();
    fireEvent.mouseEnter(anchor());
    const tip = screen.getByRole("tooltip");
    expect(tip).toHaveTextContent("Zegion, Rey Insecto (Cap. 13 · Cámara de Zegion)");
    expect(tip).toHaveTextContent("Tú tienes 2");
    expect(tip).toHaveStyle({ maxWidth: "280px" });
    expect(anchor()).toHaveAttribute("aria-describedby", tip.id);
    fireEvent.mouseLeave(anchor());
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("con teclado: es enfocable, abre al enfocar y cierra con Esc o al perder el foco", () => {
    renderChip();
    expect(anchor()).toHaveAttribute("tabindex", "0");
    fireEvent.focus(anchor());
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.focus(anchor());
    fireEvent.blur(anchor());
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("con toque alterna abierto/cerrado y un toque fuera lo cierra", () => {
    render(<><MaterialTip name="Núcleo de Zegion">Zegion</MaterialTip><p>fuera</p></>);
    const el = screen.getByText("Zegion");
    fireEvent.touchStart(el); fireEvent.mouseEnter(el); fireEvent.click(el);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.touchStart(el); fireEvent.click(el);
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.touchStart(el); fireEvent.click(el);
    act(() => { fireEvent.touchStart(screen.getByText("fuera")); });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("no se sale de la pantalla (se ajusta al borde derecho)", () => {
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      return (this as HTMLElement).getAttribute("role") === "tooltip" ? ({ width: 280, height: 60, left: 0, top: 0, right: 280, bottom: 60 } as DOMRect) : ({ width: 50, height: 20, left: 1000, top: 100, right: 1050, bottom: 120 } as DOMRect);
    };
    try {
      renderChip();
      fireEvent.mouseEnter(anchor());
      const left = parseFloat(screen.getByRole("tooltip").style.left);
      expect(left + 280).toBeLessThanOrEqual(window.innerWidth - 8);
    } finally { Element.prototype.getBoundingClientRect = original; }
  });

  it("un material desconocido dice «Fuente desconocida»", () => {
    render(<MaterialTip name="Nada">Nada</MaterialTip>);
    fireEvent.focus(screen.getByText("Nada"));
    expect(screen.getByRole("tooltip")).toHaveTextContent("Fuente desconocida");
  });
});

describe("paneles reales con tooltip de material", () => {
  it("Forja (receta): el chip de material abre el globo y conserva su texto", async () => {
    const { CraftingPanel } = await import("../src/components/UI/CraftingPanel");
    render(<CraftingPanel />);
    const chip = screen.getAllByText(/Gel de Slime 0\/3/)[0];
    fireEvent.focus(chip);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Slime común");
  });

  it("Intercambio: el nombre del material tiene globo", async () => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, materials: { "Gel de Slime": decimal(4) } } }));
    const { MaterialExchangePanel } = await import("../src/components/UI/MaterialExchangePanel");
    render(<MaterialExchangePanel />);
    fireEvent.focus(screen.getByText("Gel de Slime"));
    expect(screen.getByRole("tooltip")).toHaveTextContent("Tú tienes 4");
  });
});
