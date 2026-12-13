/**
 * Migraciones de guardado (todas puras, aplicadas al cargar/importar; el formato sigue en v2):
 * - v1 -> v2: se rellenan etapas, ciudad y aliados vacíos (migrateSnapshot).
 * - Campos opcionales añadidos después (skillRanks, xp de aliados, workerProgress, killCounts, missions,
 *   fusedSkills...) toman valores por defecto si faltan.
 * - Campaña reordenada: si hay una etapa superada, se dan por superadas las previas de la cadena
 *   requiresStageId (impliedClearedStages). Solo desbloquea; no concede recompensas.
 * - evolutionHistory: el id antiguo "ogre-to-kijin" pasa a ["ogre-to-oni","oni-to-kijin"] (migrateEvolutionHistory).
 * - Ids desconocidos (habilidades, razas evolutivas, misiones, edificios, aliados) se descartan sin rechazar el guardado.
 * - Defensas: búsquedas por catálogo con hasOwn (sin "constructor"/"__proto__"), enteros seguros y arrays acotados.
 */
import { MAX_RANK } from "../data/skillRanks";
import { MAX_ACTIVE_SKILLS, MAX_PASSIVE_SKILLS } from "./combatEngine";
import type { FusedSkillRecord, QuizAnswer, QuizResult, QuizStatus, PlayerState, StatKey } from "../types/game";
import { allRacesById } from "../data/allRaces";
import { allyDefsById, type AllyDef } from "../data/allies";
import { ALLY_MAX_LEVEL } from "../data/allyGrowth";
import { MAX_ALLIES } from "../data/allyRecruit";
import { MAX_ALLY_NAME } from "../data/allies";
import { buildingsById } from "../data/buildings";
import { stages } from "../data/stages";
import { enemiesById } from "../data/enemies";
import { evolutionsById } from "../data/evolutions";
import { itemsById } from "../data/items";
import { potionsById } from "../data/potions";
import { quizQuestions } from "../data/quizQuestions";
import { missionsById } from "../data/missions";
import { skillsById } from "../data/skills";
import { decimal } from "./decimal";
import { registerFusedSkills } from "./skillFusion";

export const SAVE_VERSION = 2;
export const SAVE_STORAGE_KEY = "tensura-save-v1";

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
  origin?: string; // enemigo del que se reclutó (opcional; guardados antiguos no lo tienen)
  role: "idle" | "companion" | "worker";
  buildingId: string | null;
};

export type PersistedGarden = { plots: (number | null)[] };

export type PersistedAllyState = { allies: PersistedAlly[] };

export type PersistedMissions = { accepted: Record<string, number>; completed: string[]; runs?: Record<string, { bestMs: number; potionless: boolean }> };

