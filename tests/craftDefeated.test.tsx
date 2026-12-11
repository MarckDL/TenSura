import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CraftingPanel } from "../src/components/UI/CraftingPanel";
import { SkillLabPanel } from "../src/components/UI/SkillLabPanel";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

beforeEach(() => { useGameStore.getState().resetProgress(); usePlayerStore.getState().resetPlayer(); });
afterEach(cleanup);

describe("receta: jefe derrotado en la arena", () => {
  const setup = () => {
    useCityStore.setState((s) => ({ buildingLevels: { ...s.buildingLevels, forge: 3 } }));
    usePlayerStore.setState((s) => ({ player: { ...s.player, level: 10, souls: decimal(500), materials: { "Piel de Lobo": decimal(3), "Colmillo de Lobo": decimal(1) } } }));
  };
  it("con solo killCounts (arena) el Arco de Colmillo de Lobo se puede fabricar", () => {
    setup();
    useGameStore.setState({ killCounts: { "leader-wolf": 2 } });
    render(<CraftingPanel />);
    expect(screen.queryByText("Derrota a Líder Lobo")).toBeNull();
    act(() => usePlayerStore.getState().craft("wolf-bow"));
    expect(usePlayerStore.getState().player.inventory["crafted-wolf-bow"]).toBe(1);
  });
  it("sin victorias sigue pidiendo derrotarlo", () => {
    setup();
    render(<CraftingPanel />);
    act(() => usePlayerStore.getState().craft("wolf-bow"));
    expect(usePlayerStore.getState().player.inventory["crafted-wolf-bow"]).toBeUndefined();
  });
});

describe("laboratorio: Depredador → Gluttony", () => {
  const ready = () => usePlayerStore.setState((s) => ({ player: { ...s.player, level: 8, souls: decimal(1000), skillIds: ["predator"], materials: { "Gel de Slime": decimal(5), "Núcleo Ígneo": decimal(1) } } }));
  it("muestra la ruta bloqueada en rojo y el botón coincide con evolveSkill", () => {
    ready();
    render(<SkillLabPanel />);
    fireEvent.click(screen.getByRole("tab", { name: "Evoluciones lineales" }));
    const route = screen.getAllByText(/Ruta de evolución desbloqueada/)[0];
    expect(route.className).toContain("rose");
    const button = screen.getAllByRole("button", { name: /^Evolucionar/ })[0];
    expect(button).toBeDisabled();
    act(() => usePlayerStore.getState().evolveSkill("evolve-predator-gluttony"));
    expect(usePlayerStore.getState().player.skillIds).not.toContain("gluttony");
  });
  it("con la ruta desbloqueada todo verde, habilitado y evoluciona", () => {
    ready();
    useGameStore.setState({ evolutionUnlockIds: ["base-evolution-route"] });
    render(<SkillLabPanel />);
    fireEvent.click(screen.getByRole("tab", { name: "Evoluciones lineales" }));
    expect(screen.getAllByRole("button", { name: /^Evolucionar/ })[0]).toBeEnabled();
    act(() => usePlayerStore.getState().evolveSkill("evolve-predator-gluttony"));
    expect(usePlayerStore.getState().player.skillIds).toContain("gluttony");
  });
});
