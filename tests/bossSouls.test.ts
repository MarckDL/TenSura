import { describe, expect, it } from "vitest";
import { enemiesById } from "../src/data/enemies";
import { stages } from "../src/data/stages";
import { skillEvolutionDefinitions } from "../src/data/skillProgression";
import { deliveredSouls, FINAL_ROUND_BOSSES, HARD_BOSS_SECONDS, hardBossSouls, roundMinutes, roundsToAfford } from "../src/data/soulRewards";
import { evolutions as evolutionDefinitions } from "../src/data/evolutions";

const souls = (id: string) => enemiesById[id].rewards.souls;
const DIVINE = 1_500_000;
// Estas son las almas ANTES del ajuste (HEAD); los tempranos y los comunes no deben moverse.
const BEFORE: Record<string, number> = { "giant-black-spider": 60, "leader-wolf": 100, ifrit: 500, gabil: 250, "orc-general": 700, geld: 2500, gazel: 2639, charybdis: 1584 };

describe("almas de jefes difíciles", () => {
  it("los jefes tempranos y los enemigos comunes no cambian", () => {
    for (const [id, before] of Object.entries(BEFORE)) expect(souls(id), id).toBe(before);
    expect(souls("common-slime")).toBe(7); // 5 x1,3 (6.ª ronda: no jefes)
    expect(souls("falmuth-soldier")).toBe(179); // 138 x1,3
    expect(souls("ludora-trooper")).toBe(520); // 400 x1,3
    expect(Object.keys(HARD_BOSS_SECONDS).filter((id) => enemiesById[id].kind !== "boss")).toEqual([]);
  });

  it("nunca baja la recompensa y el jefe más difícil da más que uno medio y que uno temprano", () => {
    expect(hardBossSouls("ivarage", 12960)).toBeGreaterThanOrEqual(12960);
    expect(hardBossSouls("no-existe", 123)).toBe(123);
    expect(souls("ivarage")).toBeGreaterThan(souls("leon"));
    expect(souls("leon")).toBeGreaterThan(souls("clayman"));
    expect(souls("clayman")).toBeGreaterThan(souls("phobio"));
    expect(souls("ivarage")).toBeGreaterThan(2 * 12960 * 0.99);
    for (const [a, b] of [["velzard", "velgrynd"], ["milim", "velzard"], ["ivarage", "milim"], ["velgrynd", "leon"], ["leon", "zegion"]]) expect(souls(a), `${a}>${b}`).toBeGreaterThan(souls(b));
  });

  it("escala con el tiempo de victoria objetivo (monótono) y los topes de cap. 9-12 son moderados", () => {
    const ids = Object.keys(HARD_BOSS_SECONDS).sort((a, b) => HARD_BOSS_SECONDS[a] - HARD_BOSS_SECONDS[b]);
    const out = ids.map((id) => hardBossSouls(id, 0));
    for (let i = 1; i < out.length; i++) expect(out[i]).toBeGreaterThanOrEqual(out[i - 1]);
    for (const id of ["phobio", "falmuth-commander", "clayman", "masayuki"]) expect(souls(id), id).toBeLessThanOrEqual(18000);
  });

  it("las almas del Slime Divino salen de 3-6 rondas (con x1,6 de entrega) de los jefes finales de los caps. 13-17", () => {
    const round = FINAL_ROUND_BOSSES.reduce((sum, id) => sum + deliveredSouls(souls(id)), 0); // entregadas: x1,6
    const rounds = roundsToAfford(DIVINE, round);
    console.table({ round, rounds, horas: Math.round(rounds * roundMinutes() / 6) / 10 });
    for (const id of FINAL_ROUND_BOSSES) expect(stages.find((s) => s.waves.some((w) => w.enemyId === id))!.chapter, id).toBeGreaterThanOrEqual(13);
    expect(rounds).toBeGreaterThanOrEqual(3);
    expect(rounds).toBeLessThanOrEqual(6);
    expect(roundsToAfford(10, 3)).toBe(4);
  });

  it("una pasada completa de la campaña paga el Verdadero Rey Demonio pero NO el Divino (presupuesto 6.ª ronda)", () => {
    const pass = stages.reduce((total, stage) => total + deliveredSouls(stage.waves.reduce((sum, wave) => sum + enemiesById[wave.enemyId].rewards.souls * wave.count, 0)), 0);
    console.table({ pass });
    expect(pass).toBeGreaterThan(120_000);
    expect(pass).toBeLessThan(DIVINE); // ~993 k delivered; antes ~576 k
    expect(pass).toBeGreaterThan(DIVINE * 0.5);
  });

  it("el coste de la evolución final no se movió (1,5 M) y el Verdadero Rey Demonio sigue en 120 000", () => {
    expect(evolutionDefinitions.find((e) => e.id === "true-demon-lord-to-divine-slime")!.soulCost.toNumber()).toBe(DIVINE);
    expect(evolutionDefinitions.find((e) => e.id === "demon-slime-to-true-demon-lord")!.soulCost.toNumber()).toBe(120000);
    expect(skillEvolutionDefinitions.length).toBeGreaterThan(0);
  });
});
