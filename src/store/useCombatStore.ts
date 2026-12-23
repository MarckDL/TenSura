import { create } from "zustand";
import { enemiesById } from "../data/enemies";
import { skillsById } from "../data/skills";
import type { CombatAction, CombatRewards, CombatState, CombatStatusEffect, CombatStatusValue, Stats } from "../types/game";
import { useGameStore } from "./useGameStore";
import { usePlayerStore } from "./usePlayerStore";
import {
  buildLoadout,
  calculateDamage,
  calculateVictoryChance,
  getEnemyPatternAction,
  getEnemyPatternStep,
  isMagicSkill,
  rewardAfterDefeat,
} from "../utils/combatEngine";
import { decimal } from "../utils/decimal";

const emptyCombatState = (): CombatState => ({
  status: "idle",
  enemyId: null,
  turn: 0,
  actor: "player",
  playerHp: decimal(0),
  playerMp: decimal(0),
  enemyHp: decimal(0),
  enemyStatuses: [],
  playerStatuses: [],
  playerDefPenaltyPercent: 0,
  analyzedEnemy: false,
  predatorUsed: false,
  capturedSkillIds: [],
  cooldowns: {},
  activeSkillIds: [],
  passiveSkillIds: [],
  spiritSkillId: null,
  autoMode: false,
  canFlee: false,
  autoPriorityIds: [],
  log: [],
  rewards: null,
  playerDefending: false,
  enemyDefending: false,
  summons: [],
  victoryChance: 0,
  recommendation: null,
  rewardPenalty: 1,
});

const hasPassive = (state: CombatState, skillId: string): boolean => state.passiveSkillIds.includes(skillId);
const getStatusId = (status: CombatStatusValue): string => typeof status === "string" ? status : status.id;
const hasStatus = (statuses: CombatStatusValue[], statusId: string): boolean => statuses.some((status) => getStatusId(status) === statusId);
const addStatus = (statuses: CombatStatusValue[], status: CombatStatusEffect): CombatStatusValue[] => [
  ...statuses.filter((entry) => getStatusId(entry) !== status.id),
  status,
];
const statusText = (statuses: CombatStatusValue[]): string => statuses.map((status) => typeof status === "string" ? status : `${status.id} (${status.durationTurns})`).join(", ");

const passiveDamageMultiplier = (state: CombatState, element: "physical" | "fire" | "magic" | "dark", hp: ReturnType<typeof decimal>, maxHp: ReturnType<typeof decimal>): number => {
  let multiplier = 1;
  const physicalSkills = ["fighter", "martial-master", "sniper", "spearhead", "thrower", "shadow-striker"];
  if (element === "physical") multiplier += physicalSkills.filter((id) => hasPassive(state, id)).length * 0.1;
  if (element === "dark" && hasPassive(state, "reaper")) multiplier += 0.2;
  if (hasPassive(state, "elemental-body") && element !== "physical") multiplier += 0.1;
  const lowHealth = hp.div(maxHp).lt(0.5);
  if (lowHealth && ["berserk", "berserker", "divine-berserker", "ogre-berserker", "wrath", "pride", "starved", "engorger"].some((id) => hasPassive(state, id))) multiplier += 0.2;
  return multiplier;
};

const incomingDamageMultiplier = (state: CombatState): number => {
  let multiplier = 1;
  if (hasPassive(state, "guardian")) multiplier *= 0.8;
  if (hasPassive(state, "survivor") && state.playerHp.div(usePlayerStore.getState().player.stats.hp).lt(0.3)) multiplier *= 0.8;
  return multiplier;
};

const initialPlayerStatuses = (passiveSkillIds: string[]): CombatStatusEffect[] => {
  const statuses: CombatStatusEffect[] = [];
  if (passiveSkillIds.includes("reflector")) statuses.push({ id: "reflect", durationTurns: 9999, sourceSkillId: "reflector" });
  if (passiveSkillIds.some((id) => ["analyst", "observer", "researcher", "seer", "magic-sense", "dragon-eye"].includes(id))) {
    statuses.push({ id: "analyzed", durationTurns: 9999, sourceSkillId: "analysis" });
  }
  return statuses;
};

