import { practiceSkillsByEnemyId } from "../data/skillProgression";
import type { StageDef } from "../data/stages";
import { enemiesById } from "../data/enemies";
import { useAllyStore } from "../store/useAllyStore";
import { useCityStore } from "../store/useCityStore";
import { useGameStore } from "../store/useGameStore";
import { usePlayerStore } from "../store/usePlayerStore";
import type { CombatRewards } from "../types/game";
import { ownedPerk } from "../data/skillEffects";
import { DEVOUR_HEAL_FRACTION, DEVOUR_RANGE } from "./constants";
import type { ArenaState } from "./types";

const mergeRecord = (a: Record<string, number> = {}, b: Record<string, number> = {}): Record<string, number> => {
  const merged = { ...a };
  for (const [key, value] of Object.entries(b)) merged[key] = (merged[key] ?? 0) + value;
  return merged;
};

const sumRewards = (enemyIds: string[]): CombatRewards =>
  enemyIds.reduce<CombatRewards>(
    (total, enemyId) => {
      const reward = enemiesById[enemyId].rewards;
      return {
        souls: total.souls + reward.souls,
        experience: total.experience + reward.experience,
        materials: [...total.materials, ...reward.materials],
        skillIds: [...new Set([...total.skillIds, ...reward.skillIds])],
        itemIds: [...(total.itemIds ?? []), ...(reward.itemIds ?? [])],
        skillPractice: mergeRecord(total.skillPractice, reward.skillPractice),
        skillFragments: mergeRecord(total.skillFragments, reward.skillFragments),
      };
    },
    { souls: 0, experience: 0, materials: [], skillIds: [], itemIds: [], skillPractice: {}, skillFragments: {} },
  );

// Solo una victoria da recompensas; una derrota no deja nada ni desbloquea la siguiente etapa.
export const resolveStage = (state: ArenaState, stage: StageDef): { rewards: CombatRewards | null } => {
  if (state.status !== "won") return { rewards: null };
  const killed = state.actors.filter((actor) => actor.side === "enemy" && (actor.hp <= 0 || actor.state === "dead"));
  const rewards = sumRewards(killed.map((actor) => actor.defId));
  usePlayerStore.getState().grantCombatRewards(rewards);
  useGameStore.getState().recordStageClear(stage.id);
  for (const actor of killed) {
    const unlock = enemiesById[actor.defId].rewards.evolutionUnlockId;
    if (unlock) useGameStore.setState((game) => ({ evolutionUnlockIds: [...new Set([...game.evolutionUnlockIds, unlock])] }));
  }
  useAllyStore.getState().grantCompanionXp(rewards.experience);
  useGameStore.getState().recordKills(killed.map((actor) => actor.defId));
  useCityStore.getState().addMagicules(killed.reduce((total, actor) => total + enemiesById[actor.defId].recommendedLevel * 2, 0));
  return { rewards };
};

export const canDevour = (): boolean => {
  const { skillIds } = usePlayerStore.getState().player;
  return skillIds.includes("predator") || skillIds.includes("gluttony") || skillIds.includes("beelzebuth");
};

// Devorar: consume el cadáver más cercano (<= 90 px), suma práctica de habilidad y cura según tus habilidades (10 % base).
export const devourCorpse = (state: ArenaState, playerId: string, allowed: boolean, anyRange = false, salt = 0): ArenaState => {
  const player = state.actors.find((actor) => actor.id === playerId);
  if (!allowed || !player || player.hp <= 0) return state;
  const reachable = state.corpses
    .filter((corpse) => anyRange || Math.abs(corpse.x - player.x) <= DEVOUR_RANGE)
    .sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x));
  const corpse = reachable[0];
  if (!corpse) return state;

  const store = usePlayerStore.getState();
  const owned = [...store.player.skillIds, ...store.player.intrinsicSkillIds];
  const heal = Math.max(DEVOUR_HEAL_FRACTION, ownedPerk("devourHeal", owned));
  const mpBack = ownedPerk("devourMp", owned);
  const fragmentLimit = 3 + Math.round(ownedPerk("fragmentBonus", owned) * 10);
  store.grantSkillPractice(corpse.defId);
  const fragmentSkill = practiceSkillsByEnemyId[corpse.defId]?.[0];
  // 30 % de fragmento, determinista según el tiempo de la partida (sin Math.random).
  if (fragmentSkill && (Math.floor(state.timeMs) + salt * 3) % 10 < fragmentLimit) store.addSkillFragments(fragmentSkill, 1);

  return {
    ...state,
    corpses: state.corpses.filter((candidate) => candidate.id !== corpse.id),
    actors: state.actors.map((actor) =>
      actor.id === playerId ? { ...actor, hp: Math.min(actor.maxHp, actor.hp + actor.maxHp * heal), mp: Math.min(actor.maxMp, actor.mp + actor.maxMp * mpBack) } : actor),
  };
};

// Al ganar con Depredador se absorben todos los restos (de cerca o de lejos): no hace falta correr hacia ellos antes de que acabe la pelea.
export const devourAll = (state: ArenaState, playerId: string, allowed: boolean): ArenaState => {
  let next = state;
  for (let i = 0; i < 40 && next.corpses.length > 0; i++) {
    const after = devourCorpse(next, playerId, allowed, true, i);
    if (after === next) break;
    next = after;
  }
  return next;
};
