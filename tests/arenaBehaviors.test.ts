import { describe, expect, it } from "vitest";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import { decideEnemy, stepWithAi } from "../src/arena/ai";
import { behaviorInput, heavySlot, patternStep, roll } from "../src/arena/aiExtras";
import { createStageRun, spawnWave, stepStage } from "../src/arena/stage";
import { arenaEnemyDefs, createEnemyActor, type ArenaEnemyDef } from "../src/data/arenaEnemies";
import { stages } from "../src/data/stages";
import { buildPlayerActor } from "../src/arena/fromPlayer";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { xpToReach } from "./helpers/xp";
import type { ArenaActor, ArenaInput, ArenaState, Projectile } from "../src/arena/types";

const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const hero = (patch: Partial<ArenaActor> = {}) =>
  createActor({ id: "p", side: "player", defId: "hero", stats: { hp: 5000, mp: 20, str: 20, mag: 5, def: 50, spd: 40 }, x: 100, ...patch });
const world = (...actors: ArenaActor[]): ArenaState => ({ ...createArena({ width: 3000, floorY: 400, player: hero() }), actors: [hero(), ...actors] });
const find = (state: ArenaState, id: string) => state.actors.find((actor) => actor.id === id)!;
const shot = (id: string, x: number): Projectile => ({ id, ownerId: "p", x, y: 400, vx: 600, damage: 5, element: "physical", ttlMs: 1500 });

// Registra una especie de prueba con un solo comportamiento (sin tocar los datos reales).
const withDef = (id: string, patch: Partial<ArenaEnemyDef>) => {
  arenaEnemyDefs[id] = { ...arenaEnemyDefs["goblin-scout"], combos: undefined, enemyId: id, ...patch }; // sin combos: estos tests miden el comportamiento base
  return id;
};
const spawn = (defId: string, id: string, x: number): ArenaActor => ({ ...createEnemyActor("goblin-scout", id, x), defId });

describe("evade: enemies dodge the player's projectiles", () => {
  const id = withDef("t-jumper", { evade: { mode: "jump", chance: 1, cooldownMs: 3000 } });
  const incoming = (x: number) => [{ ...shot("s1", x) }];

  it("jumps when a projectile is close and about to hit, and not when it is far or already past", () => {
    const foe = spawn(id, "e", 500);
    expect(decideEnemy(foe, { ...world(foe), projectiles: incoming(400) }).jump).toBe(true);
    expect(decideEnemy(foe, { ...world(foe), projectiles: incoming(100) }).jump).toBe(false);
    expect(decideEnemy(foe, { ...world(foe), projectiles: incoming(600) }).jump).toBe(false); // ya pasó
  });

  it("actually dodges: the jump lifts it over the projectile's reach", () => {
    let state: ArenaState = { ...world(spawn(id, "e", 500)), projectiles: incoming(380) };
    let max = 0;
    for (let i = 0; i < 40 && find(state, "e").hp > 0; i++) {
      state = stepWithAi(state, none, 16);
      max = Math.max(max, 400 - find(state, "e").y);
    }
    expect(max).toBeGreaterThan(60);
  });

  it("flank mode rolls toward the player, ending behind them; roll mode rolls away; chance 0 never evades", () => {
    const flank = spawn(withDef("t-flanker", { evade: { mode: "flank", chance: 1, cooldownMs: 3000 } }), "f", 500);
    const input = decideEnemy(flank, { ...world(flank), projectiles: incoming(400) });
    expect(input).toMatchObject({ dodge: true, left: true });
    const away = spawn(withDef("t-roller", { evade: { mode: "roll", chance: 1, cooldownMs: 3000 } }), "r", 500);
    expect(decideEnemy(away, { ...world(away), projectiles: incoming(400) })).toMatchObject({ dodge: true, right: true });
    const never = spawn(withDef("t-never", { evade: { mode: "jump", chance: 0, cooldownMs: 3000 } }), "n", 500);
    expect(decideEnemy(never, { ...world(never), projectiles: incoming(400) }).jump).toBe(false);
  });

  it("respects its cooldown and ignores its own side's projectiles", () => {
    const cooling = { ...spawn(id, "c", 500), cooldownsMs: { evade: 1000 } };
    expect(decideEnemy(cooling, { ...world(cooling), projectiles: incoming(400) }).jump).toBe(false);
    const own = spawn(id, "o", 500);
    expect(decideEnemy(own, { ...world(own), projectiles: [{ ...shot("s2", 400), ownerId: "o" }] }).jump).toBe(false);
  });
});

