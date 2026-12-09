import { beforeEach, describe, expect, it, vi } from "vitest";
import { enemiesById } from "../src/data/enemies";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useCombatStore } from "../src/store/useCombatStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePersistenceStore } from "../src/store/usePersistenceStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { useQuizStore } from "../src/store/useQuizStore";
import { processOfflineHunt } from "../src/utils/offlineProgress";

const emptyRewards = { souls: 0, experience: 0, materials: [], skillIds: [] };

describe("Sprint 9 persistencia y progreso offline", () => {
  beforeEach(() => {
    localStorage.clear();
    useCombatStore.getState().resetCombat();
    useGameStore.getState().resetProgress();
    usePlayerStore.getState().resetPlayer();
    useQuizStore.getState().resetQuiz();
    usePersistenceStore.setState({
      status: "idle",
      lastSavedAt: null,
      message: null,
      offline: { enabled: false, enemyId: null, lastProcessedAt: null },
      lastOfflineSummary: null,
    });
  });

  it("guarda y reconstruye Decimals, progresión, equipo, materiales y habilidades", () => {
    usePlayerStore.getState().applyQuizResult({ raceId: "slime", skillIds: ["predator", "great-sage"] });
    usePlayerStore.getState().grantCombatRewards({ souls: 25, experience: 100, materials: ["Gel de Slime"], skillIds: [], itemIds: ["slime-gel-charm"] });
    usePlayerStore.getState().equipItem("slime-gel-charm");
    useGameStore.getState().recordVictory("common-slime", emptyRewards);
    usePersistenceStore.getState().saveNow();

    usePlayerStore.getState().resetPlayer();
    useGameStore.getState().resetProgress();
    usePersistenceStore.getState().loadSave();

    const player = usePlayerStore.getState().player;
    expect(player.level).toBe(2);
    expect(player.experience.toString()).toBe("0");
    expect(player.souls.toString()).toBe("25");
    expect(player.inventory["slime-gel-charm"]).toBe(1);
    expect(player.equippedItemIds.accessory).toBe("slime-gel-charm");
    expect(player.materials["Gel de Slime"].toString()).toBe("1");
    expect(player.skillIds).toEqual(["predator", "great-sage"]);
    expect(useGameStore.getState().defeatedEnemyIds).toContain("common-slime");
  });

  it("reanuda un quiz incompleto y nunca restaura un combate activo", () => {
    useQuizStore.getState().answerQuestion("death-protection");
    usePersistenceStore.getState().saveNow();
    useCombatStore.getState().startBattle("common-slime");

    useQuizStore.getState().resetQuiz();
    usePersistenceStore.getState().loadSave();

    expect(useQuizStore.getState().answers["death"]?.id).toBe("death-protection");
    expect(useCombatStore.getState().combat.status).toBe("idle");
  });

  it("exporta e importa snapshots válidos, pero rechaza datos inválidos atomically", () => {
    usePlayerStore.getState().grantCombatRewards({ souls: 99, experience: 0, materials: [], skillIds: [] });
    const exported = usePersistenceStore.getState().exportSave();
    usePlayerStore.getState().resetPlayer();
    usePersistenceStore.getState().importSave(exported);
    expect(usePlayerStore.getState().player.souls.toString()).toBe("99");

    const before = usePlayerStore.getState().player.souls.toString();
    usePersistenceStore.getState().importSave("{not-json");
    expect(usePlayerStore.getState().player.souls.toString()).toBe(before);
    expect(usePersistenceStore.getState().status).toBe("error");

    const incompatible = JSON.parse(exported) as Record<string, unknown>;
    incompatible.version = 999;
    usePersistenceStore.getState().importSave(JSON.stringify(incompatible));
    expect(usePlayerStore.getState().player.souls.toString()).toBe(before);
  });

  it("solo activa offline para una cacería común ya derrotada", () => {
    usePersistenceStore.getState().setOfflineHunt("common-slime", true);
    expect(usePersistenceStore.getState().offline.enabled).toBe(false);

    useGameStore.getState().recordVictory("common-slime", emptyRewards);
    usePersistenceStore.getState().setOfflineHunt("common-slime", true);
    expect(usePersistenceStore.getState().offline).toMatchObject({ enabled: true, enemyId: "common-slime" });

    usePersistenceStore.getState().setOfflineHunt("leader-wolf", true);
    expect(usePersistenceStore.getState().offline.enemyId).toBe("common-slime");
  });

  it("procesa 60 combates por hora y limita el cálculo a 480 combates", () => {
    const processor = {
      getPlayer: () => usePlayerStore.getState().player,
      grantRewards: (rewards: typeof emptyRewards) => usePlayerStore.getState().grantCombatRewards(rewards),
    };
    const result = processOfflineHunt(enemiesById["common-slime"], 9 * 60 * 60, processor);

    expect(result.summary.elapsedSeconds).toBe(8 * 60 * 60);
    expect(result.summary.processedRuns).toBe(480);
    expect(result.summary.successfulRuns).toBe(480);
    expect(result.capped).toBe(true);
    expect(result.summary.rewards.experience).toBe(480 * 50);
  });

  it("conserva el tiempo fraccionario entre procesamientos", () => {
    const processor = {
      getPlayer: () => usePlayerStore.getState().player,
      grantRewards: (rewards: typeof emptyRewards) => usePlayerStore.getState().grantCombatRewards(rewards),
    };
    const result = processOfflineHunt(enemiesById["common-slime"], 90, processor);

    expect(result.summary.processedRuns).toBe(1);
    expect(result.consumedSeconds).toBe(60);
  });

  it("detiene el progreso offline al perder y no entrega la recompensa fallida", () => {
    usePlayerStore.getState().updateStats({ hp: 1, str: 1, def: 0, spd: 1 });
    const processor = {
      getPlayer: () => usePlayerStore.getState().player,
      grantRewards: (rewards: typeof emptyRewards) => usePlayerStore.getState().grantCombatRewards(rewards),
    };
    const result = processOfflineHunt(enemiesById["common-slime"], 60, processor);

    expect(result.summary.processedRuns).toBe(1);
    expect(result.summary.successfulRuns).toBe(0);
    expect(result.summary.rewards.experience).toBe(0);
    expect(result.summary.stoppedReason).toBeTruthy();
    expect(usePlayerStore.getState().player.souls.toString()).toBe("0");
  });

  it("procesa recompensas offline al cargar una partida activa", () => {
    const now = 1_700_000_000_000;
    vi.spyOn(Date, "now").mockReturnValue(now);
    useGameStore.getState().recordVictory("common-slime", emptyRewards);
    usePersistenceStore.setState({ offline: { enabled: true, enemyId: "common-slime", lastProcessedAt: now } });
    usePersistenceStore.getState().saveNow();

    vi.spyOn(Date, "now").mockReturnValue(now + 2 * 60 * 60 * 1000);
    usePlayerStore.getState().resetPlayer();
    usePersistenceStore.getState().loadSave();

    const summary = usePersistenceStore.getState().lastOfflineSummary;
    expect(summary?.successfulRuns).toBe(120);
    expect(summary?.rewards.experience).toBe(6000);
    expect(usePlayerStore.getState().player.souls.toString()).toBe("600");
    expect(usePersistenceStore.getState().offline.lastProcessedAt).toBe(now + 2 * 60 * 60 * 1000);
    vi.restoreAllMocks();
  });
});