const stealableSkillsForVictory = (state: CombatState, enemyId: string): string[] => {
  if (!state.predatorUsed || !state.analyzedEnemy) return [];
  const enemy = enemiesById[enemyId];
  const player = usePlayerStore.getState().player;
  const candidates = (enemy?.stealableSkillIds ?? []).filter((skillId) => skillsById[skillId] && !player.skillIds.includes(skillId));
  const limit = player.skillIds.includes("gluttony") ? 2 : 1;
  return candidates.slice(0, limit);
};

const getPlayerStats = (): Stats => usePlayerStore.getState().player.stats;

const getPlayerResistance = (state: CombatState, element: "physical" | "fire" | "magic" | "dark"): number => {
  if (hasStatus(state.enemyStatuses, "anti-magic-field") && element !== "physical") return 0;
  const resistanceIds = element === "physical"
    ? ["physical-resistance", "body-armor", "scale-armor", "dragon-skin"]
    : element === "fire"
      ? ["fire-resistance", "elemental-body"]
      : ["magic-resistance"];
  const total = resistanceIds.reduce((sum, skillId) => {
    const skill = skillsById[skillId];
    const effect = skill?.combatEffect;
    const list = effect?.kind === "multi" ? effect.effects : effect ? [effect] : [];
    return sum + (hasPassive(state, skillId) ? list.reduce((total, part) => total + (part.kind === "resistance" && part.element === element ? part.percent : 0), 0) : 0);
  }, 0);
  return Math.min(0.9, total);
};

const playerDef = (state: CombatState): Stats => {
  const stats = getPlayerStats();
  return { ...stats, def: stats.def.mul(1 - state.playerDefPenaltyPercent) };
};

const enemyDef = (state: CombatState) => {
  const enemy = enemiesById[state.enemyId ?? ""];
  if (!enemy) return decimal(0);
  const cloneBonus = state.summons.some((summon) => summon.id.startsWith("ifrit-clone")) && enemy.id === "ifrit" ? 1.5 : 1;
  const statusPenalty = hasStatus(state.enemyStatuses, "def-down") ? 0.8 : 1;
  return enemy.baseStats.def.mul(cloneBonus).mul(statusPenalty);
};

const enemyStatsForDamage = (state: CombatState): Stats => {
  const enemy = enemiesById[state.enemyId ?? ""];
  if (!enemy) return { hp: decimal(0), mp: decimal(0), str: decimal(0), mag: decimal(0), def: decimal(0), spd: decimal(0) };
  return { ...enemy.baseStats, def: enemyDef(state) };
};

const decrementCooldowns = (cooldowns: Record<string, number>): Record<string, number> =>
  Object.fromEntries(Object.entries(cooldowns).map(([id, value]) => [id, Math.max(0, value - 1)]));

const validSkill = (state: CombatState, skillId: string): boolean => {
  const skill = skillsById[skillId];
  if (!skill || !state.activeSkillIds.includes(skillId)) return false;
  if (state.cooldowns[skillId] > 0 || state.playerMp.lt(skill.mpCost)) return false;
  if (hasStatus(state.enemyStatuses, "anti-magic-field") && isMagicSkill(skill)) return false;
  if (hasStatus(state.playerStatuses, "fear")) return false;
  return true;
};

const recommendationFor = (state: CombatState): string => {
  const suggested = state.activeSkillIds.find((skillId) => validSkill(state, skillId));
  return suggested ? `Usar ${skillsById[suggested].name}` : "Usar ataque básico";
};

