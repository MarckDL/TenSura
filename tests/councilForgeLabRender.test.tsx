import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AlliesPanel } from "../src/components/City/AlliesPanel";
import { MissionBoard } from "../src/components/City/MissionBoard";
import { CraftingPanel, RecipeCard, UpgradeCard } from "../src/components/UI/CraftingPanel";
import { SkillLabPanel } from "../src/components/UI/SkillLabPanel";
import { itemKind } from "../src/components/icons/ItemIcons";
import { allyStats } from "../src/data/allyGrowth";
import { itemsById } from "../src/data/items";
import { recipes } from "../src/data/recipes";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { useMissionStore } from "../src/store/useMissionStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

beforeEach(() => {
  useGameStore.getState().resetProgress();
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useAllyStore.getState().resetAllies();
  useMissionStore.getState().resetMissions();
});
afterEach(cleanup);

describe("forja · tarjeta de receta", () => {
  const gel = recipes.find((recipe) => recipe.id === "gel-sigil")!;
  it("sin materiales marca ✗ y deja el botón deshabilitado", () => {
    render(<RecipeCard recipe={gel} />);
    expect(screen.getByText(/Gel de Slime 0\/3/).textContent).toContain("✗");
    expect(screen.getByRole("button", { name: "Fabricar Sello de Gel" })).toBeDisabled();
  });
  it("con todo listo marca ✓, el botón dice Fabricar y fabrica", () => {
    useCityStore.setState({ buildingLevels: { forge: 1 } });
    useGameStore.setState({ defeatedEnemyIds: ["common-slime"] });
    usePlayerStore.setState((s) => ({ player: { ...s.player, souls: decimal(100), materials: { "Gel de Slime": decimal(3), "Cuerno de Conejo": decimal(1) } } }));
    render(<RecipeCard recipe={gel} />);
    expect(screen.getByText(/Gel de Slime 3\/3/).textContent).toContain("✓");
    const button = screen.getByRole("button", { name: "Fabricar Sello de Gel" });
    expect(button).toHaveTextContent("Fabricar");
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(usePlayerStore.getState().player.inventory["crafted-gel-sigil"]).toBe(1);
  });
  it("el filtro por tipo y «Solo fabricables» reducen la lista", () => {
    render(<CraftingPanel />);
    const all = screen.getAllByRole("button", { name: /^Fabricar / }).length;
    fireEvent.click(screen.getByRole("button", { name: "Armas" }));
    expect(screen.getAllByRole("button", { name: /^Fabricar / }).length).toBeLessThan(all);
    fireEvent.click(screen.getByRole("button", { name: "Todos" }));
    fireEvent.click(screen.getByLabelText("Solo fabricables"));
    expect(screen.queryAllByRole("button", { name: /^Fabricar / })).toHaveLength(0);
  });
  it("elige icono por nombre o por ranura", () => {
    expect(itemKind("Arco de Colmillo de Lobo", "weapon")).toBe("bow");
    expect(itemKind("Grebas del Conejo Veloz", "armor")).toBe("boots");
    expect(itemKind("Algo raro", "accessory")).toBe("amulet");
  });
});

describe("forja · tarjeta de mejora", () => {
  it("muestra antes → después con el +5 % y el requisito de Forja", () => {
    useCityStore.setState({ buildingLevels: { forge: 1 } });
    usePlayerStore.setState((s) => ({ player: { ...s.player, level: 10, souls: decimal(1000), materials: { "Gel de Slime": decimal(10) } } }));
    render(<UpgradeCard item={itemsById["shop-iron-sword"]} />);
    expect(screen.getByText(/STR 8 → 8/)).toBeInTheDocument();
    expect(screen.getByText("(+5 %)")).toBeInTheDocument();
    expect(screen.getByText(/Normal · Mejora \+0\/10/)).toBeInTheDocument();
    expect(screen.getByText(/Requiere Forja Nv\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mejorar a +1" })).toBeEnabled();
  });
});

describe("consejo · ficha de aliado", () => {
  const wolf = { id: "ally-1", defId: "wolf-pack", name: "Lobito", level: 15, xp: 10, role: "idle", buildingId: null } as never;
  beforeEach(() => useCityStore.setState({ buildingLevels: { "council-hall": 1 }, magicules: 9999 }));
  it("muestra retrato, estado, stats con icono y botón de evolucionar", () => {
    useAllyStore.setState({ allies: [wolf] });
    render(<AlliesPanel />);
    const list = screen.getByRole("list", { name: "Aliados" });
    expect(within(list).getByText("Descansa")).toBeInTheDocument();
    const sheet = screen.getByLabelText("Ficha de Lobito");
    expect(sheet).toHaveTextContent(`STR${Math.round(allyStats("wolf-pack", 15).str)}`);
    expect(within(sheet).getByRole("progressbar", { name: "Experiencia de Lobito" })).toBeInTheDocument();
    expect(within(sheet).getByRole("button", { name: /Evolucionar a Lobo Tormenta/ })).toBeEnabled();
  });
  it("«Compañero» se muestra como En combate", () => {
    useAllyStore.setState({ allies: [{ ...(wolf as object), role: "companion" } as never] });
    render(<AlliesPanel />);
    expect(within(screen.getByRole("list", { name: "Aliados" })).getByText("En combate")).toBeInTheDocument();
  });
});

describe("consejo · tablón con completadas", () => {
  it("cuenta disponibles/completadas, sella la completada y etiqueta el tipo", () => {
    useCityStore.setState({ buildingLevels: { "council-hall": 1 } });
    useMissionStore.setState({ completed: ["hunt-slimes"] });
    render(<MissionBoard />);
    expect(screen.getByLabelText("Resumen de misiones")).toHaveTextContent(/Disponibles \(\d+\) · Completadas \(1\)/);
    const done = screen.getByText("Limpieza de la cueva").closest("article") as HTMLElement;
    expect(done).toHaveTextContent("Completada");
    expect(done.className).toContain("emerald");
    expect(within(done).getByText("Caza")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /2\. Bosque de Jura/ }));
    expect(within(screen.getByText("Reclutar al Clan Goblin").closest("article") as HTMLElement).getByText("Reclutamiento")).toBeInTheDocument();
  });
});

describe("taller · pestañas", () => {
  it("tiene tres pestañas con su banner y se navega con flechas", () => {
    usePlayerStore.setState((s) => ({ player: { ...s.player, skillIds: ["pride"] } }));
    render(<SkillLabPanel />);
    const tabs = within(screen.getByRole("tablist", { name: "Taller de habilidades" })).getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Fusión de habilidades", "Rutas definitivas", "Evoluciones lineales"]);
    expect(screen.getByRole("tabpanel")).toHaveTextContent(/Habilidades híbridas \(Fusión\)Disponibles: 0 \/ \d+/);
    expect(screen.getAllByText(/Recetas especiales con resultado fijo/)).toHaveLength(1);
    act(() => { fireEvent.keyDown(tabs[0], { key: "ArrowRight" }); });
    expect(screen.getByRole("tab", { name: "Rutas definitivas" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: "Evoluciones lineales" }));
    expect(screen.getAllByText("Antes:").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /^Evolucionar/ })[0]).toBeDisabled();
  });
});
