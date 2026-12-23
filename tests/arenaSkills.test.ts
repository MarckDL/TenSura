import { ENEMY_DAMAGE_MULT } from "../src/arena/sim";
import { describe, expect, it } from "vitest";
import { skillsById } from "../src/data/skills";
import { analysisLabels, basicModeLabel, hitPopups } from "../src/arena/hud";
import { applyPassives, toArenaSkill } from "../src/arena/skills";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import type { ArenaActor, ArenaInput, ArenaSkillSpec, ArenaState } from "../src/arena/types";

const stats = { hp: 100, mp: 50, str: 20, mag: 30, def: 5, spd: 40 };
const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const press = (patch: Partial<ArenaInput>): ArenaInput => ({ ...none, ...patch });
const fireball: ArenaSkillSpec = { id: "fireball", kind: "projectile", cooldownMs: 1500, mpCost: 10, power: 20, element: "fire", rangePx: 0 };

const caster = (patch: Partial<ArenaActor> = {}) =>
  createActor({ id: "p", side: "player", defId: "hero", stats, x: 100, skills: [fireball], ...patch });
const target = (patch: Partial<ArenaActor> = {}) =>
  createActor({ id: "e", side: "enemy", defId: "common-slime", stats: { ...stats, hp: 500 }, x: 300, ...patch });
const arena = (actors: ArenaActor[]): ArenaState => {
  const [first, ...rest] = actors;
  return { ...createArena({ width: 2000, floorY: 400, player: first }), actors: [first, ...rest] };
};
const find = (state: ArenaState, id: string) => state.actors.find((actor) => actor.id === id)!;
const run = (state: ArenaState, steps: number, dt = 50) => {
  let next = state;
  for (let i = 0; i < steps; i += 1) next = stepArena(next, {}, dt);
  return next;
};

describe("real-time skills", () => {
  it("a projectile skill spends mp, starts its cooldown and damages the enemy on contact", () => {
    let state = stepArena(arena([caster(), target()]), { p: press({ skillSlot: 0 }) }, 16);
    expect(find(state, "p").mp).toBeCloseTo(40, 0);
    expect(find(state, "p").cooldownsMs.fireball).toBeGreaterThan(1400);
    expect(state.projectiles).toHaveLength(1);
    state = run(state, 20);
    expect(find(state, "e").hp).toBe(500 - 99); // mag*2 + power*(1+mag*0.04) - def
    expect(state.projectiles).toHaveLength(0);
  });

  it("cannot cast without mp or while on cooldown, and does not throw", () => {
    const broke = stepArena(arena([caster({ mp: 5 }), target()]), { p: press({ skillSlot: 0 }) }, 16);
    expect(broke.projectiles).toHaveLength(0);
    expect(find(broke, "p").cooldownsMs.fireball).toBeUndefined();

    let state = stepArena(arena([caster(), target()]), { p: press({ skillSlot: 0 }) }, 16);
    state = stepArena(state, { p: press({ skillSlot: 0 }) }, 16);
    expect(state.projectiles).toHaveLength(1);
  });

  it("an empty skill slot does nothing and the basic attack still works", () => {
    const bare = caster({ skills: [] });
    const next = stepArena(arena([bare, target({ x: 150 })]), { p: press({ skillSlot: 2, attack: true }) }, 16);
    expect(next.projectiles).toHaveLength(0);
    expect(find(next, "p").state).toBe("attack");
    expect(find(next, "p").mp).toBeCloseTo(50, 0);
  });

  it("a projectile kill produces the kill event and a corpse like a melee kill", () => {
    let state = stepArena(arena([caster(), target({ hp: 1 })]), { p: press({ skillSlot: 0 }) }, 16);
    const events = [] as string[];
    for (let i = 0; i < 20; i += 1) {
      state = stepArena(state, {}, 50);
      events.push(...state.events.map((event) => event.type));
    }
    expect(events).toContain("kill");
    expect(state.corpses).toHaveLength(1);
  });

  it("toArenaSkill maps real skill definitions", () => {
    expect(toArenaSkill(skillsById["physical-resistance"])).toBeNull(); // pasiva
    expect(toArenaSkill(skillsById["great-sage"])).toBeNull();
    expect(toArenaSkill(skillsById["predator"])).toBeNull(); // se usa con la tecla de devorar
    const waves = toArenaSkill(skillsById["ultrasonic-waves"])!;
    expect(waves).toMatchObject({ id: "ultrasonic-waves", kind: "area", element: "magic", mpCost: 12, power: 26, cooldownMs: 3000, arc: "front" });
    expect(waves.debuff).toMatchObject({ stat: "spd", multiplier: 0.6 });
    expect(toArenaSkill(skillsById["thrower"])).not.toBeNull();
  });

  it("regeneration heals 5% of max hp per second", () => {
    const hurt = applyPassives(caster({ hp: 50 }), ["regenerative-body"]);
    const next = run(arena([hurt]), 10, 100);
    expect(find(next, "p").hp).toBeCloseTo(55, 0);
  });

  it("a fire resistance passive cuts fire damage by its percent", () => {
    const damageTaken = (passives: string[]) => {
      const foe = createActor({ id: "e", side: "enemy", defId: "common-slime", stats: { ...stats, hp: 500, mag: 30 }, x: 300, skills: [fireball], facing: -1 });
      const victim = applyPassives(caster({ skills: [], hp: 300, maxHp: 300 }), passives); // vida holgada: el daño con ENEMY_DAMAGE_MULT supera 100
      let state = arena([victim, foe]);
      state = stepArena(state, { e: press({ skillSlot: 0 }) }, 16);
      state = run(state, 20);
      return 300 - find(state, "p").hp;
    };
    const base = Math.floor(75 * ENEMY_DAMAGE_MULT); // el daño enemigo al jugador lleva el multiplicador de dificultad
    expect(damageTaken([])).toBe(base);
    expect(Math.abs(damageTaken(["fire-resistance"]) - base * 0.65)).toBeLessThanOrEqual(2); // la resistencia se aplica antes del multiplicador y el redondeo admite ±2
  });
});

