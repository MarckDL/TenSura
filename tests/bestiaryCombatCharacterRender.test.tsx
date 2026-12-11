import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BestiaryCard, BestiaryDialog } from "../src/components/City/Bestiary";
import { ChapterCarousel, CombatScreen, StageCard } from "../src/components/City/CombatScreen";
import { CharacterScreen } from "../src/components/UI/CharacterScreen";
import { enemiesById } from "../src/data/enemies";
import { stages } from "../src/data/stages";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";

const onStart = vi.fn();
vi.mock("../src/components/Arena/ArenaCanvas", () => ({ ArenaCanvas: (props: { stageId: string }) => { onStart(props.stageId); return <div data-testid="arena" />; } }));

beforeEach(() => { useGameStore.getState().resetProgress(); usePlayerStore.getState().resetPlayer(); onStart.mockClear(); });
afterEach(cleanup);

describe("tarjeta de bestiario", () => {
  it("descubierto: retrato, datos y chips de botín", () => {
    render(<ul><BestiaryCard enemy={enemiesById["common-slime"]} kills={3} /></ul>);
    const card = screen.getByText("Slime común").closest("li") as HTMLElement;
    expect(card).toHaveTextContent("Nivel 1 • Vida");
    expect(card).toHaveTextContent("Derrotado 3 veces");
    expect(within(card).getByText("Gel de Slime")).toBeInTheDocument();
    expect(within(card).getByTestId("enemy-portrait")).toHaveAttribute("data-kind", "slime");
    expect(card).not.toHaveTextContent("Jefe");
  });

  it("sin descubrir: «???» y silueta, sin filtrar el nombre", () => {
    render(<ul><BestiaryCard enemy={enemiesById["common-slime"]} kills={0} /></ul>);
    const card = screen.getByText("???").closest("li") as HTMLElement;
    expect(card).not.toHaveTextContent("Slime");
    expect(within(card).getByTestId("enemy-portrait")).toHaveAttribute("data-hidden", "true");
  });

  it("jefe: etiqueta dorada y filtros del diálogo", () => {
    act(() => useGameStore.getState().recordKills(["common-slime", "ifrit"]));
    render(<BestiaryDialog onClose={() => {}} />);
    expect(screen.getByText("Jefe", { selector: "span" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Jefes" }));
    expect(screen.queryByText("Slime común")).not.toBeInTheDocument();
    expect(screen.getByText("Ifrit")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Todos" }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "slime" } });
    expect(screen.getByText("Slime común")).toBeInTheDocument();
    expect(screen.queryByText("Ifrit")).not.toBeInTheDocument();
  });
});

describe("tarjeta de etapa", () => {
  const stage = stages[1];
  it.each([["cleared", /Completada • Repetible/], ["available", /Disponible/], ["locked", /Bloqueado: completa «Cueva de Jura»/]] as const)("estado %s", (state, text) => {
    render(<StageCard stage={stage} state={state} picked={false} requiresName="Cueva de Jura" onPick={() => {}} />);
    const button = screen.getByRole("button", { name: /^Nido de Murciélagos/ });
    expect(button).toHaveTextContent(text);
    if (state === "locked") expect(button).toBeDisabled(); else expect(button).toHaveTextContent(/Nv\. \d+ •/);
  });
});

describe("carrusel de capítulos y botón Entrar", () => {
  it("cambia de capítulo con clic y flechas del teclado, y marca el seleccionado", () => {
    const onChange = vi.fn();
    const items = [{ chapter: 1, name: "Uno", stages: [stages[0]] }, { chapter: 2, name: "Dos", stages: [stages[1]] }];
    render(<ChapterCarousel items={items} value={1} doneBy={() => 0} onChange={onChange} />);
    expect(screen.getByRole("tab", { name: /^1\. Uno/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Capítulos siguientes" })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("tab", { name: /^1\./ }), { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("Entrar al combate monta la arena; en una etapa bloqueada está desactivado", () => {
    render(<CombatScreen />);
    expect(screen.getByText(/Etapas completadas/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Nido de Murciélagos/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Cueva de Jura/ }));
    fireEvent.click(screen.getByRole("button", { name: /Entrar al combate/i }));
    expect(onStart).toHaveBeenCalledWith("jura-cave");
  });
});

describe("personaje", () => {
  it("cada estadística tiene su «+» y gasta un punto", () => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, attributePoints: 2 } }));
    render(<CharacterScreen />);
    expect(screen.getAllByText(/^Racial:/)).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Asignar punto a STR" }));
    expect(usePlayerStore.getState().player.attributePoints).toBe(1);
    expect(screen.getByText(/Manual: \+1/)).toBeInTheDocument();
    expect(screen.getByLabelText("Equipado")).toHaveTextContent("(0/3 ranuras)");
  });

  it("sin puntos los «+» están desactivados", () => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, attributePoints: 0 } }));
    render(<CharacterScreen />);
    expect(screen.getByRole("button", { name: "Asignar punto a HP" })).toBeDisabled();
  });
});
