import { describe, expect, it } from "vitest";
import { quizQuestions } from "../src/data/quizQuestions";
import { quizEligibleUniqueSkills, skills } from "../src/data/skills";
import { races } from "../src/data/races";
import {
  calculateRaceWeights,
  calculateUniqueWeights,
  createQuizResult,
} from "../src/utils/quizCalculator";

const answers = quizQuestions.map((question) => question.answers[0]);

describe("quiz de reencarnación", () => {
  it("contiene cinco preguntas con respuestas válidas", () => {
    expect(quizQuestions).toHaveLength(5);
    expect(quizQuestions.every((question) => question.answers.length >= 2)).toBe(true);
  });

  it("mantiene etiquetas e intrínsecas para las 18 razas", () => {
    expect(races).toHaveLength(18);
    expect(races.every((race) => race.affinityTags.length > 0)).toBe(true);
    expect(races.every((race) => race.intrinsicSkillIds.length > 0)).toBe(true);
  });

  it("registra un catálogo amplio y filtra el pool del quiz", () => {
    expect(skills.length).toBeGreaterThan(50);
    expect(quizEligibleUniqueSkills.length).toBeGreaterThan(10);
    expect(
      quizEligibleUniqueSkills.every(
        (skill) => skill.category === "unique" && skill.origin === "reincarnation" && skill.quizEligible,
      ),
    ).toBe(true);
  });

  it("normaliza las probabilidades de raza y skill a 100%", () => {
    const result = createQuizResult(answers, () => 0);
    const raceTotal = Object.values(result.raceProbabilities).reduce((sum, value) => sum + value, 0);
    const uniqueTotal = Object.values(result.uniqueProbabilities).reduce((sum, value) => sum + value, 0);

    expect(raceTotal).toBeCloseTo(100, 8);
    expect(uniqueTotal).toBeCloseTo(100, 8);
    expect(result.supportSkillId).toBe("physical-resistance");
  });

  it("aplica el bono explícito de Slime", () => {
    const formQuestion = quizQuestions.find((question) => question.id === "desired-form");
    const slimeAnswer = formQuestion?.answers.find((answer) => answer.id === "form-slime");
    if (!slimeAnswer) throw new Error("No existe la respuesta de Slime.");

    const weights = calculateRaceWeights([slimeAnswer]);
    expect(weights.slime).toBeGreaterThan(weights.goblin);
  });

  it("favorece afinidades mágicas frente a una respuesta física", () => {
    const powerQuestion = quizQuestions.find((question) => question.id === "power-affinity");
    const magicAnswer = powerQuestion?.answers.find((answer) => answer.id === "power-magic");
    const bodyAnswer = powerQuestion?.answers.find((answer) => answer.id === "power-body");
    if (!magicAnswer || !bodyAnswer) throw new Error("Faltan respuestas de afinidad.");

    const magicWeights = calculateRaceWeights([magicAnswer]);
    const bodyWeights = calculateRaceWeights([bodyAnswer]);
    expect(magicWeights.slime).toBeGreaterThan(bodyWeights.slime);
    expect(magicWeights.elf).toBeGreaterThan(bodyWeights.elf);
  });

  it("activa la protección de Pity sin cambiar el pool de rareza", () => {
    const result = createQuizResult(answers, () => 0, true);
    expect(result.pityTriggered).toBe(true);
    expect(result.raceId).toBeTruthy();
    expect(result.supportSkillId).toBeTruthy();
    expect(result.uniqueSkillId).toBeTruthy();
  });

  it("toda raza base tiene probabilidad > 0 en cualquier combinación de respuestas y los bonos apuntan a razas reales", () => {
    const ids = new Set(races.map((race) => race.id));
    const combos = quizQuestions.reduce<typeof answers[]>((acc, q) => acc.flatMap((c) => q.answers.map((a) => [...c, a])), [[]]);
    expect(combos.length).toBeGreaterThan(100);
    for (const combo of combos) {
      const weights = calculateRaceWeights(combo);
      for (const race of races) expect(weights[race.id], race.id).toBeGreaterThan(0);
      for (const a of combo) for (const id of Object.keys(a.raceBonuses ?? {})) expect(ids.has(id), id).toBe(true);
    }
  });

  it("la Araña Negra y la Naga suben con sus afinidades", () => {
    const all = quizQuestions.flatMap((q) => q.answers);
    const best = (id: string) => Math.max(...all.map((a) => calculateRaceWeights([a])[id]));
    const base = calculateRaceWeights([])["black-spider"];
    expect(best("black-spider")).toBeGreaterThan(base);
    expect(best("naga")).toBeGreaterThan(calculateRaceWeights([])["naga"]);
  });
});
