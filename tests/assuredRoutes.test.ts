import { describe, expect, it } from "vitest";
import { enemiesById } from "../src/data/enemies";
import { missions } from "../src/data/missions";
import { evolutionRoutes, practiceRequiredProgress, practiceSkillsByEnemyId, skillEvolutionDefinitions } from "../src/data/skillProgression";
import { skillSource, sourceText } from "../src/data/skillSources";
import { skillsById } from "../src/data/skills";
import { stages } from "../src/data/stages";

// Habilidades base de cadena que antes solo venían del cuestionario o de un robo al azar.
const ASSURED = ["predator", "great-sage", "analyst", "cook", "creator", "degenerate", "fusionist", "healer", "mathematician", "musician", "researcher", "tuner"];
const targets = new Set(skillEvolutionDefinitions.map((e) => e.toSkillId));
const baseSkills = [...new Set(skillEvolutionDefinitions.map((e) => e.fromSkillId))].filter((id) => !targets.has(id) && evolutionRoutes(id).length > 0);
const chapterOfEnemy = (enemyId: string) => Math.min(...stages.filter((s) => s.waves.some((w) => w.enemyId === enemyId)).map((s) => s.chapter));

describe("fuentes deterministas de las habilidades base de cadena", () => {
  it("toda habilidad base de toda cadena a definitiva/Manas tiene una fuente determinista (práctica, misión) de capítulo <= 14", () => {
    expect(baseSkills.length).toBeGreaterThan(20);
    for (const id of baseSkills) {
      const practice = Object.entries(practiceSkillsByEnemyId).filter(([, list]) => list.includes(id)).map(([enemyId]) => chapterOfEnemy(enemyId));
      const mission = missions.filter((m) => m.reward.skillId === id).map((m) => m.requiresStageId ? stages.find((s) => s.id === m.requiresStageId)!.chapter : 1);
      const chapters = [...practice, ...mission];
      expect(chapters.length, `${id} sin fuente`).toBeGreaterThan(0);
      expect(Math.min(...chapters), id).toBeLessThanOrEqual(14);
    }
  });

  it("las 12 habilidades sin fuente tienen un enemigo propio de cap. 3-12, distinto por habilidad, con práctica creciente", () => {
    const enemies = ASSURED.map((id) => skillSource(id)!.enemyId);
    expect(new Set(enemies).size).toBe(ASSURED.length);
    let last = 0;
    const byChapter = ASSURED.map((id) => ({ id, ch: skillSource(id)!.chapter, need: practiceRequiredProgress[id] }));
    for (const { id, ch, need } of byChapter) {
      expect(ch, id).toBeGreaterThanOrEqual(3);
      expect(ch, id).toBeLessThanOrEqual(12);
      expect(enemiesById[skillSource(id)!.enemyId], id).toBeDefined();
      expect(need, id).toBeGreaterThanOrEqual(20);
    }
    // más tardío = más práctica (no decreciente al ordenar por capítulo)
    for (const { ch, need } of [...byChapter].sort((a, b) => a.ch - b.ch || a.need - b.need)) { expect(need).toBeGreaterThanOrEqual(last - 0); last = need; }
  });

  it("el texto de fuente dice quién y en qué capítulo", () => {
    const s = skillSource("predator")!;
    expect(sourceText("predator")).toBe(`Se aprende devorando: ${enemiesById[s.enemyId].name}, Cap. ${s.chapter}`);
    expect(sourceText("fighter-que-no-existe")).toBeUndefined();
  });
});
