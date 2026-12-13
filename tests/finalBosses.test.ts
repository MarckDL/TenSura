import { beforeEach, describe, expect, it } from "vitest";
import { competentBot } from "../src/arena/bot";
import { FINAL_BOSS_TUNING, enemyDamageFloor } from "../src/arena/enemyScale";
import { createEnemyActor } from "../src/data/arenaEnemies";
import { buildPlayerActor } from "../src/arena/fromPlayer";
import { createStageRun, stepStage } from "../src/arena/stage";
import { enemiesById } from "../src/data/enemies";
import { stages } from "../src/data/stages";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { statsForLevel } from "../src/utils/progression";
import { xpToReach } from "./helpers/xp";

// 4.ª ronda de dificultad: jefes finales de capítulo calibrados con una ESTIMACIÓN de DPS (no con el bot de balanceBot, que lleva rango 0 y raza base).
// Jugador de referencia: las 4 definitivas más potentes en rango 3 (5.ª ronda: ahora >= 12x la mejor normal en rango 0, sin suelo artificial de poder) + 4 pasivas, equipo aproximado
// con el multiplicador de balanceBot (+4 % por nivel sobre 30). Verdadero Rey Demonio hasta el cap. 15; Slime Divino (stats x10, MP x9, nivel 58) desde el 16.
// DPS = daño causado a un jefe con vida enorme en 60 s con el bot sin esquivar (tiempo útil 100 %) y el jugador curado (solo mide ataque).
// Tiempo estimado = vida / (UPTIME x DPS); UPTIME 0,65 = esquiva imperfecta (rodar, recolocarse, cubrirse).
const UPTIME = 0.65;
const loadout = ["celestial-shot", "absolute-inversion", "asmodeus", "beelzebuth"];
const passive = ["body-armor", "hunger", "regenerative-body", "scale-armor"];

type Ref = { stageId: string; boss: string; race: string; level: number };
const reference = (stageId: string, race: string, level: number): Ref => ({ stageId, boss: stages.find((s) => s.id === stageId)!.waves[0].enemyId, race, level });
const plan: (Ref & { targetSec: number })[] = [
  { ...reference("labyrinth-zegion", "true-demon-lord", 48), targetSec: 40 },
  { ...reference("labyrinth-veldora", "true-demon-lord", 50), targetSec: 45 },
  { ...reference("leon-throne", "true-demon-lord", 50), targetSec: 55 },
  { ...reference("velgrynd-clash", "true-demon-lord", 56), targetSec: 70 },
  { ...reference("ludora-marshal", "true-demon-lord", 55), targetSec: 70 },
  { ...reference("guy-crimson", "divine-slime", 58), targetSec: 100 },
  { ...reference("velzard-lair", "divine-slime", 58), targetSec: 110 },
  { ...reference("milim-destroyer", "divine-slime", 60), targetSec: 140 },
  { ...reference("ivarage-awakening", "divine-slime", 60), targetSec: 170 },
];

const estimate = ({ stageId, race, level }: Ref) => {
  usePlayerStore.getState().resetPlayer();
  usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: xpToReach(level), materials: [], skillIds: [] });
  usePlayerStore.getState().captureSkills([...loadout, ...passive]);
  usePlayerStore.getState().setActiveSkillLoadout(loadout);
  usePlayerStore.getState().setPassiveSkillLoadout(passive);
  usePlayerStore.setState((s) => ({ player: { ...s.player, raceId: race, skillRanks: Object.fromEntries(loadout.map((id) => [id, 3])), stats: statsForLevel(race, level, s.player.attributeBonuses) } }));
  let actor = buildPlayerActor(usePlayerStore.getState().player);
  const gear = 1 + 0.04 * Math.max(0, level - 30);
  actor = { ...actor, hp: actor.hp * gear, maxHp: actor.maxHp * gear, stats: { ...actor.stats, hp: actor.stats.hp * gear, str: actor.stats.str * gear, mag: actor.stats.mag * gear, def: actor.stats.def * gear } };
  let run = createStageRun(stages.find((s) => s.id === stageId)!, actor);
  const bossId = run.arena.actors.find((x) => x.side === "enemy")!.id;
  const bossHp = run.arena.actors.find((x) => x.id === bossId)!.maxHp;
  const HUGE = 1e14;
  run = { ...run, arena: { ...run.arena, actors: run.arena.actors.map((x) => (x.id === bossId ? { ...x, hp: HUGE, maxHp: HUGE } : x)) } };
  let ms = 0;
  for (; ms < 60_000; ms += 1000 / 60) {
    run = stepStage(run, competentBot(run.arena, 0), 1000 / 60);
    run = { ...run, arena: { ...run.arena, status: "running", actors: run.arena.actors.map((x) => (x.side === "player" ? { ...x, hp: x.maxHp, state: x.state === "dead" ? "idle" : x.state } : x)) } };
  }
  const dps = (HUGE - run.arena.actors.find((x) => x.id === bossId)!.hp) / (ms / 1000);
  return { bossHp, dps, seconds: bossHp / (UPTIME * dps) };
};