export type SaveSnapshot = {
  missions?: PersistedMissions;
  garden?: PersistedGarden;
  version: number;
  savedAt: number;
  player: PersistedPlayerState;
  game: PersistedGameState;
  quiz: PersistedQuizState;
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

const MAX_ARRAY = 2000;
const has = (catalog: object, id: unknown): id is string => typeof id === "string" && Object.hasOwn(catalog, id);
const safeInt = (value: unknown, min: number): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= min;

const validStringArray = (value: unknown, catalog: Record<string, unknown>): string[] =>
  Array.isArray(value) ? [...new Set(value.slice(0, MAX_ARRAY).filter((entry): entry is string => has(catalog, entry)))] : [];

// "ogre-to-kijin" se partió en dos evoluciones; se conserva el historial si la raza actual es kijin.
export const migrateEvolutionHistory = (value: unknown, raceId: string): string[] => {
  const ids = Array.isArray(value) ? value.slice(0, MAX_ARRAY).flatMap((id) => (id === "ogre-to-kijin" ? (raceId === "kijin" ? ["ogre-to-oni", "oni-to-kijin"] : []) : [id])) : [];
  return validStringArray(ids, evolutionsById);
};

// Orden de la campaña antes de la reordenación cronológica (17 capítulos): sirve para migrar guardados antiguos.
const LEGACY_STAGE_ORDER = ["jura-cave", "jura-bat-nest", "jura-spider-den", "jura-spider-boss", "jura-forest", "jura-moth-glade", "jura-goblin-village", "jura-wolf-pack", "jura-wolf-lair", "jura-ogre-village", "jura-scorched-ruins", "jura-ifrit-cavern", "jura-swamp", "jura-lizard-fortress", "jura-lizard-chief", "jura-orc-land", "jura-orc-vanguard", "jura-orc-general", "jura-orc-lord", "carrion-plains", "carrion-warband", "carrion-phobio", "falmuth-border", "falmuth-fort", "falmuth-commander", "labyrinth-halls", "labyrinth-depths", "labyrinth-zegion", "walpurgis-gates", "walpurgis-hall", "walpurgis-clayman", "crusade-vanguard", "crusade-inquisition", "crusade-hinata", "carrillon-plains", "carrillon-citadel", "carrillon-throne", "ludora-outpost", "ludora-arsenal", "ludora-marshal", "leon-gate", "leon-court", "leon-throne", "ruminas-nave", "ruminas-crypt", "ruminas-roy", "luminus-garden", "luminus-hall", "luminus-queen", "velzard-glacier", "velzard-caverns", "velzard-lair", "milim-wastes", "milim-front", "milim-destroyer", "guy-gates", "guy-court", "guy-crimson"];

// Cada etapa exige la anterior (requiresStageId): superar una implica haber superado toda su cadena previa.
// Guardado antiguo (solo etapas del orden viejo): se respeta lo que se superó ENTONCES (prefijo del orden viejo) y se marcan también las etapas
// nuevas intercaladas entre dos etapas viejas superadas; no se regalan las que el orden cronológico adelantó (Walpurgis, Hinata...).
export const impliedClearedStages = (cleared: string[]): string[] => {
  const byId = new Map(stages.map((stage) => [stage.id, stage]));
  const legacy = new Set(LEGACY_STAGE_ORDER);
  if (cleared.length && cleared.every((id) => legacy.has(id))) {
    const top = Math.max(...cleared.map((id) => LEGACY_STAGE_ORDER.indexOf(id)));
    const done = new Set(LEGACY_STAGE_ORDER.slice(0, top + 1));
    return stages.filter((stage, index) => {
      if (legacy.has(stage.id)) return done.has(stage.id);
      const next = stages.slice(index + 1).find((candidate) => legacy.has(candidate.id));
      return next !== undefined && done.has(next.id);
    }).map((stage) => stage.id);
  }
  const result = new Set<string>();
  for (const id of cleared) {
    for (let stage = byId.get(id); stage && !result.has(stage.id); stage = stage.requiresStageId ? byId.get(stage.requiresStageId) : undefined) result.add(stage.id);
  }
  return stages.map((stage) => stage.id).filter((id) => result.has(id));
};

const validLoadout = (value: unknown, actionType: "active" | "passive" | "spirit", ownedIds: Set<string>, limit: number): string[] => {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.slice(0, MAX_ARRAY).filter((entry): entry is string => {
    const skill = has(skillsById, entry) ? skillsById[entry] : undefined;
    return Boolean(skill && ownedIds.has(entry) && skill.actionType === actionType);
  }))].slice(0, limit);
};

const validPositiveNumberRecord = (value: unknown): Record<string, number> => {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(Object.entries(value).filter(([key, amount]) => key !== "__proto__" && safeInt(amount, 1)));
};

// Rangos 0..MAX de habilidades poseídas y registradas; el resto (desconocidas, huérfanas) se descarta.
const validRanks = (value: unknown, owned: Set<string>): Record<string, number> => {
  if (!value || typeof value !== "object") return {};
  const ranks: Record<string, number> = {};
  for (const [id, rank] of Object.entries(value)) {
    if (owned.has(id) && Object.hasOwn(skillsById, id) && typeof rank === "number" && Number.isFinite(rank) && rank >= 1) ranks[id] = Math.min(MAX_RANK, Math.floor(rank));
  }
  return ranks;
};

