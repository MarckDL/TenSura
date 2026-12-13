import { describe, expect, it } from "vitest";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import type { ArenaActor, ArenaInput, ArenaSkillSpec, ArenaState } from "../src/arena/types";

const stats = { hp: 1000, mp: 500, str: 20, mag: 30, def: 5, spd: 40 };
const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const cast = { ...none, skillSlot: 0 as const };
const base = { id: "s", cooldownMs: 1500, mpCost: 0, power: 20, element: "magic" as const, rangePx: 0 };

const caster = (spec: ArenaSkillSpec, patch: Partial<ArenaActor> = {}) => createActor({ id: "p", side: "player", defId: "hero", stats, x: 100, skills: [spec], ...patch });
const foe = (id: string, x: number, patch: Partial<ArenaActor> = {}) => createActor({ id, side: "enemy", defId: "common-slime", stats: { ...stats, hp: 5000 }, x, ...patch });
const arena = (actors: ArenaActor[]): ArenaState => ({ ...createArena({ width: 3000, floorY: 400, player: actors[0] }), actors });
const hp = (state: ArenaState, id: string) => state.actors.find((a) => a.id === id)!.hp;
const run = (state: ArenaState, steps: number, dt = 50) => { let s = state; for (let i = 0; i < steps; i += 1) s = stepArena(s, {}, dt); return s; };
const fire = (spec: ArenaSkillSpec, foes: ArenaActor[], steps = 30, patch: Partial<ArenaActor> = {}) => run(stepArena(arena([caster(spec, patch), ...foes]), { p: cast }, 16), steps);
const dmg = (state: ArenaState, id: string) => 5000 - hp(state, id);

