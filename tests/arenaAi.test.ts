import { describe, expect, it } from "vitest";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import { applyBossPhases, decideAlly, decideEnemy, stepWithAi } from "../src/arena/ai";
import { arenaEnemyPower } from "../src/arena/enemyScale";
import { NORMAL_HP_EXTRA, BOSS_HP_EXTRA, BOSS_HP_MULT, normalHpMult, arenaEnemyDefs, createEnemyActor } from "../src/data/arenaEnemies";
import { enemiesById } from "../src/data/enemies";
import { toActorStats } from "../src/arena/sim";
import type { ArenaActor, ArenaInput, ArenaState } from "../src/arena/types";

const heroStats = { hp: 500, mp: 20, str: 20, mag: 5, def: 50, spd: 40 };
const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };

const hero = (patch: Partial<ArenaActor> = {}) =>
  createActor({ id: "p", side: "player", defId: "hero", stats: heroStats, x: 100, ...patch });
const arena = (actors: ArenaActor[]): ArenaState => {
  const [first, ...rest] = actors;
  return { ...createArena({ width: 3000, floorY: 400, player: first }), actors: [first, ...rest] };
};
const find = (state: ArenaState, id: string) => state.actors.find((actor) => actor.id === id)!;

describe("enemy and ally AI", () => {
  it("an enemy outside aggroRange idles and inside it moves toward the player", () => {
    const def = arenaEnemyDefs["common-slime"];
    const far = createEnemyActor("common-slime", "far", 100 + def.aggroRange + 200);
    const near = createEnemyActor("common-slime", "near", 100 + def.aggroRange - 50);
    const state = arena([hero(), far, near]);
    expect(decideEnemy(far, state)).toEqual(none);
    const moving = decideEnemy(near, state);
    expect(moving.left).toBe(true);
    expect(moving.attack).toBe(false);
  });

  it("an enemy in attackRange attacks and respects attackCooldownMs", () => {
    const def = arenaEnemyDefs["goblin-scout"];
    const enemy = createEnemyActor("goblin-scout", "g", 100 + def.attackRange - 5);
    const state = arena([hero(), enemy]);
    expect(decideEnemy(enemy, state).attack).toBe(true);

    const cooling = { ...enemy, cooldownsMs: { attack: 500 } };
    expect(decideEnemy(cooling, arena([hero(), cooling])).attack).toBe(false);

    const next = stepWithAi(state, none, 16);
    expect(find(next, "g").state).toBe("attack");
    expect(find(next, "g").cooldownsMs.attack).toBeGreaterThan(0);
    expect(find(next, "g").cooldownsMs.attack).toBeLessThanOrEqual(def.attackCooldownMs);
  });

  it("the leader wolf howls once at the start: player def -20% for 4000ms", () => {
    const boss = createEnemyActor("leader-wolf", "boss", 400);
    const start = arena([hero(), boss]);
    const howled = applyBossPhases(start);
    expect(howled.events.some((event) => event.type === "howl" && event.actorId === "boss")).toBe(true);
    expect(find(howled, "p").buffs).toEqual([{ stat: "def", multiplier: 0.8, remainingMs: 4000 }]);

    const again = applyBossPhases(howled);
    expect(find(again, "p").buffs).toHaveLength(1);

    let state = howled;
    for (let i = 0; i < 40; i += 1) state = stepArena(state, {}, 100);
    expect(find(state, "p").buffs).toHaveLength(0);
  });

  it("the howl debuff makes the boss hit harder", () => {
    const hit = (debuffed: boolean) => {
      const boss = createEnemyActor("leader-wolf", "boss", 150);
      boss.state = "attack";
      boss.stateMs = 70;
      let state = arena([hero({ stats: { ...heroStats, def: 10 } }), boss]);
      if (debuffed) state = { ...state, actors: state.actors.map((a) => (a.id === "p" ? { ...a, buffs: [{ stat: "def" as const, multiplier: 0.8, remainingMs: 4000 }] } : a)) };
      return 500 - find(stepArena(state, {}, 100), "p").hp;
    };
    expect(hit(true)).toBeGreaterThan(hit(false));
  });

  it("the leader wolf summons 2 forest wolves once at 50% hp or less", () => {
    const boss = createEnemyActor("leader-wolf", "boss", 400);
    boss.hp = boss.maxHp / 2;
    const summoned = applyBossPhases(arena([hero(), boss]));
    const wolves = summoned.actors.filter((actor) => actor.defId === "forest-wolf");
    expect(wolves).toHaveLength(2);
    expect(wolves.every((wolf) => wolf.side === "enemy")).toBe(true);
    expect(applyBossPhases(summoned).actors.filter((actor) => actor.defId === "forest-wolf")).toHaveLength(2);

    const healthy = applyBossPhases(arena([hero(), createEnemyActor("leader-wolf", "boss2", 400)]));
    expect(healthy.actors.filter((actor) => actor.defId === "forest-wolf")).toHaveLength(0);
  });

  it("createEnemyActor takes hp/def/spd from enemies.ts and sets str and mag from its level", () => {
    const boss = createEnemyActor("leader-wolf", "b", 0);
    const base = toActorStats(enemiesById["leader-wolf"].baseStats);
    expect(boss.stats).toEqual({ ...base, hp: base.hp * BOSS_HP_EXTRA * arenaEnemyDefs["leader-wolf"].hpScale! * BOSS_HP_MULT, str: arenaEnemyPower(enemiesById["leader-wolf"]), mag: arenaEnemyPower(enemiesById["leader-wolf"]) }); // hpScale solo en arena
    expect(boss.hp).toBe(600 * BOSS_HP_EXTRA * arenaEnemyDefs["leader-wolf"].hpScale! * BOSS_HP_MULT);
  });

  it("3rd difficulty round: normal hp x1.2*1.3, boss hp x1.2*1.4 (literal values, not just the constants)", () => {
    expect(BOSS_HP_EXTRA).toBeCloseTo(1.68, 10);
    expect(createEnemyActor("leader-wolf", "b", 0).hp).toBeCloseTo(600 * 1.68 * arenaEnemyDefs["leader-wolf"].hpScale! * 1.5, 6);
    expect(createEnemyActor("forest-wolf", "g", 0).hp).toBeCloseTo(createEnemyActor("forest-wolf", "g", 0).stats.hp, 6);
    expect(createEnemyActor("forest-wolf", "g", 0).hp / toActorStats(enemiesById["forest-wolf"].baseStats).hp).toBeCloseTo(1.56 * NORMAL_HP_EXTRA * (arenaEnemyDefs["forest-wolf"]?.hpScale ?? 1) * normalHpMult(enemiesById["forest-wolf"].recommendedLevel), 6);
  });

  it("6th round: normals (incl. elites) have x1.25 more hp, bosses are untouched", () => {
    expect(NORMAL_HP_EXTRA).toBe(1.25);
    const slime = createEnemyActor("common-slime", "s", 0);
    expect(slime.hp).toBeCloseTo(toActorStats(enemiesById["common-slime"].baseStats).hp * 1.56 * 1.25, 6);
    expect(createEnemyActor("leader-wolf", "b", 0).hp).toBeCloseTo(600 * 1.68 * arenaEnemyDefs["leader-wolf"].hpScale! * 1.5, 6);
  });

  it("an ally walks toward the nearest enemy and attacks when close", () => {
    const ally = createActor({ id: "a", side: "ally", defId: "goblin-clan", stats: heroStats, x: 100 });
    const enemy = createEnemyActor("common-slime", "e", 400);
    expect(decideAlly(ally, arena([hero({ x: 90 }), ally, enemy])).right).toBe(true);

    const closeEnemy = createEnemyActor("common-slime", "e2", 140);
    expect(decideAlly(ally, arena([hero({ x: 90 }), ally, closeEnemy])).attack).toBe(true);
  });

  it("no summon or howl events are added once the fight is over", () => {
    const boss = createEnemyActor("leader-wolf", "boss", 150);
    boss.hp = boss.maxHp / 2;
    const dying = hero({ hp: 0 });
    const next = stepWithAi(arena([dying, boss]), none, 16);
    expect(next.status).toBe("lost");
    expect(next.actors.filter((actor) => actor.defId === "forest-wolf")).toHaveLength(0);
    expect(next.events.some((event) => event.type === "summon" || event.type === "howl")).toBe(false);
  });
});
