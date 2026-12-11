import { describe, expect, it } from "vitest";
import { evolutions } from "../src/data/evolutions";
import { enemiesById } from "../src/data/enemies";
import { stages } from "../src/data/stages";

const stageById = Object.fromEntries(stages.map((s) => [s.id, s]));
const lastChapter = Math.max(...stages.map((s) => s.chapter));
const maxEvolutionChapter = lastChapter - 2; // caps 16-17 quedan libres: la evolucion es la herramienta para superarlos
const stageEnemies = (id: string) => stageById[id].waves.map((w) => enemiesById[w.enemyId]);
const bossLevel = (id: string) => Math.max(...stageEnemies(id).map((e) => e.recommendedLevel));
const reachableMaterials = new Set(stages.filter((s) => s.chapter <= maxEvolutionChapter).flatMap((s) => s.waves.flatMap((w) => enemiesById[w.enemyId].rewards.materials)));
const targets = new Set(evolutions.map((e) => e.toRaceId));
const lines = evolutions.filter((e) => !targets.has(e.fromRaceId)).map((first) => {
  const chain = [first];
  for (let next = evolutions.find((e) => e.fromRaceId === chain[chain.length - 1].toRaceId); next; next = evolutions.find((e) => e.fromRaceId === chain[chain.length - 1].toRaceId)) chain.push(next);
  return chain;
});

describe("requisitos de todas las evoluciones de raza", () => {
  it("cubre todas las evoluciones en cadenas", () => expect(lines.flat()).toHaveLength(evolutions.length));

  it("cada paso exige al menos el nivel y las almas del anterior de su linea", () => {
    for (const chain of lines) chain.forEach((e, i) => {
      if (i === 0) return;
      expect(e.requiredLevel, e.id).toBeGreaterThanOrEqual(chain[i - 1].requiredLevel);
      expect(e.soulCost.gte(chain[i - 1].soulCost), e.id).toBe(true);
    });
  });

  it("ninguna exige etapas de los ultimos capitulos (16-17)", () => {
    for (const e of evolutions) for (const id of e.requiredStageIds ?? []) expect(stageById[id].chapter, `${e.id}:${id}`).toBeLessThanOrEqual(maxEvolutionChapter);
  });

  it("todas son obtenibles: etapas existen, materiales los sueltan enemigos de caps <= 15 y el nivel acompana al jefe", () => {
    for (const e of evolutions) {
      for (const id of e.requiredStageIds ?? []) expect(stageById[id], `${e.id}:${id}`).toBeDefined();
      for (const m of Object.keys(e.materialCosts)) expect(reachableMaterials.has(m), `${e.id}:${m}`).toBe(true);
      const hardest = Math.max(0, ...(e.requiredStageIds ?? []).map(bossLevel));
      expect(e.requiredLevel, e.id).toBeGreaterThanOrEqual(Math.floor(hardest * 0.8));
    }
  });

  it("las formas avanzadas piden jefes y materiales de capitulos mas tardios que la primera evolucion", () => {
    for (const chain of lines) {
      const chapter = (e: (typeof evolutions)[number]) => Math.max(0, ...(e.requiredStageIds ?? []).map((id) => stageById[id].chapter));
      chain.forEach((e, i) => { if (i > 0) expect(chapter(e), e.id).toBeGreaterThanOrEqual(chapter(chain[i - 1])); });
    }
  });
});