describe("final bosses (4th difficulty round)", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  it("a Divine Slime / True Demon Lord with every ultimate at rank 3 needs ~target seconds per final boss, rising chapter by chapter", () => {
    const rows = plan.map((entry) => ({ ...entry, ...estimate(entry) }));
    console.table(rows.map((r) => ({ boss: r.boss, race: r.race, level: r.level, hp: Math.round(r.bossHp), dps: Math.round(r.dps), seconds: Math.round(r.seconds), target: r.targetSec })));
    for (const row of rows) {
      expect(FINAL_BOSS_TUNING[row.boss], row.boss).toBeDefined();
      expect(row.seconds, row.boss).toBeGreaterThan(row.targetSec * 0.7);
      expect(row.seconds, row.boss).toBeLessThan(row.targetSec * 1.4);
    }
    const sec = (boss: string) => rows.find((r) => r.boss === boss)!.seconds;
    // Los de Slime Divino (16-17) entran en la franja pedida de 90-180 s y los del cap. 17 son los más duros.
    for (const boss of ["guy-crimson", "velzard", "milim", "ivarage"]) { expect(sec(boss), boss).toBeGreaterThan(80); expect(sec(boss), boss).toBeLessThan(200); }
    expect(sec("ivarage")).toBeGreaterThan(sec("velzard"));
    expect(sec("milim")).toBeGreaterThan(sec("velzard"));
    expect(sec("velzard")).toBeGreaterThan(sec("ludora-marshal"));
    expect(sec("ludora-marshal")).toBeGreaterThan(sec("leon"));
    expect(sec("leon")).toBeGreaterThan(sec("zegion"));
    expect(FINAL_BOSS_TUNING.ivarage.damage).toBeGreaterThanOrEqual(FINAL_BOSS_TUNING.velzard.damage * 0.8);
    expect(FINAL_BOSS_TUNING.velzard.damage).toBeGreaterThan(FINAL_BOSS_TUNING.leon.damage);
  }, 120_000);

  it("a level-52 True Demon Lord (all ultimates, no Divine Slime) is far from killing Velzard: >= 5x the Divine time (a real gate, not a formality)", () => {
    const divine = estimate(reference("velzard-lair", "divine-slime", 58));
    const lord = estimate(reference("velzard-lair", "true-demon-lord", 52));
    console.log("velzard Divine", Math.round(divine.seconds), "s; level 52 True Demon Lord", Math.round(lord.seconds), "s");
    expect(lord.seconds).toBeGreaterThan(5 * divine.seconds);
    expect(lord.seconds).toBeGreaterThan(400);
  }, 120_000);

  it("the damage floor of final bosses climbs with the chapter, above the old 25 % cap for ch. 16-17 and never reaching ENEMY_HIT_CAP", () => {
    const frac = (boss: string, level: number) => enemyDamageFloor(createEnemyActor(boss, "b", 0, level), { maxHp: 1e6, resistances: {}, perks: { level } }, "physical") / 1e6;
    const rows = [["zegion", 48], ["leon", 50], ["ludora-marshal", 55], ["velzard", 58]] as const;
    const hits = rows.map(([boss, level]) => frac(boss, level));
    console.log(rows.map(([boss], i) => `${boss} ${(hits[i] * 100).toFixed(1)} %`).join(", "));
    hits.slice(1).forEach((hit, i) => expect(hit, rows[i + 1][0]).toBeGreaterThan(hits[i]));
    expect(frac("velzard", 58)).toBeGreaterThan(0.25);
    expect(frac("ivarage", 60)).toBeGreaterThan(0.3); // survive 90 s: menos daño por golpe que Velzard, pero con 1,2 M x de vida y fases de invocación
    expect(Math.max(...hits)).toBeLessThan(0.9);
  });
});
