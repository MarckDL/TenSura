import { describe, expect, it } from "vitest";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import { stepWithAi } from "../src/arena/ai";
import { createStageRun, objectiveLabel, stepStage } from "../src/arena/stage";
import { enemiesById } from "../src/data/enemies";
import { createEnemyActor } from "../src/data/arenaEnemies";
import { BOSS_DAMAGE_EXTRA, FINAL_BOSS_TUNING, ENEMY_DAMAGE_EXTRA, biteFraction, enemyDamageFloor, REGEN_HURT_FACTOR } from "../src/arena/enemyScale";
import type { StageDef } from "../src/data/stages";
import type { ArenaActor, ArenaInput, ArenaState } from "../src/arena/types";

const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const tank = (patch: Partial<ArenaActor> = {}) =>
  createActor({ id: "player", side: "player", defId: "hero", stats: { hp: 340, mp: 100, str: 20, mag: 5, def: 171, spd: 40 }, x: 100, perks: { level: 25 }, ...patch });
const duel = (foe: ArenaActor, player = tank()): ArenaState => ({ ...createArena({ width: 3000, floorY: 400, player }), actors: [player, foe] });
const bite = (foe: ArenaActor, player = tank()) => {
  let state = duel({ ...foe, x: player.x + 30, facing: -1, state: "attack", stateMs: 0 }, player);
  state = stepArena(stepArena(state, {}, 100), {}, 100); // el golpe sale a los 120 ms
  return state.actors[0];
};

describe("suelo de daño enemigo -> jugador", () => {
  it("a DEF 171 tank at level 25 still loses at least the floor to a level-30 enemy (normal and boss)", () => {
    const normal = createEnemyActor("beastman-berserker", "n", 0, 25);
    const boss = createEnemyActor("phobio", "b", 0, 25);
    for (const foe of [normal, boss]) {
      const lost = 340 - bite(foe).hp;
      expect(lost, foe.defId).toBeGreaterThanOrEqual(Math.floor(enemyDamageFloor(foe, tank(), "physical")));
      expect(lost, foe.defId).toBeGreaterThan(8);
    }
    expect(enemyDamageFloor(boss, tank(), "physical")).toBeGreaterThan(enemyDamageFloor(normal, tank(), "physical"));
  });

  it("floor is 35 % of the nominal bite x1,2 (45 % x1,6 boss, 3rd difficulty round), halved by resistance at most and capped at 25 % of max HP", () => {
    const berserker = enemiesById["beastman-berserker"];
    const phobio = enemiesById.phobio;
    const foe = createEnemyActor("beastman-berserker", "n", 0, berserker.recommendedLevel);
    const p = tank({ perks: { level: berserker.recommendedLevel } });
    const full = enemyDamageFloor(foe, p, "physical");
    expect(full).toBeCloseTo(0.35 * biteFraction(berserker, 0) * 340 * ENEMY_DAMAGE_EXTRA, 5);
    expect(enemyDamageFloor(foe, tank({ perks: { level: berserker.recommendedLevel }, resistances: { physical: 0.9 } }), "physical")).toBeCloseTo(full / 2, 5);
    expect(enemyDamageFloor(foe, tank({ perks: { level: berserker.recommendedLevel }, resistances: { physical: 0.2 } }), "physical")).toBeCloseTo(full * 0.8, 5);
    expect(enemyDamageFloor(createEnemyActor("phobio", "b", 0, phobio.recommendedLevel), tank({ perks: { level: phobio.recommendedLevel } }), "physical")).toBeCloseTo(0.45 * biteFraction(phobio, 0) * 340 * BOSS_DAMAGE_EXTRA * FINAL_BOSS_TUNING.phobio.damage, 5); // 4.ª ronda: Phobio x1,1 de daño
    expect(enemyDamageFloor({ ...foe, perks: { damage: 0.2, playerLevel: berserker.recommendedLevel } }, p, "physical")).toBeCloseTo(full * 0.45 / 0.35, 5);
    expect(enemyDamageFloor(foe, tank({ perks: { level: berserker.recommendedLevel }, maxHp: 1e6, stats: { hp: 340, mp: 0, str: 0, mag: 0, def: 0, spd: 0 } }), "physical")).toBeLessThanOrEqual(0.25 * 1e6);
    expect(enemyDamageFloor({ defId: "no-existe", perks: {} }, p, "physical")).toBe(0);
  });

  it("stays easy far above level through the level rule, not through DEF", () => {
    const foe = createEnemyActor("common-slime", "s", 0, 25);
    const weak = enemyDamageFloor(foe, tank(), "physical");
    expect(weak).toBeLessThan(0.4 * 0.35 * 0.1161 * 340 * ENEMY_DAMAGE_EXTRA); // un par (nivel efectivo 9) pegaría 0,35 x 11,6 % de la vida; aquí menos de 40 % de eso
    // la DEF no cambia el suelo: solo el nivel
    expect(enemyDamageFloor(foe, tank({ stats: { hp: 340, mp: 0, str: 0, mag: 0, def: 1, spd: 0 } }), "physical")).toBe(weak);
  });

  it("does not floor hits against enemies or allies", () => {
    const foe = createEnemyActor("phobio", "b", 0, 25);
    const ally = createActor({ id: "a", side: "ally", defId: "x", stats: { hp: 340, mp: 0, str: 0, mag: 0, def: 5000, spd: 0 }, x: 130 });
    const state = stepArena({ ...duel({ ...foe, x: 100, facing: 1, state: "attack", stateMs: 0 }, tank()), actors: [ally, { ...foe, x: 100, facing: 1, state: "attack", stateMs: 0 }] }, {}, 130);
    expect(state.actors[0].hp).toBe(340);
  });
});

