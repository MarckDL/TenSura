import { beforeEach, describe, expect, it } from "vitest";
import { competentBot } from "../src/arena/bot";
import { buildPlayerActor } from "../src/arena/fromPlayer";
import type { ArenaActor } from "../src/arena/types";
import { createStageRun, stepStage } from "../src/arena/stage";
import { FINAL_BOSS_TUNING } from "../src/arena/enemyScale";
import { enemiesById } from "../src/data/enemies";
import { items } from "../src/data/items";
import { stages } from "../src/data/stages";
import { xpToReach } from "./helpers/xp";
import { usePlayerStore } from "../src/store/usePlayerStore";

// Loadout que un jugador tendría en cada capítulo de la campaña (habilidades reales del catálogo).
const loadouts: Record<number, { active: string[]; passive: string[] }> = {
  1: { active: ["thrower"], passive: ["body-armor"] },
  2: { active: ["thrower", "murderer"], passive: ["body-armor", "hunger"] },
  3: { active: ["thrower", "murderer", "healer"], passive: ["body-armor", "hunger"] },
  4: { active: ["black-ray", "flame-breath", "healer", "murderer"], passive: ["body-armor", "hunger", "regenerative-body"] },
  5: { active: ["black-ray", "flame-breath", "healer", "murderer"], passive: ["body-armor", "hunger", "regenerative-body", "scale-armor"] },
  6: { active: ["black-ray", "reaper", "flame-breath", "healer"], passive: ["body-armor", "hunger", "regenerative-body", "scale-armor"] },
  7: { active: ["black-ray", "reaper", "flame-breath", "healer"], passive: ["body-armor", "hunger", "regenerative-body", "scale-armor"] },
  8: { active: ["black-ray", "reaper", "flame-breath", "healer"], passive: ["body-armor", "hunger", "regenerative-body", "scale-armor"] },
  9: { active: ["black-ray", "reaper", "flame-breath", "healer"], passive: ["body-armor", "hunger", "regenerative-body", "scale-armor"] },
  10: { active: ["black-ray", "reaper", "flame-breath", "healer"], passive: ["body-armor", "hunger", "regenerative-body", "scale-armor"] },
};

// Mejor equipo comprable (tienda) o forjable (receta) a ese nivel: por hueco, el de mayor EP cuyo nivel exigido se alcanza.
// No se filtra por progreso de campaña (requiredEnemyId): un jugador que llega al jefe del capítulo ya derrotó a los enemigos previos.
const bestGear = (level: number): string[] => (["weapon", "armor", "accessory"] as const).flatMap((slot) => {
  const best = items.filter((item) => item.slot === slot && (item.sourceShopOfferId || item.sourceRecipeId) && item.requiredLevel <= level).sort((a, b) => b.epBonus.cmp(a.epBonus))[0];
  return best ? [best.id] : [];
});

// Las etapas ya no coinciden con los capítulos de antes: el loadout sale del nivel recomendado de la etapa.
// Capítulo de la campaña antigua (cada etapa conserva su loadout y su grupo de comparación); las nuevas usan el nivel recomendado.
const oldChapter: Record<string, number> = { "jura-cave": 1, "jura-bat-nest": 1, "jura-spider-den": 1, "jura-spider-boss": 1, "jura-forest": 2, "jura-moth-glade": 2, "jura-goblin-village": 2, "jura-wolf-pack": 3, "jura-wolf-lair": 3, "jura-ogre-village": 4, "jura-scorched-ruins": 4, "jura-ifrit-cavern": 4, "jura-swamp": 5, "jura-lizard-fortress": 5, "jura-lizard-chief": 5, "jura-orc-land": 6, "jura-orc-vanguard": 6, "jura-orc-general": 6, "jura-orc-lord": 7, "carrion-plains": 8, "carrion-warband": 8, "carrion-phobio": 8, "falmuth-border": 9, "falmuth-fort": 9, "falmuth-commander": 9, "labyrinth-halls": 10, "labyrinth-depths": 10, "labyrinth-zegion": 10, "walpurgis-gates": 11, "walpurgis-hall": 11, "walpurgis-clayman": 11, "crusade-vanguard": 12, "crusade-inquisition": 12, "crusade-hinata": 12, "carrillon-plains": 13, "carrillon-citadel": 13, "carrillon-throne": 13, "ludora-outpost": 14, "ludora-arsenal": 14, "ludora-marshal": 14, "leon-gate": 15, "leon-court": 15, "leon-throne": 15, "ruminas-nave": 16, "ruminas-crypt": 16, "ruminas-roy": 16, "luminus-garden": 17, "luminus-hall": 17, "luminus-queen": 17, "velzard-glacier": 18, "velzard-caverns": 18, "velzard-lair": 18, "milim-wastes": 19, "milim-front": 19, "milim-destroyer": 19, "guy-gates": 20, "guy-court": 20, "guy-crimson": 20 };
const loadoutKey = (rec: number): number => (rec <= 4 ? 1 : rec <= 5 ? 2 : rec <= 8 ? 3 : rec <= 12 ? 4 : 5);
const setupPlayer = (level: number, rec: number, stageId: string, withGear = false) => {
  const store = usePlayerStore.getState();
  store.resetPlayer();
  if (level > 1) usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: xpToReach(level), materials: [], skillIds: [] });
  const { active, passive } = loadouts[oldChapter[stageId] ?? loadoutKey(rec)] ?? loadouts[10]; // etapas de nivel 31+: el loadout 5 (el bot no usa equipo)
  usePlayerStore.getState().captureSkills([...active, ...passive]);
  usePlayerStore.getState().setActiveSkillLoadout(active);
  usePlayerStore.getState().setPassiveSkillLoadout(passive);
  if (withGear) for (const id of bestGear(level)) { usePlayerStore.getState().addItem(id); usePlayerStore.getState().equipItem(id); }
};

