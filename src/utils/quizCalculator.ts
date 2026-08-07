import type { QuizAnswer, QuizResult, RaceDefinition } from "../types/game";
import { quizQuestions } from "../data/quizQuestions";
import { quizEligibleUniqueSkills, skillsById } from "../data/skills";
import { races } from "../data/races";

export type WeightedProbability = Record<string, number>;

const compatibilityScore = (candidateTags: string[], answerTags: string[]): number =>
  candidateTags.reduce(
    (score, tag) => score + (answerTags.includes(tag) ? 1 : 0),
    0,
  );

const pickWeighted = <T extends { weight: number }>(
  candidates: T[],
  random: () => number,
): T => {
  const totalWeight = candidates.reduce((total, candidate) => total + candidate.weight, 0);
  if (totalWeight <= 0) {
    throw new Error("No existen candidatos con peso positivo.");
  }

  const target = Math.min(Math.max(random(), 0), 0.999999999) * totalWeight;
  let accumulated = 0;

  for (const candidate of candidates) {
    accumulated += candidate.weight;
    if (target < accumulated) return candidate;
  }

  return candidates[candidates.length - 1];
};

const normalize = (weighted: Record<string, number>): WeightedProbability => {
  const total = Object.values(weighted).reduce((sum, value) => sum + value, 0);
  return Object.fromEntries(
    Object.entries(weighted).map(([id, weight]) => [id, (weight / total) * 100]),
  );
};

const collectTags = (answers: QuizAnswer[]): string[] =>
  answers.flatMap((answer) => answer.compatibilityTags);

export const calculateRaceWeights = (answers: QuizAnswer[]): Record<string, number> => {
  const tags = collectTags(answers);

  return Object.fromEntries(
    races.map((race) => {
      const score = compatibilityScore(race.affinityTags, tags);
      const explicitBonus = answers.reduce(
        (bonus, answer) => bonus + (answer.raceBonuses?.[race.id] ?? 0),
        0,
      );
      const weight =
        race.baseWeight * (1 + score * 0.15) * (1 + explicitBonus);
      return [race.id, weight];
    }),
  );
};

export const calculateUniqueWeights = (answers: QuizAnswer[]): Record<string, number> => {
  const tags = collectTags(answers);
  const preferredId = answers.find((answer) => answer.preferredUniqueSkillId)?.preferredUniqueSkillId;

  return Object.fromEntries(
    quizEligibleUniqueSkills.map((skill) => {
      const score = compatibilityScore(skill.compatibilityTags, tags);
      const preferredBonus = skill.id === preferredId ? 2.5 : 1;
      return [skill.id, skill.baseWeight * (1 + score * 0.2) * preferredBonus];
    }),
  );
};

export const createQuizResult = (
  answers: QuizAnswer[],
  random: () => number = Math.random,
  pityTriggered = false,
): QuizResult => {
  const firstQuestion = quizQuestions[0];
  const supportSkillId = answers.find((answer) => answer.supportSkillId)?.supportSkillId;
  if (!supportSkillId || !skillsById[supportSkillId]) {
    throw new Error(`No se pudo resolver una habilidad de soporte para ${firstQuestion.id}.`);
  }

  const raceWeights = calculateRaceWeights(answers);
  const uniqueWeights = calculateUniqueWeights(answers);
  const race = pickWeighted(
    races.map((raceDefinition: RaceDefinition) => ({
      raceDefinition,
      weight: raceWeights[raceDefinition.id],
    })),
    random,
  ).raceDefinition;
  const uniqueSkill = pickWeighted(
    quizEligibleUniqueSkills.map((skill) => ({ skill, weight: uniqueWeights[skill.id] })),
    random,
  ).skill;

  const raceProbabilities = normalize(raceWeights);
  const uniqueProbabilities = normalize(uniqueWeights);

  return {
    raceId: race.id,
    supportSkillId,
    uniqueSkillId: uniqueSkill.id,
    raceProbability: raceProbabilities[race.id],
    raceProbabilities,
    uniqueProbabilities,
    pityTriggered,
  };
};