describe("guardado versión 2: etapas, ciudad y aliados", () => {
  const resetAll = () => {
    localStorage.clear();
    useCombatStore.getState().resetCombat();
    useGameStore.getState().resetProgress();
    usePlayerStore.getState().resetPlayer();
    useQuizStore.getState().resetQuiz();
    useCityStore.getState().resetCity();
    useAllyStore.getState().resetAllies();
  };
  beforeEach(resetAll);

  const seed = () => {
    usePlayerStore.getState().grantCombatRewards({ souls: 25, experience: 100, materials: ["Gel de Slime"], skillIds: [], itemIds: ["slime-gel-charm"] });
    useGameStore.getState().recordVictory("common-slime", emptyRewards);
    useGameStore.getState().recordStageClear("jura-cave");
    useCityStore.setState({ buildingLevels: { "council-hall": 2 }, magicules: 321, lastCollectAt: 1234 });
    useAllyStore.setState({ allies: [{ id: "ally-1", defId: "goblin-clan", name: "Gobta", level: 1, xp: 0, role: "worker", buildingId: "council-hall" }] });
  };

  it("v2 round-trips through export/import", () => {
    seed();
    const payload = usePersistenceStore.getState().exportSave();
    resetAll();
    usePersistenceStore.getState().importSave(payload);
    expect(useGameStore.getState().clearedStageIds).toEqual(["jura-cave"]);
    expect(useCityStore.getState()).toMatchObject({ buildingLevels: { "council-hall": 2 }, magicules: 321, lastCollectAt: 1234 });
    expect(useAllyStore.getState().allies).toEqual([{ id: "ally-1", defId: "goblin-clan", name: "Gobta", level: 1, xp: 0, role: "worker", buildingId: "council-hall" }]);
  });

  it("a v1 snapshot loads keeping player, inventory and defeated enemies, with empty city and allies", () => {
    seed();
    const v1 = JSON.parse(usePersistenceStore.getState().exportSave());
    v1.version = 1;
    delete v1.stages;
    delete v1.city;
    delete v1.allies;
    resetAll();
    usePersistenceStore.getState().importSave(JSON.stringify(v1));

    expect(usePersistenceStore.getState().status).toBe("loaded");
    expect(usePlayerStore.getState().player.inventory["slime-gel-charm"]).toBe(1);
    expect(usePlayerStore.getState().player.souls.toString()).toBe("25");
    expect(useGameStore.getState().defeatedEnemyIds).toContain("common-slime");
    expect(useGameStore.getState().clearedStageIds).toEqual([]);
    expect(useCityStore.getState().buildingLevels).toEqual({});
    expect(useAllyStore.getState().allies).toEqual([]);
  });

  it.each([
    ["a building level that is not an integer", (s: any) => { s.city.buildingLevels["council-hall"] = "x"; }],
    ["a negative magicule count", (s: any) => { s.city.magicules = -5; }],
    ["an ally with an unknown definition", (s: any) => { s.allies.allies[0].defId = "nope"; }],
    ["a missing city section", (s: any) => { delete s.city; }],
  ])("corrupt data (%s) is rejected without throwing and keeps the current game", (_name, corrupt) => {
    seed();
    const snapshot = JSON.parse(usePersistenceStore.getState().exportSave());
    corrupt(snapshot);
    useCityStore.setState({ magicules: 7 });
    usePersistenceStore.getState().importSave(JSON.stringify(snapshot));
    expect(usePersistenceStore.getState().status).toBe("error");
    expect(useCityStore.getState().magicules).toBe(7);
  });
});