describe("regeneración y robo de vida del jugador", () => {
  const regenOver = (hurt: number, foeId = "phobio") => {
    const p = tank({ regenPctPerSec: 0.1, hp: 100, perks: { level: 10 }, cooldownsMs: hurt ? { hurt } : {} });
    const state = stepArena(duel({ ...createEnemyActor(foeId, "f", 0, 10), x: 2500 }, p), {}, 100);
    return state.actors[0].hp - 100;
  };
  it("regenerates slower for 3 s after taking damage", () => {
    expect(regenOver(2000)).toBeCloseTo(regenOver(0) * REGEN_HURT_FACTOR, 5);
  });
  it("a hit starts the cooldown", () => {
    expect(bite(createEnemyActor("phobio", "b", 0, 25)).cooldownsMs.hurt).toBeGreaterThan(2000);
  });
  it("scales with the enemy's level: vs a trivial enemy it heals less (min 50 %)", () => {
    expect(regenOver(0, "common-slime")).toBeCloseTo(regenOver(0) / 2, 5);
  });
  it("lifesteal per hit is capped and scaled by the foe's level", () => {
    const hit = (foeId: string) => {
      const p = tank({ hp: 10, stats: { hp: 340, mp: 0, str: 5000, mag: 0, def: 0, spd: 0 }, perks: { level: 10, lifesteal: 1 }, state: "attack", stateMs: 0 });
      const foe = { ...createEnemyActor(foeId, "f", 130, 10), hp: 1e9, maxHp: 1e9 };
      return stepArena(stepArena(duel(foe, p), {}, 100), {}, 100).actors[0].hp - 10;
    };
    expect(hit("phobio")).toBeCloseTo(340 * 0.06, 5);
    expect(hit("common-slime")).toBeLessThanOrEqual(340 * 0.06);
    const small = (foeId: string) => {
      const p = tank({ hp: 10, stats: { hp: 340, mp: 0, str: 100, mag: 0, def: 0, spd: 0 }, perks: { level: 10, lifesteal: 0.01 }, state: "attack", stateMs: 0 });
      const foe = { ...createEnemyActor(foeId, "f", 130, 10), hp: 1e9, maxHp: 1e9, resistances: {}, stats: { ...createEnemyActor(foeId, "f", 0).stats, def: 0 } };
      return stepArena(stepArena(duel(foe, p), {}, 100), {}, 100).actors[0].hp - 10;
    };
    expect(small("common-slime")).toBeCloseTo(small("phobio") * 0.5, 5);
  });
});

describe("objetivos de etapa", () => {
  const stage = (objective: StageDef["objective"]): StageDef => ({ id: "t", name: "t", width: 2000, chapter: 1, chapterName: "t", waves: [{ enemyId: "phobio", count: 1 }], objective });
  const run = (objective: StageDef["objective"], player = tank({ stats: { hp: 1e6, mp: 0, str: 0, mag: 0, def: 1e6, spd: 40 } })) => createStageRun(stage(objective), player);
  const advance = (r: ReturnType<typeof run>, ms: number, input = none) => { for (let t = 0; t < ms; t += 16) r = stepStage(r, input, 16); return r; };

  it("survive: wins after N seconds alive, not before; the boss is still there", () => {
    let r = advance(run({ type: "survive", seconds: 5 }), 4800);
    expect(r.arena.status).toBe("running");
    expect(objectiveLabel(r)).toMatch(/Sobrevive: [1-9] s/);
    r = advance(r, 400);
    expect(r.arena.status).toBe("won");
    expect(r.arena.actors.some((a) => a.side === "enemy" && a.hp > 0)).toBe(true);
  });
  it("survive: dying before the time is a loss", () => {
    const r = advance(run({ type: "survive", seconds: 600 }, tank({ hp: 1, stats: { hp: 340, mp: 0, str: 0, mag: 0, def: 0, spd: 0 } })), 20000);
    expect(r.arena.status).toBe("lost");
  });
  it("escape: wins on reaching exitX, not before", () => {
    let r = run({ type: "escape", exitX: 400 }, tank({ x: 100, stats: { hp: 1e6, mp: 0, str: 0, mag: 0, def: 1e6, spd: 100 } }));
    r = advance(r, 400, { ...none, right: true });
    expect(r.arena.status).toBe("running");
    expect(objectiveLabel(r)).toMatch(/Huye/);
    r = advance(r, 1500, { ...none, right: true });
    expect(r.arena.status).toBe("won");
  });
  it("default objective (undefined/defeat) keeps the old rule and shows no label", () => {
    expect(objectiveLabel(run(undefined))).toBe("");
    expect(advance(run({ type: "defeat" }), 5000).arena.status).toBe("running");
  });
});
