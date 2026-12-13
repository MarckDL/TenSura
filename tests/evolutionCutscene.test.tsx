import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { audio } from "../src/audio/audioEngine";
import { EvolutionCutscene } from "../src/components/UI/EvolutionCutscene";
import { xpToReach } from "./helpers/xp";
import { useCutscene } from "../src/store/useCutscene";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";

const item = (over = {}) => ({ kind: "race" as const, fromId: "slime", toId: "demon-slime", name: "Slime Demonio", fromName: "Slime", chips: ["HP +10", "MAG +5"], ...over });
const reduceMotion = (on: boolean) => vi.stubGlobal("matchMedia", (query: string) => ({ matches: on && query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

beforeEach(() => { vi.useFakeTimers(); useCutscene.getState().clear(); reduceMotion(false); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); useCutscene.getState().clear(); });

describe("EvolutionCutscene", () => {
  it("no muestra nada sin cola; muestra un diálogo accesible con fases, chips y botón Continuar", () => {
    render(<EvolutionCutscene />);
    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => useCutscene.getState().enqueue(item()));
    const dialog = screen.getByRole("dialog", { name: "¡Evolución!" });
    expect(dialog).toHaveAttribute("aria-modal", "true"); expect(dialog).toHaveAttribute("data-phase", "0");
    expect(document.activeElement).toBe(dialog);
    expect(screen.queryByRole("button", { name: "Continuar" })).toBeNull();
    act(() => { vi.advanceTimersByTime(2200); });
    expect(dialog).toHaveAttribute("data-phase", "2");
    expect(screen.getByText("HP +10")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(1300); });
    const button = screen.getByRole("button", { name: "Continuar" });
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("solo se puede omitir tras 1 s (clic, Esc o Intro) y encola varias evoluciones", () => {
    render(<EvolutionCutscene />);
    act(() => { useCutscene.getState().enqueue(item()); useCutscene.getState().enqueue(item({ kind: "skill", fromId: "gluttony", toId: "beelzebuth", name: "Beelzebuth", fromName: "Gluttony", chips: [], special: true })); useCutscene.getState().enqueue(item({ kind: "ally", fromId: "goblin", toId: "hobgoblin", name: "Gob", fromName: "Goblin" })); });
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("dialog")).toHaveAttribute("data-tone", "race");
    act(() => { vi.advanceTimersByTime(1000); });
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("dialog")).toHaveAttribute("data-tone", "skill");
    expect(screen.getByRole("dialog").className).toContain("evo-special");
    act(() => { vi.advanceTimersByTime(1000); });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(screen.getByRole("dialog")).toHaveAttribute("data-tone", "ally");
    act(() => { vi.advanceTimersByTime(1000); });
    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("con movimiento reducido muestra el resultado y el botón de inmediato, sin fases", () => {
    reduceMotion(true);
    render(<EvolutionCutscene />);
    act(() => useCutscene.getState().enqueue(item()));
    expect(screen.getByRole("dialog")).toHaveAttribute("data-phase", "3"); expect(screen.getByRole("dialog").className).toContain("evo-reduced");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("suena la fanfarria y baja la música", () => {
    const play = vi.spyOn(audio, "play"); const duck = vi.spyOn(audio, "duck");
    render(<EvolutionCutscene />);
    act(() => useCutscene.getState().enqueue(item({ special: true })));
    expect(play).toHaveBeenCalledWith("evolve-ultimate", expect.anything()); expect(duck).toHaveBeenCalled();
    play.mockRestore(); duck.mockRestore();
  });
});

describe("disparadores", () => {
  it("evolucionar de verdad encola; cargar o importar un guardado no", () => {
    const { unmount } = render(<EvolutionCutscene />);
    useGameStore.getState().resetProgress(); usePlayerStore.getState().resetPlayer();
    const player = usePlayerStore.getState().player;
    // Sin cumplir requisitos la acción no hace nada y no se anima.
    act(() => usePlayerStore.getState().evolve("slime-to-demon-slime"));
    expect(useCutscene.getState().queue).toHaveLength(0);
    // Cambio directo de estado (lo que hace cargar/importar): tampoco.
    act(() => usePlayerStore.setState({ player: { ...player, raceId: "demon-slime", evolutionHistory: ["slime-to-demon-slime"] } }));
    expect(useCutscene.getState().queue).toHaveLength(0);
    act(() => usePlayerStore.setState({ player }));
    // Cumpliendo requisitos sí.
    act(() => {
      const empty = { souls: 0, experience: 0, materials: [] as string[], skillIds: [] as string[] };
      useGameStore.getState().recordVictory("geld", { ...empty, evolutionUnlockId: "base-evolution-route" });
      usePlayerStore.getState().applyQuizResult({ raceId: "slime", skillIds: ["predator", "great-sage"] });
      useGameStore.getState().recordStageClear("jura-wolf-lair");
      usePlayerStore.getState().grantCombatRewards({ ...empty, souls: 1200, experience: xpToReach(12) + 25 });
      for (let i = 0; i < 12; i++) usePlayerStore.getState().grantCombatRewards({ ...empty, materials: ["Gel de Slime"] });
      for (let i = 0; i < 3; i++) usePlayerStore.getState().grantCombatRewards({ ...empty, materials: ["Núcleo Ígneo"] });
      usePlayerStore.getState().evolve("slime-to-demon-slime");
    });
    const [queued] = useCutscene.getState().queue;
    expect(queued).toMatchObject({ kind: "race", fromId: "slime", toId: "demon-slime" });
    expect(queued.chips.length).toBeGreaterThan(0);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    unmount();
  });
  it("acciones fallidas de aliado y habilidad no encolan, y reinstalar no duplica", async () => {
    const { installCutsceneTriggers } = await import("../src/store/cutsceneTriggers");
    const { useAllyStore } = await import("../src/store/useAllyStore");
    const stop = installCutsceneTriggers(); const stop2 = installCutsceneTriggers();
    expect(useAllyStore.getState().evolveAlly("ally-404")).toBe(false);
    expect(usePlayerStore.getState().rankUpSkill("no-existe").ok).toBe(false);
    usePlayerStore.getState().evolveSkill("no-existe");
    expect(useCutscene.getState().queue).toHaveLength(0);
    stop2(); stop();
  });
});