const endRound = (state: CombatState): CombatState => {
  const player = usePlayerStore.getState().player;
  let playerHp = state.playerHp;
  let enemyHp = state.enemyHp;
  const nextLog = [...state.log];

  const tick = (statuses: CombatStatusValue[], target: "player" | "enemy") => {
    let hp = target === "player" ? playerHp : enemyHp;
    const remaining: CombatStatusEffect[] = [];
    for (const entry of statuses) {
      const status = typeof entry === "string" ? { id: entry, durationTurns: 9999 } : entry;
      if (status.id === "burn" || status.id === "poison") {
        const percent = status.id === "burn" ? 0.05 : 0.03;
        const amount = (target === "player" ? player.stats.hp : (enemiesById[state.enemyId ?? ""]?.baseStats.hp ?? decimal(0))).mul(percent);
        hp = hp.minus(amount).max(0);
        nextLog.push(`${status.id === "burn" ? "Quemadura" : "Veneno"} causa ${amount.toFixed(0)} de daño.`);
      }
      if (status.durationTurns > 1) remaining.push({ ...status, durationTurns: status.durationTurns - 1 });
    }
    if (target === "player") playerHp = hp;
    else enemyHp = hp;
    return remaining;
  };
  const playerStatuses = tick(state.playerStatuses, "player");
  const enemyStatuses = tick(state.enemyStatuses, "enemy");

  if (hasPassive(state, "regenerative-body")) {
    const amount = player.stats.hp.mul(0.05);
    playerHp = playerHp.plus(amount).min(player.stats.hp);
    nextLog.push(`Cuerpo Regenerativo recupera ${amount.toFixed(0)} HP.`);
  }
  if (state.enemyId === "geld") {
    const enemy = enemiesById.geld;
    const amount = enemy.baseStats.hp.mul(0.05);
    enemyHp = enemyHp.plus(amount).min(enemy.baseStats.hp);
    nextLog.push(`Geld recupera ${amount.toFixed(0)} HP.`);
  }

  return {
    ...state,
    playerHp,
    enemyHp,
    playerStatuses,
    enemyStatuses,
    playerDefending: false,
    enemyDefending: false,
    turn: state.turn + 1,
    playerDefPenaltyPercent: state.playerDefPenaltyPercent,
    log: nextLog,
  };
};

const victoryState = (state: CombatState, enemyRewards: CombatRewards): CombatState => ({
  ...state,
  status: "victory",
  actor: "player",
  rewards: enemyRewards,
  log: [...state.log, "¡Victoria! El jefe ha sido derrotado."],
  recommendation: null,
});

export type CombatStore = {
  combat: CombatState;
  startBattle: (enemyId: string) => void;
  performAction: (action: CombatAction, skillId?: string) => void;
  processEnemyTurn: () => void;
  processAutoTurn: () => void;
  setAutoMode: (enabled: boolean) => void;
  setAutoPriorityIds: (skillIds: string[]) => void;
  resetCombat: () => void;
};

