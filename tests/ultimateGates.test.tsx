import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { expectedDamage, toArenaSkill } from "../src/arena/skills";
import { enemiesById } from "../src/data/enemies";
import { rankCost } from "../src/data/skillRanks";
import { skillEvolutionDefinitions } from "../src/data/skillProgression";
import { skills, skillsById } from "../src/data/skills";
import { stages } from "../src/data/stages";
import { SkillLabPanel } from "../src/components/UI/SkillLabPanel";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";
import { fireEvent } from "@testing-library/react";

const stageById = Object.fromEntries(stages.map((stage) => [stage.id, stage]));
const chapterOf = (id: string) => stageById[id].chapter;
// Capítulo más temprano en que se consigue cada material.
const firstDrop: Record<string, number> = {};
for (const stage of stages) for (const wave of stage.waves) for (const material of enemiesById[wave.enemyId].rewards.materials) firstDrop[material] = Math.min(firstDrop[material] ?? 99, stage.chapter);
const ultimateEvolutions = skillEvolutionDefinitions.filter((evolution) => skillsById[evolution.toSkillId]?.category === "ultimate" && !evolution.secret);
const GATE_CHAPTER = 10; // Walpurgis: Rimuru obtiene sus definitivas tras ser Rey Demonio

describe("definitivas: requisitos tardíos", () => {
  it("hay definitivas que auditar", () => expect(ultimateEvolutions.length).toBeGreaterThanOrEqual(26));

  it("ninguna se obtiene solo con un jefe temprano: etapa de cap. 10-15, material tardío y nivel/almas altos", () => {
    for (const evolution of ultimateEvolutions) {
      const chapters = (evolution.requiredStageIds ?? []).map(chapterOf);
      expect(Math.max(0, ...chapters), `${evolution.id} etapa`).toBeGreaterThanOrEqual(GATE_CHAPTER);
      expect(Math.max(...chapters), `${evolution.id} nunca cap. 16-17`).toBeLessThanOrEqual(15);
      const lateMaterials = Object.keys(evolution.materialCosts).filter((material) => (firstDrop[material] ?? 0) >= GATE_CHAPTER);
      expect(lateMaterials.length, `${evolution.id} material tardío`).toBeGreaterThan(0);
      expect(evolution.requiredLevel, `${evolution.id} nivel`).toBeGreaterThanOrEqual(32);
      expect(evolution.soulCost.toNumber(), `${evolution.id} almas`).toBeGreaterThanOrEqual(20000);
    }
  });

  it("alcanzabilidad: etapas y materiales salen de la campaña (caps ≤ 15) y el nivel no supera el tope", () => {
    for (const evolution of skillEvolutionDefinitions) {
      for (const id of evolution.requiredStageIds ?? []) expect(chapterOf(id), `${evolution.id}:${id}`).toBeLessThanOrEqual(15);
      for (const material of Object.keys(evolution.materialCosts)) expect(["Gel de Slime", "Colmillo de Lobo", "Núcleo Ígneo"].includes(material) || firstDrop[material] !== undefined, `${evolution.id}:${material}`).toBe(true);
      for (const material of Object.keys(evolution.materialCosts)) expect(firstDrop[material] ?? 1, `${evolution.id}:${material} cap.`).toBeLessThanOrEqual(15);
      expect(evolution.requiredLevel, evolution.id).toBeLessThanOrEqual(58);
    }
  });

  it("Beelzebuth y Raphael exigen al jefe de Walpurgis (Clayman) y su corona", () => {
    for (const id of ["evolve-gluttony-beelzebuth", "evolve-great-sage-raphael"]) {
      const evolution = skillEvolutionDefinitions.find((entry) => entry.id === id)!;
      expect(evolution.requiredStageIds, id).toContain("walpurgis-clayman");
      expect(Object.keys(evolution.materialCosts).some((material) => /Clayman|Maldito/.test(material)), id).toBe(true);
    }
  });
});

