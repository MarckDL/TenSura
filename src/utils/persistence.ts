import { MAX_RANK } from "../data/skillRanks";
import type { FusedSkillRecord, QuizAnswer, QuizResult, QuizStatus, PlayerState, StatKey } from "../types/game";
import { allRacesById } from "../data/allRaces";
import { allyDefsById, type AllyDef } from "../data/allies";
import { ALLY_MAX_LEVEL } from "../data/allyGrowth";
import { buildingsById } from "../data/buildings";
import { stages } from "../data/stages";
import { enemiesById } from "../data/enemies";
import { evolutionsById } from "../data/evolutions";
import { itemsById } from "../data/items";
import { quizQuestions } from "../data/quizQuestions";
import { missionsById } from "../data/missions";
import { skillsById } from "../data/skills";
import { decimal } from "./decimal";
import { registerFusedSkills } from "./skillFusion";

export const SAVE_VERSION = 2;
export const SAVE_STORAGE_KEY = "tensura-save-v1";

export type OfflineHuntConfig = {
  enabled: boolean;
  enemyId: string | null;
  lastProcessedAt: number | null;
};

export type PersistedPlayerState = Omit<PlayerState, "experience" | "souls" | "stats" | "equipmentEp" | "equipmentExtraEp" | "passiveEp" | "skillEp" | "ep" | "materials"> & {
  experience: string;
  souls: string;
  stats: Record<StatKey, string>;
  equipmentEp: string;
  equipmentExtraEp: string;
  passiveEp: string;
  skillEp: string;
  ep: string;
  materials: Record<string, string>;
};

export type PersistedGameState = {
  unlockedEnemyIds: string[];
  defeatedEnemyIds: string[];
  autoBattleEnemyIds: string[];
  evolutionUnlockIds: string[];
};

export type PersistedQuizState = {
  status: QuizStatus;
  currentQuestionIndex: number;
  answers: Record<string, string>;
  rerollsUsed: number;
  currentResult: QuizResult | null;
};

export type PersistedCityState = {
  buildingLevels: Record<string, number>;
  magicules: number;
  lastCollectAt: number;
  workerProgress?: Record<string, number>;
};

export type PersistedAlly = {
  id: string;
  defId: AllyDef["id"];
  name: string;
  level: number;
  xp?: number;
  role: "idle" | "companion" | "worker";
  buildingId: string | null;
};

export type PersistedAllyState = { allies: PersistedAlly[] };

export type PersistedMissions = { accepted: Record<string, number>; completed: string[] };

export type SaveSnapshot = {
  missions?: PersistedMissions;
  version: number;
  savedAt: number;
  player: PersistedPlayerState;
  game: PersistedGameState;
  quiz: PersistedQuizState;
  offline: OfflineHuntConfig;
  stages: { clearedStageIds: string[]; killCounts?: Record<string, number> };
  city: PersistedCityState;
  allies: PersistedAllyState;
};

const statKeys: StatKey[] = ["hp", "mp", "str", "mag", "def", "spd"];
const validQuizStatuses: QuizStatus[] = ["idle", "in-progress", "result", "confirmed"];

const serializeDecimalRecord = (values: Record<string, { toString(): string }>): Record<string, string> =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.toString()]));

export const serializePlayer = (player: PlayerState): PersistedPlayerState => ({
  ...player,
  experience: player.experience.toString(),
  souls: player.souls.toString(),
  stats: Object.fromEntries(statKeys.map((key) => [key, player.stats[key].toString()])) as Record<StatKey, string>,
  equipmentEp: player.equipmentEp.toString(),
  equipmentExtraEp: player.equipmentExtraEp.toString(),
  passiveEp: player.passiveEp.toString(),
  skillEp: player.skillEp.toString(),
  ep: player.ep.toString(),
  materials: serializeDecimalRecord(player.materials),
});

export const serializeQuiz = (quiz: {
  status: QuizStatus;
  currentQuestionIndex: number;
  answers: Record<string, QuizAnswer>;
  rerollsUsed: number;
  currentResult: QuizResult | null;
}): PersistedQuizState => ({
  status: quiz.status,
  currentQuestionIndex: quiz.currentQuestionIndex,
  answers: Object.fromEntries(Object.entries(quiz.answers).map(([questionId, answer]) => [questionId, answer.id])),
  rerollsUsed: quiz.rerollsUsed,
  currentResult: quiz.currentResult,
});

const parseDecimal = (value: unknown, allowNegative = false) => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const parsed = decimal(value);
  if (!parsed.isFinite() || (!allowNegative && parsed.lt(0))) return null;
  return parsed;
};

const validStringArray = (value: unknown, catalog: Record<string, unknown>): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((entry): entry is string => typeof entry === "string" && Boolean(catalog[entry])))] : [];

