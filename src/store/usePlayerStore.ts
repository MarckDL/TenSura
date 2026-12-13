import { MAX_ACTIVE_SKILLS, MAX_PASSIVE_SKILLS } from "../utils/combatEngine";
import { ownedPerk } from "../data/skillEffects";
import { create } from "zustand";
import type Decimal from "break_eternity.js";
import type { DecimalSource } from "break_eternity.js";
import { defaultRaceId } from "../data/races";
import { allRacesById } from "../data/allRaces";
import { evolutionsById } from "../data/evolutions";
import { itemsById } from "../data/items";
import { materialSellValues } from "../data/materialEconomy";
import { recipesById } from "../data/recipes";
import { shopOffersById } from "../data/shopOffers";
import { skillsById } from "../data/skills";
import { MAX_RANK, RANK_NAMES, clampRank, inheritedRank, rankCost } from "../data/skillRanks";
import { stages } from "../data/stages";
import { PRACTICE_BASE, practiceRequiredProgress, practiceSkillsByEnemyId, skillEvolutionDefinitionsById, skillFusionRecipesById } from "../data/skillProgression";
import type { BasicAttackMode, CombatRewards, EquipmentSlot, PlayerState, StatInput, StatKey } from "../types/game";
import { decimal } from "../utils/decimal";
import { MAX_ITEM_LEVEL, emptyEquipment, summarizeEquipment, upgradeCost } from "../utils/equipment";
import { calculateEp } from "../utils/epCalculator";
import { applyExperience, createAttributeBonuses, statsForLevel } from "../utils/progression";
import { mergeStats } from "../utils/stats";
import { recommendLoadout } from "../utils/loadoutRecommendation";
import { canEvolveSkill } from "../utils/skillEvolutionStatus";
import { planFusion } from "../utils/skillFusion";
import { hasDefeated, useGameStore } from "./useGameStore";
import { useMissionStore } from "./useMissionStore";
import { ORIGIN_MANAS_ID, ORIGIN_SOULS, WILL_SEED, originManasRequirements, originManasRevealed } from "../data/originManas";
import { addInventoryItem, addMaterial, normalizeDecimalRecord, normalizeQuantityRecord, removeMaterial } from "../utils/inventory";

const statKeys: StatKey[] = ["hp", "mp", "str", "mag", "def", "spd"];

// Loadout recomendado: puntúa utilidad (no solo daño) y prefiere hasta 3 definitivas distintas (ver utils/loadoutRecommendation.ts).
const loadoutFor = (skillIds: string[], intrinsicSkillIds: string[], player?: Pick<PlayerState, "skillRanks" | "stats">) =>
  recommendLoadout([...skillIds, ...intrinsicSkillIds], player?.skillRanks, player && { str: player.stats.str.toNumber(), mag: player.stats.mag.toNumber(), hp: player.stats.hp.toNumber() });

const sanitizeLoadout = (player: PlayerState, active: string[], passive: string[], spirit: string | null): Pick<PlayerState, "activeSkillLoadoutIds" | "passiveSkillLoadoutIds" | "spiritSkillLoadoutId"> => {
  const owned = new Set([...player.skillIds, ...player.intrinsicSkillIds]);
  return {
    activeSkillLoadoutIds: [...new Set(active)].filter((id) => owned.has(id) && skillsById[id]?.actionType === "active").slice(0, MAX_ACTIVE_SKILLS),
    passiveSkillLoadoutIds: [...new Set(passive)].filter((id) => owned.has(id) && skillsById[id]?.actionType === "passive").slice(0, MAX_PASSIVE_SKILLS),
    spiritSkillLoadoutId: spirit && owned.has(spirit) && skillsById[spirit]?.actionType === "spirit" ? spirit : null,
  };
};

const buildPlayer = (raceId: string): PlayerState => {
  const race = allRacesById[raceId] ?? allRacesById[defaultRaceId];
  const equipmentEp = decimal(0);
  const passiveEp = decimal(0);
  const skillEp = decimal(0);
  const attributeBonuses = createAttributeBonuses();
  const equippedItemIds = emptyEquipment();
  const equipment = summarizeEquipment(equippedItemIds, { level: 1, mag: statsForLevel(race.id, 1, attributeBonuses).mag });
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
    ...loadoutFor([], race.intrinsicSkillIds),
    evolutionHistory: [],
    skillPractice: {},
    skillFragments: {},
    fusedSkills: [],
    capturedSkillIds: [],
    skillEvolutionHistory: [],
    skillRanks: {},
    materials: {},
  };
};

