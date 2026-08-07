import { create } from "zustand";
import type Decimal from "break_eternity.js";
import type { DecimalSource } from "break_eternity.js";
import { defaultRaceId, racesById } from "../data/races";
import type { PlayerState, StatInput } from "../types/game";
import { decimal } from "../utils/decimal";
import { calculateEp } from "../utils/epCalculator";
import { applyExperience, statsForLevel } from "../utils/progression";
import { mergeStats } from "../utils/stats";

const buildPlayer = (raceId: string): PlayerState => {
  const race = racesById[raceId] ?? racesById[defaultRaceId];
  const equipmentEp = decimal(0);
  const passiveEp = decimal(0);
  const skillEp = decimal(0);

  return {
    raceId: race.id,
    level: 1,
    experience: decimal(0),
    souls: decimal(0),
    stats: statsForLevel(race.id, 1),
    equipmentEp,
    passiveEp,
    skillEp,
    ep: calculateEp(race.baseStats, { equipmentEp, passiveEp, skillEp }),
    skillIds: [],
    intrinsicSkillIds: [...race.intrinsicSkillIds],
    materials: {},
  };
};

const recalculate = (player: PlayerState): PlayerState => ({
  ...player,
  ep: calculateEp(player.stats, {
    equipmentEp: player.equipmentEp,
    passiveEp: player.passiveEp,
    skillEp: player.skillEp,
  }),
});

export type PlayerStore = {
  player: PlayerState;
  setRace: (raceId: string) => void;
  updateStats: (updates: StatInput) => void;
  addEquipmentEp: (amount: DecimalSource) => void;
  addPassiveEp: (amount: DecimalSource) => void;
  addSkillEp: (amount: DecimalSource) => void;
  applyQuizResult: (result: { raceId: string; skillIds: string[] }) => void;
  grantCombatRewards: (rewards: { souls: number; experience: number; materials: string[]; skillIds: string[] }) => void;
  resetPlayer: () => void;
};

export const usePlayerStore = create<PlayerStore>((set) => ({
  player: buildPlayer(defaultRaceId),

  setRace: (raceId) =>
    set((state) => {
      const race = racesById[raceId];
      if (!race) return state;

      const nextPlayer: PlayerState = {
        ...state.player,
        raceId: race.id,
        stats: statsForLevel(race.id, state.player.level),
        skillIds: [],
        intrinsicSkillIds: [...race.intrinsicSkillIds],
      };

      return { player: recalculate(nextPlayer) };
    }),

  updateStats: (updates) =>
    set((state) => ({
      player: recalculate({
        ...state.player,
        stats: mergeStats(state.player.stats, updates),
      }),
    })),

  addEquipmentEp: (amount) =>
    set((state) => ({
      player: recalculate({
        ...state.player,
        equipmentEp: state.player.equipmentEp.plus(amount),
      }),
    })),

  addPassiveEp: (amount) =>
    set((state) => ({
      player: recalculate({
        ...state.player,
        passiveEp: state.player.passiveEp.plus(amount),
      }),
    })),

  addSkillEp: (amount) =>
    set((state) => ({
      player: recalculate({
        ...state.player,
        skillEp: state.player.skillEp.plus(amount),
      }),
    })),

  applyQuizResult: ({ raceId, skillIds }) =>
    set((state) => {
      const race = racesById[raceId];
      if (!race) return state;

      return {
        player: recalculate({
          ...state.player,
          raceId: race.id,
          stats: statsForLevel(race.id, state.player.level),
          skillIds: [...skillIds],
          intrinsicSkillIds: [...race.intrinsicSkillIds],
        }),
      };
    }),

  grantCombatRewards: (rewards) =>
    set((state) => {
      const experienceResult = applyExperience(state.player, decimal(rewards.experience));
      const progressedPlayer = experienceResult.player;
      const materials = { ...state.player.materials };
      for (const material of rewards.materials) {
        materials[material] = (materials[material] ?? decimal(0)).plus(1);
      }

      return {
        player: recalculate({
          ...progressedPlayer,
          souls: state.player.souls.plus(rewards.souls),
          skillIds: [...new Set([...state.player.skillIds, ...rewards.skillIds])],
          materials,
        }),
      };
    }),

  resetPlayer: () => set({ player: buildPlayer(defaultRaceId) }),
}));
