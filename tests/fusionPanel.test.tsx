import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FusionPanel } from "../src/components/UI/FusionPanel";
import { skillsById } from "../src/data/skills";
import { useCityStore } from "../src/store/useCityStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

beforeEach(() => {
  for (const id of Object.keys(skillsById)) if (id.startsWith("fusion:")) delete skillsById[id];
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useCityStore.setState({ buildingLevels: { "skill-workshop": 1 } });
  usePlayerStore.setState((state) => ({ player: { ...state.player, souls: decimal(1000), skillIds: ["degenerate", "black-ray"], intrinsicSkillIds: ["flame-breath"], fusedSkills: [] } }));
});
afterEach(cleanup);

const pick = (a: string, b: string) => {
  fireEvent.change(screen.getByLabelText("Habilidad A"), { target: { value: a } });
  fireEvent.change(screen.getByLabelText("Habilidad B"), { target: { value: b } });
};

describe("fusion panel", () => {
  it("previews what the hybrid does and its cost before fusing", () => {
    render(<FusionPanel />);
    pick("black-ray", "flame-breath");
    const preview = screen.getByLabelText("Vista previa");
    expect(preview).toHaveTextContent("Rayo Negro + Aliento de Llamas");
    expect(preview).toHaveTextContent("330 almas");
    expect(preview).toHaveTextContent(/proyectil de fire 24/);
  });

  it("explains why a fusion is not possible and disables the button", () => {
    render(<FusionPanel />);
    pick("black-ray", "black-ray");
    expect(screen.getByLabelText("Vista previa")).toHaveTextContent(/distintas/);
    expect(screen.getByRole("button", { name: "Fusionar" })).toBeDisabled();
  });

  it("fusing creates the hybrid and shows the usage counter", () => {
    render(<FusionPanel />);
    pick("black-ray", "flame-breath");
    fireEvent.change(screen.getByLabelText("Nombre de la híbrida"), { target: { value: "Llama Umbría" } });
    fireEvent.click(screen.getByRole("button", { name: "Fusionar" }));
    expect(usePlayerStore.getState().player.fusedSkills[0].name).toBe("Llama Umbría");
    expect(screen.getByText(/Híbridas: 1\/5/)).toBeInTheDocument();
  });

  it("says Degenerate is needed when the player lacks it", () => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, skillIds: ["black-ray"] } }));
    render(<FusionPanel />);
    pick("black-ray", "flame-breath");
    expect(screen.getByLabelText("Vista previa")).toHaveTextContent(/Degenerate o Fusionist/);
  });
});

describe("fusion panel · workshop workers", () => {
  it("allies working in the workshop lower the previewed cost", async () => {
    const { useAllyStore } = await import("../src/store/useAllyStore");
    useAllyStore.setState({ allies: [
      { id: "a", defId: "goblin-clan", name: "A", level: 1, xp: 0, role: "worker", buildingId: "skill-workshop" },
      { id: "b", defId: "goblin-clan", name: "B", level: 1, xp: 0, role: "worker", buildingId: "skill-workshop" },
    ] });
    render(<FusionPanel />);
    pick("black-ray", "flame-breath");
    expect(screen.getByLabelText("Vista previa")).toHaveTextContent("297 almas"); // 330 - 10 %
    fireEvent.click(screen.getByRole("button", { name: "Fusionar" }));
    expect(usePlayerStore.getState().player.souls.toNumber()).toBe(1000 - 297);
    useAllyStore.getState().resetAllies();
  });
});

describe("fusion panel · what improves", () => {
  it("compares both parents with the hybrid: power, MP and cooldown", () => {
    render(<FusionPanel />);
    pick("black-ray", "flame-breath");
    const preview = screen.getByLabelText("Vista previa");
    expect(preview).toHaveTextContent("Rayo Negro: poder 25");
    expect(preview).toHaveTextContent("Aliento de Llamas: poder 30");
    expect(preview).toHaveTextContent("Híbrida: poder total 44");
    expect(preview).toHaveTextContent(/recarga \d+ s/);
    expect(preview).toHaveTextContent("Cada parte conserva el 80 % de su poder");
  });
});
