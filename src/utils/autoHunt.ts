import type Decimal from "break_eternity.js";
import { skillsById } from "../data/skills";
import type { AutoHuntResult, CombatElement, CombatRewards, EnemyDefinition, PlayerState, SkillDefinition, Stats } from "../types/game";
import { decimal } from "./decimal";
import { buildLoadout, calculateDamage, getEnemyPatternStep, isMagicSkill } from "./combatEngine";

const emptyRewards = (): CombatRewards => ({ souls: 0, experience: 0, materials: [], skillIds: [], itemIds: [] });

const playerResistance = (passiveSkillIds: string[], element: CombatElement): number => {
  const skillIds = element === "physical"
    ? ["physical-resistance", "body-armor", "scale-armor", "dragon-skin"]
    : element === "fire" ? ["fire-resistance", "elemental-body"] : ["magic-resistance"];
  return Math.min(0.9, skillIds.reduce((total, skillId) => {
    const skill = skillsById[skillId];
    return total + (passiveSkillIds.includes(skillId) && skill?.combatEffect?.kind === "resistance" ? skill.combatEffect.percent : 0);
  }, 0));
};

const appendReward = (target: CombatRewards, rewards: CombatRewards): void => {
  target.souls += rewards.souls;
  target.experience += rewards.experience;
  target.materials.push(...rewards.materials);
  target.skillIds.push(...rewards.skillIds);
  target.itemIds?.push(...(rewards.itemIds ?? []));
  if (rewards.evolutionUnlockId) target.evolutionUnlockId = rewards.evolutionUnlockId;
};

const cloneRewards = (rewards: CombatRewards): CombatRewards => ({
  souls: rewards.souls,
  experience: rewards.experience,
  materials: [...rewards.materials],
  skillIds: [...rewards.skillIds],
  itemIds: [...(rewards.itemIds ?? [])],
  evolutionUnlockId: rewards.evolutionUnlockId,
});

const chooseSkill = (activeSkillIds: string[], mp: Decimal, hp: Decimal, maxHp: Decimal, cooldowns: Record<string, number>, enemy: EnemyDefinition): SkillDefinition | null => {
  for (const skillId of activeSkillIds) {
    const skill = skillsById[skillId];
    if (!skill || !skill.implemented || cooldowns[skillId] > 0 || mp.lt(skill.mpCost)) continue;
    if (skill.id === "healer" && hp.div(maxHp).gte(0.7)) continue;
    if (skill.power.lte(0) && skill.id !== "healer") continue;
    if (enemy.hasAntiMagicField && isMagicSkill(skill)) continue;
    return skill;
  }
  return null;
};

const attackPlayer = (player: Stats, enemy: EnemyDefinition, skill: SkillDefinition | null): Decimal => {
  const element = skill?.element ?? "physical";
  return calculateDamage(player, enemy.baseStats, {
    element,
    power: skill?.power ?? decimal(0),
    resistance: enemy.resistances[element] ?? 0,
    immune: enemy.immunities.includes(element),
  });
};

const attackEnemy = (player: Stats, enemy: EnemyDefinition, passiveSkillIds: string[], round: number): Decimal => {
  const pattern = getEnemyPatternStep(enemy, round);
  const element = pattern.element ?? enemy.basicAttackElement;
  return calculateDamage(enemy.baseStats, player, {
    element,
    power: decimal(pattern.power ?? enemy.basicAttackPower),
    resistance: playerResistance(passiveSkillIds, element),
    critical: pattern.critical ?? false,
  });
};

export const simulateAutoHunt = (player: PlayerState, enemy: EnemyDefinition): AutoHuntResult => {
  if (enemy.kind !== "common") {
    return { won: false, turns: 0, rewards: emptyRewards(), reason: "Las cacerías automáticas solo están disponibles para enemigos comunes." };
  }

  const loadout = buildLoadout(player.skillIds, player.intrinsicSkillIds, player);
  const passiveSkillIds = loadout.passiveSkillIds;
  let playerHp = player.stats.hp;
  let playerMp = player.stats.mp;
  let enemyHp = enemy.baseStats.hp;
  let cooldowns: Record<string, number> = {};

  for (let round = 1; round <= 1000; round += 1) {
    const playerFirst = player.stats.spd.gte(enemy.baseStats.spd);
    const actorOrder = playerFirst ? ["player", "enemy"] : ["enemy", "player"];

    for (const actor of actorOrder) {
      if (actor === "player") {
        const skill = chooseSkill(loadout.activeSkillIds, playerMp, playerHp, player.stats.hp, cooldowns, enemy);
        if (skill) {
          playerMp = playerMp.minus(skill.mpCost);
          cooldowns = { ...cooldowns, [skill.id]: skill.cooldownTurns };
          if (skill.id === "healer") playerHp = playerHp.plus(player.stats.hp.mul(0.15)).min(player.stats.hp);
        }
        if (skill?.id !== "healer") enemyHp = enemyHp.minus(attackPlayer(player.stats, enemy, skill)).max(0);
      } else {
        playerHp = playerHp.minus(attackEnemy(player.stats, enemy, passiveSkillIds, round)).max(0);
      }

      if (enemyHp.lte(0)) return { won: true, turns: round, rewards: cloneRewards(enemy.rewards) };
      if (playerHp.lte(0)) return { won: false, turns: round, rewards: emptyRewards(), reason: "El jugador no puede completar la cacería con sus estadísticas actuales." };
    }

    if (passiveSkillIds.includes("regenerative-body")) {
      playerHp = playerHp.plus(player.stats.hp.mul(0.05)).min(player.stats.hp);
    }
    cooldowns = Object.fromEntries(Object.entries(cooldowns).map(([id, value]) => [id, Math.max(0, value - 1)]));
  }

  return { won: false, turns: 1000, rewards: emptyRewards(), reason: "La simulación superó el límite de turnos." };
};

export const mergeAutoHuntRewards = (rewards: CombatRewards[]): CombatRewards => {
  const total = emptyRewards();
  for (const reward of rewards) appendReward(total, reward);
  return total;
};