describe("wipeAll", () => {
  it("erases the save and every store, and sends the player back to the quiz", () => {
    useQuizStore.setState({ status: "confirmed" });
    useGameStore.getState().recordStageClear("jura-cave");
    useCityStore.setState({ buildingLevels: { forge: 2 }, magicules: 50 });
    useAllyStore.setState({ allies: [{ id: "ally-1", defId: "goblin-clan", name: "Gob", role: "idle", buildingId: null }] as never });
    usePlayerStore.setState((state) => ({ player: { ...state.player, level: 9 } }));
    usePersistenceStore.getState().saveNow();
    expect(localStorage.length).toBeGreaterThan(0);

    usePersistenceStore.getState().wipeAll();

    expect(useQuizStore.getState().status).toBe("in-progress");
    expect(useGameStore.getState().clearedStageIds).toEqual([]);
    expect(useCityStore.getState().buildingLevels).toEqual({});
    expect(useCityStore.getState().magicules).toBe(0);
    expect(useAllyStore.getState().allies).toEqual([]);
    expect(usePlayerStore.getState().player.level).toBe(1);
    expect(usePersistenceStore.getState().offline.enabled).toBe(false);
    usePersistenceStore.getState().loadSave();
    expect(useQuizStore.getState().status).toBe("in-progress");
    expect(usePlayerStore.getState().player.level).toBe(1);
  });
});

