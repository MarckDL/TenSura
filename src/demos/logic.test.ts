import { describe, expect, it } from "vitest";
import { aoe, applyDamage, barrierZ, createWorld, depthScale, enemyAI, enemyStrike, heroBounds, inArc, laneOf, makeActor, meleeArc, moveActor, nearest, separate, stars, startDodge, step, tickTimers, WAVES } from "./logic";
import { blockedReason } from "./logic";

const B = { minX: -10, maxX: 10, minZ: 0, maxZ: 4 };
describe("demos/logic", () => {
  it("mueve normalizado y respeta límites", () => {
    const a = makeActor(1, "p", 0, 2, { speed: 2 });
    moveActor(a, 1, 1, 1, B);
    expect(Math.hypot(a.x, a.z - 2)).toBeCloseTo(2);
    moveActor(a, 0, 100, 10, B);
    expect(a.z).toBe(4);
  });
  it("separa actores solapados", () => {
    const a = makeActor(1, "a", 0, 0), o = makeActor(2, "o", 0.2, 0);
    expect(separate(a, o)).toBe(true);
    expect(Math.hypot(a.x - o.x, a.z - o.z)).toBeCloseTo(1);
  });
  it("arco: delante sí, detrás no", () => {
    const a = makeActor(1, "p", 0, 0, { faceX: 1, faceZ: 0 });
    expect(inArc(a, makeActor(2, "e", 1, 0), 1.4, 120)).toBe(true);
    expect(inArc(a, makeActor(3, "e", -1, 0), 1.4, 120)).toBe(false);
  });
  it("la esquiva da invulnerabilidad y expira", () => {
    const a = makeActor(1, "p", 0, 0);
    expect(startDodge(a, 1, 0)).toBe(true);
    expect(applyDamage(a, 10)).toBe(0);
    tickTimers(a, 0.5);
    expect(applyDamage(a, 10)).toBe(10);
  });
  it("melee respeta enfriamiento y no pasa de 0 hp", () => {
    const p = makeActor(1, "p", 0, 0, { dmg: 100 }), e = makeActor(2, "e", 1, 0, { hp: 30 });
    expect(meleeArc(p, [p, e])).toEqual([{ id: 2, dmg: 30 }]);
    expect(meleeArc(p, [p, e])).toEqual([]);
  });
  it("aoe golpea solo dentro del radio", () => {
    const e1 = makeActor(2, "e", 1, 0), e2 = makeActor(3, "e", 9, 0);
    expect(aoe(0, 0, 2, 5, [e1, e2]).map((h) => h.id)).toEqual([2]);
  });
  it("IA persigue y luego ataca", () => {
    const p = makeActor(1, "p", 5, 0), e = makeActor(2, "g", 0, 0);
    expect(enemyAI(e, p).dx).toBeGreaterThan(0);
    e.x = 4.5;
    const r = enemyAI(e, p);
    expect(r.attack).toBe(true);
    expect(enemyStrike(e, p)).toBeGreaterThan(0);
    expect(enemyStrike(e, p)).toBe(0);
  });
  it("escala y carriles por profundidad", () => {
    expect(depthScale(0, B)).toBeCloseTo(0.6);
    expect(depthScale(4, B)).toBeCloseTo(1.2);
    expect(laneOf(2, B, 5)).toBe(2);
  });
});

const none = { dx: 0, dz: 0 };
const fixed = () => 0.5; // sin críticos, daño base exacto
const inFight = () => { const w = createWorld(); w.time = 2; step(w, none, 0.01, fixed); return w; };