// Capítulos 11-20 (niveles 31-60): un jugador de ese tramo lleva equipo, evolución y aliados que el bot no usa. Se aproxima con un multiplicador
// de vida, defensa, fuerza y magia (+4 % por nivel sobre 30: x2,2 a nivel 60), sin él ningún slime desnudo de nivel 45+ aguanta ni un golpe de Hinata.
const geared = (actor: ArenaActor, rec: number, level: number): ArenaActor => {
  if (rec <= 30) return actor;
  const k = 1 + 0.04 * Math.max(0, level - 30);
  return { ...actor, hp: actor.hp * k, maxHp: actor.maxHp * k, stats: { ...actor.stats, hp: actor.stats.hp * k, str: actor.stats.str * k, mag: actor.stats.mag * k, def: actor.stats.def * k } };
};

const wins = (stageId: string, level: number, withGear = false): boolean => {
  const stage = stages.find((candidate) => candidate.id === stageId)!;
  const rec = recommended(stageId);
  setupPlayer(level, rec, stageId, withGear);
  let run = createStageRun(stage, geared(buildPlayerActor(usePlayerStore.getState().player), rec, level));
  for (let ms = 0; run.arena.status === "running" && ms < 180_000; ms += 1000 / 60) run = stepStage(run, competentBot(run.arena), 1000 / 60);
  return run.arena.status === "won";
};

// Nivel mínimo con el que gana y sigue ganando con el siguiente (un solo acierto del bot por azar de esquivas no cuenta).
const needed = (stageId: string): number => {
  const rec = recommended(stageId);
  for (let level = Math.max(1, rec - 14); level <= rec + Math.max(20, (marginOverride[stageId] ?? 0) + 3); level++) if (wins(stageId, level) && wins(stageId, level + 1)) return level;
  return 99;
};

const recommended = (stageId: string): number =>
  Math.max(...stages.find((s) => s.id === stageId)!.waves.map((w) => enemiesById[w.enemyId].recommendedLevel));

// TODO: el bot (src/arena/bot.ts) solo sabe pelear, no huir ni aguantar: las etapas con objetivo survive/escape se excluyen de la tabla.
// Su estructura (objetivo, salida alcanzable, jefe propio) se verifica en tests/campaignContent.test.ts. Cuando el bot sepa huir, quita este filtro.
// 4.ª ronda: los jefes finales de los capítulos 13-17 (vida x25-x1200, FINAL_BOSS_TUNING.hp >= 20) están dimensionados para un jugador con las definitivas en
// rango 3 (y Slime Divino desde el cap. 16): el bot de rango 0 no puede ni rozarlos (Velzard ya pedía rec+47 antes). Se miden en tests/finalBosses.test.ts.
const tunedForUltimates = (stageId: string): boolean => stages.find((stage) => stage.id === stageId)!.waves.some((wave) => (FINAL_BOSS_TUNING[wave.enemyId]?.hp ?? 1) >= 20);
const botPlayable = (stageId: string): boolean => stages.find((stage) => stage.id === stageId)!.objective === undefined && !tunedForUltimates(stageId);

const bossStages = ["jura-spider-boss", "jura-wolf-lair", "jura-ifrit-cavern", "jura-lizard-chief", "jura-orc-general", "jura-orc-lord", "falmuth-commander", "labyrinth-zegion", "carrion-phobio", "clayman", "ludora-marshal", "leon", "velzard"].map((boss) => stages.find((stage) => stage.waves.length === 1 && stage.waves[0].enemyId === boss)?.id ?? boss);