const recalculate = (player: PlayerState, rebuildStats = true): PlayerState => {
  const equipment = summarizeEquipment(player.equippedItemIds, { level: player.level, mag: statsForLevel(player.raceId, player.level, player.attributeBonuses).mag, itemLevels: player.itemLevels });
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

/** Transforma el objeto si ya tiene el nivel de mejora y el jugador el nivel exigido. Conserva el nivel de mejora y el hueco equipado. */
const awaken = (player: PlayerState, itemId: string): PlayerState => {
  const rule = itemsById[itemId]?.awakensTo;
  const target = rule ? itemsById[rule.itemId] : undefined;
  const itemLevels = { ...player.itemLevels };
  if (!rule || !target || (itemLevels[itemId] ?? 0) < rule.itemLevel || player.level < rule.playerLevel || (player.inventory[itemId] ?? 0) < 1) return player;
  const inventory = { ...player.inventory, [itemId]: player.inventory[itemId] - 1, [target.id]: (player.inventory[target.id] ?? 0) + 1 };
  if (inventory[itemId] <= 0) delete inventory[itemId];
  itemLevels[target.id] = Math.max(itemLevels[target.id] ?? 0, itemLevels[itemId]);
  if ((inventory[itemId] ?? 0) <= 0) delete itemLevels[itemId];
  const equippedItemIds = { ...player.equippedItemIds };
  if (equippedItemIds[target.slot] === itemId && !inventory[itemId]) equippedItemIds[target.slot] = target.id;
  return recalculate({ ...player, inventory, itemLevels, equippedItemIds });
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
  craft: (recipeId: string) => void;
  buyShopItem: (offerId: string) => void;
  /** Mejora +1 en la Forja (nivel de taller `forgeLevel`); puede despertar el objeto. */
  upgradeItem: (itemId: string, forgeLevel: number) => void;
  awakenItem: (itemId: string) => void;
  sellMaterial: (materialId: string, amount?: number, bonus?: number) => void;
  setActiveSkillLoadout: (skillIds: string[]) => void;
  setPassiveSkillLoadout: (skillIds: string[]) => void;
  setSpiritSkillLoadout: (skillId: string | null) => void;
  resetSkillLoadout: () => void;
  grantSkillPractice: (enemyId: string, amount?: number) => void;
  stealSkill: (skillId: string, rank: number) => "new" | "upgrade" | "none";
  claimPracticeSkill: (skillId: string) => void;
  addSkillFragments: (skillId: string, amount?: number) => void;
  captureSkills: (skillIds: string[]) => void;
  fuseSkill: (recipeId: string) => void;
  fuseSkills: (aId: string, bId: string, workshopLevel: number, name?: string, workerDiscount?: number) => FusionResult;
  decomposeSkill: (skillId: string) => void;
  evolveSkill: (evolutionId: string) => void;
  awakenOriginManas: () => boolean;
  rankUpSkill: (skillId: string) => { ok: true } | { ok: false; reason: string };
  equipItem: (itemId: string) => void;
  unequipItem: (slot: EquipmentSlot) => void;
  evolve: (evolutionId: string) => void;
  applyQuizResult: (result: { raceId: string; skillIds: string[] }) => void;
  grantCombatRewards: (rewards: CombatRewards) => void;
  setBasicAttackMode: (mode: BasicAttackMode) => void;
  resetPlayer: () => void;
};

export type FusionResult = { ok: true; name: string } | { ok: false; reason: string };

export const usePlayerStore = create<PlayerStore>((set, get) => ({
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
        ...loadoutFor([], race.intrinsicSkillIds),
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

  craft: (recipeId) =>
    set((state) => {
      const recipe = recipesById[recipeId];
      const output = recipe ? itemsById[recipe.outputItemId] : undefined;
      const game = useGameStore.getState();
      if (!recipe || !output || !hasDefeated(game, recipe.requiredEnemyId) || state.player.level < recipe.requiredLevel || state.player.souls.lt(recipe.soulCost)) return state;
      for (const [material, required] of Object.entries(recipe.materialCosts)) {
        if (!(state.player.materials[material]?.gte(required) ?? false)) return state;
      }

      const materials = { ...state.player.materials };
      for (const [material, required] of Object.entries(recipe.materialCosts)) {
        const nextMaterials = removeMaterial(materials, material, required);
        if (!nextMaterials) return state;
        Object.keys(materials).forEach((key) => delete materials[key]);
        Object.assign(materials, nextMaterials);
      }

      return {
        player: recalculate({
          ...state.player,
          souls: state.player.souls.minus(recipe.soulCost),
          materials,
          inventory: {
            ...state.player.inventory,
            [output.id]: (state.player.inventory[output.id] ?? 0) + recipe.outputQuantity,
          },
        }, false),
      };
    }),

  buyShopItem: (offerId) =>
    set((state) => {
      const offer = shopOffersById[offerId];
      const item = offer ? itemsById[offer.itemId] : undefined;
      const game = useGameStore.getState();
      if (!offer || !item || state.player.level < offer.requiredLevel || (offer.requiredEnemyId && !hasDefeated(game, offer.requiredEnemyId)) || state.player.souls.lt(offer.price)) return state;

      return {
        player: recalculate({
          ...state.player,
          souls: state.player.souls.minus(offer.price),
          inventory: {
            ...state.player.inventory,
            [item.id]: (state.player.inventory[item.id] ?? 0) + 1,
          },
        }, false),
      };
    }),

  upgradeItem: (itemId, forgeLevel) =>
    set((state) => {
      const item = itemsById[itemId];
      const current = state.player.itemLevels?.[itemId] ?? 0;
      if (!item || (state.player.inventory[itemId] ?? 0) < 1 || current >= MAX_ITEM_LEVEL) return state;
      const cost = upgradeCost(item, current + 1);
      if (forgeLevel < cost.forgeLevel || state.player.level < cost.playerLevel || state.player.souls.lt(cost.souls)) return state;
      let materials = state.player.materials;
      for (const [material, required] of Object.entries(cost.materials)) {
        const next = removeMaterial(materials, material, required);
        if (!next) return state;
        materials = next;
      }
      const upgraded = recalculate({ ...state.player, souls: state.player.souls.minus(cost.souls), materials, itemLevels: { ...state.player.itemLevels, [itemId]: current + 1 } });
      return { player: awaken(upgraded, itemId) };
    }),

  awakenItem: (itemId) => set((state) => ({ player: awaken(state.player, itemId) })),

  sellMaterial: (materialId, amount = 1, bonus = 1) =>
    set((state) => {
      const unitPrice = materialSellValues[materialId];
      const owned = state.player.materials[materialId];
      if (!unitPrice || !owned || !Number.isInteger(amount) || amount <= 0 || owned.lt(amount)) return state;

      const materials = { ...state.player.materials };
      const remaining = owned.minus(amount);
      if (remaining.lte(0)) delete materials[materialId];
      else materials[materialId] = remaining;

      return {
        player: recalculate({
          ...state.player,
          souls: state.player.souls.plus(decimal(unitPrice).mul(amount).mul(bonus).floor()),
          materials,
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
      const game = useGameStore.getState();
      const routeUnlocked = game.evolutionUnlockIds.includes("base-evolution-route") && (evolution?.requiredStageIds ?? []).every((stageId) => game.clearedStageIds.includes(stageId));

      if (!evolution || !targetRace || !routeUnlocked || player.raceId !== evolution.fromRaceId || player.level < evolution.requiredLevel || player.evolutionHistory.includes(evolution.id) || player.souls.lt(evolution.soulCost)) {
        return state;
      }

      for (const [material, required] of Object.entries(evolution.materialCosts)) {
        if (!(player.materials[material]?.gte(required) ?? false)) return state;
      }

      const materials = { ...player.materials };
      for (const [material, required] of Object.entries(evolution.materialCosts)) {
        const nextMaterials = removeMaterial(materials, material, required);
        if (!nextMaterials) return state;
        Object.keys(materials).forEach((key) => delete materials[key]);
        Object.assign(materials, nextMaterials);
      }

      const evolvedPlayer = recalculate({
        ...player,
        raceId: targetRace.id,
        souls: player.souls.minus(evolution.soulCost),
        materials,
        intrinsicSkillIds: [...targetRace.intrinsicSkillIds],
        evolutionHistory: [...player.evolutionHistory, evolution.id],
      });

      return {
        player: {
          ...evolvedPlayer,
          ...sanitizeLoadout(evolvedPlayer, evolvedPlayer.activeSkillLoadoutIds, evolvedPlayer.passiveSkillLoadoutIds, evolvedPlayer.spiritSkillLoadoutId),
        },
      };
    }),

  applyQuizResult: ({ raceId, skillIds }) =>
    set((state) => {
      const race = allRacesById[raceId];
      if (!race) return state;

      const nextPlayer = recalculate({
          ...state.player,
          raceId: race.id,
          stats: statsForLevel(race.id, state.player.level, state.player.attributeBonuses),
          skillIds: [...skillIds],
          intrinsicSkillIds: [...race.intrinsicSkillIds],
        });
      return { player: { ...nextPlayer, ...loadoutFor(nextPlayer.skillIds, nextPlayer.intrinsicSkillIds, nextPlayer) } };
    }),

  setActiveSkillLoadout: (skillIds) => set((state) => ({
    player: { ...state.player, ...sanitizeLoadout(state.player, skillIds, state.player.passiveSkillLoadoutIds, state.player.spiritSkillLoadoutId) },
  })),

  setPassiveSkillLoadout: (skillIds) => set((state) => ({
    player: { ...state.player, ...sanitizeLoadout(state.player, state.player.activeSkillLoadoutIds, skillIds, state.player.spiritSkillLoadoutId) },
  })),

  setSpiritSkillLoadout: (skillId) => set((state) => ({
    player: { ...state.player, ...sanitizeLoadout(state.player, state.player.activeSkillLoadoutIds, state.player.passiveSkillLoadoutIds, skillId) },
  })),

  resetSkillLoadout: () => set((state) => ({
    player: { ...state.player, ...loadoutFor(state.player.skillIds, state.player.intrinsicSkillIds, state.player) },
  })),

  grantSkillPractice: (enemyId, amount = 1) => set((state) => {
    const skillIds = practiceSkillsByEnemyId[enemyId] ?? [];
    if (skillIds.length === 0) return state;
    const skillPractice = { ...state.player.skillPractice };
    for (const skillId of skillIds) skillPractice[skillId] = Math.min(practiceRequiredProgress[skillId] ?? 5, (skillPractice[skillId] ?? 0) + amount);
    return { player: { ...state.player, skillPractice } };
  }),

  claimPracticeSkill: (skillId) => set((state) => {
    if (!skillsById[skillId] || state.player.skillIds.includes(skillId) || state.player.intrinsicSkillIds.includes(skillId) || (state.player.skillPractice[skillId] ?? 0) < (practiceRequiredProgress[skillId] ?? PRACTICE_BASE)) return state;
    const skillIds = [...state.player.skillIds, skillId];
    const nextPlayer = { ...state.player, skillIds };
    return { player: { ...nextPlayer, ...sanitizeLoadout(nextPlayer, nextPlayer.activeSkillLoadoutIds, nextPlayer.passiveSkillLoadoutIds, nextPlayer.spiritSkillLoadoutId) } };
  }),

  addSkillFragments: (skillId, amount = 1) => set((state) => {
    if (!skillsById[skillId] || !Number.isInteger(amount) || amount <= 0) return state;
    return { player: { ...state.player, skillFragments: { ...state.player.skillFragments, [skillId]: (state.player.skillFragments[skillId] ?? 0) + amount } } };
  }),

  // Copia de Depredador: la habilidad queda con el rango del enemigo salvo que ya la tengas igual o mejor.
  stealSkill: (skillId, rank) => {
    const { player } = get();
    if (!skillsById[skillId]) return "none";
    const owned = player.skillIds.includes(skillId) || player.intrinsicSkillIds.includes(skillId);
    const current = player.skillRanks[skillId] ?? 0;
    const next = clampRank(rank);
    if (owned && next <= current) return "none";
    if (!owned) get().captureSkills([skillId]);
    if (next > 0) set((state) => ({ player: { ...state.player, skillRanks: { ...state.player.skillRanks, [skillId]: next } } }));
    return owned ? "upgrade" : "new";
  },

  captureSkills: (skillIds) => set((state) => {
    const valid = [...new Set(skillIds.filter((skillId) => skillsById[skillId] && !state.player.skillIds.includes(skillId)))];
    if (valid.length === 0) return state;
    const nextPlayer = { ...state.player, skillIds: [...state.player.skillIds, ...valid], capturedSkillIds: [...new Set([...state.player.capturedSkillIds, ...valid])] };
    return { player: { ...nextPlayer, ...sanitizeLoadout(nextPlayer, nextPlayer.activeSkillLoadoutIds, nextPlayer.passiveSkillLoadoutIds, nextPlayer.spiritSkillLoadoutId) } };
  }),

  fuseSkill: (recipeId) => set((state) => {
    const recipe = skillFusionRecipesById[recipeId];
    const player = state.player;
    const unlocked = player.skillIds.includes(recipe?.requiredLabSkillId ?? "") || player.intrinsicSkillIds.includes(recipe?.requiredLabSkillId ?? "") || player.skillIds.includes("degenerate") || player.intrinsicSkillIds.includes("degenerate");
    if (!recipe || !skillsById[recipe.outputSkillId] || !unlocked || player.souls.lt(recipe.soulCost) || player.skillIds.includes(recipe.outputSkillId)) return state;
    if (!recipe.requiredSkillIds.every((skillId) => player.skillIds.includes(skillId) || player.intrinsicSkillIds.includes(skillId))) return state;
    if (!Object.entries(recipe.requiredFragments).every(([skillId, amount]) => (player.skillFragments[skillId] ?? 0) >= amount)) return state;
    const skillFragments = { ...player.skillFragments };
    for (const [skillId, amount] of Object.entries(recipe.requiredFragments)) {
      const remaining = (skillFragments[skillId] ?? 0) - amount;
      if (remaining <= 0) delete skillFragments[skillId];
      else skillFragments[skillId] = remaining;
    }
    const nextPlayer = { ...player, souls: player.souls.minus(recipe.soulCost), skillIds: [...player.skillIds, recipe.outputSkillId], skillFragments };
    return { player: { ...nextPlayer, ...sanitizeLoadout(nextPlayer, nextPlayer.activeSkillLoadoutIds, nextPlayer.passiveSkillLoadoutIds, nextPlayer.spiritSkillLoadoutId) } };
  }),

  fuseSkills: (aId, bId, workshopLevel, name, workerDiscount = 0) => {
    const plan = planFusion(get().player, aId, bId, workshopLevel, name, workerDiscount);
    if (!plan.ok) return plan;
    if (!plan.affordable) return { ok: false, reason: `Faltan almas: cuesta ${plan.soulCost}.` };
    skillsById[plan.def.id] = plan.def;
    set((state) => {
      const inherited = inheritedRank(state.player.skillRanks, aId, bId);
      const next = { ...state.player, souls: state.player.souls.minus(plan.soulCost), skillIds: [...state.player.skillIds, plan.def.id], fusedSkills: [...state.player.fusedSkills, plan.record], skillRanks: inherited > 0 ? { ...state.player.skillRanks, [plan.def.id]: inherited } : state.player.skillRanks };
      return { player: { ...next, ...sanitizeLoadout(next, next.activeSkillLoadoutIds, next.passiveSkillLoadoutIds, next.spiritSkillLoadoutId) } };
    });
    return { ok: true, name: plan.def.name };
  },

  decomposeSkill: (skillId) => set((state) => {
    const fused = state.player.fusedSkills.find((record) => record.id === skillId);
    if (fused) {
      const owns = (id: string) => state.player.skillIds.includes(id) || state.player.intrinsicSkillIds.includes(id);
      if (!state.player.skillIds.includes(skillId) || (!owns("degenerate") && !owns("fusionist"))) return state;
      const skillFragments = { ...state.player.skillFragments };
      for (const parentId of fused.parentIds) skillFragments[parentId] = (skillFragments[parentId] ?? 0) + 1;
      const next = { ...state.player, skillIds: state.player.skillIds.filter((id) => id !== skillId), fusedSkills: state.player.fusedSkills.filter((record) => record.id !== skillId), skillFragments, skillRanks: Object.fromEntries(Object.entries(state.player.skillRanks).filter(([id]) => id !== skillId)) };
      return { player: { ...next, ...sanitizeLoadout(next, next.activeSkillLoadoutIds, next.passiveSkillLoadoutIds, next.spiritSkillLoadoutId) } };
    }
    const recipe = Object.values(skillFusionRecipesById).find((candidate) => candidate.outputSkillId === skillId);
    if (!recipe || !state.player.skillIds.includes("degenerate") || !state.player.skillIds.includes(skillId)) return state;
    const skillIds = state.player.skillIds.filter((id) => id !== skillId);
    const skillFragments = { ...state.player.skillFragments };
    for (const sourceSkillId of recipe.requiredSkillIds) skillFragments[sourceSkillId] = (skillFragments[sourceSkillId] ?? 0) + 1;
    const nextPlayer = { ...state.player, skillIds, skillFragments, activeSkillLoadoutIds: state.player.activeSkillLoadoutIds.filter((id) => id !== skillId), passiveSkillLoadoutIds: state.player.passiveSkillLoadoutIds.filter((id) => id !== skillId), spiritSkillLoadoutId: state.player.spiritSkillLoadoutId === skillId ? null : state.player.spiritSkillLoadoutId };
    return { player: nextPlayer };
  }),

  evolveSkill: (evolutionId) => set((state) => {
    const evolution = skillEvolutionDefinitionsById[evolutionId];
    const player = state.player;
    if (!evolution || !skillsById[evolution.toSkillId] || !canEvolveSkill(player, useGameStore.getState(), evolution)) return state;
    let materials = { ...player.materials };
    for (const [materialId, amount] of Object.entries(evolution.materialCosts)) {
      const nextMaterials = removeMaterial(materials, materialId, amount);
      if (!nextMaterials) return state;
      materials = nextMaterials;
    }
    const swap = (id: string) => id === evolution.fromSkillId ? evolution.toSkillId : id;
    // La habilidad destino siempre queda en skillIds (también si la origen era intrínseca de raza).
    const skillIds = [...new Set([...player.skillIds.map(swap), evolution.toSkillId])];
    const intrinsicSkillIds = player.intrinsicSkillIds.filter((id) => id !== evolution.fromSkillId);
    const activeSkillLoadoutIds = player.activeSkillLoadoutIds.map(swap);
    const passiveSkillLoadoutIds = player.passiveSkillLoadoutIds.map(swap);
    const spirit = player.spiritSkillLoadoutId ? swap(player.spiritSkillLoadoutId) : null;
    const nextPlayer = { ...player, souls: player.souls.minus(evolution.soulCost), materials, skillIds, intrinsicSkillIds, activeSkillLoadoutIds, passiveSkillLoadoutIds, skillEvolutionHistory: [...player.skillEvolutionHistory, evolution.id], skillRanks: Object.fromEntries(Object.entries(player.skillRanks).filter(([id]) => id !== evolution.fromSkillId)) };
    return { player: { ...nextPlayer, ...sanitizeLoadout(nextPlayer, activeSkillLoadoutIds, passiveSkillLoadoutIds, spirit) } };
  }),

  // Manas del Origen: no consume ninguna definitiva; gasta almas y la Semilla de Voluntad y exige la prueba de jefes (ver data/originManas.ts).
  awakenOriginManas: () => {
    const { player } = get();
    const { clearedStageIds } = useGameStore.getState();
    if (!originManasRevealed(player) || !originManasRequirements(player, clearedStageIds, useMissionStore.getState().runs).every((requirement) => requirement.ok)) return false;
    const materials = removeMaterial(player.materials, WILL_SEED, 1);
    if (!materials) return false;
    const skillIds = [...player.skillIds, ORIGIN_MANAS_ID];
    const next = { ...player, souls: player.souls.minus(ORIGIN_SOULS), materials, skillIds };
    set({ player: { ...next, ...sanitizeLoadout(next, next.activeSkillLoadoutIds, next.passiveSkillLoadoutIds, next.spiritSkillLoadoutId) } });
    return true;
  },

  rankUpSkill: (skillId) => {
    const player = get().player;
    const skill = skillsById[skillId];
    if (!skill || !(player.skillIds.includes(skillId) || player.intrinsicSkillIds.includes(skillId))) return { ok: false, reason: "No posees esa habilidad." };
    const rank = player.skillRanks[skillId] ?? 0;
    if (rank >= MAX_RANK) return { ok: false, reason: "Ya es Trascendida." };
    const cost = rankCost(skill, rank + 1);
    if (player.level < cost.requiresLevel) return { ok: false, reason: `Requiere nivel ${cost.requiresLevel}.` };
    if (cost.requiresStageId && !useGameStore.getState().clearedStageIds.includes(cost.requiresStageId)) return { ok: false, reason: `El rango ${RANK_NAMES[rank + 1]} exige derrotar: ${stages.find((stage) => stage.id === cost.requiresStageId)?.name ?? cost.requiresStageId}.` };
    if (player.souls.lt(cost.souls)) return { ok: false, reason: `Faltan almas: cuesta ${cost.souls}.` };
    let materials = player.materials;
    for (const [name, amount] of Object.entries(cost.materials)) {
      const next = removeMaterial(materials, name, amount);
      if (!next) return { ok: false, reason: `Falta material: ${name} x${amount}.` };
      materials = next;
    }
    set({ player: { ...player, souls: player.souls.minus(cost.souls), materials, skillRanks: { ...player.skillRanks, [skillId]: rank + 1 } } });
    return { ok: true };
  },

  grantCombatRewards: (rewards) =>
    set((state) => {
      const xpBonus = ownedPerk("xpBonus", [...state.player.skillIds, ...state.player.intrinsicSkillIds], state.player.skillRanks);
      const experienceResult = applyExperience(state.player, decimal(Math.floor(rewards.experience * (1 + xpBonus))));
      const progressedPlayer = experienceResult.player;
      const materials = { ...state.player.materials };
      const inventory = { ...state.player.inventory };
      for (const material of rewards.materials) {
        materials[material] = (materials[material] ?? decimal(0)).plus(1);
      }
      for (const itemId of rewards.itemIds ?? []) {
        if (itemsById[itemId]) inventory[itemId] = (inventory[itemId] ?? 0) + 1;
      }

      const skillIds = [...new Set([...state.player.skillIds, ...rewards.skillIds])];
      const skillPractice = { ...state.player.skillPractice };
      for (const [skillId, amount] of Object.entries(rewards.skillPractice ?? {})) skillPractice[skillId] = Math.min(practiceRequiredProgress[skillId] ?? amount, (skillPractice[skillId] ?? 0) + amount);
      const skillFragments = { ...state.player.skillFragments };
      for (const [skillId, amount] of Object.entries(rewards.skillFragments ?? {})) skillFragments[skillId] = (skillFragments[skillId] ?? 0) + amount;
      const nextBasePlayer = {
        ...progressedPlayer,
        souls: state.player.souls.plus(rewards.souls),
        skillIds,
        skillPractice,
        skillFragments,
        materials,
        inventory,
      };

      const nextPlayer = recalculate(nextBasePlayer);
      return {
        player: { ...nextPlayer, inventory: normalizeQuantityRecord(nextPlayer.inventory), materials: normalizeDecimalRecord(nextPlayer.materials), ...sanitizeLoadout(nextPlayer, state.player.activeSkillLoadoutIds, state.player.passiveSkillLoadoutIds, state.player.spiritSkillLoadoutId) },
      };
    }),

  setBasicAttackMode: (mode) => set((state) => (["auto", "melee", "magic"].includes(mode) ? { player: { ...state.player, basicAttackMode: mode } } : state)),

  resetPlayer: () => set({ player: buildPlayer(defaultRaceId) }),
}));
