import type Decimal from "break_eternity.js";
import type { DecimalSource } from "break_eternity.js";

export type StatKey = "hp" | "mp" | "str" | "mag" | "def" | "spd";

export type Stats = Record<StatKey, Decimal>;

export type AttributeBonuses = Record<StatKey, number>;

export type RaceTier =
  | "common"
  | "uncommon"
  | "rare"
  | "exceptional"
  | "mythic";

export type GrowthProfileId =
  | "balanced"
  | "amorphous"
  | "physical"
  | "undead"
  | "beast"
  | "reptile"
  | "tank"
  | "magic"
  | "agile"
  | "hybrid"
  | "dragon"
  | "spirit";

export type RaceAffinityTag =
  | "adaptable"
  | "agility"
  | "amorphous"
  | "beast"
  | "craft"
  | "elemental"
  | "fire"
  | "flight"
  | "magic"
  | "nature"
  | "predator"
  | "reptile"
  | "resilience"
  | "shadow"
  | "sky"
  | "spirit"
  | "stone"
  | "strength"
  | "undead"
  | "water";

export type RaceDefinition = {
  id: string;
  name: string;
  family: string;
  tier: RaceTier;
  baseStats: Stats;
  baseWeight: number;
  traits: string[];
  evolutionIds: string[];
  affinityTags: RaceAffinityTag[];
  intrinsicSkillIds: string[];
  growthProfileId: GrowthProfileId;
};

export type SkillCategory = "intrinsic" | "support" | "unique" | "ultimate";

export type CombatElement = "physical" | "fire" | "magic" | "dark";

export type SkillActionType = "active" | "passive" | "spirit";

export type FusedSkillRecord = { id: string; name: string; parentIds: [string, string]; generation: number };

export type FusionPart = { shape: "projectile" | "area" | "heal"; element: CombatElement; power: number };

export type CombatEffectDefinition =
  | { kind: "fusion"; parts: FusionPart[] }
  | { kind: "multi"; effects: CombatEffectDefinition[] }
  | { kind: "resistance"; element: CombatElement; percent: number }
  | { kind: "regeneration"; percentMaxHp: number }
  | { kind: "advisor" }
  | { kind: "analysis" }
  | { kind: "control-immunity" }
  | { kind: "damage"; element: CombatElement; power: number; shape?: "projectile" | "area"; debuff?: { stat: StatKey; percent: number; durationTurns: number } }
  | { kind: "buffs"; buffs: { stat: StatKey; percent: number }[]; durationTurns: number; allies?: boolean }
  | { kind: "lifesteal"; percent: number }
  | { kind: "survive" }
  | { kind: "heal"; percentMaxHp: number; allies?: boolean }
  | { kind: "status"; statusId: string; durationTurns: number }
  | { kind: "stat-buff"; stat: StatKey; percent: number; durationTurns?: number }
  | { kind: "damage-modifier"; percent: number; condition?: "low-hp" | "execute" }
  | { kind: "reflect"; percent: number }
  | { kind: "summon"; summonId: string; durationTurns: number }
  | { kind: "utility"; utilityId: string; value?: number };

export type SkillOrigin =
  | "race"
  | "reincarnation"
  | "growth"
  | "boss"
  | "evolution"
  | "fusion"
  | "character";

export type SkillDefinition = {
  id: string;
  name: string;
  category: SkillCategory;
  origin: SkillOrigin;
  description: string;
  compatibilityTags: string[];
  quizEligible: boolean;
  baseWeight: number;
  epBonus: Decimal;
  implemented: boolean;
  actionType: SkillActionType;
  mpCost: Decimal;
  cooldownTurns: number;
  power: Decimal;
  element?: CombatElement;
  combatEffect?: CombatEffectDefinition;
  runtimeEffectId?: string;
  effectDescription: string;
  acquisitionDescription: string;
  testScenario: string;
};

