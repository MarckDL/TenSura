import { describe, expect, it } from "vitest";
import { stages } from "../data/stages";
import { decideEnemy } from "./ai";
import { beginGround, resolveGround } from "./aiExtras";
import { createEnemyActor, arenaEnemyDefs } from "../data/arenaEnemies";
import { createActor, createArena, stepArena, strikeZone } from "./sim";
import { createStageRun, stepStage, ARENA3D_DEPTH, SEGMENT_PX } from "./stage";
import { devourCorpse } from "./outcome";
import type { ArenaActor, ArenaInput, ArenaSkillSpec, ArenaState } from "./types";

const idle: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const stats = { hp: 1000, mp: 100, str: 20, mag: 20, def: 0, spd: 10 };
const hero = (extra: Partial<ArenaActor> = {}) => createActor({ id: "player", side: "player", defId: "slime", stats, x: 500, z: 0, ...extra });
const foe = (x: number, z: number, id = "foe") => createActor({ id, side: "enemy", defId: "dummy", stats, x, z });
const arena = (...actors: ArenaActor[]): ArenaState => ({ ...createArena({ width: 2000, floorY: 400, player: actors[0] }), actors, depth: 480 });
const run = (state: ArenaState, input: ArenaInput, ms: number) => {
  let next = state;
  for (let t = 0; t < ms; t += 20) next = stepArena(next, { player: input }, 20);
  return next;
};
const hp = (state: ArenaState, id: string) => state.actors.find((actor) => actor.id === id)!.hp;
const me = (state: ArenaState) => state.actors[0];
const nova: ArenaSkillSpec = { id: "nova", kind: "area", cooldownMs: 1000, mpCost: 0, power: 50, element: "magic", rangePx: 100 };
const shot: ArenaSkillSpec = { id: "shot", kind: "projectile", cooldownMs: 1000, mpCost: 0, power: 50, element: "magic", rangePx: 0 };

describe("plano 3D", () => {
  it("se mueve en profundidad y no sale del mapa", () => {
    const moved = run(arena(hero()), { ...idle, moveZ: 1 }, 400);
    expect(me(moved).z).toBeGreaterThan(50);
    expect(me(moved).x).toBe(500);
    expect(me(run(arena(hero({ z: 470 })), { ...idle, moveZ: 1 }, 400)).z).toBe(480);
  });

  it("la barrera de oleada (maxX) detiene el avance", () => {
    expect(me(run({ ...arena(hero()), maxX: 520 }, { ...idle, right: true }, 600)).x).toBe(520);
  });

  it("el golpe apunta solo al enemigo cercano, también en profundidad", () => {
    const after = run(arena(hero(), foe(500, 50)), { ...idle, attack: true }, 200);
    expect(hp(after, "foe")).toBeLessThan(1000);
    expect(me(after).faceZ).toBeCloseTo(1);
  });

  it("apunta también a quien dispara desde lejos (hasta 650 px, el alcance enemigo más largo)", () => {
    const after = run(arena(hero({ skills: [shot] }), foe(500 + 200, 580)), { ...idle, skillSlot: 0 }, 20);
    expect(after.projectiles[0].vz).toBeGreaterThan(400);
  });

  it("el golpe no alcanza fuera de rango en profundidad", () => {
    expect(hp(run(arena(hero(), foe(500, 120)), { ...idle, attack: true }, 200), "foe")).toBe(1000);
  });

  it("las áreas miden distancia en el plano", () => {
    const cast = (z: number) => hp(run(arena(hero({ skills: [nova] }), foe(560, z)), { ...idle, skillSlot: 0 }, 100), "foe");
    expect(cast(60)).toBeLessThan(1000);
    expect(cast(95)).toBe(1000);
  });

  it("el proyectil vuela hacia el enemigo en diagonal y se esquiva apartándose", () => {
    let state = run(arena(hero({ skills: [shot] }), foe(800, 300)), { ...idle, skillSlot: 0 }, 20);
    expect(state.projectiles[0].vz).toBeGreaterThan(0);
    expect(hp(run(state, idle, 900), "foe")).toBeLessThan(1000);
    state = { ...state, actors: state.actors.map((actor) => (actor.id === "foe" ? { ...actor, z: 150 } : actor)) };
    expect(hp(run(state, idle, 900), "foe")).toBe(1000);
  });

  it("los avisos de zona son círculos: salir en profundidad los evita", () => {
    const zone = { ax: 700, az: 0, bx: 700, bz: 0, r: 90 };
    const hit = (z: number) => hp(strikeZone(arena(hero({ x: 700, z }), foe(900, 0)), "foe", 610, 790, 30, "fire", 1, zone), "player");
    expect(hit(0)).toBeLessThan(1000);
    expect(hit(120)).toBe(1000);
  });

  it("el hechizo de zona de un enemigo fija el círculo sobre el jugador", () => {
    const def = arenaEnemyDefs["falmuth-mage"];
    const mage = { ...createEnemyActor("falmuth-mage", "mage", 0), x: 700, z: 200 };
    const player = hero({ z: -100 });
    beginGround(mage, player, def);
    expect(mage.perks.gzr).toBe(def.areaCast!.radiusPx);
    expect(mage.perks.gaz).toBe(-100);
    const state = arena({ ...player, z: 150 }, { ...mage, cooldownsMs: { ...mage.cooldownsMs, gWind: 0 } });
    expect(hp(resolveGround(state), "player")).toBe(1000);
  });

  it("la IA persigue en el plano y rodea en vez de ir en fila", () => {
    const wolf = (id: string, z: number) => ({ ...createEnemyActor("forest-wolf", id, 0), x: 700, z });
    const state = arena(hero(), wolf("a", 200));
    const input = decideEnemy(state.actors[1], state);
    expect(input.moveZ!).toBeLessThan(0);
    expect(input.moveX!).toBeLessThan(0);
    const slime = (id: string) => ({ ...createEnemyActor("common-slime", id, 0), x: 700, z: 0 }); // sin pinza (flank)
    const two = arena(hero(), slime("a"), slime("b"));
    expect(Math.abs(decideEnemy(two.actors[1], two).moveZ! - decideEnemy(two.actors[2], two).moveZ!)).toBeGreaterThan(0.1);
  });

  it("devorar usa la distancia del plano", () => {
    const state = { ...arena(hero({ hp: 500 })), corpses: [{ id: "c", defId: "common-slime", x: 500, z: 200 }] };
    expect(devourCorpse(state, "player", true).corpses).toHaveLength(1);
    expect(devourCorpse({ ...state, corpses: [{ ...state.corpses[0], z: 50 }] }, "player", true).corpses).toHaveLength(0);
  });

  it("los enemigos no se apilan", () => {
    const after = run(arena(hero({ x: 0 }), foe(900, 0, "a"), foe(901, 0, "b")), idle, 200);
    expect(Math.hypot(after.actors[1].x - after.actors[2].x, after.actors[1].z! - after.actors[2].z!)).toBeGreaterThan(20);
  });
});

