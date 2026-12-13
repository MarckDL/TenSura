import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SkillsScreen } from "../src/components/UI/SkillsScreen";
import { practiceRequiredProgress } from "../src/data/skillProgression";
import { usePlayerStore } from "../src/store/usePlayerStore";

const give = (extra: Record<string, unknown>) => usePlayerStore.setState((state) => ({ player: { ...state.player, ...extra } }));

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  give({ skillIds: ["black-ray", "flame-breath", "fire-resistance", "reaper"], intrinsicSkillIds: [], activeSkillLoadoutIds: ["black-ray"], passiveSkillLoadoutIds: [], spiritSkillLoadoutId: null, skillPractice: {}, skillFragments: {} });
});
afterEach(cleanup);

describe("pantalla de habilidades", () => {
  it("tiene las pestañas (role=tablist) y abre en Activas si nada está en práctica", () => {
    render(<SkillsScreen />);
    const tabs = within(screen.getByRole("tablist", { name: "Secciones de habilidades" })).getAllByRole("tab").map((tab) => tab.getAttribute("title"));
    expect(tabs).toEqual(["Aprendiendo", "Activas", "Pasivas", "Espíritu", "Rangos"]);
    expect(screen.queryByRole("tab", { name: /Fusión/ })).toBeNull();
    expect(screen.getByRole("tab", { name: /Activas/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Rayo Negro");
  });

  it("separa activas y pasivas y las flechas cambian de pestaña", () => {
    render(<SkillsScreen />);
    const panel = () => screen.getByRole("tabpanel");
    expect(within(panel()).queryByText("Resistencia al Fuego")).toBeNull();
    fireEvent.keyDown(screen.getByRole("tab", { name: /Activas/ }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: /Pasivas/ })).toHaveAttribute("aria-selected", "true");
    expect(panel()).toHaveTextContent("Resistencia al Fuego");
    expect(within(panel()).queryByText(/Rayo Negro/)).toBeNull();
  });

  it("equipar desde la lista actualiza el resumen de equipadas", () => {
    render(<SkillsScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Equipar Aliento de Llamas" }));
    expect(usePlayerStore.getState().player.activeSkillLoadoutIds).toEqual(["black-ray", "flame-breath"]);
    expect(within(screen.getByLabelText("Barra de combate")).getByText(/Aliento de Llamas/)).toBeInTheDocument();
  });

  it("el buscador filtra y muestra estado vacío", () => {
    render(<SkillsScreen />);
    fireEvent.change(screen.getByLabelText("Buscar habilidad"), { target: { value: "zzz" } });
    expect(screen.getByText(/Ninguna habilidad coincide/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Buscar habilidad"), { target: { value: "llamas" } });
    expect(within(screen.getByRole("tabpanel")).getByText(/Aliento de Llamas/)).toBeInTheDocument();
    expect(within(screen.getByRole("tabpanel")).queryByText(/Rayo Negro/)).toBeNull();
  });

  it("el espíritu sin habilidades muestra un estado vacío", () => {
    render(<SkillsScreen />);
    fireEvent.click(screen.getByRole("tab", { name: /Espíritu/ }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent(/Todavía no tienes habilidades de espíritu/);
  });

  it("«Aprendiendo» va primero cuando hay práctica y muestra barra de progreso y fragmentos", () => {
    const required = practiceRequiredProgress.hunger;
    give({ skillPractice: { hunger: 5 }, skillFragments: { fighter: 2 } });
    render(<SkillsScreen />);
    expect(screen.getByRole("tab", { name: /Aprendiendo/ })).toHaveAttribute("aria-selected", "true");
    const bar = screen.getByRole("progressbar", { name: "Práctica de Hambre" });
    expect(bar).toHaveAttribute("aria-valuenow", "5");
    expect(bar).toHaveAttribute("aria-valuemax", String(required));
    expect(screen.getByText(`Práctica 5/${required}`)).toBeInTheDocument();
    expect(screen.getByText(/Fragmentos ×2/)).toBeInTheDocument();
  });

  it("al completar la práctica aparece «Reclamar» y da la habilidad", () => {
    give({ skillPractice: { hunger: practiceRequiredProgress.hunger } });
    render(<SkillsScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Reclamar" }));
    expect(usePlayerStore.getState().player.skillIds).toContain("hunger");
  });

  it("el códice se pliega y filtra por estado", () => {
    render(<SkillsScreen />);
    fireEvent.click(screen.getByRole("tab", { name: /Aprendiendo/ }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent(/Aún no practicas nada/);
    fireEvent.click(screen.getByRole("button", { name: /Códice de habilidades/ }));
    fireEvent.change(screen.getByLabelText("Estado del códice"), { target: { value: "owned" } });
    const codex = screen.getByLabelText("Códice de habilidades");
    expect(within(codex).getAllByText("Poseída").length).toBe(4);
    expect(within(codex).queryByText("Bloqueada")).toBeNull();
  });

  it("Rangos muestra la barra de 4 pasos, requisitos y el aviso del Taller", () => {
    render(<SkillsScreen />);
    fireEvent.click(screen.getByRole("tab", { name: /Rangos/ }));
    const card = screen.getByLabelText("Rango de Rayo Negro: Base").closest("li")!;
    expect(within(screen.getByLabelText("Rango de Rayo Negro: Base")).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Base", "Avanzada", "Superior", "Trascendida"]);
    expect(within(card).getByRole("button", { name: "Mejorar" })).toBeDisabled();
    expect(within(card).getByLabelText("Requisitos")).toHaveTextContent(/Nivel/);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Fusiones y evoluciones: en el Taller de Habilidades (Tempest).");
  });

  it("las ranuras equipadas se pueden quitar y el detalle muestra coste y recarga", () => {
    render(<SkillsScreen />);
    fireEvent.click(screen.getAllByRole("button", { name: "Ver detalle" })[0]);
    expect(screen.getByRole("tabpanel")).toHaveTextContent(/MP/);
    expect(screen.getByRole("tabpanel")).toHaveTextContent(/Recarga/);
    fireEvent.click(screen.getByRole("button", { name: "Desequipar Rayo Negro" }));
    expect(usePlayerStore.getState().player.activeSkillLoadoutIds).toEqual([]);
    expect(within(screen.getByLabelText("Barra de combate")).getAllByText("Vacío")).toHaveLength(4);
  });

  it("una práctica completa muestra el aviso y una parcial no tiene Reclamar", () => {
    const required = practiceRequiredProgress.hunger;
    give({ skillPractice: { hunger: required, gluttony: 1 } });
    render(<SkillsScreen />);
    expect(screen.getByText("Listo para reclamar la habilidad")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Reclamar" })).toHaveLength(1);
    fireEvent.change(screen.getByLabelText("Filtrar prácticas"), { target: { value: "progress" } });
    expect(screen.queryByRole("button", { name: "Reclamar" })).toBeNull();
  });
});
