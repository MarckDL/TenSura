import { describe, expect, it } from "vitest";
import { allyDefs } from "../src/data/allies";
import { enemiesById } from "../src/data/enemies";
import { evolutions } from "../src/data/evolutions";
import { rankCost } from "../src/data/skillRanks";
import { skillEvolutionDefinitions } from "../src/data/skillProgression";
import { skills } from "../src/data/skills";
import { stages } from "../src/data/stages";

// Regla: a partir del cap. 15 los poderes de enemigos y jefes escalan mucho; ningun requisito previo a la evolucion final puede depender de ellos.
const MAX_CHAPTER = 14;
const stageById = Object.fromEntries(stages.map((s) => [s.id, s]));
const sourcesOf: Record<string, number[]> = {};
for (const s of stages) for (const w of s.waves) for (const m of enemiesById[w.enemyId].rewards.materials) (sourcesOf[m] ??= []).push(s.chapter);
const firstChapter = (m: string) => Math.min(...(sourcesOf[m] ?? [99]));

type Req = { who: string; stages: string[]; materials: string[] };
const reqs: Req[] = [
  ...evolutions.map((e) => ({ who: `raza:${e.id}`, stages: e.requiredStageIds ?? [], materials: Object.keys(e.materialCosts) })),
  ...skillEvolutionDefinitions.map((e) => ({ who: `habilidad:${e.id}`, stages: [...(e.requiredStageIds ?? []), ...(e.secret ? [e.secret.revealStageId] : [])], materials: Object.keys(e.materialCosts) })),
  ...allyDefs.flatMap((a) => [
    ...(a.namingMaterials ? [{ who: `nombrar:${a.id}`, stages: a.joinStageId ? [a.joinStageId] : [], materials: Object.keys(a.namingMaterials) }] : []),
    ...(a.evolvesTo ? [{ who: `aliado:${a.id}`, stages: a.evolvesTo.stageId ? [a.evolvesTo.stageId] : [], materials: Object.keys(a.evolvesTo.materials ?? {}) }] : []),
  ]),
  ...skills.flatMap((s) => [1, 2, 3].map((r) => { const c = rankCost(s, r); return { who: `rango:${s.id}:${r}`, stages: c.requiresStageId ? [c.requiresStageId] : [], materials: Object.keys(c.materials) }; })),
];

describe("alcanzabilidad: ningun requisito depende del capitulo 15 o posterior", () => {
  it("evolucion de raza/habilidad/Manas/aliados/nombrado/rangos: etapas y materiales de caps <= 14", () => {
    expect(reqs.length).toBeGreaterThan(100);
    for (const r of reqs) {
      for (const id of r.stages) expect(stageById[id]?.chapter, `${r.who}:${id}`).toBeLessThanOrEqual(MAX_CHAPTER);
      for (const m of r.materials) expect(firstChapter(m), `${r.who}:${m}`).toBeLessThanOrEqual(MAX_CHAPTER);
    }
  });

  it("Slime Divino y los Manas: alcanzable con caps <= 14, sin Corazon de Hielo (Velzard), <= 10 unidades por material y 4-6 tipos el Divino", () => {
    const finals = [evolutions.find((e) => e.id === "true-demon-lord-to-divine-slime")!, ...skillEvolutionDefinitions.filter((e) => e.secret)];
    for (const e of finals) {
      for (const [m, n] of Object.entries(e.materialCosts)) {
        expect(firstChapter(m), `${e.id}:${m}`).toBeLessThanOrEqual(MAX_CHAPTER);
        expect(n, `${e.id}:${m}`).toBeLessThanOrEqual(10);
        expect(["Corazón de Hielo", "Escama de Hielo"], `${e.id}:${m}`).not.toContain(m);
      }
    }
    const divine = finals[0];
    expect(Object.keys(divine.materialCosts).length).toBeGreaterThanOrEqual(4);
    expect(Object.keys(divine.materialCosts).length).toBeLessThanOrEqual(6);
    expect(divine.requiredLevel).toBe(58);
    expect(divine.soulCost.toNumber()).toBe(1500000);
    expect(divine.requiredStageIds).toEqual(expect.arrayContaining(["labyrinth-zegion", "labyrinth-veldora", "leon-throne"]));
  });
});
