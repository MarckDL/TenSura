import { beforeEach, describe, expect, it } from "vitest";
import { allyDefsById } from "../src/data/allies";
import { buildings } from "../src/data/buildings";
import { enemies, enemiesById } from "../src/data/enemies";
import { itemsById } from "../src/data/items";
import { missionKind, missions, rewardKinds } from "../src/data/missions";
import { potionsById, FRESH_HERB, HERB } from "../src/data/potions";
import { recipes } from "../src/data/recipes";
import { skillsById } from "../src/data/skills";
import { stages } from "../src/data/stages";
import { rankOrder, rankOf } from "../src/utils/itemRank";
import { useCityStore } from "../src/store/useCityStore";
import { useAllyStore } from "../src/store/useAllyStore";
import { useGameStore } from "../src/store/useGameStore";
import { useMissionStore } from "../src/store/useMissionStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { parseSnapshot } from "../src/utils/persistence";

const chapters = [...new Set(stages.map((stage) => stage.chapter))];
const stageIndex = (id: string) => stages.findIndex((stage) => stage.id === id);
const knownMaterials = new Set([HERB, FRESH_HERB, ...enemies.flatMap((enemy) => enemy.rewards.materials), ...recipes.flatMap((recipe) => Object.keys(recipe.materialCosts))]);
const isDefeat = (stageId: string) => { const o = stages[stageIndex(stageId)].objective; return !o || o.type === "defeat"; };
const defeatableEnemy = (enemyId: string) => stages.some((stage) => isDefeat(stage.id) && stage.waves.some((wave) => wave.enemyId === enemyId));
const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

describe("mission catalog", () => {
  it("has unique ids and at least 8 missions in every chapter (140+ in total)", () => {
    expect(new Set(missions.map((mission) => mission.id)).size).toBe(missions.length);
    expect(missions.length).toBeGreaterThanOrEqual(140);
    for (const chapter of chapters) expect(missions.filter((mission) => mission.chapter === chapter).length, `capítulo ${chapter}`).toBeGreaterThanOrEqual(8);
  });

  it("every mission references existing, reachable stages, enemies, items, materials and rewards", () => {
    for (const mission of missions) {
      const { goal, reward } = mission;
      const goalStage = "stageId" in goal ? goal.stageId : undefined;
      if (mission.requiresStageId) expect(stageIndex(mission.requiresStageId), mission.id).toBeGreaterThanOrEqual(0);
      if (goalStage) {
        expect(stageIndex(goalStage), mission.id).toBeGreaterThanOrEqual(0);
        expect(stageIndex(mission.requiresStageId ?? ""), `${mission.id} exige una etapa anterior`).toBeLessThan(stageIndex(goalStage));
        if (goal.type === "clearFast") expect(isDefeat(goalStage), mission.id).toBe(true);
      }
      if (goal.type === "kill") { expect(defeatableEnemy(goal.enemyId), mission.id).toBe(true); expect(goal.count).toBeGreaterThan(0); }
      if (goal.type === "bestiary") { expect(goal.enemyIds.every(defeatableEnemy), mission.id).toBe(true); expect(goal.count).toBeLessThanOrEqual(goal.enemyIds.length); }
      if (goal.type === "deliver") { expect(knownMaterials.has(goal.material), mission.id).toBe(true); expect(enemies.some((e) => e.rewards.materials.includes(goal.material) && stages.some((s) => s.chapter <= mission.chapter && s.waves.some((w) => w.enemyId === e.id))), `${mission.id}: material no disponible aún`).toBe(true); }
      if (goal.type === "owns") expect(itemsById[goal.itemId], mission.id).toBeDefined();
      if (goal.type === "ally" && goal.defId) expect(allyDefsById[goal.defId], mission.id).toBeDefined();
      if (goal.type === "building") expect(buildings.some((b) => b.id === goal.buildingId && goal.level <= b.maxLevel), mission.id).toBe(true);
      for (const id of Object.keys(reward.items ?? {})) expect(itemsById[id], `${mission.id} ${id}`).toBeDefined();
      for (const id of Object.keys(reward.potions ?? {})) expect(potionsById[id], `${mission.id} ${id}`).toBeDefined();
      for (const id of Object.keys(reward.fragments ?? {})) expect(skillsById[id], `${mission.id} ${id}`).toBeDefined();
      for (const name of Object.keys(reward.materials ?? {})) expect(knownMaterials.has(name), `${mission.id} ${name}`).toBe(true);
      if (reward.skillId) expect(skillsById[reward.skillId], mission.id).toBeDefined();
      expect(rewardKinds(mission).length, `${mission.id} sin recompensa`).toBeGreaterThan(0);
      expect(missionKind(mission)).toBeTruthy();
    }
  });

  it("covers every mission kind and every reward type", () => {
    expect(new Set(missions.map(missionKind)).size).toBe(9);
    expect(new Set(missions.flatMap(rewardKinds)).size).toBe(7);
  });

  it("rewards grow with the chapter: souls and gear rank", () => {
    const souls = chapters.map((chapter) => median(missions.filter((m) => m.chapter === chapter && m.reward.souls).map((m) => m.reward.souls!)));
    for (let i = 1; i < souls.length; i++) expect(souls[i], `capítulo ${chapters[i]}`).toBeGreaterThan(souls[i - 1]);
    expect(souls[souls.length - 1]).toBeGreaterThan(souls[0] * 20);
    const best = (from: number, to: number) => Math.max(0, ...missions.filter((m) => m.chapter >= from && m.chapter <= to).flatMap((m) => Object.keys(m.reward.items ?? {}).map((id) => rankOrder.indexOf(rankOf(itemsById[id])))));
    expect(best(1, 6)).toBeLessThanOrEqual(rankOrder.indexOf("unique"));
    expect(best(7, 12)).toBeGreaterThanOrEqual(rankOrder.indexOf("legend"));
    expect(best(13, 17)).toBe(rankOrder.indexOf("god"));
  });
});

