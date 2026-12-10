import { describe, expect, it } from "vitest";
import { arenaEnemyDefs } from "../src/data/arenaEnemies";
import { enemiesById } from "../src/data/enemies";
import { materialSellValues } from "../src/data/materialEconomy";
import { stages } from "../src/data/stages";
import { experienceToNextLevel } from "../src/utils/progression";
import { xpToReach } from "./helpers/xp";

const recOf = (stage: (typeof stages)[number]) => Math.max(...stage.waves.map((wave) => enemiesById[wave.enemyId].recommendedLevel));
const stageXp = (stage: (typeof stages)[number]) => stage.waves.reduce((sum, wave) => sum + wave.count * enemiesById[wave.enemyId].rewards.experience, 0);
const newChapters = [8, 9, 10];
const endgameChapters = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

describe("chapters 8-10 after the Orc Lord", () => {
  const added = stages.filter((stage) => newChapters.includes(stage.chapter));

  it("are three chapters of 3 stages each, a linear chain from the Orc Lord, ending in a lone boss", () => {
    expect([...new Set(added.map((stage) => stage.chapter))]).toEqual(newChapters);
    for (const chapter of newChapters) {
      const inChapter = added.filter((stage) => stage.chapter === chapter);
      expect(inChapter).toHaveLength(3);
      expect(new Set(inChapter.map((stage) => stage.chapterName)).size).toBe(1);
      const boss = inChapter[inChapter.length - 1];
      expect(boss.waves).toHaveLength(1);
      expect(enemiesById[boss.waves[0].enemyId].kind).toBe("boss");
    }
    expect(added[0].requiresStageId).toBe("jura-orc-lord");
    expect(stages.indexOf(added[0])).toBe(stages.findIndex((stage) => stage.id === "jura-orc-lord") + 1);
  });

  it("have recommended levels 19-30, rising stage after stage, and the boss is the top of its chapter", () => {
    const recs = added.map(recOf);
    expect(Math.min(...recs)).toBeGreaterThanOrEqual(19);
    expect(Math.max(...recs)).toBe(30);
    recs.slice(1).forEach((rec, index) => expect(rec, added[index + 1].id).toBeGreaterThanOrEqual(recs[index]));
    for (const chapter of newChapters) {
      const inChapter = added.filter((stage) => stage.chapter === chapter);
      expect(recOf(inChapter[2])).toBeGreaterThan(recOf(inChapter[1]) - 1);
    }
  });

  it("their new enemies have an arena definition with the shapes the renderer knows, and their drops have a sell value", () => {
    const ids = [...new Set(added.flatMap((stage) => stage.waves.map((wave) => wave.enemyId)))];
    for (const id of ids) {
      expect(arenaEnemyDefs[id], id).toBeDefined();
      for (const material of enemiesById[id].rewards.materials) expect(materialSellValues[material], `${id}: ${material}`).toBeGreaterThan(0);
    }
    expect(ids.length).toBeGreaterThanOrEqual(10);
  });

  it("use ranged enemies and several IA behaviours so the fights are not just chasing", () => {
    const defs = added.flatMap((stage) => stage.waves.map((wave) => arenaEnemyDefs[wave.enemyId]));
    expect(defs.some((def) => def.kite && def.skills?.length)).toBe(true);
    for (const key of ["evade", "retreat", "windup", "combo", "pattern", "charge"] as const) expect(defs.some((def) => def[key]), key).toBe(true);
  });
});

describe("chapters 11-20 (late game, levels 31-60)", () => {
  const late = stages.filter((stage) => endgameChapters.includes(stage.chapter));

  it("are ten chapters of 3 stages, a linear chain after the Labyrinth, each ending in a lone boss", () => {
    expect([...new Set(late.map((stage) => stage.chapter))]).toEqual(endgameChapters);
    expect(late[0].requiresStageId).toBe("labyrinth-zegion");
    for (const chapter of endgameChapters) {
      const inChapter = late.filter((stage) => stage.chapter === chapter);
      expect(inChapter, `chapter ${chapter}`).toHaveLength(3);
      expect(new Set(inChapter.map((stage) => stage.chapterName)).size).toBe(1);
      const last = inChapter[2];
      expect(last.waves).toHaveLength(1);
      expect(enemiesById[last.waves[0].enemyId].kind).toBe("boss");
    }
  });

  it("have rising recommended levels 31-60 and the boss is the peak of its chapter", () => {
    const recs = late.map(recOf);
    expect(Math.min(...recs)).toBeGreaterThanOrEqual(31);
    expect(Math.max(...recs)).toBe(60);
    recs.slice(1).forEach((rec, index) => expect(rec, late[index + 1].id).toBeGreaterThanOrEqual(recs[index]));
  });

  it("every enemy has an arena definition, sellable materials and an existing item drop", async () => {
    const { itemsById } = await import("../src/data/items");
    for (const id of new Set(late.flatMap((stage) => stage.waves.map((wave) => wave.enemyId)))) {
      expect(arenaEnemyDefs[id], id).toBeDefined();
      for (const material of enemiesById[id].rewards.materials) expect(materialSellValues[material], `${id}: ${material}`).toBeGreaterThan(0);
      for (const item of enemiesById[id].rewards.itemIds ?? []) expect(itemsById[item], `${id}: ${item}`).toBeDefined();
    }
  });

  it("the near-impossible bosses use survive/escape objectives with a reachable goal; the rest must be defeated", () => {
    const objectives = Object.fromEntries(late.filter((stage) => stage.objective).map((stage) => [stage.id, stage.objective]));
    expect(objectives).toEqual({
      "crusade-hinata": { type: "survive", seconds: 90 },
      "luminus-queen": { type: "survive", seconds: 100 },
      "milim-destroyer": { type: "escape", exitX: 4150 },
      "guy-crimson": { type: "escape", exitX: 4350 },
    });
    for (const stage of late) if (stage.objective?.type === "escape") expect(stage.objective.exitX).toBeLessThan(stage.width);
  });

  it("the bosses carry their own skill and the lethal ones are the survive/escape fights", () => {
    for (const id of ["clayman", "hinata", "carrillon", "ludora-marshal", "leon", "roy-valentine", "luminus", "velzard", "milim", "guy-crimson"]) expect(arenaEnemyDefs[id].skills?.length, id).toBeGreaterThan(0);
    expect(arenaEnemyDefs.hinata.skills![0].id).toBe("enemy-disintegrate");
  });
});

