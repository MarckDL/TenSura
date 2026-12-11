import { describe, expect, it } from "vitest";
import { applyPassives, toArenaSkill } from "../src/arena/skills";
import { createActor } from "../src/arena/sim";
import { allRacesById } from "../src/data/allRaces";
import { enemySkillIds, enemySkills } from "../src/data/enemySkills";
import { enemies } from "../src/data/enemies";
import { combatSummary } from "../src/data/skillHelp";
import { evolutionRoutes, skillEvolutionDefinitions } from "../src/data/skillProgression";
import { skills, skillsById, quizEligibleUniqueSkills } from "../src/data/skills";
import { namedSynergies } from "../src/data/synergies";
import { stages } from "../src/data/stages";
import { evolutionPowerGainPercent } from "../src/utils/evolutionPower";
import { evolutionsById } from "../src/data/evolutions";

const stats = { hp: 1000, mp: 500, str: 40, mag: 40, def: 5, spd: 40 };
const dropped = new Set(enemies.flatMap((enemy) => enemy.rewards.materials));
const BASIC = ["Gel de Slime", "Colmillo de Lobo", "Núcleo Ígneo", "Núcleo de Orc Lord"];

describe("camino a definitiva para cada habilidad del quiz", () => {
  it("hay 20 o más habilidades de sorteo y todas llegan a una definitiva", () => {
    expect(quizEligibleUniqueSkills.length).toBeGreaterThanOrEqual(20);
    for (const skill of quizEligibleUniqueSkills) {
      const routes = evolutionRoutes(skill.id);
      expect(routes.length, skill.id).toBeGreaterThan(0);
      for (const route of routes) {
        expect(skillsById[route[route.length - 1].toSkillId].category, skill.id).toBe("ultimate");
        expect(route.length, skill.id).toBeLessThanOrEqual(3);
        const visited = [skill.id, ...route.map((step) => step.toSkillId)];
        expect(new Set(visited).size, `${skill.id} sin ciclos`).toBe(visited.length);
      }
    }
  });

  it("ids, jefes y materiales válidos; los requisitos crecen y nada es obligatorio", () => {
    for (const evolution of skillEvolutionDefinitions) {
      expect(skillsById[evolution.fromSkillId], evolution.id).toBeDefined();
      expect(skillsById[evolution.toSkillId], evolution.id).toBeDefined();
      for (const id of evolution.requiredStageIds ?? []) expect(stages.some((stage) => stage.id === id), `${evolution.id}:${id}`).toBe(true);
      for (const material of Object.keys(evolution.materialCosts)) expect(BASIC.includes(material) || dropped.has(material), `${evolution.id}:${material}`).toBe(true);
    }
    for (const skill of quizEligibleUniqueSkills) for (const route of evolutionRoutes(skill.id)) {
      route.forEach((step, index) => { if (index > 0) { expect(step.requiredLevel).toBeGreaterThanOrEqual(route[index - 1].requiredLevel); expect(step.soulCost.gte(route[index - 1].soulCost)).toBe(true); } });
    }
  });

  it("cada definitiva nueva hace algo real", () => {
    for (const skill of skills.filter((entry) => entry.category === "ultimate")) {
      expect(combatSummary(skill), skill.id).not.toMatch(/Sin efecto/);
      if (skill.actionType === "passive" && skill.combatEffect?.kind === "multi") {
        const before = createActor({ id: "p", side: "player", defId: "hero", stats, x: 0 });
        const after = applyPassives(before, [skill.id]);
        expect(JSON.stringify([after.stats, after.resistances, after.perks, after.flags, after.regenPctPerSec])).not.toBe(JSON.stringify([before.stats, before.resistances, before.perks, before.flags, before.regenPctPerSec]));
      } else if (skill.actionType === "active") expect(toArenaSkill(skill), skill.id).not.toBeNull();
    }
  });
});

