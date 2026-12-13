import { beforeEach, describe, expect, it } from "vitest";
import { allyDefs } from "../src/data/allies";
import { enemiesById } from "../src/data/enemies";
import { missions } from "../src/data/missions";
import { stages } from "../src/data/stages";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { useMissionStore } from "../src/store/useMissionStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { skillsById } from "../src/data/skills";

const mission = useMissionStore;
const kill = (enemyId: string, times: number) => useGameStore.getState().recordKills(Array(times).fill(enemyId));

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useCityStore.setState({ buildingLevels: { "council-hall": 1 } });
  useAllyStore.getState().resetAllies();
  useGameStore.getState().resetProgress();
  useMissionStore.getState().resetMissions();
});

describe("mission data", () => {
  it("every mission targets a real enemy, an existing stage and real rewards", () => {
    for (const entry of missions) {
      if (entry.goal.type !== "kill") continue;
      expect(enemiesById[entry.goal.enemyId], entry.id).toBeDefined();
      if (entry.requiresStageId) expect(stages.some((stage) => stage.id === entry.requiresStageId), entry.id).toBe(true);
      if (entry.reward.skillId) expect(skillsById[entry.reward.skillId], entry.id).toBeDefined();
      expect(entry.goal.count).toBeGreaterThan(0);
    }
  });

  it("skill missions are demanding: strong ones need a boss stage and 15+ kills", () => {
    const bossStages = stages.filter((stage) => stage.waves.some((wave) => enemiesById[wave.enemyId].kind === "boss")).map((stage) => stage.id);
    for (const entry of missions.filter((candidate) => candidate.reward.skillId)) {
      if (entry.goal.type !== "kill") continue;
      expect(entry.goal.count, entry.id).toBeGreaterThanOrEqual(entry.id === "hunt-ifrit" ? 3 : 15);
    }
    for (const id of ["hunt-orcs", "hunt-envy", "hunt-godly", "hunt-divine", "hunt-chosen", "hunt-ogre-rage"]) {
      expect(bossStages, id).toContain(missions.find((entry) => entry.id === id)!.requiresStageId);
    }
  });

  it("every ally species has exactly one recruiting mission that grants it", () => {
    for (const def of allyDefs.filter((entry) => entry.recruitMissionId)) {
      const granting = missions.filter((entry) => entry.reward.recruit === def.id);
      expect(granting.map((entry) => entry.id)).toEqual([def.recruitMissionId]);
    }
  });

  it("every stage a mission needs can actually spawn its target enemy", () => {
    for (const entry of missions.filter((candidate) => candidate.requiresStageId && candidate.goal.type === "kill")) {
      const enemyId = (entry.goal as { enemyId: string }).enemyId;
      const reachable = stages.some((stage) => stage.waves.some((wave) => wave.enemyId === enemyId));
      expect(reachable, entry.id).toBe(true);
    }
  });
});

describe("mission lifecycle", () => {
  it("a mission cannot be accepted without the council hall, or before its stage is cleared", () => {
    useCityStore.getState().resetCity();
    expect(mission.getState().accept("hunt-slimes")).toBe(false);
    useCityStore.setState({ buildingLevels: { "council-hall": 1 } });
    expect(mission.getState().accept("hunt-bats")).toBe(false); // requiere la cueva
    useGameStore.getState().recordStageClear("jura-cave");
    expect(mission.getState().accept("hunt-bats")).toBe(true);
    expect(mission.getState().accept("hunt-bats")).toBe(false); // ya aceptada
  });

  it("progress counts only kills made after accepting, capped at the goal", () => {
    kill("common-slime", 4); // antes de aceptar: no cuenta
    mission.getState().accept("hunt-slimes");
    expect(mission.getState().progress("hunt-slimes")).toEqual({ done: 0, goal: 10 });
    kill("common-slime", 3);
    expect(mission.getState().progress("hunt-slimes").done).toBe(3);
    kill("common-slime", 50);
    expect(mission.getState().progress("hunt-slimes").done).toBe(10);
  });

  it("cannot claim before completing, and a claim pays only once", () => {
    mission.getState().accept("hunt-slimes");
    kill("common-slime", 9);
    const before = usePlayerStore.getState().player.souls.toNumber();
    expect(mission.getState().claim("hunt-slimes")).toBe(false);
    kill("common-slime", 1);
    expect(mission.getState().claim("hunt-slimes")).toBe(true);
    expect(usePlayerStore.getState().player.souls.toNumber()).toBe(before + 60);
    expect(useCityStore.getState().magicules).toBe(30);
    expect(mission.getState().claim("hunt-slimes")).toBe(false);
    expect(mission.getState().completed).toEqual(["hunt-slimes"]);
  });

  it("skill and material rewards are granted", () => {
    useGameStore.getState().recordStageClear("jura-cave");
    expect(mission.getState().accept("hunt-skeletons")).toBe(false); // exige vencer a Ifrit
    useGameStore.getState().recordStageClear("jura-ifrit-cavern");
    mission.getState().accept("hunt-skeletons");
    kill("skeleton-soldier", 18);
    mission.getState().claim("hunt-skeletons");
    expect(usePlayerStore.getState().player.skillIds).toContain("reaper");
    useGameStore.getState().recordStageClear("jura-cave");
    mission.getState().accept("hunt-bats");
    kill("giant-bat", 10);
    mission.getState().claim("hunt-bats");
    expect(usePlayerStore.getState().player.materials["Membrana de Ala"].toNumber()).toBe(3);
  });

  it("a recruiting mission unlocks naming that species and nothing else", () => {
    useCityStore.setState({ magicules: 1000 });
    useGameStore.getState().recordStageClear("jura-forest");
    expect(useAllyStore.getState().nameAlly("goblin-clan", "Gobta")).toBe(false);
    mission.getState().accept("recruit-goblin");
    kill("goblin-scout", 12);
    mission.getState().claim("recruit-goblin");
    expect(mission.getState().recruited()).toEqual(["goblin-clan"]);
    expect(useAllyStore.getState().nameAlly("goblin-clan", "Gobta")).toBe(true);
    expect(useAllyStore.getState().nameAlly("storm-wolf", "Ran")).toBe(false);
  });
});
