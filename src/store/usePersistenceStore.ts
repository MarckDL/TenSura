import { create } from "zustand";
import { enemiesById } from "../data/enemies";
import { quizQuestions } from "../data/quizQuestions";
import type { CombatRewards, OfflineProgressSummary } from "../types/game";
import { processOfflineHunt } from "../utils/offlineProgress";
import {
  deserializePlayer,
  deserializeQuizAnswers,
  parseSnapshot,
  SAVE_STORAGE_KEY,
  SAVE_VERSION,
  serializePlayer,
  serializeQuiz,
  type OfflineHuntConfig,
  type SaveSnapshot,
} from "../utils/persistence";
import { useAllyStore } from "./useAllyStore";
import { useCityStore } from "./useCityStore";
import { useCombatStore } from "./useCombatStore";
import { useMissionStore } from "./useMissionStore";
import { useGardenStore } from "./useGardenStore";
import { useGameStore } from "./useGameStore";
import { usePlayerStore } from "./usePlayerStore";
import { useQuizStore } from "./useQuizStore";

type PersistenceStatus = "idle" | "saved" | "loaded" | "error";

const initialOffline: OfflineHuntConfig = { enabled: false, enemyId: null, lastProcessedAt: null };

const getStorage = (): Storage | null => {
  if (typeof window === "undefined" || !window.localStorage) return null;
  return window.localStorage;
};

const createSnapshot = (offline: OfflineHuntConfig, savedAt = Date.now()): SaveSnapshot => ({
  version: SAVE_VERSION,
  savedAt,
  player: serializePlayer(usePlayerStore.getState().player),
  game: {
    unlockedEnemyIds: [...useGameStore.getState().unlockedEnemyIds],
    defeatedEnemyIds: [...useGameStore.getState().defeatedEnemyIds],
    autoBattleEnemyIds: [...useGameStore.getState().autoBattleEnemyIds],
    evolutionUnlockIds: [...useGameStore.getState().evolutionUnlockIds],
  },
  quiz: serializeQuiz(useQuizStore.getState()),
  stages: { clearedStageIds: [...useGameStore.getState().clearedStageIds], killCounts: { ...useGameStore.getState().killCounts } },
  city: {
    buildingLevels: { ...useCityStore.getState().buildingLevels },
    magicules: useCityStore.getState().magicules,
    lastCollectAt: useCityStore.getState().lastCollectAt,
    workerProgress: { ...useCityStore.getState().workerProgress },
  },
  allies: { allies: useAllyStore.getState().allies.map((member) => ({ ...member })) },
  missions: { accepted: { ...useMissionStore.getState().accepted }, completed: [...useMissionStore.getState().completed] },
  garden: { plots: [...useGardenStore.getState().plots] },
  offline,
});

const rewardsWithItems = (summary: OfflineProgressSummary): CombatRewards => ({
  ...summary.rewards,
  itemIds: [...(summary.rewards.itemIds ?? [])],
});

export type PersistenceStore = {
  status: PersistenceStatus;
  lastSavedAt: number | null;
  message: string | null;
  offline: OfflineHuntConfig;
  lastOfflineSummary: OfflineProgressSummary | null;
  saveNow: () => void;
  loadSave: () => void;
  exportSave: () => string;
  importSave: (payload: string) => void;
  wipeAll: () => void;
  setOfflineHunt: (enemyId: string, enabled: boolean) => void;
};