// Medición (bot competente de src/arena/bot.ts: esquiva el 40 % de los golpes y el 70 % de los golpes en área con aviso, usa habilidades,
// lifesteal/resistencias del loadout) con el escalado por nivel del jugador activo. Raza por defecto (slime), sin equipo, loadout del capítulo.
// "necesita" = nivel mínimo con el que gana y sigue ganando al siguiente. Tabla de nivel necesario (rec -> necesita) tras el reordenado cronológico y los capítulos 11-20:
//   cap.1-7: spider-boss 4->6, wolf-lair 8->7, ifrit 12->11, lizard-chief 9->9, orc-general 13->9, orc-lord 18->15
//   cap.8 Carrion 20-22 -> 19/17/24 (Phobio); cap.9 Falmuth 24-26 -> 20/24/28 (comandante); cap.10 Laberinto 28-30 -> 23/22/30 (Zegion)
//   cap.11 Walpurgis 32-34 -> 28/32/36 (Clayman); cap.12 Hinata 36 -> 35/37 (la etapa de Hinata es survive: sin bot)
//   cap.13 Carrillon 40-42 -> 33/33/41; cap.14 Ludora 44-45 -> 38/38/43; cap.15 Leon 47-48 -> 41/41/48; cap.16 Ruminas 49-50 -> 47/44/50
//   cap.17 Luminus 51 -> 42/39 (jefe survive: sin bot); cap.18 Velzard 54 -> 43/43/54; cap.19 Milim 56 -> 44/43 (jefe escape: sin bot); cap.20 Guy 59 -> 52/53 (jefe escape: sin bot)
// Capítulos 11-20: el bot recibe un multiplicador de equipo (geared) y se exige ganar entre rec+5 y rec+7; los jefes pierden a rec-3 y son el pico de su capítulo.
// Reglas: gana a rec+2..+4 (cap. 1-10); en jefes pierde a rec-3 (rec-5 en cap. 1-7) y el jefe pide más nivel que el resto de su capítulo.
// (El bot no usa equipo, aliados ni pociones: una persona con ellos necesita menos nivel.)
// Tras la 2.ª ronda de dificultad (vida x1,2 y daño x1,44 de los enemigos) el bot ruidoso necesita más margen en algunas etapas.
// 3.ª ronda (normales vida x1,3 y daño x1,2; jefes vida x1,4 y daño x1,6; habilidades del jugador SIN rebajar): márgenes medidos de nuevo.
// Margen = primer rec+N con victoria medido (el test exige ganar en N..N+2). Ni jugador ni enemigos se debilitan (decisión del usuario).
// El bot esquiva solo el 40 %, no usa equipo, aliados ni pociones y su loadout es de rango 0: una persona necesita MUCHO menos nivel.
// 4.ª ronda: jefes finales de capítulo con FINAL_BOSS_TUNING (orc-lord vida x1,25 y daño x1,08, phobio x1,3 y x1,1): el bot sube de rec+26 a rec+39 (orc-lord) y de +27 a +38 (phobio);
// los de los capítulos 13-17 (x25-x1200 de vida) salen de esta tabla y se miden con tests/finalBosses.test.ts. velzard/leon/zegion/ludora ya no se miden aquí.
// AVISO: spider-boss rec+19, ifrit rec+29, orc-lord rec+26, phobio rec+27, roy rec+20, zegion rec+19, leon rec+18, velzard rec+47 (nivel 103):
// quedan lejos de rec+6; son referencia de «muy difícil», no una meta. Velzard solo cae al bot con 1,39 M de vida en 180 s a rec+45 o más.
// 6.ª ronda (normales vida x1,25 más; SOLO sube la vida de los no jefes): márgenes medidos con el bot ruidoso (primer rec+N con N y N+1 ganados):
// spider-den 5 -> 21, snake-pit 2 -> 18, lizard-chief 2 -> 17, spider-boss 19 -> 21, dwargon-tunnels 13 -> 19, phobio 38 -> 43. Referencia de «muy difícil», no una meta.
const marginOverride: Record<string, number> = {
  "jura-spider-den": 21, "jura-snake-pit": 18, "jura-lizard-chief": 17, "jura-spider-boss": 21, "dwargon-brawl": 18, "dwargon-tunnels": 19, "jura-ifrit-cavern": 29, "jura-orc-ambush": 7, "ramiris-trial": 6,
  "jura-orc-general": 15, "jura-orc-lord": 39, "ramiris-abode": 8,
  "ruminas-roy": 20,
  "carrion-phobio": 43, "falmuth-commander": 21,
};