export const useCombatStore = create<CombatStore>((set, get) => ({
  combat: emptyCombatState(),

  startBattle: (enemyId) => {
    const enemy = enemiesById[enemyId];
    const player = usePlayerStore.getState().player;
    if (!enemy || !useGameStore.getState().unlockedEnemyIds.includes(enemyId) || player.level < enemy.recommendedLevel) return;

    const loadout = buildLoadout(player.skillIds, player.intrinsicSkillIds, player);
    const initial: CombatState = {
      ...emptyCombatState(),
      status: player.stats.spd.gte(enemy.baseStats.spd) ? "player-turn" : "enemy-turn",
      enemyId,
      turn: 1,
      playerHp: player.stats.hp,
      playerMp: player.stats.mp,
      enemyHp: enemy.baseStats.hp,
      enemyStatuses: enemy.hasAntiMagicField ? [{ id: "anti-magic-field", durationTurns: 9999 }] : [],
      playerStatuses: initialPlayerStatuses(loadout.passiveSkillIds),
      activeSkillIds: loadout.activeSkillIds,
      passiveSkillIds: loadout.passiveSkillIds,
      spiritSkillId: loadout.spiritSkillId,
      canFlee: enemy.canFlee || useGameStore.getState().defeatedEnemyIds.includes(enemyId),
      autoPriorityIds: loadout.activeSkillIds,
      log: [`Comienza el combate contra ${enemy.name}.`, player.stats.spd.gte(enemy.baseStats.spd) ? "El jugador tiene la iniciativa." : "El enemigo tiene la iniciativa."],
      victoryChance: hasPassive({ ...emptyCombatState(), passiveSkillIds: loadout.passiveSkillIds } as CombatState, "great-sage")
        ? calculateVictoryChance(player.stats, enemy.baseStats)
        : 0,
    };
    initial.recommendation = initial.victoryChance > 0 ? recommendationFor(initial) : null;
    set({ combat: initial });
  },

  performAction: (action, skillId) => {
    const state = get().combat;
    if (state.status !== "player-turn") return;
    const enemy = enemiesById[state.enemyId ?? ""];
    if (!enemy) return;
    const player = usePlayerStore.getState().player;
    let next = { ...state, log: [...state.log] };

    if (hasStatus(state.playerStatuses, "stun")) {
      next.playerStatuses = state.playerStatuses.filter((status) => getStatusId(status) !== "stun");
      next.log.push("El jugador está aturdido y pierde este turno.");
      next.status = "enemy-turn";
      set({ combat: next });
      return;
    }

    if (action === "flee") {
      if (state.canFlee) set({ combat: { ...state, status: "escaped", log: [...state.log, "Escapaste del combate."] } });
      return;
    }

    if (action === "skill") {
      if (!skillId || !validSkill(state, skillId)) return;
      const skill = skillsById[skillId];
      next.playerMp = next.playerMp.minus(skill.mpCost);
      next.cooldowns = { ...next.cooldowns, [skillId]: skill.cooldownTurns };
      const skillElement = skill.element ?? "physical";
      const power = skill.power;
      if (power.gt(0)) {
        const damage = calculateDamage(player.stats, enemyStatsForDamage(next), {
          element: skillElement,
          power,
          resistance: enemy.resistances[skillElement] ?? 0,
          immune: enemy.immunities.includes(skillElement),
          defending: next.enemyDefending,
        });
        next.enemyHp = next.enemyHp.minus(damage.mul(passiveDamageMultiplier(next, skillElement, next.playerHp, player.stats.hp))).max(0);
        next.log.push(`${skill.name} inflige ${damage.toFixed(0)} de daño.`);
      }

      const runtimeEffect = skill.runtimeEffectId ?? skill.id;
      if (runtimeEffect === "predator" || runtimeEffect === "gluttony" || runtimeEffect === "devouring-core") next.predatorUsed = true;
      if (skill.combatEffect?.kind === "heal" || runtimeEffect === "healer") {
        const amount = player.stats.hp.mul(skill.combatEffect?.kind === "heal" ? skill.combatEffect.percentMaxHp : 0.15);
        next.playerHp = next.playerHp.plus(amount).min(player.stats.hp);
        next.log.push(`${skill.name} recupera ${amount.toFixed(0)} HP.`);
      }
      if (skill.combatEffect?.kind === "status") {
        next.enemyStatuses = addStatus(next.enemyStatuses, { id: skill.combatEffect.statusId, durationTurns: skill.combatEffect.durationTurns, sourceSkillId: skill.id });
        next.log.push(`${skill.name} aplica ${skill.combatEffect.statusId}.`);
      }
      const statusBySkill: Record<string, { id: string; durationTurns: number }> = {
        "flame-breath": { id: "burn", durationTurns: 2 },
        bewilder: { id: "fear", durationTurns: 1 },
        falsifier: { id: "fear", durationTurns: 1 },
        lust: { id: "fear", durationTurns: 1 },
        villain: { id: "fear", durationTurns: 1 },
        charm: { id: "fear", durationTurns: 1 },
        "infinity-prison": { id: "stun", durationTurns: 1 },
        oppressor: { id: "def-down", durationTurns: 2 },
        suppressor: { id: "def-down", durationTurns: 2 },
        sloth: { id: "slow", durationTurns: 2 },
        musician: { id: "slow", durationTurns: 2 },
      };
      const status = statusBySkill[runtimeEffect];
      if (status && !skill.combatEffect) {
        next.enemyStatuses = addStatus(next.enemyStatuses, { ...status, sourceSkillId: skill.id });
        next.log.push(`${skill.name} aplica ${status.id}.`);
      }
      if (runtimeEffect === "cloning" && next.summons.length === 0) {
        next.summons = [{ id: "player-clone", name: "Clon del jugador", hp: decimal(200), maxHp: decimal(200), defBonusPercent: 0 }];
        next.log.push("Clonación crea un clon protector durante el combate.");
      }
      if (runtimeEffect === "reflector") {
        next.playerStatuses = addStatus(next.playerStatuses, { id: "reflect", durationTurns: 2, sourceSkillId: skill.id });
      }
      if (runtimeEffect === "reaper") {
        const healing = power.mul(0.2).min(player.stats.hp);
        next.playerHp = next.playerHp.plus(healing).min(player.stats.hp);
      }
      if (["analyst", "observer", "researcher", "seer", "magic-sense", "dragon-eye", "thought-communication", "great-sage", "predator"].includes(runtimeEffect) || skill.combatEffect?.kind === "analysis") {
        next.analyzedEnemy = true;
        next.enemyStatuses = addStatus(next.enemyStatuses, { id: "analyzed", durationTurns: 9999, sourceSkillId: skill.id });
        next.log.push(`${skill.name} analiza al enemigo.`);
      }
    } else if (action === "attack") {
      const damage = calculateDamage(player.stats, enemyStatsForDamage(next), {
        element: "physical",
        resistance: enemy.resistances.physical ?? 0,
        immune: enemy.immunities.includes("physical"),
        defending: next.enemyDefending,
      });
      next.enemyHp = next.enemyHp.minus(damage.mul(passiveDamageMultiplier(next, "physical", next.playerHp, player.stats.hp))).max(0);
      next.log.push(`Ataque básico inflige ${damage.toFixed(0)} de daño.`);
    } else if (action === "defend") {
      next.playerDefending = true;
      next.log.push("El jugador adopta una postura defensiva.");
    }

    if (next.enemyHp.lte(0)) {
      const capturedSkillIds = stealableSkillsForVictory(next, enemy.id);
      const victory = { ...victoryState(next, enemy.rewards), capturedSkillIds };
      set({ combat: victory });
      usePlayerStore.getState().grantCombatRewards(enemy.rewards);
      usePlayerStore.getState().grantSkillPractice(enemy.id);
      usePlayerStore.getState().captureSkills(capturedSkillIds);
      useGameStore.getState().recordVictory(enemy.id, enemy.rewards);
      return;
    }

    if (player.stats.spd.gte(enemy.baseStats.spd)) {
      next.status = "enemy-turn";
    } else {
      next = endRound(next);
      next.status = "enemy-turn";
    }
    set({ combat: next });
  },

  processEnemyTurn: () => {
    const state = get().combat;
    if (state.status !== "enemy-turn") return;
    const enemy = enemiesById[state.enemyId ?? ""];
    if (!enemy) return;
    const player = usePlayerStore.getState().player;
    let next = { ...state, log: [...state.log] };
    const patternStep = getEnemyPatternStep(enemy, state.turn);
    const actionId = patternStep.actionId;

    if (actionId === "howl") {
      next.playerDefPenaltyPercent = 0.2;
      next.enemyStatuses = addStatus(next.enemyStatuses, { id: "def-down", durationTurns: 2, sourceSkillId: "howl" });
      next.log.push("Líder Lobo usa Aullido: la DEF del jugador se reduce 20%.");
    } else if (actionId === "ifrit-clone") {
      if (next.summons.length === 0) {
        next.summons = [
          { id: "ifrit-clone-a", name: "Clon de Ifrit", hp: decimal(200), maxHp: decimal(200), defBonusPercent: 0 },
          { id: "ifrit-clone-b", name: "Clon de Ifrit", hp: decimal(200), maxHp: decimal(200), defBonusPercent: 0 },
        ];
        next.log.push("Ifrit invoca dos clones de 200 HP. Su DEF aumenta 50%.");
      } else {
        next.log.push("Ifrit intenta invocar clones, pero ya están presentes.");
      }
    } else {
      const isFire = patternStep.element === "fire" || actionId === "ifrit-fireball" || actionId === "ifrit-area";
      const power = decimal(patternStep.power ?? (actionId === "wolf-strike" ? 20 : enemy.basicAttackPower));
      const element = patternStep.element ?? (isFire ? "fire" : enemy.basicAttackElement);
      const critical = patternStep.critical ?? (enemy.id === "geld" && state.turn % 2 === 0);
      const damage = calculateDamage(enemy.baseStats, playerDef(next), {
        element,
        power,
        resistance: getPlayerResistance(next, element),
        immune: false,
        defending: next.playerDefending,
        critical,
      });
      const adjustedDamage = damage.mul(incomingDamageMultiplier(next)).floor();
      const playerClone = next.summons.find((summon) => summon.id === "player-clone");
      if (playerClone) {
        const cloneDamage = adjustedDamage.min(playerClone.hp);
        next.summons = next.summons.map((summon) => summon.id === playerClone.id ? { ...summon, hp: summon.hp.minus(cloneDamage).max(0) } : summon).filter((summon) => summon.hp.gt(0));
        next.log.push(`El clon protector absorbe ${cloneDamage.toFixed(0)} de daño.`);
        if (cloneDamage.lt(adjustedDamage)) next.playerHp = next.playerHp.minus(adjustedDamage.minus(cloneDamage)).max(0);
      } else {
        next.playerHp = next.playerHp.minus(adjustedDamage).max(0);
      }
      if (hasStatus(next.playerStatuses, "reflect")) {
        const reflected = adjustedDamage.mul(0.3).floor();
        next.enemyHp = next.enemyHp.minus(reflected).max(0);
        next.log.push(`Reflector devuelve ${reflected.toFixed(0)} de daño.`);
      }
      next.log.push(`${enemy.name} usa ${actionId} e inflige ${damage.toFixed(0)} de daño${critical ? " crítico" : ""}.`);
    }

    if (next.enemyHp.lte(0)) {
      const capturedSkillIds = stealableSkillsForVictory(next, enemy.id);
      set({ combat: { ...victoryState(next, enemy.rewards), capturedSkillIds } });
      usePlayerStore.getState().grantCombatRewards(enemy.rewards);
      usePlayerStore.getState().grantSkillPractice(enemy.id);
      usePlayerStore.getState().captureSkills(capturedSkillIds);
      useGameStore.getState().recordVictory(enemy.id, enemy.rewards);
      return;
    }

    if (next.playerHp.lte(0)) {
      set({ combat: { ...next, status: "defeat", rewards: getDefeatRewardPreview(enemy.rewards), rewardPenalty: 0.9, log: [...next.log, "Has sido derrotado. Las recompensas del intento quedan reducidas 10%."] } });
      return;
    }

    if (player.stats.spd.gte(enemy.baseStats.spd)) {
      next = endRound(next);
      next.status = "player-turn";
      next.cooldowns = decrementCooldowns(next.cooldowns);
    } else {
      next.status = "player-turn";
      next.cooldowns = decrementCooldowns(next.cooldowns);
    }
    next.recommendation = next.victoryChance > 0 ? recommendationFor(next) : null;
    set({ combat: next });
  },

  processAutoTurn: () => {
    const state = get().combat;
    if (!state.autoMode || state.status !== "player-turn") return;
    const skillId = state.autoPriorityIds.find((candidate) => validSkill(state, candidate));
    get().performAction(skillId ? "skill" : "attack", skillId);
  },

  setAutoMode: (enabled) => {
    const state = get().combat;
    if (!state.enemyId || !useGameStore.getState().autoBattleEnemyIds.includes(state.enemyId)) return;
    set({ combat: { ...state, autoMode: enabled, log: [...state.log, enabled ? "Auto-battle activado." : "Auto-battle desactivado."] } });
  },

  setAutoPriorityIds: (skillIds) => set((state) => ({ combat: { ...state.combat, autoPriorityIds: skillIds } })),
  resetCombat: () => set({ combat: emptyCombatState() }),
}));

export const getDefeatRewardPreview = (rewards: CombatRewards): CombatRewards => ({
  ...rewardAfterDefeat(rewards),
  materials: rewards.materials,
  skillIds: [],
});