describe("cuerpos", () => {
  it("el enemigo no se mete dentro del jugador, y el jugador no es empujado", () => {
    const after = run(arena(hero(), foe(505, 0)), idle, 400);
    expect(me(after).x).toBe(500);
    expect(Math.hypot(after.actors[1].x - 500, after.actors[1].z!)).toBeGreaterThan(30);
  });
});

describe("etapa 3D", () => {
  const stage = (id: string) => stages.find((candidate) => candidate.id === id)!;
  const player = () => hero({ x: 100, z: undefined });

  it("sin 3D la etapa queda como antes", () => {
    const flat = createStageRun(stage("jura-cave"), player());
    expect(flat.arena.depth).toBeUndefined();
    expect(flat.arena.width).toBe(1800);
    expect(flat.arena.actors.every((actor) => actor.z === undefined)).toBe(true);
  });

  it("es más ancha y larga, reparte en profundidad y abre barreras por oleada", () => {
    let current = createStageRun(stage("jura-cave"), player(), [], 1, true);
    expect(current.arena.depth).toBe(ARENA3D_DEPTH);
    expect(current.arena.width).toBe(2 * SEGMENT_PX);
    expect(current.arena.maxX).toBe(SEGMENT_PX);
    const zs = current.arena.actors.filter((actor) => actor.side === "enemy").map((actor) => actor.z!);
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(200);
    current = { ...current, arena: { ...current.arena, actors: current.arena.actors.map((actor) => (actor.side === "enemy" ? { ...actor, hp: 0 } : actor)) } };
    current = stepStage(current, idle, 16);
    expect(current.waveIndex).toBe(1);
    expect(current.arena.maxX).toBe(2 * SEGMENT_PX);
  });

  it("huir: la salida se aleja en proporción y no hay barreras", () => {
    const current = createStageRun(stage("jura-dwargon-road"), player(), [], 1, true);
    expect(current.stage.objective).toEqual({ type: "escape", exitX: 4950 });
    expect(current.arena.maxX).toBeUndefined();
  });
});

// Sin bloqueos en 3D: un autopiloto inmortal (camina hacia el enemigo más cercano y pega) termina las 112 etapas.
describe("las 112 etapas en 3D se pueden terminar", () => {
  it.each(stages.map((candidate) => candidate.id))("%s", (id) => {
    const strong = createActor({ id: "player", side: "player", defId: "slime", x: 100, stats: { hp: 1e8, mp: 100, str: 1e7, mag: 10, def: 1000, spd: 40 }, perks: { level: 60 } });
    let current = createStageRun(stages.find((candidate) => candidate.id === id)!, strong, [], 60, true);
    for (let frame = 0; frame < 60 * 240 && current.arena.status === "running"; frame++) {
      const state = current.arena;
      const player = state.actors[0];
      player.hp = player.maxHp; // inmortal: el tope del 90 % por golpe lo mataría en dos golpes en los capítulos altos
      const target = state.actors.filter((actor) => actor.side === "enemy" && actor.hp > 0)
        .sort((a, b) => Math.hypot(a.x - player.x, a.z! - player.z!) - Math.hypot(b.x - player.x, b.z! - player.z!))[0];
      const escape = current.stage.objective?.type === "escape";
      const dx = escape ? 1 : target ? target.x - player.x : 1;
      const dz = escape || !target ? 0 : target.z! - player.z!;
      const gap = Math.hypot(dx, dz) || 1;
      current = stepStage(current, { ...idle, moveX: escape || gap > 50 ? dx / gap : 0, moveZ: escape || gap > 50 ? dz / gap : 0, attack: !escape && gap < 90 }, 1000 / 60);
    }
    expect(current.arena.status).toBe("won");
  }, 30_000);
});
