import { describe, expect, it } from "vitest";
import { aoe, applyDamage, depthScale, enemyAI, enemyStrike, inArc, laneOf, makeActor, meleeArc, moveActor, separate, startDodge, tickTimers } from "./logic";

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