describe("retreat: enemies back off after several hits", () => {
  const id = withDef("t-retreater", { retreat: { hits: 3, windowMs: 2000, backMs: 600, cooldownMs: 5000 } });
  const hit = (targetId: string, n: number) => Array.from({ length: n }, () => ({ type: "hit" as const, actorId: "p", targetId, amount: 1 }));

  it("only after `hits` hits inside the window, then rolls away and walks off", () => {
    let state: ArenaState = world(spawn(id, "e", 140));
    state = stepWithAi({ ...state, events: hit("e", 2) }, none, 16);
    expect(find(state, "e").cooldownsMs.retreat ?? 0).toBe(0);
    state = stepWithAi({ ...state, events: hit("e", 1) }, none, 16);
    expect(find(state, "e").cooldownsMs.retreat).toBeGreaterThan(0);
    expect(decideEnemy(find(state, "e"), state)).toMatchObject({ dodge: true, right: true });
  });

  it("hits outside the window do not add up, and it cannot retreat again during its cooldown", () => {
    let state: ArenaState = world(spawn(id, "e", 140));
    state = stepWithAi({ ...state, events: hit("e", 2) }, none, 16);
    state = { ...state, actors: state.actors.map((a) => (a.id === "e" ? { ...a, cooldownsMs: { ...a.cooldownsMs, hurtWindow: 0 } } : a)) };
    state = stepWithAi({ ...state, events: hit("e", 2) }, none, 16);
    expect(find(state, "e").cooldownsMs.retreat ?? 0).toBe(0);
    const onCooldown = { ...find(state, "e"), cooldownsMs: { retreatCd: 4000, hurtWindow: 1000 }, perks: { ...find(state, "e").perks, hurt: 2 } };
    const after = stepWithAi({ ...world(onCooldown), events: hit("e", 1) }, none, 16);
    expect(find(after, "e").cooldownsMs.retreat ?? 0).toBe(0);
  });
});

describe("windup: a variable warning before each blow", () => {
  const id = withDef("t-windup", { windup: { minMs: 200, maxMs: 600 }, attackRange: 60 });

  it("stands still and flags the warning instead of striking at once, then strikes", () => {
    const foe = spawn(id, "e", 140);
    expect(decideEnemy(foe, world(foe)).attack).toBe(false);
    let state = stepWithAi(world(foe), none, 16);
    expect(find(state, "e").flags.winding).toBe(true);
    expect(find(state, "e").state).not.toBe("attack");
    const windup = find(state, "e").cooldownsMs.windup;
    expect(windup).toBeGreaterThanOrEqual(200 - 16);
    expect(windup).toBeLessThanOrEqual(600);
    let ms = 0;
    while (find(state, "e").state !== "attack" && ms < 1500) {
      state = stepWithAi(state, none, 16);
      ms += 16;
    }
    expect(ms).toBeGreaterThanOrEqual(windup - 32);
    expect(ms).toBeLessThan(windup + 100);
    expect(find(state, "e").flags.winding).toBe(false);
  });

  it("the warning length varies from one blow to the next but is deterministic", () => {
    const lengths = new Set<number>();
    for (let t = 0; t < 12; t++) {
      const state = { ...world(spawn(id, "e", 140)), timeMs: t * 400 };
      lengths.add(Math.round(find(stepWithAi(state, none, 16), "e").cooldownsMs.windup));
    }
    expect(lengths.size).toBeGreaterThan(3);
    const again = { ...world(spawn(id, "e", 140)), timeMs: 400 };
    expect(find(stepWithAi(again, none, 16), "e").cooldownsMs.windup).toBe(find(stepWithAi(again, none, 16), "e").cooldownsMs.windup);
    expect(roll("a")).toBe(roll("a"));
  });
});

describe("combo: two blows in a row", () => {
  const id = withDef("t-combo", { combo: true, attackCooldownMs: 1800 });

  it("the second blow follows after ~400 ms (inside the combo window) with the combo multiplier, then the full cooldown", () => {
    let state = world(spawn(id, "e", 140));
    const starts: number[] = [];
    const steps: number[] = [];
    let previous = "idle";
    for (let ms = 0; ms < 2400; ms += 16) {
      state = stepWithAi(state, none, 16);
      const foe = find(state, "e");
      if (foe.state === "attack" && previous !== "attack") {
        starts.push(ms);
        steps.push(foe.comboStep);
      }
      previous = foe.state;
    }
    expect(starts.length).toBeGreaterThanOrEqual(3);
    expect(starts[1] - starts[0]).toBeLessThan(500);
    expect(steps.slice(0, 2)).toEqual([0, 1]);
    expect(starts[2] - starts[1]).toBeGreaterThan(1500);
  });
});

