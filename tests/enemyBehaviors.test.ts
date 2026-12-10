import { describe, expect, it } from "vitest";
import { applyBossPhases, applyEnemySpecials, decideEnemy, stepWithAi } from "../src/arena/ai";
import { createActor, createArena } from "../src/arena/sim";
import { arenaEnemyDefs, createEnemyActor } from "../src/data/arenaEnemies";
import { enemiesById } from "../src/data/enemies";
import { skillsById } from "../src/data/skills";
import { stages } from "../src/data/stages";
import type { ArenaActor, ArenaInput, ArenaState } from "../src/arena/types";

const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const hero = (patch: Partial<ArenaActor> = {}) =>
  createActor({ id: "p", side: "player", defId: "hero", stats: { hp: 5000, mp: 100, str: 10, mag: 10, def: 10, spd: 40 }, x: 100, ...patch });
const world = (...foes: ArenaActor[]): ArenaState => {
  const player = hero();
  return { ...createArena({ width: 3000, floorY: 400, player }), actors: [player, ...foes] };
};
const find = (state: ArenaState, id: string) => state.actors.find((actor) => actor.id === id)!;

describe("kiting ranged enemy (Hell Moth)", () => {
  it("shoots a debuffing dust from range, backs off when too close and melees when cornered", () => {
    const def = arenaEnemyDefs["hell-moth"];
    const shooter = createEnemyActor("hell-moth", "m", 100 + 300);
    expect(decideEnemy(shooter, world(shooter)).skillSlot).toBe(0);
    const next = stepWithAi(world(shooter), none, 50);
    expect(next.projectiles.some((shot) => shot.debuff?.stat === "def")).toBe(true);

    const close = { ...createEnemyActor("hell-moth", "m2", 100 + def.kite!.minPx - 40), cooldownsMs: { [def.skills![0].id]: 1000 } };
    const retreat = decideEnemy(close, world(close));
    expect(retreat.right).toBe(true);
    expect(retreat.left).toBe(false);

    const cornered = { ...close, x: 3000 };
    const state = world(cornered);
    state.actors[0] = hero({ x: 2980 });
    expect(decideEnemy(cornered, state).attack).toBe(true);
  });
});

describe("charge with telegraph (Ogre)", () => {
  it("winds up standing still, then rushes faster and hits harder, then waits for its cooldown", () => {
    const charge = arenaEnemyDefs.ogre.charge!;
    const ogre = createEnemyActor("ogre", "o", 100 + 300);
    const started = applyEnemySpecials(world(ogre));
    const winding = find(started, "o");
    expect(winding.cooldownsMs["charge-run"]).toBe(charge.telegraphMs + charge.runMs);
    expect(winding.buffs.some((buff) => buff.stat === "spd" && buff.multiplier === charge.speedMult)).toBe(true);
    expect(decideEnemy(winding, started)).toEqual(none);

    const rushing = { ...winding, cooldownsMs: { ...winding.cooldownsMs, "charge-run": charge.runMs / 2 } };
    expect(decideEnemy(rushing, { ...started, actors: [started.actors[0], rushing] }).left).toBe(true);

    const again = applyEnemySpecials(started);
    expect(find(again, "o").buffs).toHaveLength(winding.buffs.length);

    const tooClose = createEnemyActor("ogre", "o2", 100 + charge.minPx - 50);
    expect(find(applyEnemySpecials(world(tooClose)), "o2").cooldownsMs["charge-run"]).toBeUndefined();
  });

  it("closes the distance faster than a normal walk", () => {
    const travelled = (charging: boolean) => {
      const ogre = createEnemyActor("ogre", "e", 100 + 380);
      const start = world(charging ? { ...ogre, cooldownsMs: { "charge-run": arenaEnemyDefs.ogre.charge!.runMs }, buffs: [{ stat: "spd", multiplier: arenaEnemyDefs.ogre.charge!.speedMult, remainingMs: 800 }] } : ogre);
      let state = start;
      for (let i = 0; i < 5; i += 1) state = stepWithAi(state, none, 100);
      return 480 - find(state, "e").x;
    };
    expect(travelled(true)).toBeGreaterThan(travelled(false) * 1.4);
  });
});

describe("debuff on hit (Black Snake)", () => {
  it("poisons the target it hits (def down), once per hit", () => {
    const snake = createEnemyActor("black-snake", "s", 130);
    snake.state = "attack";
    snake.stateMs = 70;
    const next = stepWithAi(world(snake), none, 100);
    const debuffs = find(next, "p").buffs.filter((buff) => buff.stat === "def" && buff.multiplier < 1);
    expect(debuffs).toHaveLength(1);
    expect(debuffs[0].multiplier).toBe(arenaEnemyDefs["black-snake"].onHitDebuff!.multiplier);
  });
});

