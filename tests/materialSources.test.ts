import { describe, expect, it } from "vitest";
import { allyDefs } from "../src/data/allies";
import { evolutions } from "../src/data/evolutions";
import { UNKNOWN_SOURCE, materialSources } from "../src/data/materialSources";
import { recipes } from "../src/data/recipes";
import { rankCost } from "../src/data/skillRanks";
import { skillEvolutionDefinitions } from "../src/data/skillProgression";
import { skills } from "../src/data/skills";
import { WILL_SEED } from "../src/data/originManas";

describe("materialSources: dónde conseguir un material", () => {
  it.each([
    ["Gel de Slime", "Slime común (Cap. 1"],
    ["Núcleo de Orc Lord", "Geld, Orc Lord (Cap. 6 · Campamento del Orc Lord)"],
    ["Núcleo de Zegion", "Zegion, Rey Insecto (Cap. 13 · Cámara de Zegion)"],
    ["Corona Dorada", "Leon Cromwell, Rey Demonio Dorado (Cap. 14"],
    ["Bala Demoníaca", "Pistolero Demonio de Leon (Cap. 14"],
    ["Corazón de Hielo", "Velzard, Dragona de Hielo (Cap. 16"],
    [WILL_SEED, "poca probabilidad"],
    ["Colmillo de Phobio", "Phobio"],
    ["Hierba Hipokute", "Alquimia (8 Almas)"],
  ])("%s", (name, expected) => {
    const text = materialSources(name);
    expect(text).toContain(expected);
    expect(text).not.toBe(UNKNOWN_SOURCE);
  });

  it("máximo 3 fuentes y «y N más»", () => {
    const text = materialSources("Hierba Hipokute");
    expect(text).toMatch(/ y \d+ más$/);
    expect(text.match(/\(Cap\. \d+\)/g)?.length).toBeLessThanOrEqual(3);
  });

  it("las misiones que dan el material cuentan como fuente", () => {
    expect(materialSources("Bala Demoníaca")).toContain("Misión: ");
  });

  it("material desconocido", () => expect(materialSources("Polvo Inexistente")).toBe(UNKNOWN_SOURCE));

  it("todo material de requisitos (evoluciones, aliados, rangos, Forja) tiene fuente conocida", () => {
    const names = new Set<string>([
      WILL_SEED,
      ...evolutions.flatMap((e) => Object.keys(e.materialCosts)),
      ...skillEvolutionDefinitions.flatMap((e) => Object.keys(e.materialCosts)),
      ...allyDefs.flatMap((a) => [...Object.keys(a.namingMaterials ?? {}), ...Object.keys(a.evolvesTo?.materials ?? {})]),
      ...skills.flatMap((s) => [1, 2, 3].flatMap((r) => Object.keys(rankCost(s, r).materials))),
      ...recipes.flatMap((r) => Object.keys(r.materialCosts)),
    ]);
    expect(names.size).toBeGreaterThan(20);
    for (const name of names) expect(materialSources(name), name).not.toBe(UNKNOWN_SOURCE);
  });
});
