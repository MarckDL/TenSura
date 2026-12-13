import { describe, expect, it } from "vitest";
import { arenaEnemyDefs } from "../src/data/arenaEnemies";
import { enemiesById } from "../src/data/enemies";
import { materialSellValues } from "../src/data/materialEconomy";
import { stages } from "../src/data/stages";
import { experienceToNextLevel, XP_DIFFICULTY } from "../src/utils/progression";
import { xpToReach } from "./helpers/xp";

const recOf = (stage: (typeof stages)[number]) => Math.max(...stage.waves.map((wave) => enemiesById[wave.enemyId].recommendedLevel));
const stageXp = (stage: (typeof stages)[number]) => stage.waves.reduce((sum, wave) => sum + wave.count * enemiesById[wave.enemyId].rewards.experience, 0);
const ids = stages.map((stage) => stage.id);
const idx = (id: string) => ids.indexOf(id);
const chapterNumbers = [...new Set(stages.map((stage) => stage.chapter))];
const survivalOrEscape = (type: string) => stages.filter((stage) => stage.objective?.type === type).map((stage) => stage.id);

describe("chronological campaign (docs/18-Cronologia-oficial.md)", () => {
  it("has 17 chapters of 4-9 stages each and at least 100 stages", () => {
    expect(chapterNumbers).toEqual(Array.from({ length: 17 }, (_, index) => index + 1));
    expect(stages.length).toBeGreaterThanOrEqual(100);
    for (const chapter of chapterNumbers) {
      const inChapter = stages.filter((stage) => stage.chapter === chapter);
      expect(inChapter.length, `chapter ${chapter}`).toBeGreaterThanOrEqual(4);
      expect(inChapter.length, `chapter ${chapter}`).toBeLessThanOrEqual(9);
      expect(new Set(inChapter.map((stage) => stage.chapterName)).size).toBe(1);
    }
  });

  it("follows the official novel order: Ifrit before the ogres, Walpurgis before Hinata, the festival tournament before the Labyrinth, the Empire after both", () => {
    const order = ["jura-cave", "jura-wolf-lair", "jura-ifrit-cavern", "jura-ogre-village", "jura-orc-lord", "carrion-phobio", "blumund-children", "falmuth-commander",
      "walpurgis-clayman", "crusade-hinata", "tournament-masayuki", "labyrinth-opening", "labyrinth-zegion", "leon-throne", "ludora-marshal", "guy-crimson", "velzard-lair", "milim-destroyer", "ivarage-awakening"];
    order.forEach((id, index) => index > 0 && expect(idx(id), id).toBeGreaterThan(idx(order[index - 1])));
    expect(stages.find((stage) => stage.id === "labyrinth-opening")!.requiresStageId).toBe("tournament-masayuki");
  });

  it("every chapter's recommended level never drops more than 2 below the previous chapter's peak, and the campaign tops out at 60", () => {
    const peaks = chapterNumbers.map((chapter) => Math.max(...stages.filter((stage) => stage.chapter === chapter).map(recOf)));
    peaks.slice(1).forEach((peak, index) => expect(peak, `chapter ${index + 2}`).toBeGreaterThanOrEqual(peaks[index] - 2));
    expect(Math.max(...peaks)).toBe(60);
    expect(Math.min(...stages.slice(-20).map(recOf))).toBeGreaterThanOrEqual(46);
  });

  it("every enemy in a stage has an arena definition, sellable materials and exactly one existing item drop", async () => {
    const { itemsById } = await import("../src/data/items");
    for (const id of new Set(stages.flatMap((stage) => stage.waves.map((wave) => wave.enemyId)))) {
      expect(arenaEnemyDefs[id], id).toBeDefined();
      for (const material of enemiesById[id].rewards.materials) expect(materialSellValues[material], `${id}: ${material}`).toBeGreaterThan(0);
      for (const item of enemiesById[id].rewards.itemIds ?? []) expect(itemsById[item], `${id}: ${item}`).toBeDefined();
    }
  });

  it("survive/escape objectives mark exactly the near-impossible or non-kill events, with a reachable goal", () => {
    expect(survivalOrEscape("survive")).toEqual(["jura-veldora-seal", "jura-goblin-rescue", "jura-wolf-night", "shizu-flames", "jura-treyni-grove", "gazel-trial", "charybdis-maw", "falmuth-barrier", "falmuth-razed",
      "walpurgis-milim", "crusade-hinata", "luminus-queen", "festival-sabotage", "labyrinth-opening", "labyrinth-veldora", "ruminas-concert", "ivarage-awakening"]);
    expect(survivalOrEscape("escape")).toEqual(["jura-dwargon-road", "falmuth-ambush", "velgrynd-clash", "guy-crimson", "milim-destroyer"]);
    for (const stage of stages) if (stage.objective?.type === "escape") expect(stage.objective.exitX).toBeLessThan(stage.width);
  });

  it("the canon bosses carry their own skill, and Hinata still uses Disintegrate", () => {
    for (const id of ["clayman", "hinata", "ludora-marshal", "leon", "luminus", "velzard", "milim", "guy-crimson", "hinata-ambush", "veldora-guardian", "velgrynd", "ivarage", "milim-walpurgis"]) expect(arenaEnemyDefs[id].skills?.length, id).toBeGreaterThan(0);
    expect(arenaEnemyDefs.hinata.skills![0].id).toBe("enemy-disintegrate");
  });

  it("uses ranged enemies and several IA behaviours so the fights are not just chasing", () => {
    const defs = stages.flatMap((stage) => stage.waves.map((wave) => arenaEnemyDefs[wave.enemyId]));
    expect(defs.some((def) => def.kite && def.skills?.length)).toBe(true);
    for (const key of ["evade", "retreat", "windup", "combo", "pattern", "charge"] as const) expect(defs.some((def) => def[key]), key).toBe(true);
  });
});