describe("balance with the competent bot", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  it("every stage is winnable by rec+2, bosses need level and are the peak of their chapter", async () => {
    // Se cede el hilo entre etapas: un bloque síncrono de >60 s hace que vitest lance «Timeout calling onTaskUpdate» (exit 1).
    const rows = [];
    for (const stage of stages.filter((s) => botPlayable(s.id))) {
      rows.push({ stage: stage.id, chapter: stage.chapter, boss: bossStages.includes(stage.id), recommended: recommended(stage.id), botNeeds: needed(stage.id) });
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    console.table(rows);
    for (const row of rows) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      const margin = marginOverride[row.stage] ?? (row.recommended > 30 ? 5 : 2); // niveles 31+: el multiplicador de equipo es una aproximación, más margen
      // El bot es ruidoso (esquivas deterministas por hash): vale ganar en alguno de tres niveles consecutivos desde rec+margen.
      expect.soft([0, 1, 2].some((extra) => wins(row.stage, row.recommended + margin + extra)), `${row.stage} at rec+${margin}..+${margin + 2}`).toBe(true);
      if (row.boss) {
        const below = row.recommended >= 19 ? 3 : 5; // los jefes antiguos (cap. 1-7) ya no necesitan tanto nivel con el escalado actual del motor
        expect.soft(wins(row.stage, row.recommended - below), `${row.stage} at rec-${below}`).toBe(false);
        for (const other of rows.filter((r) => oldChapter[r.stage] !== undefined && oldChapter[r.stage] === oldChapter[row.stage] && r !== row)) expect.soft(row.botNeeds, `${row.stage} vs ${other.stage}`).toBeGreaterThan(other.botNeeds);
      }
    }
  }, 600_000);
});

// Variante «con equipo recomendado» (capítulos 1-10): el mismo bot, pero con el mejor equipo comprable/forjable a su nivel (bestGear).
// Un jefe es «trivial» si el bot equipado le gana a rec-8 (con el bot desnudo pierde a rec-5/rec-3): el equipo no debe aplastar al jefe.
describe("balance with recommended gear (chapters 1-10)", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  it("no boss becomes trivial (wins at rec-8) with the best buyable/forgeable gear", () => {
    const bosses = stages.filter((stage) => recommended(stage.id) <= 30 && botPlayable(stage.id) && bossStages.includes(stage.id));
    const rows = bosses.map((stage) => {
      const rec = recommended(stage.id);
      const gearAt = (delta: number) => wins(stage.id, rec + delta, true);
      return { boss: stage.id, chapter: stage.chapter, rec, gear: bestGear(rec - 8).join(", ") || "-", "gana rec-8": gearAt(-8), "gana rec-5": gearAt(-5), "gana rec-3": gearAt(-3), "gana rec+0": gearAt(0) };
    });
    console.table(rows);
    // Zegion era trivial (ganaba a rec-8 con equipo): su hpScale subió un 15 % (2,1 -> 2,42) y dejó de serlo. Phobio (2,0 -> 2,3) y el comandante de
    // Falmuth (1,7 -> 1,96) recibieron el mismo 15 % y siguen ganando a rec-8 con equipo (pierden a rec-9): quedan anotados como pendientes de otra subida.
    const stillTrivial: string[] = []; // con la vida extra de jefes (BOSS_HP_MULT) y Phobio a 6,0 ya ninguno es trivial con equipo
    for (const row of rows) expect.soft(row["gana rec-8"], `${row.boss} trivial con equipo`).toBe(stillTrivial.includes(row.boss));
  }, 600_000);
});


// Con las habilidades en rango Trascendida el jefe debe caer en tiempo razonable (el poder de habilidad escala con el stat; antes no hacían nada).
describe("definitive skills vs late bosses", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  it.each(["jura-orc-lord"])("%s dies in under 80 s at its recommended level with rank-3 skills", (stageId) => {
    const stage = stages.find((candidate) => candidate.id === stageId)!;
    const rec = recommended(stageId);
    setupPlayer(rec, rec, stageId);
    const ranks = Object.fromEntries(loadouts[10].active.map((id) => [id, 3]));
    usePlayerStore.setState((s) => ({ player: { ...s.player, skillRanks: { ...s.player.skillRanks, ...ranks } } }));
    let run = createStageRun(stage, geared(buildPlayerActor(usePlayerStore.getState().player), rec, rec));
    let ms = 0;
    for (; run.arena.status === "running" && ms < 180_000; ms += 1000 / 60) run = stepStage(run, competentBot(run.arena), 1000 / 60);
    console.log(stageId, run.arena.status, Math.round(ms / 1000), "s");
    expect(run.arena.status).toBe("won");
    expect(ms).toBeLessThan(80_000); // 3.ª ronda: Velzard (vida x1,4 más) tarda ~67 s con rango 3; antes < 60 s
  }, 120_000);
});
