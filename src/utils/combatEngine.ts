import type Decimal from "break_eternity.js";
import { skillsById } from "../data/skills";
import type {
  CombatElement,
  EnemyDefinition,
  SkillDefinition,
  Stats,
} from "../types/game";
import { decimal } from "./decimal";

export type DamageOptions = {
  element: CombatElement;
  power?: Decimal;
  resistance?: number;
  immune?: boolean;
  defending?: boolean;
  critical?: boolean;
};

export const calculateDamage = (
  attacker: Stats,
  defender: Stats,
  options: DamageOptions,
): Decimal => {
  if (options.immune) return decimal(0);

  const base = options.element === "physical"
    ? attacker.str.mul(2).plus(options.power ?? 0).minus(defender.def)
    : attacker.mag.mul(2).plus(options.power ?? 0).minus(defender.def);
  const minimum = base.gt(1) ? base : decimal(1);
  const resistanceMultiplier = 1 - Math.min(1, Math.max(0, options.resistance ?? 0));
  const defendingMultiplier = options.defending ? 0.5 : 1;
  const criticalMultiplier = options.critical ? 1.5 : 1;

  return minimum.mul(resistanceMultiplier).mul(defendingMultiplier).mul(criticalMultiplier).floor();
};

export const MAX_ACTIVE_SKILLS = 4;
export const MAX_PASSIVE_SKILLS = 4;

export type ConfiguredLoadout = {
  activeSkillLoadoutIds?: string[];
  passiveSkillLoadoutIds?: string[];
  spiritSkillLoadoutId?: string | null;
};

export const buildLoadout = (skillIds: string[], intrinsicSkillIds: string[], configured?: ConfiguredLoadout) => {
  const allSkills = [...skillIds, ...intrinsicSkillIds]
    .map((skillId) => skillsById[skillId])
    .filter((skill): skill is SkillDefinition => Boolean(skill));

  const owned = new Set(allSkills.map((skill) => skill.id));
  const activeDefaults = allSkills.filter((skill) => skill.actionType === "active").slice(0, MAX_ACTIVE_SKILLS).map((skill) => skill.id);
  const passiveDefaults = allSkills.filter((skill) => skill.actionType === "passive").slice(0, MAX_PASSIVE_SKILLS).map((skill) => skill.id);
  const spiritDefault = allSkills.find((skill) => skill.actionType === "spirit")?.id ?? null;
  const activeSkillIds = configured?.activeSkillLoadoutIds
    ? [...new Set(configured.activeSkillLoadoutIds)].filter((id) => owned.has(id) && skillsById[id]?.actionType === "active").slice(0, MAX_ACTIVE_SKILLS)
    : activeDefaults;
  const passiveSkillIds = configured?.passiveSkillLoadoutIds
    ? [...new Set(configured.passiveSkillLoadoutIds)].filter((id) => owned.has(id) && skillsById[id]?.actionType === "passive").slice(0, MAX_PASSIVE_SKILLS)
    : passiveDefaults;
  const spiritSkillId = configured?.spiritSkillLoadoutId && owned.has(configured.spiritSkillLoadoutId) && skillsById[configured.spiritSkillLoadoutId]?.actionType === "spirit"
    ? configured.spiritSkillLoadoutId
    : spiritDefault;

  return { activeSkillIds, passiveSkillIds, spiritSkillId };
};

export const getEnemyPatternAction = (enemy: EnemyDefinition, turn: number): string => {
  return getEnemyPatternStep(enemy, turn).actionId;
};

export const getEnemyPatternStep = (enemy: EnemyDefinition, turn: number) =>
  enemy.pattern.find((step) => step.turn === turn) ?? enemy.pattern[enemy.pattern.length - 1] ?? {
    turn,
    actionId: "basic-attack",
    power: enemy.basicAttackPower,
    element: enemy.basicAttackElement,
  };

export const calculateVictoryChance = (player: Stats, enemy: Stats): number => {
  const playerPower = player.hp.plus(player.str.mul(4)).plus(player.mag.mul(4)).plus(player.def.mul(2)).plus(player.spd.mul(2));
  const enemyPower = enemy.hp.plus(enemy.str.mul(4)).plus(enemy.mag.mul(4)).plus(enemy.def.mul(2)).plus(enemy.spd.mul(2));
  return Math.round(Math.min(99, Math.max(1, playerPower.div(playerPower.plus(enemyPower)).mul(100).toNumber())));
};

export const getSkill = (skillId: string): SkillDefinition | undefined => skillsById[skillId];

export const isMagicSkill = (skill: SkillDefinition): boolean =>
  skill.element === "magic" || skill.element === "fire" || skill.element === "dark" || skill.compatibilityTags.includes("magic");

export const rewardAfterDefeat = <T extends { souls: number; experience: number }>(rewards: T): T => ({
  ...rewards,
  souls: Math.floor(rewards.souls * 0.9),
  experience: Math.floor(rewards.experience * 0.9),
});