describe("Great Sage analysis", () => {
  it("marks the player with the analysis flag", () => {
    expect(applyPassives(caster(), ["great-sage"]).flags.analysis).toBe(true);
    expect(applyPassives(caster(), []).flags.analysis).toBeUndefined();
  });

  it("labels each living enemy with name and hp only when the player has the flag", () => {
    const slime = target({ hp: 30 });
    const dead = target({ id: "d", hp: 0, state: "dead" });
    const withSage = arena([applyPassives(caster(), ["great-sage"]), slime, dead]);
    expect(analysisLabels(withSage)).toEqual([{ x: 300, y: slime.y, text: "Slime común 30/500" }]);
    expect(analysisLabels(arena([caster(), slime]))).toEqual([]);
    expect(analysisLabels(arena([applyPassives(caster(), ["great-sage"])]))).toEqual([]);
  });
});

describe("analysis labels do not overlap", () => {
  it("stack upward when enemies are close together and stay put when far apart", () => {
    const sage = applyPassives(caster(), ["great-sage"]);
    const close = analysisLabels(arena([sage, target({ id: "a", x: 300 }), target({ id: "b", x: 330 }), target({ id: "c", x: 1000 })]));
    const ys = Object.fromEntries(close.map((label, i) => [i, label.y]));
    expect(ys[0]).toBeGreaterThan(ys[1]);
    expect(ys[2]).toBe(ys[0]);
  });
});

describe("Great Sage reaches the arena through the real player", () => {
  it("a player who owns Great Sage gets the analysis flag from buildPlayerActor", async () => {
    const { usePlayerStore } = await import("../src/store/usePlayerStore");
    const { buildPlayerActor } = await import("../src/arena/fromPlayer");
    usePlayerStore.getState().resetPlayer();
    usePlayerStore.setState((state) => ({ player: { ...state.player, skillIds: ["great-sage"], intrinsicSkillIds: [], passiveSkillLoadoutIds: ["great-sage"] } }));
    expect(buildPlayerActor(usePlayerStore.getState().player).flags.analysis).toBe(true);
  });
});

