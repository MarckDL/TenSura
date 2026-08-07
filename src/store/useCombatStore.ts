import { create } from "zustand";
import { enemiesById } from "../data/enemies";
import { skillsById } from "../data/skills";
import type { CombatAction, CombatRewards, CombatState, Stats } from "../types/game";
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

const getPlayerStats = (): Stats => usePlayerStore.getState().player.stats;

const getPlayerResistance = (state: CombatState, element: "physical" | "fire" | "magic" | "dark"): number => {
  if (state.enemyStatuses.includes("anti-magic-field") && element !== "physical") return 0;
  const skillId = element === "physical" ? "physical-resistance" : element === "fire" ? "fire-resistance" : "magic-resistance";
  const skill = skillsById[skillId];
  const effect = skill?.combatEffect;
  return hasPassive(state, skillId) && effect?.kind === "resistance" ? effect.percent : 0;
};

const playerDef = (state: CombatState): Stats => {
  const stats = getPlayerStats();
  return { ...stats, def: stats.def.mul(1 - state.playerDefPenaltyPercent) };
};

const enemyDef = (state: CombatState) => {
  const enemy = enemiesById[state.enemyId ?? ""];
  if (!enemy) return decimal(0);
  const cloneBonus = state.summons.length > 0 && enemy.id === "ifrit" ? 1.5 : 1;
  return enemy.baseStats.def.mul(cloneBonus);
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
  if (state.enemyStatuses.includes("anti-magic-field") && isMagicSkill(skill)) return false;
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

    const loadout = buildLoadout(player.skillIds, player.intrinsicSkillIds);
    const initial: CombatState = {
      ...emptyCombatState(),
      status: player.stats.spd.gte(enemy.baseStats.spd) ? "player-turn" : "enemy-turn",
      enemyId,
      turn: 1,
      playerHp: player.stats.hp,
      playerMp: player.stats.mp,
      enemyHp: enemy.baseStats.hp,
      enemyStatuses: enemy.hasAntiMagicField ? ["anti-magic-field"] : [],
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
        next.enemyHp = next.enemyHp.minus(damage).max(0);
        next.log.push(`${skill.name} inflige ${damage.toFixed(0)} de daño.`);
      } else {
        next.log.push(`${skill.name} no tiene un efecto de daño implementado todavía.`);
      }
      if (skill.combatEffect?.kind === "analysis") {
        next.analyzedEnemy = true;
        next.enemyStatuses = [...new Set([...next.enemyStatuses, "analizado"])]
      }
    } else if (action === "attack") {
      const damage = calculateDamage(player.stats, enemyStatsForDamage(next), {
        element: "physical",
        resistance: enemy.resistances.physical ?? 0,
        immune: enemy.immunities.includes("physical"),
        defending: next.enemyDefending,
      });
      next.enemyHp = next.enemyHp.minus(damage).max(0);
      next.log.push(`Ataque básico inflige ${damage.toFixed(0)} de daño.`);
    } else if (action === "defend") {
      next.playerDefending = true;
      next.log.push("El jugador adopta una postura defensiva.");
    }

    if (next.enemyHp.lte(0)) {
      set({ combat: victoryState(next, enemy.rewards) });
      usePlayerStore.getState().grantCombatRewards(enemy.rewards);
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
      next.enemyStatuses = [...new Set([...next.enemyStatuses, "aullido"])]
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
      next.playerHp = next.playerHp.minus(damage).max(0);
      next.log.push(`${enemy.name} usa ${actionId} e inflige ${damage.toFixed(0)} de daño${critical ? " crítico" : ""}.`);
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