export type PlayerState = {
  raceId: string;
  level: number;
  experience: Decimal;
  attributePoints: number;
  attributeBonuses: AttributeBonuses;
  souls: Decimal;
  stats: Stats;
  equipmentEp: Decimal;
  equipmentExtraEp: Decimal;
  inventory: Record<string, number>;
  equippedItemIds: Record<EquipmentSlot, string | null>;
  /** Nivel de mejora (+1..+10) por objeto; ausente = +0. */
  itemLevels?: Record<string, number>;
  passiveEp: Decimal;
  skillEp: Decimal;
  ep: Decimal;
  skillIds: string[];
  intrinsicSkillIds: string[];
  activeSkillLoadoutIds: string[];
  passiveSkillLoadoutIds: string[];
  spiritSkillLoadoutId: string | null;
  evolutionHistory: string[];
  skillPractice: Record<string, number>;
  skillFragments: Record<string, number>;
  fusedSkills: FusedSkillRecord[];
  capturedSkillIds: string[];
  skillEvolutionHistory: string[];
  skillRanks: Record<string, number>;
  materials: Record<string, Decimal>;
  basicAttackMode?: BasicAttackMode; // ausente = "auto"
};

export type BasicAttackMode = "auto" | "melee" | "magic";

export type EquipmentSlot = "weapon" | "armor" | "accessory";

export type ItemRarity = "common" | "uncommon" | "rare" | "exceptional";
/** Escala oficial de equipo de la obra: Normal < Special < Rare < Unique < Legend < God. */
export type ItemRank = "normal" | "special" | "rare" | "unique" | "legend" | "god";

export type ItemDefinition = {
  id: string;
  name: string;
  slot: EquipmentSlot;
  rarity: ItemRarity;
  rank?: ItemRank; // items.ts lo rellena siempre (por defecto según rarity)
  description: string;
  requiredLevel: number;
  statBonuses: Partial<Record<StatKey, Decimal>>;
  /** Equipo "vivo": suma factor x (nivel del jugador | MAG base del jugador, sin equipo) a la estadistica indicada. */
  scaling?: { stat: StatKey; per: "level" | "mag"; factor: number }[];
  epBonus: Decimal;
  /** Despertar: al llegar a +itemLevel con el jugador a playerLevel, el objeto se transforma en itemId. */
  awakensTo?: { itemId: string; itemLevel: number; playerLevel: number };
  /** Objeto que, al despertar, produce este. */
  sourceAwakenItemId?: string;
  sourceEnemyId?: string;
  sourceRecipeId?: string;
  sourceShopOfferId?: string;
};

export type RecipeDefinition = {
  id: string;
  name: string;
  description: string;
  requiredLevel: number;
  requiredEnemyId: string;
  soulCost: Decimal;
  materialCosts: Record<string, number>;
  outputItemId: string;
  outputQuantity: number;
};

export type ShopOfferDefinition = {
  id: string;
  itemId: string;
  price: Decimal;
  requiredLevel: number;
  requiredEnemyId?: string;
};

export type EvolutionDefinition = {
  id: string;
  name: string;
  fromRaceId: string;
  toRaceId: string;
  description: string;
  requiredLevel: number;
  soulCost: Decimal;
  materialCosts: Record<string, number>;
  /** Etapas que deben estar superadas (jefes) ademas de la ruta base. */
  requiredStageIds?: string[];
};

export type StatInput = Partial<Record<StatKey, DecimalSource>>;

export type EpBonuses = {
  equipmentEp?: DecimalSource;
  passiveEp?: DecimalSource;
  skillEp?: DecimalSource;
};

export type QuizStatus = "idle" | "in-progress" | "result" | "confirmed";

export type QuizAnswer = {
  id: string;
  label: string;
  description: string;
  compatibilityTags: string[];
  supportSkillId?: string;
  preferredUniqueSkillId?: string;
  raceBonuses?: Record<string, number>;
};

export type QuizQuestion = {
  id: string;
  title: string;
  prompt: string;
  answers: QuizAnswer[];
};

export type QuizResult = {
  raceId: string;
  supportSkillId: string;
  uniqueSkillId: string;
  raceProbability: number;
  raceProbabilities: Record<string, number>;
  uniqueProbabilities: Record<string, number>;
  pityTriggered: boolean;
};

export type CombatStatus =
  | "idle"
  | "player-turn"
  | "enemy-turn"
  | "victory"
  | "defeat"
  | "escaped";

export type CombatAction = "attack" | "skill" | "defend" | "flee";

