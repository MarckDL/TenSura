import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import { toArenaSkill } from "../src/arena/skills";
import { SkillLearningPanel } from "../src/components/UI/SkillLearningPanel";
import { SkillLabPanel } from "../src/components/UI/SkillLabPanel";
import { skillEvolutionDefinitions, skillFusionRecipes, practiceSkillsByEnemyId } from "../src/data/skillProgression";
import { combatSummary } from "../src/data/skillHelp";
import { skillsById } from "../src/data/skills";
import { stages } from "../src/data/stages";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";
import type { ArenaInput } from "../src/arena/types";

const SINS: Record<string, string> = { pride: "lucifer", envy: "satan", wrath: "samael", sloth: "belphegor", greed: "mammon", lust: "asmodeus" };
const SPIRITS = ["ifrit-summon", "wind-spirit", "water-spirit", "earth-spirit"];
const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const stats = { hp: 1000, mp: 500, str: 40, mag: 40, def: 5, spd: 40 };

const rich = (skillIds: string[], cleared: string[] = []) => {
  useGameStore.getState().resetProgress();
  usePlayerStore.getState().resetPlayer();
  useGameStore.setState((s) => ({ evolutionUnlockIds: [...s.evolutionUnlockIds, "base-evolution-route"], clearedStageIds: cleared }));
  const materials = Object.fromEntries([...new Set([...["Cuerno de Ogro", "Membrana de Ala"], ...skillEvolutionDefinitions.flatMap((evolution) => Object.keys(evolution.materialCosts))])].map((m) => [m, decimal(99)]));
  usePlayerStore.setState((s) => ({ player: { ...s.player, level: 99, souls: decimal(1e9), materials, skillIds, intrinsicSkillIds: [], activeSkillLoadoutIds: [skillIds[0]], passiveSkillLoadoutIds: [skillIds[0]], skillRanks: { [skillIds[0]]: 2 } } }));
};

afterEach(cleanup);

describe("evoluciones nombradas", () => {
  it("los seis pecados evolucionan a su forma y exigen un jefe existente", () => {
    for (const [from, to] of Object.entries(SINS)) {
      const evolution = skillEvolutionDefinitions.find((entry) => entry.fromSkillId === from);
      expect(evolution?.toSkillId, from).toBe(to);
      expect(skillsById[to].category).toBe("ultimate");
      expect(evolution!.requiredStageIds, from).toContain("jura-orc-lord");
    }
    for (const evolution of skillEvolutionDefinitions) {
      expect(skillsById[evolution.fromSkillId], evolution.id).toBeDefined();
      expect(skillsById[evolution.toSkillId], evolution.id).toBeDefined();
      for (const id of evolution.requiredStageIds ?? []) expect(stages.some((stage) => stage.id === id), evolution.id).toBe(true);
    }
  });

  it("Pride -> Lucifer: falla sin jefe; con jefe reemplaza, conserva el hueco y descarta el rango", () => {
    rich(["pride"]);
    usePlayerStore.getState().evolveSkill("evolve-pride-lucifer");
    expect(usePlayerStore.getState().player.skillIds).toEqual(["pride"]);
    useGameStore.setState({ clearedStageIds: ["jura-orc-lord"] });
    usePlayerStore.getState().evolveSkill("evolve-pride-lucifer");
    expect(usePlayerStore.getState().player.skillIds).toEqual(["pride"]); // el Orc Lord solo no basta: falta el jefe tardío
    useGameStore.setState({ clearedStageIds: ["jura-orc-lord", "crusade-hinata"] });
    usePlayerStore.getState().evolveSkill("evolve-pride-lucifer");
    const player = usePlayerStore.getState().player;
    expect(player.skillIds).toEqual(["lucifer"]);
    expect(player.activeSkillLoadoutIds.concat(player.passiveSkillLoadoutIds)).toContain("lucifer");
    expect(player.skillRanks.pride).toBeUndefined();
    expect(player.skillEvolutionHistory).toContain("evolve-pride-lucifer");
  });

  it("evoluciona una intrínseca de raza (Hambre -> Starved)", () => {
    rich(["goblin-vitality"]);
    usePlayerStore.setState((s) => ({ player: { ...s.player, skillIds: [], intrinsicSkillIds: ["hunger"] } }));
    usePlayerStore.getState().evolveSkill("evolve-hunger-starved");
    const player = usePlayerStore.getState().player;
    expect(player.skillIds).toContain("starved");
    expect(player.intrinsicSkillIds).not.toContain("hunger");
  });

  it("toda evolución nueva es ejecutable de extremo a extremo", () => {
    for (const evolution of skillEvolutionDefinitions) {
      rich([evolution.fromSkillId, ...(evolution.requiredSkillIds ?? [])], evolution.requiredStageIds ?? []);
      usePlayerStore.getState().evolveSkill(evolution.id);
      expect(usePlayerStore.getState().player.skillIds, evolution.id).toContain(evolution.toSkillId);
    }
  });
});

