import { create } from "zustand";
import type Decimal from "break_eternity.js";
import type { DecimalSource } from "break_eternity.js";
import { defaultRaceId } from "../data/races";
import { allRacesById } from "../data/allRaces";
import { evolutionsById } from "../data/evolutions";
import { itemsById } from "../data/items";
import type { CombatRewards, EquipmentSlot, PlayerState, StatInput, StatKey } from "../types/game";
import { decimal } from "../utils/decimal";
import { emptyEquipment, summarizeEquipment } from "../utils/equipment";
import { calculateEp } from "../utils/epCalculator";
import { applyExperience, createAttributeBonuses, statsForLevel } from "../utils/progression";
import { mergeStats } from "../utils/stats";
import { useGameStore } from "./useGameStore";

const statKeys: StatKey[] = ["hp", "mp", "str", "mag", "def", "spd"];

const buildPlayer = (raceId: string): PlayerState => {
  const race = allRacesById[raceId] ?? allRacesById[defaultRaceId];
  const equipmentEp = decimal(0);
  const passiveEp = decimal(0);
  const skillEp = decimal(0);
  const attributeBonuses = createAttributeBonuses();
  const equippedItemIds = emptyEquipment();
  const equipment = summarizeEquipment(equippedItemIds);
  const stats = statsForLevel(race.id, 1, attributeBonuses, equipment.statBonuses);

  return {
    raceId: race.id,
    level: 1,
    experience: decimal(0),
    attributePoints: 0,
    attributeBonuses,
    souls: decimal(0),
    stats,
    equipmentEp,
    equipmentExtraEp: decimal(0),
    inventory: {},
    equippedItemIds,
    passiveEp,
    skillEp,
    ep: calculateEp(stats, { equipmentEp, passiveEp, skillEp }),
    skillIds: [],
    intrinsicSkillIds: [...race.intrinsicSkillIds],
    evolutionHistory: [],
    materials: {},
  };
};

const recalculate = (player: PlayerState, rebuildStats = true): PlayerState => {
  const equipment = summarizeEquipment(player.equippedItemIds);
  const stats = rebuildStats
    ? statsForLevel(player.raceId, player.level, player.attributeBonuses, equipment.statBonuses)
    : player.stats;
  const equipmentEp = equipment.epBonus.plus(player.equipmentExtraEp);

  return {
    ...player,
    stats,
    equipmentEp,
    ep: calculateEp(stats, {
      equipmentEp,
      passiveEp: player.passiveEp,
      skillEp: player.skillEp,
    }),
  };
};

export type PlayerStore = {
  player: PlayerState;
  setRace: (raceId: string) => void;
  updateStats: (updates: StatInput) => void;
  addEquipmentEp: (amount: DecimalSource) => void;
  addPassiveEp: (amount: DecimalSource) => void;
  addSkillEp: (amount: DecimalSource) => void;
  allocateAttribute: (stat: StatKey, amount?: number) => void;
  addItem: (itemId: string, amount?: number) => void;
  equipItem: (itemId: string) => void;
  unequipItem: (slot: EquipmentSlot) => void;
  evolve: (evolutionId: string) => void;
  applyQuizResult: (result: { raceId: string; skillIds: string[] }) => void;
  grantCombatRewards: (rewards: CombatRewards) => void;
  resetPlayer: () => void;
};

