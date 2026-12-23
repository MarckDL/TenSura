import { FRAGMENT_BASE_CHANCE, practiceSkillsByEnemyId } from "../data/skillProgression";
import { deliveredSouls } from "../data/soulRewards";
import type { StageDef } from "../data/stages";
import { enemiesById } from "../data/enemies";
import { useAllyStore } from "../store/useAllyStore";
import { useCityStore } from "../store/useCityStore";
import { useGameStore } from "../store/useGameStore";
import { useMissionStore } from "../store/useMissionStore";
import { usePlayerStore } from "../store/usePlayerStore";
import type { CombatRewards, DevourEntry } from "../types/game";
import { SEED_STAGE_IDS, WILL_SEED, rollWillSeed } from "../data/originManas";
import { ownedPerk } from "../data/skillEffects";
import { DEVOUR_HEAL_FRACTION, DEVOUR_RANGE } from "./constants";
import { dist } from "./plane";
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
  if (state.status !== "won") {
    clearDevourLog();
    return { rewards: null };
  }
  const killed = state.actors.filter((actor) => actor.side === "enemy" && (actor.hp <= 0 || actor.state === "dead"));
  const summed = sumRewards(killed.map((actor) => actor.defId));
  const rewards: CombatRewards = { ...summed, souls: deliveredSouls(summed.souls), devoured: [...devourLog] }; // x SOUL_REWARD_MULT, única vez
  if (SEED_STAGE_IDS.includes(stage.id)) { // Semilla de Voluntad: poca probabilidad, con suerte acumulada (cae segura en la derrota 15)
    const seed = rollWillSeed(usePlayerStore.getState().player.willSeedPity ?? 0, roll(state.timeMs, 0, stage.id, "seed") / 100);
    if (seed.drop) rewards.materials = [...rewards.materials, WILL_SEED];
    usePlayerStore.setState((store) => ({ player: { ...store.player, ...(seed.pity > 0 ? { willSeedPity: seed.pity } : { willSeedPity: undefined }) } }));
  }
  clearDevourLog();
  usePlayerStore.getState().grantCombatRewards(rewards);
  useGameStore.getState().recordStageClear(stage.id);
  useMissionStore.getState().recordRun(stage.id, state.timeMs, state.actors.find((actor) => actor.id === "player")?.perks.potionsUsed ?? 0); // desafíos del Tablón
  for (const actor of killed) {
    const unlock = enemiesById[actor.defId].rewards.evolutionUnlockId;
    if (unlock) useGameStore.setState((game) => ({ evolutionUnlockIds: [...new Set([...game.evolutionUnlockIds, unlock])] }));
  }
  useAllyStore.getState().grantCompanionXp(rewards.experience);
  useGameStore.getState().recordKills(killed.map((actor) => actor.defId));
  useCityStore.getState().addMagicules(killed.reduce((total, actor) => total + enemiesById[actor.defId].recommendedLevel * 2, 0));
  return { rewards };
};

// Toda raza puede «absorber» para practicar (sin esto, quien no tiene Depredador no podría aprender nada por práctica).
// Depredador y su línea solo mejoran la absorción (curación completa, robo de habilidades, etc.); sin ellos la curación es la mitad.
export const canDevour = (): boolean => true;
const hasPredatorLine = (ids: string[]): boolean => ["predator", "gluttony", "beelzebuth"].some((id) => ids.includes(id));

// Registro de lo absorbido en la etapa en curso (módulo, no store). devourCorpse lo llena; resolveStage lo copia a
// rewards.devoured y lo vacía, y también se vacía si el reloj de la arena retrocede (etapa nueva tras huir o perder).
export const devourLog: DevourEntry[] = [];
let lastDevourMs = 0;
export const clearDevourLog = () => { devourLog.length = 0; lastDevourMs = 0; };

// Tirada determinista 0..99 (FNV-1a sobre tiempo de sim, salt, resto y etiqueta): sin Math.random.
const roll = (timeMs: number, salt: number, corpseId: string, tag: string): number => {
  let h = 2166136261;
  for (const char of `${Math.floor(timeMs)}|${salt}|${corpseId}|${tag}`) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return (h >>> 0) % 100;
};

// Devorar: consume el cadáver más cercano (<= 90 px). Según el rango de Depredador (y otras habilidades) cura, devuelve MP,
// da práctica (a veces +1), fragmentos y puede copiar una habilidad del enemigo con el rango que él tenía.
export const devourCorpse = (state: ArenaState, playerId: string, allowed: boolean, anyRange = false, salt = 0): ArenaState => {
  const player = state.actors.find((actor) => actor.id === playerId);
  if (!allowed || !player || player.hp <= 0) return state;
  const reachable = state.corpses
    .filter((corpse) => anyRange || dist(corpse, player) <= DEVOUR_RANGE)
    .sort((a, b) => dist(a, player) - dist(b, player));
  const corpse = reachable[0];
  if (!corpse) return state;

  if (state.timeMs < lastDevourMs) devourLog.length = 0;
  lastDevourMs = state.timeMs;
  const store = usePlayerStore.getState();
  const ids = [...store.player.skillIds, ...store.player.intrinsicSkillIds];
  const ranks = store.player.skillRanks;
  const heal = Math.max(hasPredatorLine(ids) ? DEVOUR_HEAL_FRACTION : DEVOUR_HEAL_FRACTION / 2, ownedPerk("devourHeal", ids, ranks));
  const mpBack = ownedPerk("devourMp", ids, ranks);
  const entry: DevourEntry = { enemyId: corpse.defId, practice: {}, fragments: {}, healFraction: heal, mpFraction: mpBack };

  const extraPractice = roll(state.timeMs, salt, corpse.id, "practice") < Math.round(ownedPerk("practiceBonus", ids, ranks) * 100) ? 1 : 0;
  const amount = 1 + extraPractice;
  const practiced = (practiceSkillsByEnemyId[corpse.defId] ?? []).filter((skillId) => !ids.includes(skillId));
  store.grantSkillPractice(corpse.defId, amount);
  for (const skillId of practiced) entry.practice[skillId] = amount;

  const fragmentSkill = practiceSkillsByEnemyId[corpse.defId]?.[0];
  const fragmentChance = Math.round((FRAGMENT_BASE_CHANCE + ownedPerk("fragmentBonus", ids, ranks)) * 100);
  if (fragmentSkill && roll(state.timeMs, salt, corpse.id, "fragment") < fragmentChance) {
    store.addSkillFragments(fragmentSkill, 1);
    entry.fragments[fragmentSkill] = 1;
  }

  const stealable = enemiesById[corpse.defId]?.stealableSkills ?? [];
  if (stealable.length > 0 && roll(state.timeMs, salt, corpse.id, "steal") < Math.round(ownedPerk("stealChance", ids, ranks) * 100)) {
    const pick = stealable[roll(state.timeMs, salt, corpse.id, "pick") % stealable.length];
    const result = store.stealSkill(pick.skillId, pick.rank);
    if (result !== "none") entry.copied = { skillId: pick.skillId, rank: pick.rank, upgraded: result === "upgrade" };
  }
  devourLog.push(entry);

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
