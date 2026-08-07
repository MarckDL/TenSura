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

export type CombatEffectDefinition =
  | { kind: "resistance"; element: CombatElement; percent: number }
  | { kind: "regeneration"; percentMaxHp: number }
  | { kind: "advisor" }
  | { kind: "analysis" }
  | { kind: "control-immunity" }
  | { kind: "damage"; element: CombatElement; power: number };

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
  passiveEp: Decimal;
  skillEp: Decimal;
  ep: Decimal;
  skillIds: string[];
  intrinsicSkillIds: string[];
  evolutionHistory: string[];
  materials: Record<string, Decimal>;
};

export type EquipmentSlot = "weapon" | "armor" | "accessory";

export type ItemRarity = "common" | "uncommon" | "rare" | "exceptional";

export type ItemDefinition = {
  id: string;
  name: string;
  slot: EquipmentSlot;
  rarity: ItemRarity;
  description: string;
  requiredLevel: number;
  statBonuses: Partial<Record<StatKey, Decimal>>;
  epBonus: Decimal;
  sourceEnemyId: string;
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
  enemyStatuses: string[];
  playerStatuses: string[];
  playerDefPenaltyPercent: number;
  analyzedEnemy: boolean;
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