describe("capítulos ampliados (3, 5, 8 y 17)", () => {
  it("tienen 6-8 etapas y usan enemigos propios con forma y habilidad propias", () => {
    const count = (chapter: number) => stages.filter((stage) => stage.chapter === chapter).length;
    for (const chapter of [3, 5, 8, 17]) { expect(count(chapter), `cap ${chapter}`).toBeGreaterThanOrEqual(6); expect(count(chapter)).toBeLessThanOrEqual(8); }
    for (const id of ["wolf-stalker", "wolf-howler", "ogre-shaman", "orc-archer", "guild-brawler", "guild-ranger", "kabal", "seraph-archer", "chaos-spawn"]) {
      expect(stages.some((stage) => stage.waves.some((wave) => wave.enemyId === id)), id).toBe(true);
      expect(enemiesById[id].rewards.experience, id).toBeGreaterThan(0);
    }
    expect(arenaEnemyDefs["wolf-howler"].skills?.[0].id).toBe("howler-roar");
    expect(arenaEnemyDefs["orc-archer"].kite).toBeDefined();
    expect(arenaEnemyDefs["chaos-spawn"].shape.kind).toBe("wyvern");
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

describe("experience pacing (100·n²·XP_DIFFICULTY per level)", () => {
  it("the curve is XP_DIFFICULTY·100·n² and a level costs more than the previous one", () => {
    expect(experienceToNextLevel(10).toNumber()).toBe(XP_DIFFICULTY * 100 * 10 ** 2);
    expect(xpToReach(5)).toBe(XP_DIFFICULTY * (100 + 400 + 900 + 1600));
    expect(experienceToNextLevel(6).gt(experienceToNextLevel(5))).toBe(true);
  });

  it("one clear of a stage gives a real slice (12 %-120 %) of the level its enemies recommend, so levelling takes several runs", () => {
    const rows = stages.map((stage) => ({ stage: stage.id, rec: recOf(stage), xp: stageXp(stage), perLevel: experienceToNextLevel(recOf(stage)).toNumber() }));
    console.table(rows.map((row) => ({ ...row, ratio: Number((row.xp / row.perLevel).toFixed(2)) })));
    for (const row of rows) {
      expect(row.xp / row.perLevel, row.stage).toBeGreaterThanOrEqual(0.12); // 4.ª ronda: XP_DIFFICULTY x1,2 bajó el mínimo de 0,15 a 0,125 (carrillon-throne 0,135)
      expect(row.xp / row.perLevel, row.stage).toBeLessThanOrEqual(1.2 + 3 * Number(row.rec <= 2)); // los dos primeros niveles son baratos
    }
  });

  it("clearing the whole campaign once does not make you the recommended level of its last stage", () => {
    const total = stages.reduce((sum, stage) => sum + stageXp(stage), 0);
    let level = 1;
    while (xpToReach(level + 1) <= total) level++;
    expect(XP_DIFFICULTY).toBeCloseTo(1.3 * 1.2, 10); // 4.ª ronda: subir de nivel cuesta otro x1,2
    expect(level).toBeLessThanOrEqual(52); // con x1,3 llegaba al ~53
    expect(level).toBeLessThan(Math.max(...stages.map(recOf)) - 3); // 4.ª ronda (XP x1,2): un solo recorrido llega a ~nivel 50, unos 10 por debajo de la última etapa (antes ~4): el resto se gana repitiendo (la XP de los capítulos 11+ es 6·L² normal / 21·L² jefe para compensar las ~100 etapas)
  });
});
