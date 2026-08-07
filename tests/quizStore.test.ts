import { beforeEach, describe, expect, it } from "vitest";
import { quizQuestions } from "../src/data/quizQuestions";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { useQuizStore } from "../src/store/useQuizStore";
import { calculateStatsEp } from "../src/utils/epCalculator";

const completeQuiz = () => {
  for (const question of quizQuestions) {
    useQuizStore.getState().answerQuestion(question.answers[0].id);
  }
};

describe("useQuizStore", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetPlayer();
    useQuizStore.getState().resetQuiz();
  });

  it("avanza por cinco preguntas y crea un resultado", () => {
    completeQuiz();
    const state = useQuizStore.getState();

    expect(state.status).toBe("result");
    expect(state.currentQuestionIndex).toBe(quizQuestions.length - 1);
    expect(state.currentResult).not.toBeNull();
  });

  it("permite tres rerolls y bloquea el cuarto", () => {
    completeQuiz();
    useQuizStore.getState().reroll();
    useQuizStore.getState().reroll();
    useQuizStore.getState().reroll();
    const beforeFourth = useQuizStore.getState();

    expect(beforeFourth.rerollsUsed).toBe(3);
    expect(beforeFourth.currentResult?.pityTriggered).toBe(true);

    useQuizStore.getState().reroll();
    expect(useQuizStore.getState().rerollsUsed).toBe(3);
  });

  it("no modifica al jugador antes de confirmar", () => {
    completeQuiz();
    const before = usePlayerStore.getState().player;

    expect(before.skillIds).toHaveLength(0);
    expect(useQuizStore.getState().status).toBe("result");
  });

  it("aplica raza, soporte, única e intrínsecas al confirmar", () => {
    completeQuiz();
    const result = useQuizStore.getState().currentResult;
    if (!result) throw new Error("No se generó resultado.");

    useQuizStore.getState().confirmResult();
    const player = usePlayerStore.getState().player;

    expect(useQuizStore.getState().status).toBe("confirmed");
    expect(player.raceId).toBe(result.raceId);
    expect(player.skillIds).toEqual([result.supportSkillId, result.uniqueSkillId]);
    expect(player.intrinsicSkillIds.length).toBeGreaterThan(0);
    expect(player.ep.eq(calculateStatsEp(player.stats))).toBe(true);
  });
});