describe("rally support (Orc Officer)", () => {
  it("raises the strength of nearby orcs once per cooldown and not of far ones or the player", () => {
    const officer = createEnemyActor("orc-officer", "off", 500);
    const near = createEnemyActor("orc-soldier", "near", 550);
    const far = createEnemyActor("orc-soldier", "far", 2500);
    const other = createEnemyActor("forest-wolf", "wolf", 540);
    const state = applyEnemySpecials(world(officer, near, far, other));
    const str = (id: string) => find(state, id).buffs.filter((buff) => buff.stat === "str");
    expect(str("near")).toHaveLength(1);
    expect(str("far")).toHaveLength(0);
    expect(str("wolf")).toHaveLength(0);
    expect(find(state, "p").buffs).toHaveLength(0);
    expect(str("near")).toHaveLength(1);
    expect(str("near")[0].multiplier).toBe(arenaEnemyDefs["orc-officer"].rally!.buffs[0].multiplier);
    expect(find(applyEnemySpecials(state), "near").buffs).toHaveLength(1);
  });

  it("can also heal allies", () => {
    const original = arenaEnemyDefs["orc-officer"];
    arenaEnemyDefs["orc-officer"] = { ...original, rally: { ...original.rally!, healPct: 0.2 } };
    try {
      const officer = createEnemyActor("orc-officer", "off", 500);
      const hurt = { ...createEnemyActor("orc-soldier", "hurt", 550) };
      hurt.hp = hurt.maxHp / 2;
      expect(find(applyEnemySpecials(world(officer, hurt)), "hurt").hp).toBeCloseTo(hurt.maxHp * 0.7);
    } finally {
      arenaEnemyDefs["orc-officer"] = original;
    }
  });
});

describe("data-driven boss phases", () => {
  const phased = Object.values(arenaEnemyDefs).filter((def) => def.phases?.length);

  it("every phase fires once when the boss drops under its threshold, summoning and/or buffing", () => {
    expect(phased.map((def) => def.enemyId)).toEqual(expect.arrayContaining(["giant-black-spider", "gabil", "orc-general", "leader-wolf", "ifrit", "geld"]));
    for (const def of phased) {
      for (const phase of def.phases!) {
        const boss = createEnemyActor(def.enemyId, "b", 500);
        const healthy = applyBossPhases(world(boss));
        expect(find(healthy, "b").flags[phase.flag], `${def.enemyId} ${phase.flag}`).toBeFalsy();
        const hurt = { ...boss, hp: boss.maxHp * phase.hpBelow - 1 };
        const once = applyBossPhases(world(hurt));
        const after = find(once, "b");
        expect(after.flags[phase.flag], `${def.enemyId} ${phase.flag}`).toBe(true);
        if (phase.summon) expect(once.actors.filter((actor) => actor.defId === phase.summon!.enemyId && actor.side === "enemy")).toHaveLength(phase.summon.count);
        if (phase.buffs) for (const buff of phase.buffs) expect(after.buffs.some((b) => b.stat === buff.stat && b.multiplier === buff.multiplier)).toBe(true);
        const twice = applyBossPhases(once);
        expect(twice.actors).toHaveLength(once.actors.length);
        expect(find(twice, "b").buffs).toHaveLength(after.buffs.length);
      }
    }
  });
});

describe("new story bosses", () => {
  const bosses = [
    { id: "giant-black-spider", stage: "jura-spider-boss", chapter: 1, level: 4 },
    { id: "gabil", stage: "jura-lizard-chief", chapter: 6, level: 9 },
    { id: "orc-general", stage: "jura-orc-general", chapter: 6, level: 13 },
  ];

  it("exist as boss enemies with a skill, an item and materials, each as a lone boss stage of its chapter", () => {
    for (const { id, stage, chapter, level } of bosses) {
      const enemy = enemiesById[id];
      expect(enemy.kind).toBe("boss");
      expect(enemy.recommendedLevel).toBe(level);
      expect(enemy.rewards.materials.length).toBeGreaterThan(0);
      enemy.rewards.skillIds.forEach((skillId) => expect(skillsById[skillId], skillId).toBeDefined());
      const index = stages.findIndex((entry) => entry.id === stage);
      expect(stages[index].chapter).toBe(chapter);
      expect(stages[index].waves).toEqual([{ enemyId: id, count: 1 }]);
      expect(stages[index + 1]?.chapter ?? chapter + 1).toBeGreaterThanOrEqual(chapter); // Gabil y el general ya no cierran capítulo: el Desastre Orco II termina con el Orc Lord
    }
  });
});
