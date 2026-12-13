import { create } from "zustand";
import { quizQuestions } from "../data/quizQuestions";
import {
  deserializePlayer,
  deserializeQuizAnswers,
  parseSnapshot,
  SAVE_STORAGE_KEY,
  SAVE_VERSION,
  serializePlayer,
  serializeQuiz,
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

const getStorage = (): Storage | null => {
  if (typeof window === "undefined" || !window.localStorage) return null;
  return window.localStorage;
};

const createSnapshot = (savedAt = Date.now()): SaveSnapshot => ({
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
  missions: { accepted: { ...useMissionStore.getState().accepted }, completed: [...useMissionStore.getState().completed], runs: { ...useMissionStore.getState().runs } },
  garden: { plots: [...useGardenStore.getState().plots] },
});

export type PersistenceStore = {
  status: PersistenceStatus;
  lastSavedAt: number | null;
  message: string | null;
  saveNow: () => void;
  loadSave: () => void;
  exportSave: () => string;
  importSave: (payload: string) => void;
  wipeAll: () => void;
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
    useMissionStore.setState({ accepted: { ...snapshot.missions?.accepted }, completed: [...(snapshot.missions?.completed ?? [])], runs: { ...snapshot.missions?.runs } });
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
      storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(createSnapshot(savedAt)));
      set({ status: "saved", lastSavedAt: savedAt, message: "Partida guardada correctamente." });
    } catch {
      set({ status: "error", message: "No se pudo guardar la partida en este navegador." });
    }
  };

  return {
    status: "idle",
    lastSavedAt: null,
    message: null,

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
      set({ status: "idle", lastSavedAt: null, message: null });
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

      set({ status: "loaded", lastSavedAt: snapshot.savedAt, message: "Partida cargada correctamente." });
      saveCurrentState();
      set({ status: "loaded", lastSavedAt: Date.now(), message: "Partida cargada correctamente." });
    },

    exportSave: () => JSON.stringify(createSnapshot(), null, 2),

    importSave: (payload) => {
      const snapshot = parseSnapshot(payload);
      if (!snapshot || !applySnapshot(snapshot)) {
        set({ status: "error", message: "El archivo importado no es válido y la partida actual se conservó." });
        return;
      }

      set({ status: "loaded", message: "Partida importada correctamente." });
      saveCurrentState();
      set({ status: "loaded", message: "Partida importada correctamente." });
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