describe("demos/etapa 3D", () => {
  it("abre la primera oleada y la barrera limita el avance", () => {
    const w = inFight();
    expect(w.phase).toBe("fight");
    expect(w.enemies).toHaveLength(WAVES[0].length);
    for (let i = 0; i < 200; i++) step(w, { dx: 0, dz: -1 }, 0.05, fixed);
    expect(w.hero.z).toBeGreaterThanOrEqual(barrierZ(0));
  });
  it("limpiar la oleada abre el tramo siguiente", () => {
    const w = inFight();
    w.enemies.forEach((e) => (e.hp = 0));
    const ev = step(w, none, 0.01, fixed);
    expect(ev.filter((e) => e.t === "die")).toHaveLength(3);
    expect(w).toMatchObject({ wave: 1, phase: "advance", kills: 3 });
    expect(heroBounds(w).minZ).toBeLessThan(barrierZ(0));
  });
  it("combo cerca, cuchilla a distancia y auto-orientación", () => {
    const w = inFight();
    w.enemies = [w.enemies[0]];
    Object.assign(w.enemies[0], { x: 0, z: w.hero.z - 6, hp: 999 });
    w.hero.faceZ = 1;
    expect(step(w, { ...none, attack: true }, 0.01, fixed).some((e) => e.t === "shot")).toBe(true);
    expect(w.hero.faceZ).toBeLessThan(0);
    w.enemies[0].z = w.hero.z - 1.2;
    const steps = [0, 1, 2].map(() => {
      w.hero.atkCd = 0; w.enemies[0].z = w.hero.z - 1.2;
      return step(w, { ...none, attack: true }, 0.01, fixed).find((e) => e.t === "swing");
    });
    expect(steps.map((s) => s?.t === "swing" && s.step)).toEqual([0, 1, 2]);
  });
  it("habilidades: gastan MP, respetan enfriamiento; Depredador solo devora presas débiles y aprende", () => {
    const w = inFight();
    const e = w.enemies[0];
    Object.assign(e, { x: 0, z: w.hero.z - 2 });
    step(w, { ...none, skill: "devour" }, 0.01, fixed);
    expect(w.cd.devour).toBe(0);
    e.hp = e.maxHp * 0.3;
    const speed = w.hero.speed;
    expect(step(w, { ...none, skill: "devour" }, 0.01, fixed).some((x) => x.t === "devour")).toBe(true);
    expect(w.learned).toEqual(["wolf"]);
    expect(w.hero.speed).toBeGreaterThan(speed);
    const mp = w.hero.mp;
    step(w, { ...none, skill: "ray" }, 0.01, fixed);
    expect(w.hero.mp).toBeLessThan(mp);
    expect(step(w, { ...none, skill: "ray" }, 0.01, fixed).some((x) => x.t === "ray")).toBe(false);
    w.hero.mp = 0;
    step(w, { ...none, skill: "flame" }, 0.01, fixed);
    expect(w.flameT).toBe(0);
  });
  it("el enemigo avisa antes de golpear y la esquiva lo evita", () => {
    const w = inFight();
    w.enemies = [w.enemies[0]];
    const e = w.enemies[0];
    Object.assign(e, { x: 0, z: w.hero.z - 1.3, atkCd: 0 });
    step(w, none, 0.01, fixed);
    expect(e.windup).toBeGreaterThan(0);
    expect(w.hero.hp).toBe(w.hero.maxHp);
    e.windup = 0.01; w.hero.dodgeT = 1;
    step(w, none, 0.02, fixed);
    expect(w.hero.hp).toBe(w.hero.maxHp);
  });
  it("morir da derrota sin estrellas", () => {
    const w = inFight();
    w.hero.hp = 0;
    step(w, none, 0.01, fixed);
    expect(w.phase).toBe("defeat");
    expect(stars(w)).toBe(0);
  });
  it("un bot sencillo puede completar la etapa (equilibrio)", () => {
    let seed = 1;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const w = createWorld();
    for (let i = 0; i < 20000 && w.phase !== "victory" && w.phase !== "defeat"; i++) {
      const t = nearest(w.hero, w.enemies);
      const skill = (["devour", "ray", "flame"] as const).find((s) => w.cd[s] <= 0 && w.hero.mp >= 30 && (s !== "devour" || w.enemies.some((e) => e.kind !== "boss" && e.hp < e.maxHp * 0.4)));
      const dodge = w.enemies.some((e) => e.windup > 0 && e.windup < 0.15);
      step(w, { dx: t ? t.x - w.hero.x : 0, dz: t ? (Math.hypot(t.x - w.hero.x, t.z - w.hero.z) > 1.6 ? t.z - w.hero.z : 0) : -1, attack: !!t, skill: t ? skill : undefined, dodge }, 0.033, rng);
    }
    expect(w.phase).toBe("victory");
    expect(w.kills).toBeGreaterThanOrEqual(WAVES.flat().length);
  });
});

describe("blockedReason (botón de Depredador)", () => {
  it("dice por qué no se puede usar la U", () => {
    const w = createWorld();
    expect(blockedReason(w, "devour")).toBe("debilita");
    step(w, { dx: 0, dz: 0 }, 2);
    w.enemies[0].hp = 1; w.enemies[0].x = w.hero.x; w.enemies[0].z = w.hero.z - 20;
    expect(blockedReason(w, "devour")).toBe("acércate");
    w.enemies[0].z = w.hero.z - 2;
    expect(blockedReason(w, "devour")).toBe("");
    w.hero.mp = 0;
    expect(blockedReason(w, "devour")).toBe("sin MP");
  });
});
