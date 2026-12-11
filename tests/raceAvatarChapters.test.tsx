import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CombatScreen } from "../src/components/City/CombatScreen";
import { RaceAvatar } from "../src/components/UI/RaceAvatar";
import { stages } from "../src/data/stages";
import { useGameStore } from "../src/store/useGameStore";

vi.mock("../src/components/Arena/ArenaCanvas", () => ({ ArenaCanvas: () => null }));

afterEach(cleanup);

describe("RaceAvatar", () => {
  it.each([["slime", "slime"], ["human", "hero"], ["goblin", "goblin"], ["wolf", "wolf"], ["skeleton", "skeleton"], ["orc", "orc"], ["lizardman", "lizard"], ["black-spider", "spider"], ["naga", "snake"], ["vampire", "hero"]])("%s dibuja %s", (raceId, kind) => {
    render(<RaceAvatar raceId={raceId} />);
    expect(screen.getByTestId("race-avatar")).toHaveAttribute("data-kind", kind);
    expect(screen.getByRole("img")).toBeInTheDocument();
  });
});

describe("CombatScreen por capítulos", () => {
  it("muestra progreso por capítulo, repetibles y cambia de capítulo", () => {
    useGameStore.setState({ clearedStageIds: ["jura-cave", "jura-bat-nest"] });
    render(<CombatScreen />);
    const ch1 = stages.filter((s) => s.chapter === 1);
    expect(screen.getByRole("progressbar", { name: "Progreso del capítulo 1" })).toHaveAttribute("aria-valuenow", "2");
    expect(screen.getByText(`2 / ${ch1.length} completadas`)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cueva de Jura Completada • Repetible/ })).toBeEnabled();
    expect(screen.getByText(/Bloqueado: completa «Guarida de la Araña Negra»/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /^2\./ }));
    expect(screen.queryByRole("button", { name: /Nido de Murciélagos/ })).toBeNull();
    expect(screen.getByRole("progressbar", { name: "Progreso del capítulo 2" })).toHaveAttribute("aria-valuenow", "0");
    useGameStore.getState().resetProgress();
  });
});