describe("ascenso de rango de las definitivas", () => {
  const ultimates = skills.filter((skill) => skill.category === "ultimate");

  it("sube progresivo: más almas, nivel y capítulo en cada rango; el rango 3 pide un jefe de cap. 10+ y material tardío", () => {
    for (const skill of ultimates) {
      const [a, b, c] = [1, 2, 3].map((rank) => rankCost(skill, rank));
      expect(b.souls, skill.id).toBeGreaterThan(a.souls);
      expect(c.souls, skill.id).toBeGreaterThan(b.souls);
      expect(c.requiresLevel, skill.id).toBeGreaterThanOrEqual(36);
      expect(b.requiresLevel, skill.id).toBeGreaterThan(a.requiresLevel);
      expect(chapterOf(c.requiresStageId!), skill.id).toBeGreaterThanOrEqual(GATE_CHAPTER);
      expect(chapterOf(b.requiresStageId!), skill.id).toBeGreaterThan(chapterOf(a.requiresStageId!));
      expect(Object.keys(c.materials).some((material) => (firstDrop[material] ?? 0) >= GATE_CHAPTER), skill.id).toBe(true);
      expect(chapterOf(c.requiresStageId!)).toBeLessThanOrEqual(15);
    }
  });

  it("las habilidades básicas no cambian", () => {
    for (const id of ["fighter", "black-ray", "hunger"]) {
      const skill = skillsById[id];
      expect([1, 2, 3].map((rank) => rankCost(skill, rank).requiresLevel)).toEqual([5, 15, 25]);
      expect(rankCost(skill, 3).requiresStageId).toBe("jura-orc-lord");
    }
  });
});

describe("línea secreta de los Manas", () => {
  const manas = skillEvolutionDefinitions.find((evolution) => evolution.secret)!;
  const bestUltimate = () => Math.max(...skills.filter((skill) => skill.category === "ultimate" && !/-manas$/.test(skill.id) && skill.actionType === "active").map((skill) => { const spec = toArenaSkill(skill); return spec ? expectedDamage(spec, { str: 40, mag: 40 }) : 0; }));

  it("existe, parte de Raphael, exige las definitivas base y un jefe de cap. ≤ 14", () => {
    expect(manas.fromSkillId).toBe("raphael");
    expect(manas.requiredSkillIds).toEqual(expect.arrayContaining(["beelzebuth", "uriel", "veldora-storm"]));
    expect(Math.max(...manas.requiredStageIds!.map(chapterOf))).toBeLessThanOrEqual(14);
    expect(chapterOf(manas.secret!.revealStageId)).toBeLessThanOrEqual(14);
  });

  it("su resultado hace al menos 1,5x la mejor definitiva", () => {
    const spec = toArenaSkill(skillsById[manas.toSkillId])!;
    expect(expectedDamage(spec, { str: 40, mag: 40 })).toBeGreaterThanOrEqual(1.5 * bestUltimate());
  });

  describe("en el Taller", () => {
    beforeEach(() => {
      useGameStore.getState().resetProgress();
      usePlayerStore.getState().resetPlayer();
      usePlayerStore.setState((s) => ({ player: { ...s.player, level: 99, souls: decimal(1e9), skillIds: ["raphael", "beelzebuth", "uriel", "veldora-storm"], intrinsicSkillIds: [] } }));
    });
    afterEach(cleanup);
    const open = () => { render(<SkillLabPanel />); fireEvent.click(screen.getByRole("tab", { name: "Evoluciones lineales" })); };

    it("oculta el nombre hasta el hito de la historia y muestra «???»", () => {
      open();
      expect(screen.queryByText(/Ciel/)).toBeNull();
      expect(screen.getAllByText(/\?\?\?/).length).toBeGreaterThan(0);
    });

    it("al cumplir el hito aparece con chips y «Se consigue tras»", () => {
      useGameStore.setState({ clearedStageIds: [manas.secret!.revealStageId] });
      open();
      expect(screen.getAllByText(/Ciel/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Se consigue tras/).length).toBeGreaterThan(0);
    });
  });
});