describe("Verdadero Rey Demonio, otra liga", () => {
  const tdl = allRacesById["true-demon-lord"];
  const demon = allRacesById["demon-slime"];
  it("estadísticas x4, MP x14 y poder total muy superior; Slime Divino aún más", () => {
    expect(tdl.baseStats.str.div(demon.baseStats.str).toNumber()).toBeCloseTo(4, 1);
    expect(tdl.baseStats.mp.div(demon.baseStats.mp).toNumber()).toBeGreaterThanOrEqual(13);
    expect(evolutionPowerGainPercent("demon-slime", "true-demon-lord")).toBeGreaterThan(evolutionPowerGainPercent("slime", "demon-slime"));
    expect(evolutionPowerGainPercent("demon-slime", "true-demon-lord")).toBeGreaterThan(450);
    expect(allRacesById["divine-slime"].baseStats.str.gt(tdl.baseStats.str.mul(2.4))).toBe(true);
    // la evolución final debe ser un salto mayor que el del Verdadero Rey Demonio (feedback: +186 % era poco)
    expect(evolutionPowerGainPercent("true-demon-lord", "divine-slime")).toBeGreaterThan(evolutionPowerGainPercent("demon-slime", "true-demon-lord"));
    expect(evolutionPowerGainPercent("true-demon-lord", "divine-slime")).toBeGreaterThan(700);
  });
  it("otorga Regeneración Infinita, inmunidades y las cuatro definitivas (y las hereda Slime Divino)", () => {
    for (const id of ["infinite-regeneration", "extreme-immunity", "raphael", "beelzebuth", "veldora-storm", "uriel"]) {
      expect(tdl.intrinsicSkillIds, id).toContain(id);
      expect(allRacesById["divine-slime"].intrinsicSkillIds, id).toContain(id);
    }
    const actor = applyPassives(createActor({ id: "p", side: "player", defId: "hero", stats, x: 0 }), ["infinite-regeneration", "extreme-immunity"]);
    expect(actor.regenPctPerSec).toBeGreaterThanOrEqual(0.04);
    expect(actor.resistances.physical).toBeGreaterThanOrEqual(0.8);
    expect(actor.resistances.fire).toBeGreaterThanOrEqual(0.6);
  });
  it("Veldora invoca una tormenta y Uriel levanta una barrera para el grupo", () => {
    expect(toArenaSkill(skillsById["veldora-storm"])!.kind).toBe("summon");
    const uriel = toArenaSkill(skillsById.uriel)!;
    expect(uriel.buffAllies).toBe(true);
    expect(uriel.buffs?.find((buff) => buff.stat === "def")!.multiplier).toBeGreaterThanOrEqual(2);
  });
  it("hay sinergias para las definitivas con ids válidos", () => {
    const ids = ["wisdom-hunger", "true-demon-lord-set", "absolute-bulwark", "merciful-oath", "storm-sage"];
    for (const id of ids) for (const skillId of namedSynergies.find((syn) => syn.id === id)!.skillIds) expect(skillsById[skillId], skillId).toBeDefined();
  });
});

describe("habilidades de enemigos poderosos", () => {
  it("hay al menos 15 especificaciones válidas y reutilizables", () => {
    expect(enemySkillIds.length).toBeGreaterThanOrEqual(15);
    for (const id of enemySkillIds) {
      const spec = enemySkills[id];
      expect(spec.id).toBe(id);
      expect(spec.cooldownMs).toBeGreaterThan(0);
      if (spec.kind === "area" || spec.kind === "projectile") expect(spec.power).toBeGreaterThan(0);
      if (spec.kind === "area") expect(spec.rangePx).toBeGreaterThan(0);
    }
  });
});

describe("requisitos de las evoluciones finales (feedback: con 6 núcleos de Orc Lord se llegaba a Slime Divino)", () => {
  it("el Verdadero Rey Demonio y el Slime Divino piden jefes y materiales de capítulos tardíos y mucho nivel/almas", () => {
    const tdl = evolutionsById["demon-slime-to-true-demon-lord"];
    const divine = evolutionsById["true-demon-lord-to-divine-slime"];
    expect(tdl.requiredLevel).toBeGreaterThanOrEqual(40);
    expect(divine.requiredLevel).toBeGreaterThanOrEqual(58);
    expect(divine.soulCost.toNumber()).toBeGreaterThan(tdl.soulCost.toNumber() * 10);
    expect(tdl.requiredStageIds).toEqual(expect.arrayContaining(["walpurgis-clayman", "labyrinth-zegion"]));
    expect(divine.requiredStageIds).toEqual(expect.arrayContaining(["labyrinth-zegion", "luminus-queen", "leon-throne", "ludora-marshal"]));
    for (const id of divine.requiredStageIds!) expect(stages.find((stage) => stage.id === id)!.chapter, id).toBeLessThanOrEqual(15); // no exige a los jefes finales (caps 16-17)
    expect(Object.keys(divine.materialCosts).length).toBeGreaterThanOrEqual(6);
  });
});
