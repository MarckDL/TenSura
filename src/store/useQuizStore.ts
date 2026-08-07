import { create } from "zustand";
import { quizQuestions } from "../data/quizQuestions";
import type { QuizAnswer, QuizResult, QuizStatus } from "../types/game";
import { createQuizResult } from "../utils/quizCalculator";
import { usePlayerStore } from "./usePlayerStore";

type QuizAnswers = Record<string, QuizAnswer>;

const initialState = {
  status: "in-progress" as QuizStatus,
  currentQuestionIndex: 0,
  answers: {} as QuizAnswers,
  rerollsUsed: 0,
  currentResult: null as QuizResult | null,
};

const orderedAnswers = (answers: QuizAnswers): QuizAnswer[] =>
  quizQuestions
    .map((question) => answers[question.id])
    .filter((answer): answer is QuizAnswer => Boolean(answer));

export type QuizStore = typeof initialState & {
  startQuiz: () => void;
  answerQuestion: (answerId: string) => void;
  reroll: () => void;
  confirmResult: () => void;
  resetQuiz: () => void;
};

export const useQuizStore = create<QuizStore>((set) => ({
  ...initialState,

  startQuiz: () =>
    set({
      ...initialState,
      status: "in-progress",
    }),

  answerQuestion: (answerId) =>
    set((state) => {
      if (state.status !== "in-progress") return state;

      const question = quizQuestions[state.currentQuestionIndex];
      const answer = question?.answers.find((candidate) => candidate.id === answerId);
      if (!question || !answer) return state;

      const nextAnswers = { ...state.answers, [question.id]: answer };
      const isLastQuestion = state.currentQuestionIndex === quizQuestions.length - 1;

      if (isLastQuestion) {
        return {
          ...state,
          answers: nextAnswers,
          status: "result",
          currentResult: createQuizResult(orderedAnswers(nextAnswers)),
        };
      }

      return {
        ...state,
        answers: nextAnswers,
        currentQuestionIndex: state.currentQuestionIndex + 1,
      };
    }),

  reroll: () =>
    set((state) => {
      if (state.status !== "result" || state.rerollsUsed >= 3) return state;

      const rerollsUsed = state.rerollsUsed + 1;
      return {
        ...state,
        rerollsUsed,
        currentResult: createQuizResult(
          orderedAnswers(state.answers),
          Math.random,
          rerollsUsed === 3,
        ),
      };
    }),

  confirmResult: () =>
    set((state) => {
      if (state.status !== "result" || !state.currentResult) return state;

      usePlayerStore.getState().applyQuizResult({
        raceId: state.currentResult.raceId,
        skillIds: [state.currentResult.supportSkillId, state.currentResult.uniqueSkillId],
      });

      return { ...state, status: "confirmed" };
    }),

  resetQuiz: () => set({ ...initialState, status: "in-progress" }),
}));
