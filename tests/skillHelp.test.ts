import { describe, expect, it } from "vitest";
import { combatSummary } from "../src/data/skillHelp";
import { skillsById } from "../src/data/skills";

describe("combatSummary", () => {
  it("explains Great Sage, which used to do nothing visible", () => {
    expect(combatSummary(skillsById["great-sage"])).toMatch(/nombre y la vida de cada enemigo/);
  });
  it("explains devouring for Predator", () => {
    expect(combatSummary(skillsById["predator"])).toMatch(/L/);
  });
  it("describes an active projectile skill with its mp and cooldown", () => {
    expect(combatSummary(skillsById["ultrasonic-waves"])).toMatch(/Proyectil/);
  });
  it("describes resistance and regeneration passives", () => {
    expect(combatSummary(skillsById["fire-resistance"])).toMatch(/30 % menos daño fire/i);
    expect(combatSummary(skillsById["regenerative-body"])).toMatch(/5 % de la vida por segundo/);
  });
  it("is honest when a skill has no combat effect yet", () => {
    expect(combatSummary(skillsById["pain-nullification"])).toMatch(/Sin efecto en combate/);
  });
  it("every catalog skill gets a non-empty summary without throwing", () => {
    for (const skill of Object.values(skillsById)) expect(combatSummary(skill).length).toBeGreaterThan(5);
  });
});

describe("combatSummary · fusion", () => {
  it("explains Degenerate and Fusionist as the key to fusion, not as an attack", () => {
    expect(combatSummary(skillsById["degenerate"])).toMatch(/Taller/);
    expect(combatSummary(skillsById["fusionist"])).toMatch(/Taller/);
  });
  it("lists every part of a hybrid", () => {
    const def = { ...skillsById["black-ray"], combatEffect: { kind: "fusion", parts: [
      { shape: "projectile", element: "fire", power: 24 },
      { shape: "area", element: "physical", power: 15 },
      { shape: "heal", element: "physical", power: 0.1 },
    ] } } as never;
    const text = combatSummary(def);
    expect(text).toMatch(/proyectil de fire 24/i);
    expect(text).toMatch(/área physical 15/i);
    expect(text).toMatch(/cura 10 %/i);
  });
  it("lists every effect of a combined passive", () => {
    const def = { ...skillsById["fire-resistance"], combatEffect: { kind: "multi", effects: [
      { kind: "resistance", element: "fire", percent: 0.3 },
      { kind: "regeneration", percentMaxHp: 0.05 },
    ] } } as never;
    expect(combatSummary(def)).toMatch(/30 % menos daño fire.*5 % de la vida por segundo/);
  });
});