export const usePersistenceStore = create<PersistenceStore>((set, get) => {
  const applySnapshot = (snapshot: SaveSnapshot): boolean => {
    const player = deserializePlayer(snapshot.player);
    if (!player) return false;

    usePlayerStore.setState({ player });
    useGameStore.setState({
      unlockedEnemyIds: snapshot.game.unlockedEnemyIds,
      defeatedEnemyIds: snapshot.game.defeatedEnemyIds,
      autoBattleEnemyIds: snapshot.game.autoBattleEnemyIds,
      evolutionUnlockIds: snapshot.game.evolutionUnlockIds,
      clearedStageIds: snapshot.stages.clearedStageIds,
      killCounts: { ...snapshot.stages.killCounts },
    });
    useCityStore.setState({ ...snapshot.city, workerProgress: { ...snapshot.city.workerProgress } });
    useAllyStore.setState({ allies: snapshot.allies.allies.map((member) => ({ ...member, xp: member.xp ?? 0 })) });
    useMissionStore.setState({ accepted: { ...snapshot.missions?.accepted }, completed: [...(snapshot.missions?.completed ?? [])] });
    useGardenStore.setState({ plots: [...(snapshot.garden?.plots ?? [])] });
    useQuizStore.setState({
      status: snapshot.quiz.status,
      currentQuestionIndex: snapshot.quiz.currentQuestionIndex,
      answers: deserializeQuizAnswers(snapshot.quiz),
      rerollsUsed: snapshot.quiz.rerollsUsed,
      currentResult: snapshot.quiz.currentResult,
    });
    useCombatStore.getState().resetCombat();
    return true;
  };

  const saveCurrentState = () => {
    const storage = getStorage();
    if (!storage) {
      set({ status: "error", message: "El almacenamiento local no está disponible." });
      return;
    }

    const savedAt = Date.now();
    try {
      storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(createSnapshot(get().offline, savedAt)));
      set({ status: "saved", lastSavedAt: savedAt, message: "Partida guardada correctamente." });
    } catch {
      set({ status: "error", message: "No se pudo guardar la partida en este navegador." });
    }
  };

  return {
    status: "idle",
    lastSavedAt: null,
    message: null,
    offline: initialOffline,
    lastOfflineSummary: null,

    saveNow: saveCurrentState,

    // Borrado total: partida guardada y todos los stores; el quiz vuelve a empezar.
    wipeAll: () => {
      getStorage()?.removeItem(SAVE_STORAGE_KEY);
      usePlayerStore.getState().resetPlayer();
      useGameStore.getState().resetProgress();
      useCityStore.getState().resetCity();
      useAllyStore.getState().resetAllies();
      useMissionStore.getState().resetMissions();
      useGardenStore.getState().resetGarden();
      useCombatStore.getState().resetCombat();
      useQuizStore.getState().resetQuiz();
      set({ status: "idle", lastSavedAt: null, message: null, lastOfflineSummary: null, offline: { enabled: false, enemyId: null, lastProcessedAt: null } });
    },

    loadSave: () => {
      const storage = getStorage();
      const payload = storage?.getItem(SAVE_STORAGE_KEY);
      if (!payload) {
        set({ status: "idle", message: "No existe una partida guardada." });
        return;
      }

      const snapshot = parseSnapshot(payload);
      if (!snapshot || !applySnapshot(snapshot)) {
        set({ status: "error", message: "La partida guardada no es válida y no fue cargada." });
        return;
      }

      let offline = snapshot.offline;
      let lastOfflineSummary: OfflineProgressSummary | null = null;
      const enemy = offline.enemyId ? enemiesById[offline.enemyId] : undefined;
      if (offline.enabled && enemy?.kind === "common" && offline.lastProcessedAt !== null) {
        const now = Date.now();
        const elapsedSeconds = Math.max(0, Math.floor((now - offline.lastProcessedAt) / 1000));
        if (elapsedSeconds > 0) {
          const result = processOfflineHunt(enemy, elapsedSeconds, {
            getPlayer: () => usePlayerStore.getState().player,
            grantRewards: (rewards) => usePlayerStore.getState().grantCombatRewards(rewards),
            grantPractice: (enemyId) => usePlayerStore.getState().grantSkillPractice(enemyId),
          });
          lastOfflineSummary = {
            ...result.summary,
            rewards: rewardsWithItems(result.summary),
          };
          if (result.summary.stoppedReason) {
            offline = { ...offline, enabled: false, lastProcessedAt: now };
          } else if (result.capped) {
            offline = { ...offline, lastProcessedAt: now };
          } else {
            offline = { ...offline, lastProcessedAt: offline.lastProcessedAt + result.consumedSeconds * 1000 };
          }
        }
      } else if (offline.enabled) {
        offline = { ...offline, enabled: false, enemyId: null, lastProcessedAt: null };
      }

      set({ status: "loaded", lastSavedAt: snapshot.savedAt, offline, lastOfflineSummary, message: lastOfflineSummary ? "Partida cargada y progreso offline procesado." : "Partida cargada correctamente." });
      saveCurrentState();
      set({ status: "loaded", lastSavedAt: Date.now(), offline, lastOfflineSummary, message: lastOfflineSummary ? "Partida cargada y progreso offline procesado." : "Partida cargada correctamente." });
    },

    exportSave: () => JSON.stringify(createSnapshot(get().offline), null, 2),

    importSave: (payload) => {
      const snapshot = parseSnapshot(payload);
      if (!snapshot || !applySnapshot(snapshot)) {
        set({ status: "error", message: "El archivo importado no es válido y la partida actual se conservó." });
        return;
      }

      set({ offline: snapshot.offline, lastOfflineSummary: null, status: "loaded", message: "Partida importada correctamente." });
      saveCurrentState();
      set({ status: "loaded", message: "Partida importada correctamente." });
    },

    setOfflineHunt: (enemyId, enabled) => {
      if (!enabled) {
        set((state) => ({ offline: { ...state.offline, enabled: false }, message: "Cacería offline desactivada." }));
        saveCurrentState();
        return;
      }

      const enemy = enemiesById[enemyId];
      const game = useGameStore.getState();
      if (!enemy || enemy.kind !== "common" || !game.unlockedEnemyIds.includes(enemyId) || !game.autoBattleEnemyIds.includes(enemyId)) {
        set({ status: "error", message: "Solo puedes activar cacerías offline para enemigos comunes ya derrotados." });
        return;
      }

      set({ offline: { enabled: true, enemyId, lastProcessedAt: Date.now() }, status: "saved", message: `Cacería offline activa: ${enemy.name}.` });
      saveCurrentState();
    },
  };
});

let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;

export const setupAutoSave = (): (() => void) => {
  const schedule = () => {
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => usePersistenceStore.getState().saveNow(), 250);
  };
  const unsubscribers = [
    usePlayerStore.subscribe(schedule),
    useGameStore.subscribe(schedule),
    useQuizStore.subscribe(schedule),
    useCityStore.subscribe(schedule),
    useAllyStore.subscribe(schedule),
    useMissionStore.subscribe(schedule),
  ];
  return () => {
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    unsubscribers.forEach((unsubscribe) => unsubscribe());
  };
};