describe("mecánicas de habilidad del motor", () => {
  it("proyectil perforante: atraviesa a N enemigos; el normal se detiene en el primero", () => {
    const foes = [foe("a", 250), foe("b", 330), foe("c", 410)];
    const plain = fire({ ...base, kind: "projectile" }, foes);
    expect([dmg(plain, "a") > 0, dmg(plain, "b") > 0, dmg(plain, "c") > 0]).toEqual([true, false, false]);
    const pierce = fire({ ...base, kind: "projectile", pierce: 1 }, foes);
    expect([dmg(pierce, "a") > 0, dmg(pierce, "b") > 0, dmg(pierce, "c") > 0]).toEqual([true, true, false]);
    expect(pierce.projectiles).toHaveLength(0);
    const all = fire({ ...base, kind: "projectile", pierce: 99 }, foes);
    expect(dmg(all, "c")).toBeGreaterThan(0);
    expect(dmg(all, "a")).toBe(dmg(all, "b")); // cada objetivo se golpea una sola vez
  });

  it("ráfaga: count proyectiles multiplican el daño sobre un mismo objetivo", () => {
    const one = fire({ ...base, kind: "projectile" }, [foe("a", 300)]);
    const three = fire({ ...base, kind: "projectile", count: 3 }, [foe("a", 300)]);
    expect(dmg(three, "a")).toBe(dmg(one, "a") * 3);
  });

  it("explosión al impactar: daña a los vecinos del punto de impacto, no a los lejanos", () => {
    const spec: ArenaSkillSpec = { ...base, kind: "projectile", blastPx: 100, blastMult: 0.5 };
    const next = fire(spec, [foe("a", 300), foe("near", 360), foe("far", 700)]);
    expect(dmg(next, "near")).toBeGreaterThan(0);
    expect(dmg(next, "near")).toBeLessThan(dmg(next, "a"));
    expect(dmg(next, "far")).toBe(0);
  });

  it("cono frontal: hiere por delante y no a la espalda; el rango acota", () => {
    const spec: ArenaSkillSpec = { ...base, kind: "area", rangePx: 200, arc: "front" };
    const next = fire(spec, [foe("front", 250), foe("behind", 20), foe("far", 400)], 2);
    expect(dmg(next, "front")).toBeGreaterThan(0);
    expect(dmg(next, "behind")).toBe(0);
    expect(dmg(next, "far")).toBe(0);
  });

  it("cadena: salta a enemigos cercanos entre sí con menos daño en cada salto", () => {
    const spec: ArenaSkillSpec = { ...base, kind: "area", rangePx: 300, chain: 2, chainRangePx: 150 };
    const next = fire(spec, [foe("a", 250), foe("b", 380), foe("c", 500), foe("far", 900)], 2);
    expect(dmg(next, "a")).toBeGreaterThan(dmg(next, "b"));
    expect(dmg(next, "b")).toBeGreaterThan(dmg(next, "c"));
    expect(dmg(next, "c")).toBeGreaterThan(0);
    expect(dmg(next, "far")).toBe(0);
    const short = fire({ ...spec, chain: 1 }, [foe("a", 250), foe("b", 380), foe("c", 500)], 2);
    expect(dmg(short, "c")).toBe(0);
  });

  it("drenaje: cura una fracción del daño causado", () => {
    const spec: ArenaSkillSpec = { ...base, kind: "area", rangePx: 300, drain: 0.5, power: 30 };
    const next = fire(spec, [foe("a", 250)], 2, { hp: 100, maxHp: 1000 } as Partial<ArenaActor>);
    expect(hp(next, "p")).toBeGreaterThan(100 + dmg(next, "a") * 0.5 - 2);
    expect(hp(next, "p")).toBeLessThan(100 + dmg(next, "a") * 0.5 + 2);
  });

  it("campo persistente: daña cada tick mientras dura y desaparece al acabar", () => {
    const spec: ArenaSkillSpec = { ...base, kind: "area", rangePx: 100, field: { durationMs: 1000, tickMs: 250, aheadPx: 100 } };
    const early = fire(spec, [foe("in", 200), foe("out", 500)], 2);
    expect(early.fields).toHaveLength(1);
    const hitOnce = dmg(early, "in");
    const done = run(early, 40);
    expect(dmg(done, "in")).toBe(hitOnce * 4); // 1000 / 250 = 4 ticks
    expect(dmg(done, "out")).toBe(0);
    expect(done.fields).toHaveLength(0);
  });

  it("un campo con pulso más corto que el paso del motor no pierde pulsos", () => {
    const spec: ArenaSkillSpec = { ...base, kind: "area", rangePx: 100, field: { durationMs: 400, tickMs: 25, aheadPx: 100 } };
    const slow = fire(spec, [foe("in", 200)], 0); // solo el paso de lanzamiento (16 ms)
    const done = run(slow, 20, 50);
    const one = dmg(fire({ ...spec, field: { ...spec.field!, tickMs: 400 } }, [foe("in", 200)], 20), "in");
    expect(dmg(done, "in")).toBeGreaterThanOrEqual(one * 14); // ~16 pulsos de 25 ms en 400 ms
  });

  it("aura: el campo sigue a su dueño", () => {
    const spec: ArenaSkillSpec = { ...base, kind: "area", rangePx: 80, field: { durationMs: 2000, tickMs: 500, follow: true } };
    let state = stepArena(arena([caster(spec), foe("e", 330)]), { p: cast }, 16);
    expect(dmg(state, "e")).toBe(0);
    for (let i = 0; i < 40; i += 1) state = stepArena(state, { p: { ...none, right: true } }, 50);
    expect(dmg(state, "e")).toBeGreaterThan(0); // el jugador caminó hasta el enemigo
  });

  it("embestida: avanza y hiere a todos los del recorrido, no a los de fuera", () => {
    const spec: ArenaSkillSpec = { ...base, kind: "area", rangePx: 40, dashPx: 300 };
    const next = fire(spec, [foe("mid", 250), foe("end", 390), foe("beyond", 700)], 1);
    const p = next.actors.find((a) => a.id === "p")!;
    expect(p.x).toBeGreaterThan(350);
    expect(dmg(next, "mid")).toBeGreaterThan(0);
    expect(dmg(next, "end")).toBeGreaterThan(0);
    expect(dmg(next, "beyond")).toBe(0);
  });

  it("aturdimiento: el objetivo no actúa un tiempo, y no se le puede encadenar sin fin", () => {
    const spec: ArenaSkillSpec = { ...base, kind: "area", rangePx: 300, debuff: { stat: "spd", multiplier: 0.9, durationMs: 1000, stunMs: 800 } };
    const state = stepArena(arena([caster(spec), foe("e", 200, { facing: -1 })]), { p: cast }, 16);
    expect(find(state).cooldownsMs.stun).toBeGreaterThan(700);
    const stunned = stepArena(state, { e: { ...none, attack: true } }, 16);
    expect(find(stunned).state).not.toBe("attack");
    const free = run(state, 20); // 1000 ms después puede volver a actuar
    expect(find(free).cooldownsMs.stun).toBe(0);
    const again = stepArena({ ...free, actors: free.actors.map((a) => a.id === "p" ? { ...a, cooldownsMs: {}, mp: 500 } : a) }, { p: cast }, 16);
    expect(find(again).cooldownsMs.stun ?? 0).toBe(0); // inmunidad breve tras salir del aturdimiento
  });

  it("una habilidad de invocación también aplica sus partes extra al lanzarse", () => {
    const spec: ArenaSkillSpec = { ...base, kind: "summon", summonId: "clone", durationMs: 2000, extra: [{ kind: "area", element: "magic", power: 20, rangePx: 500 }] };
    const next = fire(spec, [foe("a", 300)], 1);
    expect(dmg(next, "a")).toBeGreaterThan(0);
    expect(next.actors.some((a) => a.side === "ally")).toBe(true);
  });
});

function find(state: ArenaState) { return state.actors.find((a) => a.id === "e")!; }