export const usePlayerStore = create<PlayerStore>((set) => ({
  player: buildPlayer(defaultRaceId),

  setRace: (raceId) =>
    set((state) => {
      const race = allRacesById[raceId];
      if (!race) return state;

      const nextPlayer: PlayerState = {
        ...state.player,
        raceId: race.id,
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
      }, false),
    })),

  addEquipmentEp: (amount) =>
    set((state) => ({
      player: recalculate({
        ...state.player,
        equipmentExtraEp: state.player.equipmentExtraEp.plus(amount),
      }, false),
    })),

  addPassiveEp: (amount) =>
    set((state) => ({
      player: recalculate({
        ...state.player,
        passiveEp: state.player.passiveEp.plus(amount),
      }, false),
    })),

  addSkillEp: (amount) =>
    set((state) => ({
      player: recalculate({
        ...state.player,
        skillEp: state.player.skillEp.plus(amount),
      }, false),
    })),

  allocateAttribute: (stat, amount = 1) =>
    set((state) => {
      if (!statKeys.includes(stat) || !Number.isInteger(amount) || amount <= 0 || amount > state.player.attributePoints) {
        return state;
      }

      const attributeBonuses = {
        ...state.player.attributeBonuses,
        [stat]: state.player.attributeBonuses[stat] + amount,
      };

      return {
        player: recalculate({
          ...state.player,
          attributePoints: state.player.attributePoints - amount,
          attributeBonuses,
          stats: statsForLevel(state.player.raceId, state.player.level, attributeBonuses),
        }),
      };
    }),

  addItem: (itemId, amount = 1) =>
    set((state) => {
      if (!itemsById[itemId] || !Number.isInteger(amount) || amount <= 0) return state;
      return {
        player: recalculate({
          ...state.player,
          inventory: {
            ...state.player.inventory,
            [itemId]: (state.player.inventory[itemId] ?? 0) + amount,
          },
        }, false),
      };
    }),

  equipItem: (itemId) =>
    set((state) => {
      const item = itemsById[itemId];
      if (!item || (state.player.inventory[itemId] ?? 0) < 1 || state.player.level < item.requiredLevel) return state;

      return {
        player: recalculate({
          ...state.player,
          equippedItemIds: {
            ...state.player.equippedItemIds,
            [item.slot]: itemId,
          },
        }),
      };
    }),

  unequipItem: (slot) =>
    set((state) => {
      if (!(slot in state.player.equippedItemIds)) return state;
      return {
        player: recalculate({
          ...state.player,
          equippedItemIds: {
            ...state.player.equippedItemIds,
            [slot]: null,
          },
        }),
      };
    }),

  evolve: (evolutionId) =>
    set((state) => {
      const evolution = evolutionsById[evolutionId];
      const targetRace = evolution ? allRacesById[evolution.toRaceId] : undefined;
      const player = state.player;
      const routeUnlocked = useGameStore.getState().evolutionUnlockIds.includes("base-evolution-route");

      if (!evolution || !targetRace || !routeUnlocked || player.raceId !== evolution.fromRaceId || player.level < evolution.requiredLevel || player.evolutionHistory.includes(evolution.id) || player.souls.lt(evolution.soulCost)) {
        return state;
      }

      for (const [material, required] of Object.entries(evolution.materialCosts)) {
        if (!(player.materials[material]?.gte(required) ?? false)) return state;
      }

      const materials = { ...player.materials };
      for (const [material, required] of Object.entries(evolution.materialCosts)) {
        materials[material] = materials[material].minus(required);
      }

      return {
        player: recalculate({
          ...player,
          raceId: targetRace.id,
          souls: player.souls.minus(evolution.soulCost),
          materials,
          intrinsicSkillIds: [...targetRace.intrinsicSkillIds],
          evolutionHistory: [...player.evolutionHistory, evolution.id],
        }),
      };
    }),

  applyQuizResult: ({ raceId, skillIds }) =>
    set((state) => {
      const race = allRacesById[raceId];
      if (!race) return state;

      return {
        player: recalculate({
          ...state.player,
          raceId: race.id,
          stats: statsForLevel(race.id, state.player.level, state.player.attributeBonuses),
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
      const inventory = { ...state.player.inventory };
      for (const material of rewards.materials) {
        materials[material] = (materials[material] ?? decimal(0)).plus(1);
      }
      for (const itemId of rewards.itemIds ?? []) {
        if (itemsById[itemId]) inventory[itemId] = (inventory[itemId] ?? 0) + 1;
      }

      return {
        player: recalculate({
          ...progressedPlayer,
          souls: state.player.souls.plus(rewards.souls),
          skillIds: [...new Set([...state.player.skillIds, ...rewards.skillIds])],
          materials,
          inventory,
        }),
      };
    }),

  resetPlayer: () => set({ player: buildPlayer(defaultRaceId) }),
}));