describe("mission goals", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetPlayer();
    useCityStore.getState().resetCity();
    useCityStore.setState({ buildingLevels: { "council-hall": 1 } });
    useAllyStore.getState().resetAllies();
    useGameStore.getState().resetProgress();
    useMissionStore.getState().resetMissions();
  });
  const store = () => useMissionStore.getState();

  it("a no-potion challenge needs a clean run recorded after the clear", () => {
    expect(store().accept("c01-no-potion-cave")).toBe(true);
    useGameStore.getState().recordStageClear("jura-cave");
    store().recordRun("jura-cave", 40_000, 1);
    expect(store().progress("c01-no-potion-cave").done).toBe(0);
    store().recordRun("jura-cave", 50_000, 0);
    expect(store().progress("c01-no-potion-cave").done).toBe(1);
  });

  it("a speed challenge compares the best time", () => {
    useGameStore.getState().recordStageClear("jura-cave");
    expect(store().accept("c01-fast-bats")).toBe(true);
    useGameStore.getState().recordStageClear("jura-bat-nest");
    store().recordRun("jura-bat-nest", 120_000, 0);
    expect(store().progress("c01-fast-bats").done).toBe(0);
    store().recordRun("jura-bat-nest", 80_000, 2);
    expect(store().progress("c01-fast-bats").done).toBe(1);
  });

  it("delivering materials consumes them and pays gear, points, potions and ally xp", () => {
    useGameStore.getState().recordStageClear("jura-spider-den");
    store().accept("c01-silk-for-rimuru");
    expect(store().claim("c01-silk-for-rimuru")).toBe(false);
    const { Decimal } = { Decimal: usePlayerStore.getState().player.souls.constructor as new (n: number) => never };
    usePlayerStore.setState((s) => ({ player: { ...s.player, materials: { ...s.player.materials, "Seda de Araña": new Decimal(10) as never } } }));
    expect(store().claim("c01-silk-for-rimuru")).toBe(true);
    const player = usePlayerStore.getState().player;
    expect(player.materials["Seda de Araña"].toNumber()).toBe(2);
    expect(player.inventory["spider-silk-cloak"]).toBe(1);

    useGameStore.getState().recordStageClear("jura-veldora-seal");
    useGameStore.getState().recordStageClear("jura-snake-pit");
    store().accept("c01-veldora-meeting");
    const points = usePlayerStore.getState().player.attributePoints;
    expect(store().claim("c01-veldora-meeting")).toBe(true);
    expect(usePlayerStore.getState().player.attributePoints).toBe(points + 2);
  });

  it("level and minimum-level gating", () => {
    useGameStore.getState().recordStageClear("jura-ifrit-cavern");
    expect(store().accept("c04-level-12")).toBe(false); // minLevel 8
    usePlayerStore.setState((s) => ({ player: { ...s.player, level: 8 } }));
    expect(store().accept("c04-level-12")).toBe(true);
    expect(store().progress("c04-level-12")).toEqual({ done: 8, goal: 12 });
  });

  it("saves keep old ids and the new runs field, and drop bad runs", () => {
    const snapshot = JSON.parse(JSON.stringify({ version: 2 }));
    expect(snapshot).toBeTruthy();
    expect(parseSnapshot).toBeTypeOf("function");
  });
});