export type CombatRewards = {
  souls: number;
  experience: number;
  materials: string[];
  skillIds: string[];
  itemIds?: string[];
  evolutionUnlockId?: string;
  skillPractice?: Record<string, number>;
  skillFragments?: Record<string, number>;
  devoured?: DevourEntry[];
};

// Lo que Depredador absorbió de un resto (se muestra en la ventana de victoria).
export type DevourEntry = {
  enemyId: string;
  practice: Record<string, number>;
  fragments: Record<string, number>;
  copied?: { skillId: string; rank: number; upgraded: boolean };
  healFraction: number;
  mpFraction: number;
};

export type SkillPracticeProgress = {
  skillId: string;
  progress: number;
  requiredProgress: number;
  sourceEnemyIds: string[];
  claimable: boolean;
};

export type SkillFusionRecipe = {
  id: string;
  name: string;
  description: string;
  requiredSkillIds: string[];
  outputSkillId: string;
  requiredFragments: Record<string, number>;
  soulCost: Decimal;
  requiredLabSkillId: string;
};

export type SkillEvolutionDefinition = {
  id: string;
  fromSkillId: string;
  toSkillId: string;
  name: string;
  description: string;
  requiredLevel: number;
  soulCost: Decimal;
  materialCosts: Record<string, number>;
  requiredStageIds?: string[];
};

export type AutoHuntStatus = "idle" | "completed" | "stopped" | "failed";

export type AutoHuntState = {
  status: AutoHuntStatus;
  enemyId: string | null;
  requestedRuns: number;
  completedRuns: number;
  successfulRuns: number;
  levelsGained: number;
  totalRewards: CombatRewards | null;
  stopReason: string | null;
  log: string[];
};

export type AutoHuntResult = {
  won: boolean;
  turns: number;
  rewards: CombatRewards;
  reason?: string;
};

export type OfflineProgressSummary = {
  elapsedSeconds: number;
  processedRuns: number;
  successfulRuns: number;
  levelsGained: number;
  rewards: CombatRewards;
  stoppedReason: string | null;
};

export type EnemyPatternStep = {
  turn: number;
  actionId: string;
  power?: number;
  element?: CombatElement;
  critical?: boolean;
};

export type EnemyDefinition = {
  id: string;
  name: string;
  kind: "common" | "boss";
  zoneId: string;
  recommendedLevel: number;
  baseStats: Stats;
  traits: string[];
  immunities: CombatElement[];
  resistances: Partial<Record<CombatElement, number>>;
  pattern: EnemyPatternStep[];
  basicAttackPower: number;
  basicAttackElement: CombatElement;
  rewards: CombatRewards;
  storyOrder?: number;
  repeatable: boolean;
  canFlee: boolean;
  nextEnemyId?: string;
  hasAntiMagicField?: boolean;
  stealableSkillIds?: string[];
  stealableSkills?: { skillId: string; rank: number }[]; // Depredador las copia con este rango
};

export type CombatSummon = {
  id: string;
  name: string;
  hp: Decimal;
  maxHp: Decimal;
  defBonusPercent: number;
};

export type CombatState = {
  status: CombatStatus;
  enemyId: string | null;
  turn: number;
  actor: "player" | "enemy";
  playerHp: Decimal;
  playerMp: Decimal;
  enemyHp: Decimal;
  enemyStatuses: CombatStatusValue[];
  playerStatuses: CombatStatusValue[];
  playerDefPenaltyPercent: number;
  analyzedEnemy: boolean;
  predatorUsed: boolean;
  capturedSkillIds: string[];
  cooldowns: Record<string, number>;
  activeSkillIds: string[];
  passiveSkillIds: string[];
  spiritSkillId: string | null;
  autoMode: boolean;
  canFlee: boolean;
  autoPriorityIds: string[];
  log: string[];
  rewards: CombatRewards | null;
  playerDefending: boolean;
  enemyDefending: boolean;
  summons: CombatSummon[];
  victoryChance: number;
  recommendation: string | null;
  rewardPenalty: number;
};

export type CombatStatusEffect = {
  id: string;
  durationTurns: number;
  sourceSkillId?: string;
  stacks?: number;
};

export type CombatStatusValue = CombatStatusEffect | string;
