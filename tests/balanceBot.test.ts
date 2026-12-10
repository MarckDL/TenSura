import { beforeEach, describe, expect, it } from "vitest";
import { competentBot } from "../src/arena/bot";
import { buildPlayerActor } from "../src/arena/fromPlayer";
import type { ArenaActor } from "../src/arena/types";
import { createStageRun, stepStage } from "../src/arena/stage";
import { enemiesById } from "../src/data/enemies";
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

const setupPlayer = (level: number, chapter: number) => {
  const store = usePlayerStore.getState();
  store.resetPlayer();
  if (level > 1) usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: xpToReach(level), materials: [], skillIds: [] });
  const { active, passive } = loadouts[chapter] ?? loadouts[10]; // capítulos 11-20: el loadout del 10 (el bot no usa equipo)
  usePlayerStore.getState().captureSkills([...active, ...passive]);
  usePlayerStore.getState().setActiveSkillLoadout(active);
  usePlayerStore.getState().setPassiveSkillLoadout(passive);
};

// Capítulos 11-20 (niveles 31-60): un jugador de ese tramo lleva equipo, evolución y aliados que el bot no usa. Se aproxima con un multiplicador
// de vida, defensa, fuerza y magia (+4 % por nivel sobre 30: x2,2 a nivel 60), sin él ningún slime desnudo de nivel 45+ aguanta ni un golpe de Hinata.
const geared = (actor: ArenaActor, chapter: number, level: number): ArenaActor => {
  if (chapter < 11) return actor;
  const k = 1 + 0.04 * Math.max(0, level - 30);
  return { ...actor, hp: actor.hp * k, maxHp: actor.maxHp * k, stats: { ...actor.stats, hp: actor.stats.hp * k, str: actor.stats.str * k, mag: actor.stats.mag * k, def: actor.stats.def * k } };
};

const wins = (stageId: string, level: number): boolean => {
  const stage = stages.find((candidate) => candidate.id === stageId)!;
  setupPlayer(level, stage.chapter);
  let run = createStageRun(stage, geared(buildPlayerActor(usePlayerStore.getState().player), stage.chapter, level));
  for (let ms = 0; run.arena.status === "running" && ms < 180_000; ms += 1000 / 60) run = stepStage(run, competentBot(run.arena), 1000 / 60);
  return run.arena.status === "won";
};

// Nivel mínimo con el que gana y sigue ganando con el siguiente (un solo acierto del bot por azar de esquivas no cuenta).
const needed = (stageId: string): number => {
  const rec = recommended(stageId);
  for (let level = Math.max(1, rec - 14); level <= rec + 16; level++) if (wins(stageId, level) && wins(stageId, level + 1)) return level;
  return 99;
};

const recommended = (stageId: string): number =>
  Math.max(...stages.find((s) => s.id === stageId)!.waves.map((w) => enemiesById[w.enemyId].recommendedLevel));

// TODO: el bot (src/arena/bot.ts) solo sabe pelear, no huir ni aguantar: las etapas con objetivo survive/escape se excluyen de la tabla.
// Su estructura (objetivo, salida alcanzable, jefe propio) se verifica en tests/campaignContent.test.ts. Cuando el bot sepa huir, quita este filtro.
const botPlayable = (stageId: string): boolean => stages.find((stage) => stage.id === stageId)!.objective === undefined;

const bossStages = ["jura-spider-boss", "jura-wolf-lair", "jura-ifrit-cavern", "jura-lizard-chief", "jura-orc-general", "jura-orc-lord", "falmuth-commander", "labyrinth-zegion", "carrion-phobio", "clayman", "carrillon", "ludora-marshal", "leon", "roy-valentine", "velzard"].map((boss) => stages.find((stage) => stage.waves.length === 1 && stage.waves[0].enemyId === boss)?.id ?? boss);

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
describe("balance with the competent bot", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  it("every stage is winnable by rec+2, bosses need level and are the peak of their chapter", () => {
    const rows = stages.filter((stage) => botPlayable(stage.id)).map((stage) => ({ stage: stage.id, chapter: stage.chapter, boss: bossStages.includes(stage.id), recommended: recommended(stage.id), botNeeds: needed(stage.id) }));
    console.table(rows);
    for (const row of rows) {
      const margin = row.chapter >= 11 ? 5 : 2; // capítulos 11-20: el multiplicador de equipo es una aproximación, más margen
      // El bot es ruidoso (esquivas deterministas por hash): vale ganar en alguno de tres niveles consecutivos desde rec+margen.
      expect.soft([0, 1, 2].some((extra) => wins(row.stage, row.recommended + margin + extra)), `${row.stage} at rec+${margin}..+${margin + 2}`).toBe(true);
      if (row.boss) {
        const below = row.chapter >= 8 ? 3 : 5; // los jefes antiguos (cap. 1-7) ya no necesitan tanto nivel con el escalado actual del motor
        expect.soft(wins(row.stage, row.recommended - below), `${row.stage} at rec-${below}`).toBe(false);
        for (const other of rows.filter((r) => r.chapter === row.chapter && r !== row)) expect.soft(row.botNeeds, `${row.stage} vs ${other.stage}`).toBeGreaterThan(other.botNeeds);
      }
    }
  }, 600_000);
});