describe("recetas nuevas", () => {
  it("cada receta fusiona con fragmentos y da una habilidad con efecto real", () => {
    for (const recipe of skillFusionRecipes) {
      rich(["fusionist", ...recipe.requiredSkillIds]);
      usePlayerStore.setState((s) => ({ player: { ...s.player, skillFragments: { ...recipe.requiredFragments } } }));
      usePlayerStore.getState().fuseSkill(recipe.id);
      expect(usePlayerStore.getState().player.skillIds, recipe.id).toContain(recipe.outputSkillId);
      expect(combatSummary(skillsById[recipe.outputSkillId]), recipe.id).not.toMatch(/Sin efecto/);
    }
    expect(skillFusionRecipes.length).toBeGreaterThanOrEqual(9);
  });
});

describe("espíritus", () => {
  it("son castables, obtenibles por práctica y tienen efecto en el arena", () => {
    const practiced = Object.values(practiceSkillsByEnemyId).flat();
    for (const id of SPIRITS) {
      const def = skillsById[id];
      expect(def.actionType, id).toBe("spirit");
      expect(practiced, id).toContain(id);
      const spec = toArenaSkill(def)!;
      expect(spec, id).not.toBeNull();
      const caster = { ...createActor({ id: "p", side: "player", defId: "hero", stats, x: 100 }), skills: [spec] };
      const next = stepArena(createArena({ width: 2000, floorY: 400, player: caster }), { p: { ...none, skillSlot: 0 } }, 50);
      const changed = spec.kind === "summon" ? next.actors.length > 1 : spec.kind === "heal" ? next.events.some((event) => event.type === "cast") : next.actors[0].buffs.length > 0;
      expect(changed, id).toBe(true);
    }
  });
});

describe("UI de habilidades", () => {
  beforeEach(() => rich(["pride", "fighter"]));

  it("el laboratorio muestra requisito de jefe y el rango que se pierde", () => {
    render(<SkillLabPanel />);
    fireEvent.click(screen.getByRole("tab", { name: "Evoluciones lineales" }));
    expect(screen.getAllByText(/Orc Lord/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/se pierde/i).length).toBeGreaterThan(0);
  });

  it("el codex muestra el rango de las habilidades poseídas", () => {
    render(<SkillLearningPanel />);
    fireEvent.click(screen.getByRole("button", { name: /Códice de habilidades/ }));
    expect(screen.getAllByText("Pride · Superior").length).toBeGreaterThan(0);
  });
});

describe("definitivas exigen su habilidad previa", () => {
  const ultimates = skillEvolutionDefinitions.filter((evolution) => skillsById[evolution.toSkillId]?.category === "ultimate");

  it("sin la habilidad previa no evoluciona; con ella sí", () => {
    expect(ultimates.length).toBeGreaterThan(0);
    for (const evolution of ultimates) {
      const stagesNeeded = evolution.requiredStageIds ?? [];
      rich(["fighter"], stagesNeeded);
      usePlayerStore.getState().evolveSkill(evolution.id);
      expect(usePlayerStore.getState().player.skillEvolutionHistory, `${evolution.id} sin previa`).not.toContain(evolution.id);
      rich([evolution.fromSkillId, ...(evolution.requiredSkillIds ?? [])], stagesNeeded);
      usePlayerStore.getState().evolveSkill(evolution.id);
      expect(usePlayerStore.getState().player.skillIds, `${evolution.id} con previa`).toContain(evolution.toSkillId);
    }
  });

  it("el Taller solo muestra rutas y evoluciones con la antecesora y marca Posees", () => {
    const first = ultimates[0];
    const toName = skillsById[first.toSkillId].name;
    const fromName = skillsById[first.fromSkillId].name;
    rich(["fighter"]);
    const view = render(<SkillLabPanel />);
    fireEvent.click(screen.getByRole("tab", { name: "Rutas definitivas" }));
    expect(screen.queryByText(new RegExp(`→ ${toName}$`))).toBeNull();
    expect(screen.getByText(/rutas ocultas hasta que obtengas su habilidad base/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Evoluciones lineales" }));
    expect(screen.queryByRole("button", { name: `Evolucionar ${toName}` })).toBeNull();
    view.unmount();
    rich([first.fromSkillId]);
    render(<SkillLabPanel />);
    fireEvent.click(screen.getByRole("tab", { name: "Evoluciones lineales" }));
    expect(screen.getByRole("button", { name: `Evolucionar ${toName}` })).toBeInTheDocument();
    expect(screen.getAllByText(new RegExp(`Posees ${fromName}`)).length).toBeGreaterThan(0);
  });
});