describe("elites", () => {
  const elites = Object.keys(enemiesById).filter((id) => id.endsWith("-elite"));

  it("exist for five species, are tougher than the base, reward more and keep the base level", () => {
    expect(elites).toHaveLength(5);
    for (const id of elites) {
      const base = enemiesById[id.replace("-elite", "")];
      const elite = enemiesById[id];
      expect(elite.recommendedLevel).toBe(base.recommendedLevel);
      expect(elite.baseStats.hp.gt(base.baseStats.hp)).toBe(true);
      expect(elite.baseStats.def.gt(base.baseStats.def)).toBe(true);
      expect(elite.rewards.experience).toBeGreaterThan(base.rewards.experience * 2);
      expect(elite.name).toContain("Élite");
      expect(arenaEnemyDefs[id].damagePerk).toBeGreaterThan(0);
      const baseDef = arenaEnemyDefs[base.id];
      const differs = (["skills", "retreat", "combo", "evade", "charge", "rally"] as const).some((key) => JSON.stringify(arenaEnemyDefs[id][key]) !== JSON.stringify(baseDef[key]));
      expect(differs, `${id} has an extra skill or behaviour`).toBe(true);
    }
  });

  it("show up only a few at a time in the late waves of a stage", () => {
    for (const stage of stages) {
      const eliteCount = stage.waves.filter((wave) => elites.includes(wave.enemyId)).reduce((sum, wave) => sum + wave.count, 0);
      const total = stage.waves.reduce((sum, wave) => sum + wave.count, 0);
      if (eliteCount > 0) {
        expect(stages.indexOf(stage), stage.id).toBeGreaterThanOrEqual(stages.findIndex((s) => s.id === "jura-ogre-village"));
        expect(eliteCount / total, stage.id).toBeLessThanOrEqual(0.2);
        expect(elites.includes(stage.waves[0].enemyId), `${stage.id} does not open with an elite`).toBe(false);
      }
    }
    expect(stages.filter((stage) => stage.waves.some((wave) => elites.includes(wave.enemyId))).length).toBeGreaterThanOrEqual(5);
  });
});

describe("experience pacing (100·n² per level)", () => {
  it("the curve is 100·n² and a level costs more than the previous one", () => {
    expect(experienceToNextLevel(10).toNumber()).toBe(10_000);
    expect(xpToReach(5)).toBe(100 + 400 + 900 + 1600);
  });

  it("one clear of a stage gives a real slice (15 %-120 %) of the level its enemies recommend, so levelling takes several runs", () => {
    const rows = stages.map((stage) => ({ stage: stage.id, rec: recOf(stage), xp: stageXp(stage), perLevel: experienceToNextLevel(recOf(stage)).toNumber() }));
    console.table(rows.map((row) => ({ ...row, ratio: Number((row.xp / row.perLevel).toFixed(2)) })));
    for (const row of rows) {
      expect(row.xp / row.perLevel, row.stage).toBeGreaterThanOrEqual(0.15);
      expect(row.xp / row.perLevel, row.stage).toBeLessThanOrEqual(1.2 + 3 * Number(row.rec <= 2)); // los dos primeros niveles son baratos
    }
  });

  it("clearing the whole campaign once does not make you the recommended level of its last stage", () => {
    const total = stages.reduce((sum, stage) => sum + stageXp(stage), 0);
    let level = 1;
    while (xpToReach(level + 1) <= total) level++;
    expect(level).toBeLessThan(Math.max(...stages.map(recOf)) - 3); // un solo recorrido deja unos 4 niveles por debajo de la última etapa: el resto se gana repitiendo
  });
});