describe("boss pattern: fast, heavy area attack with warning, summon", () => {
  const id = withDef("t-boss", {
    pattern: { steps: ["fast", "heavy", "summon"], fastCooldownMult: 0.5, heavy: { telegraphMs: 800, radiusPx: 160, damageMult: 1.5 }, summon: { enemyId: "goblin-scout", count: 1, cap: 1 } },
    attackCooldownMs: 1000, aggroRange: 700,
  });
  const boss = () => ({ ...createEnemyActor("goblin-scout", "b", 140), defId: id, skills: [{ id: "b-slam", kind: "area" as const, cooldownMs: 100, mpCost: 0, power: 0, element: "physical" as const, rangePx: 160 }] });

  it("cycles the steps and a fast attack has a shorter cooldown", () => {
    const b = boss();
    expect(patternStep(b, arenaEnemyDefs[id])).toBe("fast");
    const state = stepWithAi(world(b), none, 16);
    expect(find(state, "b").cooldownsMs.attack).toBeLessThanOrEqual(500);
    expect(patternStep(find(state, "b"), arenaEnemyDefs[id])).toBe("heavy");
  });

  it("the heavy step telegraphs (quiet, flagged, buffed) and then hits everyone in the radius, but not those who left or jumped", () => {
    let state = world({ ...boss(), perks: { step: 1 } });
    state = stepWithAi(state, none, 16);
    expect(find(state, "b").flags.slam).toBe(true);
    expect(find(state, "b").cooldownsMs.slamWind).toBeGreaterThan(0);
    expect(find(state, "b").buffs.some((buff) => buff.stat === "str")).toBe(true);
    expect(heavySlot(find(state, "b"))).toBe(0);
    const before = find(state, "p").hp;
    let ms = 0;
    while (find(state, "p").hp === before && ms < 2000) {
      state = stepWithAi(state, none, 16);
      ms += 16;
    }
    expect(ms).toBeGreaterThanOrEqual(700);
    expect(ms).toBeLessThan(1000);
    expect(find(state, "b").flags.slam).toBe(false);
    // tras el golpe, el paso siguiente (invocar) se ejecuta de inmediato y el patrón vuelve a empezar
    expect(state.actors.filter((a) => a.side === "enemy" && a.id !== "b")).toHaveLength(1);
    expect(patternStep(find(state, "b"), arenaEnemyDefs[id])).toBe("fast");

    // fuera del radio, el golpe no alcanza
    let far = world({ ...boss(), perks: { step: 1 } });
    far = { ...far, actors: far.actors.map((a) => (a.id === "p" ? { ...a, x: 100 } : a)) };
    far = { ...far, actors: far.actors.map((a) => (a.id === "b" ? { ...a, x: 100 + 300 } : a)) };
    expect(behaviorInput(find(far, "b"), find(far, "p"), far, arenaEnemyDefs[id])).toBeNull();
  });

  it("the summon step spawns up to the cap and moves on", () => {
    let state = world({ ...boss(), perks: { step: 2 } });
    state = stepWithAi(state, none, 16);
    expect(state.actors.filter((a) => a.side === "enemy" && a.id !== "b")).toHaveLength(1);
    expect(patternStep(find(state, "b"), arenaEnemyDefs[id])).toBe("fast");
    let capped = world({ ...boss(), perks: { step: 2 } });
    capped = stepWithAi(stepWithAi(capped, none, 16), none, 16);
    expect(capped.actors.filter((a) => a.side === "enemy" && a.id !== "b").length).toBeLessThanOrEqual(1);
  });

  it("is deterministic: the same fight twice gives the same result", () => {
    const run = () => {
      let state = world(boss());
      for (let i = 0; i < 400; i++) state = stepWithAi(state, none, 16);
      return JSON.stringify(state.actors.map((a) => [a.id, Math.round(a.hp), Math.round(a.x)]));
    };
    expect(run()).toBe(run());
  });
});

describe("difficulty scaling is wired through the stage run", () => {
  const stage = stages.find((s) => s.id === "jura-orc-land")!;
  it("without a player level nothing scales; with an over-leveled player the wave has more health and hits harder", () => {
    const plain = createStageRun(stage, hero()).arena.actors.find((a) => a.side === "enemy")!;
    const scaled = createStageRun(stage, hero(), [], 16).arena.actors.find((a) => a.side === "enemy")!;
    expect(scaled.maxHp).toBeGreaterThan(plain.maxHp);
    expect(scaled.stats.str).toBeGreaterThan(plain.stats.str);
    expect(scaled.perks.playerLevel).toBe(16);
  });

  it("reads the level from the player's actor by default, and the next wave and boss summons keep the scaling", () => {
    const player = hero({ perks: { level: 16 } });
    const run = createStageRun(stage, player);
    expect(run.playerLevel).toBe(16);
    expect(spawnWave(run.arena, stage, 1, run.playerLevel).actors.filter((a) => a.side === "enemy" && a.perks.playerLevel === 16)).toHaveLength(stage.waves[0].count + stage.waves[1].count);
    const killed = { ...run, arena: { ...run.arena, actors: run.arena.actors.map((a) => (a.side === "enemy" ? { ...a, hp: 0, state: "dead" as const } : a)) } };
    const next = stepStage(killed, none, 16);
    expect(next.arena.actors.filter((a) => a.side === "enemy" && a.hp > 0).every((a) => a.perks.playerLevel === 16)).toBe(true);
  });
});

describe("the real player actor carries the level that scales the enemies", () => {
  it("buildPlayerActor exposes perks.level and createStageRun uses it", () => {
    usePlayerStore.getState().resetPlayer();
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: xpToReach(12), materials: [], skillIds: [] });
    const player = buildPlayerActor(usePlayerStore.getState().player);
    expect(player.perks.level).toBe(12);
    const stage = stages.find((s) => s.id === "jura-cave")!;
    const foe = createStageRun(stage, player).arena.actors.find((a) => a.side === "enemy")!;
    expect(foe.perks.playerLevel).toBe(12);
    expect(foe.maxHp).toBeGreaterThan(createEnemyActor("common-slime", "z", 0).maxHp);
  });
});