describe("fused skills in the arena", () => {
  const fusionDef = (parts: unknown[]) => ({
    ...skillsById["black-ray"],
    id: "fusion:test",
    combatEffect: { kind: "fusion", parts },
  }) as never;

  it("toArenaSkill turns the first part into the main action and the rest into extra", () => {
    const spec = toArenaSkill(fusionDef([
      { shape: "projectile", element: "dark", power: 20 },
      { shape: "area", element: "physical", power: 15 },
    ]))!;
    expect(spec).toMatchObject({ kind: "projectile", element: "dark", power: 20 });
    expect(spec.extra).toEqual([{ kind: "area", element: "physical", power: 15, rangePx: 140 }]);
  });

  it("one cast fires every part but spends mp and cooldown once", () => {
    const spec = toArenaSkill(fusionDef([
      { shape: "projectile", element: "fire", power: 20 },
      { shape: "heal", element: "physical", power: 0.2 },
    ]))!;
    const hurt = caster({ hp: 50, skills: [spec] });
    const state = stepArena(arena([hurt, target()]), { p: press({ skillSlot: 0 }) }, 16);
    expect(state.projectiles).toHaveLength(1);
    expect(find(state, "p").hp).toBeCloseTo(50 + 100 * 0.2 * (1 + 30 * 0.002), 1); // la sanación escala con mag (30)
    expect(find(state, "p").mp).toBeCloseTo(50 - spec.mpCost, 0);
  });

  it("a multi passive applies every effect it holds", () => {
    const multi = { ...skillsById["fire-resistance"], id: "fusion:p", combatEffect: { kind: "multi", effects: [
      { kind: "resistance", element: "fire", percent: 0.3 },
      { kind: "regeneration", percentMaxHp: 0.05 },
    ] } } as never;
    skillsById["fusion:p"] = multi;
    const actor = applyPassives(caster(), ["fusion:p"]);
    expect(actor.resistances.fire).toBeCloseTo(0.3);
    expect(actor.regenPctPerSec).toBeCloseTo(0.05);
    delete skillsById["fusion:p"];
  });

  it("Degenerate and Fusionist are no longer castable projectiles", () => {
    expect(toArenaSkill(skillsById["degenerate"])).toBeNull();
    expect(toArenaSkill(skillsById["fusionist"])).toBeNull();
  });
});

describe("hit feedback", () => {
  const ev = (patch: Record<string, unknown>) => ({ type: "hit", actorId: "p", targetId: "e", amount: 40, ...patch }) as never;

  it("turns hit events into popups: normal, combo finisher, and damage taken", () => {
    const state = arena([caster(), target()]);
    expect(hitPopups(state, [ev({})])).toEqual([{ x: 300, y: state.actors[1].y - 70, text: "40", kind: "damage", shake: false, targetId: "e" }]);
    expect(hitPopups(state, [ev({ combo: 2 })])[0]).toMatchObject({ text: "40!", kind: "finisher", shake: true });
    expect(hitPopups(state, [ev({ actorId: "e", targetId: "p" })])[0]).toMatchObject({ kind: "hurt", shake: true, targetId: "p" });
  });

  it("ignores events about actors that no longer exist and non-hit events", () => {
    const state = arena([caster(), target()]);
    expect(hitPopups(state, [ev({ targetId: "ghost" }), { type: "kill", actorId: "p", targetId: "e" } as never])).toEqual([]);
  });
});

describe("chip del ataque básico", () => {
  it("muestra el modo elegido y, en automático, el resultante", () => {
    expect(basicModeLabel("melee", true)).toBe("J Cuerpo a cuerpo");
    expect(basicModeLabel("magic", false)).toBe("J Mágico");
    expect(basicModeLabel(undefined, true)).toBe("J Auto · mágico");
    expect(basicModeLabel("auto", false)).toBe("J Auto · cuerpo a cuerpo");
  });
});