const validatePlayer = (raw: unknown): PlayerState | null => {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Partial<PersistedPlayerState>;
  if (!has(allRacesById, source.raceId)) return null;
  const level = source.level;
  const attributePoints = source.attributePoints;
  if (!safeInt(level, 1) || !safeInt(attributePoints, 0)) return null;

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
  if (!attributeBonuses || statKeys.some((key) => !safeInt(attributeBonuses[key], 0))) return null;

  const inventory: Record<string, number> = {};
  if (source.inventory && typeof source.inventory === "object") {
    for (const [itemId, quantity] of Object.entries(source.inventory)) {
      if ((has(itemsById, itemId) || has(potionsById, itemId)) && safeInt(quantity, 1)) inventory[itemId] = quantity;
    }
  }

  const equippedItemIds = { weapon: null, armor: null, accessory: null } as PlayerState["equippedItemIds"];
  for (const slot of Object.keys(equippedItemIds) as Array<keyof typeof equippedItemIds>) {
    const itemId = source.equippedItemIds?.[slot];
    const item = has(itemsById, itemId) ? itemsById[itemId] : undefined;
    if (item && item.slot === slot && (inventory[item.id] ?? 0) > 0 && item.requiredLevel <= level) equippedItemIds[slot] = item.id;
  }

  // Mejora de equipo: solo ids del catálogo poseídos, enteros 1..10.
  const itemLevels: Record<string, number> = {};
  if (source.itemLevels && typeof source.itemLevels === "object") {
    for (const [itemId, value] of Object.entries(source.itemLevels)) {
      if (has(itemsById, itemId) && (inventory[itemId] ?? 0) > 0 && safeInt(value, 1) && value <= 10) itemLevels[itemId] = value;
    }
  }

  const materials: Record<string, ReturnType<typeof decimal>> = {};
  if (source.materials && typeof source.materials === "object") {
    for (const [material, value] of Object.entries(source.materials)) {
      const amount = parseDecimal(value);
      if (amount?.gt(0)) materials[material] = amount;
    }
  }

  // Las híbridas deben existir en el catálogo antes de validar las listas de habilidades.
  const fusedSkills = registerFusedSkills((Array.isArray(source.fusedSkills) ? source.fusedSkills.slice(0, 50) : []) as FusedSkillRecord[]);
  const skillIds = validStringArray(source.skillIds, skillsById);
  const intrinsicSkillIds = validStringArray(source.intrinsicSkillIds, skillsById);
  const ownedSkillIds = new Set([...skillIds, ...intrinsicSkillIds]);
  const activeSkillLoadoutIds = validLoadout(source.activeSkillLoadoutIds, "active", ownedSkillIds, MAX_ACTIVE_SKILLS);
  const passiveSkillLoadoutIds = validLoadout(source.passiveSkillLoadoutIds, "passive", ownedSkillIds, MAX_PASSIVE_SKILLS);
  const spiritCandidate = has(skillsById, source.spiritSkillLoadoutId) ? skillsById[source.spiritSkillLoadoutId] : undefined;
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
    itemLevels,
    passiveEp,
    skillEp,
    ep,
    skillIds,
    intrinsicSkillIds,
    activeSkillLoadoutIds,
    passiveSkillLoadoutIds,
    spiritSkillLoadoutId: spiritCandidate && ownedSkillIds.has(spiritCandidate.id) && spiritCandidate.actionType === "spirit" ? spiritCandidate.id : null,
    evolutionHistory: migrateEvolutionHistory(source.evolutionHistory, source.raceId),
    skillPractice,
    skillFragments,
    fusedSkills: fusedSkills.filter((record) => skillIds.includes(record.id)),
    capturedSkillIds: validStringArray(source.capturedSkillIds, skillsById),
    skillRanks: validRanks(source.skillRanks, ownedSkillIds),
    skillEvolutionHistory: Array.isArray(source.skillEvolutionHistory) ? [...new Set(source.skillEvolutionHistory.slice(0, MAX_ARRAY).filter((id): id is string => typeof id === "string"))] : [],
    materials: materials as PlayerState["materials"],
    ...(typeof source.willSeedPity === "number" && Number.isInteger(source.willSeedPity) && source.willSeedPity > 0 && source.willSeedPity < 1000 ? { willSeedPity: source.willSeedPity } : {}),
    ...(source.basicAttackMode === "melee" || source.basicAttackMode === "magic" || source.basicAttackMode === "auto" ? { basicAttackMode: source.basicAttackMode } : {}),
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

  const currentResult = source.currentResult ?? null;
  if (currentResult !== null && (!currentResult || !has(allRacesById, currentResult.raceId) || !has(skillsById, currentResult.supportSkillId) || !has(skillsById, currentResult.uniqueSkillId))) return null;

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
    if (!has(buildingsById, id)) continue;
    const def = buildingsById[id as keyof typeof buildingsById];
    if (safeInt(level, 0)) buildingLevels[id] = Math.min(level, def.maxLevel);
  }
  const workerProgress: Record<string, number> = {};
  if (isObject(raw.workerProgress)) {
    for (const [id, value] of Object.entries(raw.workerProgress)) if (id !== "__proto__" && typeof value === "number" && Number.isFinite(value) && value >= 0 && value < 1000) workerProgress[id] = value;
  }
  return { buildingLevels, magicules: raw.magicules, lastCollectAt: raw.lastCollectAt, workerProgress };
};

const allyRoles = ["idle", "companion", "worker"] as const;