describe("kill counts persistence", () => {
  it("round-trips, and old saves without them load with none", () => {
    useGameStore.setState({ killCounts: { "common-slime": 7 } });
    usePersistenceStore.getState().saveNow();
    useGameStore.getState().resetProgress();
    usePersistenceStore.getState().loadSave();
    expect(useGameStore.getState().killCounts).toEqual({ "common-slime": 7 });

    const raw = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((key) => key.includes("save")) ?? "")!);
    delete raw.stages.killCounts;
    localStorage.setItem(Object.keys(localStorage).find((key) => key.includes("save"))!, JSON.stringify(raw));
    usePersistenceStore.getState().loadSave();
    expect(useGameStore.getState().killCounts).toEqual({});
  });
});

describe("missions persistence", () => {
  it("round-trips accepted and completed missions, ignoring unknown ids and bad values", async () => {
    const { useMissionStore } = await import("../src/store/useMissionStore");
    useMissionStore.setState({ accepted: { "hunt-slimes": 4 }, completed: ["recruit-goblin"] });
    usePersistenceStore.getState().saveNow();
    useMissionStore.getState().resetMissions();
    usePersistenceStore.getState().loadSave();
    expect(useMissionStore.getState().accepted).toEqual({ "hunt-slimes": 4 });
    expect(useMissionStore.getState().completed).toEqual(["recruit-goblin"]);

    const key = Object.keys(localStorage).find((name) => name.includes("save"))!;
    const raw = JSON.parse(localStorage.getItem(key)!);
    raw.missions = { accepted: { ghost: 1, "hunt-slimes": "x" }, completed: ["ghost", "hunt-bats", "hunt-bats"] };
    localStorage.setItem(key, JSON.stringify(raw));
    usePersistenceStore.getState().loadSave();
    expect(useMissionStore.getState().accepted).toEqual({});
    expect(useMissionStore.getState().completed).toEqual(["hunt-bats"]);

    delete raw.missions; // guardado anterior a las misiones
    localStorage.setItem(key, JSON.stringify(raw));
    usePersistenceStore.getState().loadSave();
    expect(useMissionStore.getState().completed).toEqual([]);
  });

  it("wipeAll clears missions too", async () => {
    const { useMissionStore } = await import("../src/store/useMissionStore");
    useMissionStore.setState({ accepted: {}, completed: ["recruit-goblin"] });
    usePersistenceStore.getState().wipeAll();
    expect(useMissionStore.getState().completed).toEqual([]);
  });
});

describe("ally growth persistence", () => {
  it("keeps ally level/xp and worker progress, and old saves default to xp 0 and no progress", () => {
    useCityStore.setState({ buildingLevels: { forge: 1 }, workerProgress: { "ally-1": 0.25 } });
    useAllyStore.setState({ allies: [{ id: "ally-1", defId: "goblin-clan", name: "Gobta", level: 3, xp: 40, role: "worker", buildingId: "forge" }] });
    usePersistenceStore.getState().saveNow();
    useCityStore.getState().resetCity();
    useAllyStore.getState().resetAllies();
    usePersistenceStore.getState().loadSave();
    expect(useAllyStore.getState().allies[0]).toMatchObject({ level: 3, xp: 40 });
    expect(useCityStore.getState().workerProgress).toEqual({ "ally-1": 0.25 });

    const key = Object.keys(localStorage).find((name) => name.includes("save"))!;
    const raw = JSON.parse(localStorage.getItem(key)!);
    delete raw.allies.allies[0].xp;
    delete raw.city.workerProgress;
    localStorage.setItem(key, JSON.stringify(raw));
    usePersistenceStore.getState().loadSave();
    expect(useAllyStore.getState().allies[0].xp).toBe(0);
    expect(useCityStore.getState().workerProgress).toEqual({});
  });

  it("clamps an edited ally level to the cap and rejects a negative xp by resetting it", () => {
    useAllyStore.setState({ allies: [{ id: "ally-1", defId: "goblin-clan", name: "G", level: 1, xp: 0, role: "idle", buildingId: null }] });
    usePersistenceStore.getState().saveNow();
    const key = Object.keys(localStorage).find((name) => name.includes("save"))!;
    const raw = JSON.parse(localStorage.getItem(key)!);
    raw.allies.allies[0].level = 999;
    raw.allies.allies[0].xp = -5;
    localStorage.setItem(key, JSON.stringify(raw));
    usePersistenceStore.getState().loadSave();
    expect(useAllyStore.getState().allies[0]).toMatchObject({ level: 20, xp: 0 });
  });
});