const validLoadout = (value: unknown, actionType: "active" | "passive" | "spirit", ownedIds: Set<string>, limit: number): string[] => {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((entry): entry is string => {
    const skill = typeof entry === "string" ? skillsById[entry] : undefined;
    return Boolean(skill && ownedIds.has(entry) && skill.actionType === actionType);
  }))].slice(0, limit);
};

const validPositiveNumberRecord = (value: unknown): Record<string, number> => {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(Object.entries(value).filter(([, amount]) => typeof amount === "number" && Number.isInteger(amount) && amount > 0));
};

// Rangos 0..MAX de habilidades poseídas y registradas; el resto (desconocidas, huérfanas) se descarta.
const validRanks = (value: unknown, owned: Set<string>): Record<string, number> => {
  if (!value || typeof value !== "object") return {};
  const ranks: Record<string, number> = {};
  for (const [id, rank] of Object.entries(value)) {
    if (owned.has(id) && typeof rank === "number" && Number.isFinite(rank) && rank >= 1) ranks[id] = Math.min(MAX_RANK, Math.floor(rank));
  }
  return ranks;
};

const validatePlayer = (raw: unknown): PlayerState | null => {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Partial<PersistedPlayerState>;
  if (typeof source.raceId !== "string" || !allRacesById[source.raceId]) return null;
  const level = source.level;
  const attributePoints = source.attributePoints;
  if (typeof level !== "number" || !Number.isInteger(level) || level < 1) return null;
  if (typeof attributePoints !== "number" || !Number.isInteger(attributePoints) || attributePoints < 0) return null;

  const experience = parseDecimal(source.experience);
  const souls = parseDecimal(source.souls);
  const equipmentEp = parseDecimal(source.equipmentEp);
  const equipmentExtraEp = parseDecimal(source.equipmentExtraEp);
  const passiveEp = parseDecimal(source.passiveEp);
  const skillEp = parseDecimal(source.skillEp);
  const ep = parseDecimal(source.ep);
  if (!experience || !souls || !equipmentEp || !equipmentExtraEp || !passiveEp || !skillEp || !ep || !source.stats) return null;

  const stats = Object.fromEntries(statKeys.map((key) => [key, parseDecimal(source.stats?.[key])])) as Record<StatKey, ReturnType<typeof parseDecimal>>;
  if (Object.values(stats).some((value) => !value)) return null;

  const attributeBonuses = source.attributeBonuses;
  if (!attributeBonuses || statKeys.some((key) => !Number.isInteger(attributeBonuses[key]) || attributeBonuses[key] < 0)) return null;

  const inventory: Record<string, number> = {};
  if (source.inventory && typeof source.inventory === "object") {
    for (const [itemId, quantity] of Object.entries(source.inventory)) {
      if (itemsById[itemId] && Number.isInteger(quantity) && quantity > 0) inventory[itemId] = quantity;
    }
  }

  const equippedItemIds = { weapon: null, armor: null, accessory: null } as PlayerState["equippedItemIds"];
  for (const slot of Object.keys(equippedItemIds) as Array<keyof typeof equippedItemIds>) {
    const itemId = source.equippedItemIds?.[slot];
    const item = typeof itemId === "string" ? itemsById[itemId] : undefined;
    if (item && item.slot === slot && (inventory[item.id] ?? 0) > 0 && item.requiredLevel <= level) equippedItemIds[slot] = item.id;
  }

  const materials: Record<string, ReturnType<typeof decimal>> = {};
  if (source.materials && typeof source.materials === "object") {
    for (const [material, value] of Object.entries(source.materials)) {
      const amount = parseDecimal(value);
      if (amount?.gt(0)) materials[material] = amount;
    }
  }

  // Las híbridas deben existir en el catálogo antes de validar las listas de habilidades.
  const fusedSkills = registerFusedSkills(source.fusedSkills as FusedSkillRecord[]);
  const skillIds = validStringArray(source.skillIds, skillsById);
  const intrinsicSkillIds = validStringArray(source.intrinsicSkillIds, skillsById);
  const ownedSkillIds = new Set([...skillIds, ...intrinsicSkillIds]);
  const activeSkillLoadoutIds = validLoadout(source.activeSkillLoadoutIds, "active", ownedSkillIds, 4);
  const passiveSkillLoadoutIds = validLoadout(source.passiveSkillLoadoutIds, "passive", ownedSkillIds, 2);
  const spiritCandidate = typeof source.spiritSkillLoadoutId === "string" ? skillsById[source.spiritSkillLoadoutId] : undefined;
  const skillPractice = validPositiveNumberRecord(source.skillPractice);
  const skillFragments = validPositiveNumberRecord(source.skillFragments);

  return {
    raceId: source.raceId,
    level,
    experience,
    attributePoints,
    attributeBonuses: { ...attributeBonuses },
    souls,
    stats: Object.fromEntries(statKeys.map((key) => [key, stats[key]])) as PlayerState["stats"],
    equipmentEp,
    equipmentExtraEp,
    inventory,
    equippedItemIds,
    passiveEp,
    skillEp,
    ep,
    skillIds,
    intrinsicSkillIds,
    activeSkillLoadoutIds,
    passiveSkillLoadoutIds,
    spiritSkillLoadoutId: spiritCandidate && ownedSkillIds.has(spiritCandidate.id) && spiritCandidate.actionType === "spirit" ? spiritCandidate.id : null,
    evolutionHistory: validStringArray(source.evolutionHistory, evolutionsById),
    skillPractice,
    skillFragments,
    fusedSkills: fusedSkills.filter((record) => skillIds.includes(record.id)),
    capturedSkillIds: validStringArray(source.capturedSkillIds, skillsById),
    skillRanks: validRanks(source.skillRanks, ownedSkillIds),
    skillEvolutionHistory: Array.isArray(source.skillEvolutionHistory) ? [...new Set(source.skillEvolutionHistory.filter((id): id is string => typeof id === "string"))] : [],
    materials: materials as PlayerState["materials"],
  };
};