const validateAllies = (raw: unknown): PersistedAllyState | null => {
  if (!isObject(raw) || !Array.isArray(raw.allies)) return null;
  const allies: PersistedAlly[] = [];
  const seen = new Set<string>();
  for (const entry of (raw.allies as unknown[]).slice(0, MAX_ALLIES)) {
    if (!isObject(entry)) continue;
    const { id, defId, name, level, role, buildingId } = entry;
    if (typeof id !== "string" || !/^[\w-]{1,40}$/.test(id) || seen.has(id) || !has(allyDefsById, defId) || typeof name !== "string" || !name.trim() || !safeInt(level, 1)) continue;
    seen.add(id);
    const validBuilding = typeof buildingId === "string" && has(buildingsById, buildingId);
    const safeRole = allyRoles.includes(role as (typeof allyRoles)[number]) ? (role as PersistedAlly["role"]) : "idle";
    const safeLevel = Math.min(ALLY_MAX_LEVEL, level);
    const xp = typeof entry.xp === "number" && Number.isFinite(entry.xp) && entry.xp >= 0 && safeLevel < ALLY_MAX_LEVEL ? Math.floor(entry.xp) : 0;
    // Trabajador sin edificio válido vuelve a reposo.
    const worker = safeRole === "worker" && validBuilding;
    allies.push({ id, defId: defId as AllyDef["id"], name: name.trim().slice(0, MAX_ALLY_NAME), level: safeLevel, xp, ...(typeof entry.origin === "string" && has(enemiesById, entry.origin) ? { origin: entry.origin } : {}), role: safeRole === "worker" && !worker ? "idle" : safeRole, buildingId: worker ? (buildingId as string) : null });
  }
  return { allies };
};

const validateStages = (raw: unknown): { clearedStageIds: string[]; killCounts: Record<string, number> } | null => {
  if (!isObject(raw) || !Array.isArray(raw.clearedStageIds)) return null;
  const known = new Set(stages.map((stage) => stage.id));
  return {
    clearedStageIds: impliedClearedStages((raw.clearedStageIds as unknown[]).slice(0, MAX_ARRAY).filter((id): id is string => typeof id === "string" && known.has(id))),
    killCounts: validPositiveNumberRecord(raw.killCounts),
  };
};

// Huerto: hasta 4 parcelas con marca de tiempo entera o null; lo demás se descarta.
const validateGarden = (raw: unknown): PersistedGarden => {
  const plots = isObject(raw) && Array.isArray(raw.plots) ? raw.plots.slice(0, 4) : [];
  return { plots: Array.from({ length: 4 }, (_, i) => (safeInt(plots[i], 0) ? (plots[i] as number) : null)) };
};

const validateMissions = (raw: unknown): PersistedMissions => {
  if (!isObject(raw)) return { accepted: {}, completed: [] };
  const accepted: Record<string, number> = {};
  if (isObject(raw.accepted)) {
    for (const [id, kills] of Object.entries(raw.accepted)) {
      if (has(missionsById, id) && safeInt(kills, 0)) accepted[id] = kills;
    }
  }
  const completed = Array.isArray(raw.completed) ? [...new Set((raw.completed as unknown[]).slice(0, MAX_ARRAY).filter((id): id is string => has(missionsById, id)))] : [];
  // Opcional (guardados anteriores no lo traen): mejor tiempo y victoria sin pociones por etapa, para los desafíos.
  const runs: Record<string, { bestMs: number; potionless: boolean }> = {};
  if (isObject(raw.runs)) {
    const known = new Set(stages.map((stage) => stage.id));
    for (const [stageId, run] of Object.entries(raw.runs)) {
      if (known.has(stageId) && isObject(run) && typeof run.bestMs === "number" && Number.isFinite(run.bestMs) && run.bestMs >= 0 && run.bestMs <= 1e9) runs[stageId] = { bestMs: run.bestMs, potionless: run.potionless === true };
    }
  }
  return Object.keys(runs).length ? { accepted, completed, runs } : { accepted, completed };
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
  if (source.version !== SAVE_VERSION || typeof savedAt !== "number" || !Number.isSafeInteger(savedAt) || savedAt < 0) return null;
  const player = validatePlayer(source.player);
  const quiz = validateQuiz(source.quiz);
  const stagesState = validateStages(source.stages);
  const city = validateCity(source.city);
  const allies = validateAllies(source.allies);
  if (!player || !quiz ||  !stagesState || !city || !allies) return null;

  const gameSource = (isObject(source.game) ? source.game : {}) as Partial<PersistedGameState>;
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
    garden: validateGarden(source.garden),
    city,
    allies,
  };
};

export const parseSnapshot = (payload: string): SaveSnapshot | null => {
  try {
    return validateSnapshot(JSON.parse(payload));
  } catch {
    return null;
  }
};
