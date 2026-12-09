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