export const deserializePlayer = (raw: PersistedPlayerState): PlayerState | null => validatePlayer(raw);

const validateQuiz = (raw: unknown): PersistedQuizState | null => {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Partial<PersistedQuizState>;
  const currentQuestionIndex = source.currentQuestionIndex;
  const rerollsUsed = source.rerollsUsed;
  if (!source.status || !validQuizStatuses.includes(source.status) || typeof currentQuestionIndex !== "number" || !Number.isInteger(currentQuestionIndex) || currentQuestionIndex < 0 || currentQuestionIndex > quizQuestions.length - 1 || typeof rerollsUsed !== "number" || !Number.isInteger(rerollsUsed) || rerollsUsed < 0 || rerollsUsed > 3) return null;

  const answers: Record<string, string> = {};
  if (source.answers && typeof source.answers === "object") {
    for (const [questionId, answerId] of Object.entries(source.answers)) {
      const question = quizQuestions.find((candidate) => candidate.id === questionId);
      if (question && typeof answerId === "string" && question.answers.some((answer) => answer.id === answerId)) answers[questionId] = answerId;
    }
  }

  const currentResult = source.currentResult;
  if (currentResult !== null && (!currentResult || !allRacesById[currentResult.raceId] || !skillsById[currentResult.supportSkillId] || !skillsById[currentResult.uniqueSkillId])) return null;

  return {
    status: source.status,
    currentQuestionIndex,
    answers,
    rerollsUsed,
    currentResult: currentResult ?? null,
  };
};

export const deserializeQuizAnswers = (persisted: PersistedQuizState): Record<string, QuizAnswer> => {
  const answers: Record<string, QuizAnswer> = {};
  for (const [questionId, answerId] of Object.entries(persisted.answers)) {
    const question = quizQuestions.find((candidate) => candidate.id === questionId);
    const answer = question?.answers.find((candidate) => candidate.id === answerId);
    if (answer) answers[questionId] = answer;
  }
  return answers;
};

const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const nonNegativeNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

const validateCity = (raw: unknown): PersistedCityState | null => {
  if (!isObject(raw) || !isObject(raw.buildingLevels) || !nonNegativeNumber(raw.magicules) || !nonNegativeNumber(raw.lastCollectAt)) return null;
  const buildingLevels: Record<string, number> = {};
  for (const [id, level] of Object.entries(raw.buildingLevels)) {
    const def = buildingsById[id as keyof typeof buildingsById];
    if (!def || !Number.isInteger(level) || (level as number) < 0 || (level as number) > def.maxLevel) return null;
    buildingLevels[id] = level as number;
  }
  const workerProgress: Record<string, number> = {};
  if (isObject(raw.workerProgress)) {
    for (const [id, value] of Object.entries(raw.workerProgress)) if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value < 1000) workerProgress[id] = value;
  }
  return { buildingLevels, magicules: raw.magicules, lastCollectAt: raw.lastCollectAt, workerProgress };
};

const allyRoles = ["idle", "companion", "worker"] as const;

