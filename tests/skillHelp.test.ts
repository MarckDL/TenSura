import { describe, expect, it } from "vitest";
import { combatSummary, estimatedSkillDamage } from "../src/data/skillHelp";
import { skillsById } from "../src/data/skills";

describe("combatSummary", () => {
  it("explains Great Sage, which used to do nothing visible", () => {
    expect(combatSummary(skillsById["great-sage"])).toMatch(/nombre y la vida de cada enemigo/);
  });
  it("explains devouring for Predator", () => {
    expect(combatSummary(skillsById["predator"])).toMatch(/L/);
  });
  it("describes an active projectile skill with its mp and cooldown", () => {
    expect(combatSummary(skillsById["black-ray"])).toMatch(/proyectil de dark de poder 25, atraviesa a todos/);
    expect(combatSummary(skillsById["ultrasonic-waves"])).toMatch(/pierde 40 % de velocidad/);
  });
  it("describes resistance and regeneration passives", () => {
    expect(combatSummary(skillsById["fire-resistance"])).toMatch(/30 % menos daño fire/i);
    expect(combatSummary(skillsById["regenerative-body"])).toMatch(/5 % de la vida por segundo/);
  });
  it("is honest when a skill has no combat effect", () => {
    expect(combatSummary({ ...skillsById["fire-resistance"], combatEffect: undefined })).toMatch(/Sin efecto en combate/);
  });
  it("describes the new passive and buff effects", () => {
    expect(combatSummary(skillsById["wrath"])).toMatch(/cuanto menos vida/);
    expect(combatSummary(skillsById["reflector"])).toMatch(/devuelves 30 %/);
    expect(combatSummary(skillsById["berserker"])).toMatch(/fuerza \+50 %.*defensa -25 %/);
    expect(combatSummary(skillsById["gluttony"])).toMatch(/Con solo tenerla: al devorar curas 15 %/);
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
    const def = { ...skillsById["black-ray"], id: "hybrid-test", combatEffect: { kind: "fusion", parts: [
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

describe("combatSummary · resistance cap", () => {
  it("never shows more than the 90 % the game actually applies", () => {
    expect(combatSummary(skillsById["flame-immunity"], 3)).toMatch(/90 % menos daño fire/);
  });
});

describe("poder escalado con el stat", () => {
  it("el texto avisa de que el poder escala y con stats añade el daño estimado", () => {
    expect(combatSummary(skillsById["black-ray"])).toMatch(/escala con tu (magia|fuerza)/);
    expect(combatSummary(skillsById["black-ray"], 0, { str: 10, mag: 100 })).toMatch(/daño total ≈\d+/);
  });
  it("estimatedSkillDamage = poder × (1 + stat × 0,04)", () => {
    expect(estimatedSkillDamage(50, "fire", { str: 0, mag: 100 })).toBe(250);
    expect(estimatedSkillDamage(50, "physical", { str: 25, mag: 100 })).toBe(100);
  });
});