const validateAllies = (raw: unknown): PersistedAllyState | null => {
  if (!isObject(raw) || !Array.isArray(raw.allies)) return null;
  const allies: PersistedAlly[] = [];
  for (const entry of raw.allies as unknown[]) {
    if (!isObject(entry)) return null;
    const { id, defId, name, level, role, buildingId } = entry;
    const validBuilding = buildingId === null || (typeof buildingId === "string" && Boolean(buildingsById[buildingId as keyof typeof buildingsById]));
    if (typeof id !== "string" || typeof defId !== "string" || !allyDefsById[defId as keyof typeof allyDefsById]
      || typeof name !== "string" || !name.trim() || !Number.isInteger(level) || (level as number) < 1
      || !allyRoles.includes(role as (typeof allyRoles)[number]) || !validBuilding) return null;
    const safeLevel = Math.min(ALLY_MAX_LEVEL, level as number);
    const xp = typeof entry.xp === "number" && Number.isFinite(entry.xp) && entry.xp >= 0 && safeLevel < ALLY_MAX_LEVEL ? Math.floor(entry.xp) : 0;
    allies.push({ id, defId: defId as AllyDef["id"], name, level: safeLevel, xp, role: role as PersistedAlly["role"], buildingId: buildingId as string | null });
  }
  return { allies };
};

const validateStages = (raw: unknown): { clearedStageIds: string[]; killCounts: Record<string, number> } | null => {
  if (!isObject(raw) || !Array.isArray(raw.clearedStageIds)) return null;
  const known = new Set(stages.map((stage) => stage.id));
  return {
    clearedStageIds: [...new Set((raw.clearedStageIds as unknown[]).filter((id): id is string => typeof id === "string" && known.has(id)))],
    killCounts: validPositiveNumberRecord(raw.killCounts),
  };
};

const validateMissions = (raw: unknown): PersistedMissions => {
  if (!isObject(raw)) return { accepted: {}, completed: [] };
  const accepted: Record<string, number> = {};
  if (isObject(raw.accepted)) {
    for (const [id, kills] of Object.entries(raw.accepted)) {
      if (missionsById[id] && typeof kills === "number" && Number.isInteger(kills) && kills >= 0) accepted[id] = kills;
    }
  }
  const completed = Array.isArray(raw.completed) ? [...new Set((raw.completed as unknown[]).filter((id): id is string => typeof id === "string" && Boolean(missionsById[id])))] : [];
  return { accepted, completed };
};

// Los guardados v1 no tienen etapas, ciudad ni aliados: se rellenan vacíos y se tratan como v2.
export const migrateSnapshot = (raw: unknown): unknown => {
  if (!isObject(raw) || raw.version !== 1) return raw;
  return {
    ...raw,
    version: SAVE_VERSION,
    stages: { clearedStageIds: [] },
    city: { buildingLevels: {}, magicules: 0, lastCollectAt: 0 },
    allies: { allies: [] },
  };
};

export const validateSnapshot = (rawInput: unknown): SaveSnapshot | null => {
  const raw = migrateSnapshot(rawInput);
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Partial<SaveSnapshot>;
  const savedAt = source.savedAt;
  if (source.version !== SAVE_VERSION || typeof savedAt !== "number" || !Number.isInteger(savedAt) || savedAt < 0) return null;
  const player = validatePlayer(source.player);
  const quiz = validateQuiz(source.quiz);
  const stagesState = validateStages(source.stages);
  const city = validateCity(source.city);
  const allies = validateAllies(source.allies);
  if (!player || !quiz || !source.game || !source.offline || !stagesState || !city || !allies) return null;

  const gameSource = source.game as Partial<PersistedGameState>;
  const offlineSource = source.offline as Partial<OfflineHuntConfig>;
  const lastProcessedAt = offlineSource.lastProcessedAt === null ? null : Number(offlineSource.lastProcessedAt);
  if (typeof offlineSource.enabled !== "boolean" || (offlineSource.enemyId !== null && (typeof offlineSource.enemyId !== "string" || !enemiesById[offlineSource.enemyId])) || (lastProcessedAt !== null && (!Number.isFinite(lastProcessedAt) || lastProcessedAt < 0))) return null;

  return {
    version: SAVE_VERSION,
    savedAt,
    player: serializePlayer(player),
    game: {
      unlockedEnemyIds: validStringArray(gameSource.unlockedEnemyIds, enemiesById),
      defeatedEnemyIds: validStringArray(gameSource.defeatedEnemyIds, enemiesById),
      autoBattleEnemyIds: validStringArray(gameSource.autoBattleEnemyIds, enemiesById),
      evolutionUnlockIds: Array.isArray(gameSource.evolutionUnlockIds) ? [...new Set(gameSource.evolutionUnlockIds.filter((id): id is string => id === "base-evolution-route"))] : [],
    },
    quiz,
    stages: stagesState,
    missions: validateMissions(source.missions),
    city,
    allies,
    offline: {
      enabled: offlineSource.enabled,
      enemyId: offlineSource.enemyId ?? null,
      lastProcessedAt,
    },
  };
};

export const parseSnapshot = (payload: string): SaveSnapshot | null => {
  try {
    return validateSnapshot(JSON.parse(payload));
  } catch {
    return null;
  }
};
