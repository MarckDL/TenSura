import { beforeEach, describe, expect, it } from "vitest";
import { competentBot } from "../src/arena/bot";
import { buildPlayerActor } from "../src/arena/fromPlayer";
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
  const { active, passive } = loadouts[chapter];
  usePlayerStore.getState().captureSkills([...active, ...passive]);
  usePlayerStore.getState().setActiveSkillLoadout(active);
  usePlayerStore.getState().setPassiveSkillLoadout(passive);
};

const wins = (stageId: string, level: number): boolean => {
  const stage = stages.find((candidate) => candidate.id === stageId)!;
  setupPlayer(level, stage.chapter);
  let run = createStageRun(stage, buildPlayerActor(usePlayerStore.getState().player));
  for (let ms = 0; run.arena.status === "running" && ms < 180_000; ms += 1000 / 60) run = stepStage(run, competentBot(run.arena), 1000 / 60);
  return run.arena.status === "won";
};

// Nivel mínimo con el que gana y sigue ganando con el siguiente (un solo acierto del bot por azar de esquivas no cuenta).
const needed = (stageId: string): number => {
  for (let level = 1; level <= 36; level++) if (wins(stageId, level) && wins(stageId, level + 1)) return level;
  return 99;
};

const recommended = (stageId: string): number =>
  Math.max(...stages.find((s) => s.id === stageId)!.waves.map((w) => enemiesById[w.enemyId].recommendedLevel));

const bossStages = ["jura-spider-boss", "jura-wolf-lair", "jura-ifrit-cavern", "jura-lizard-chief", "jura-orc-general", "jura-orc-lord", "falmuth-commander", "labyrinth-zegion", "carrion-phobio"];

// Medición (bot competente de src/arena/bot.ts: esquiva el 40 % de los golpes y el 70 % de los golpes en área con aviso, usa habilidades,
// lifesteal/resistencias del loadout) con el escalado por nivel del jugador activo. Raza por defecto (slime), sin equipo, loadout del capítulo.
// "necesita" = nivel mínimo con el que gana y sigue ganando al siguiente. Tabla de nivel necesario por etapa:
//   etapa                  rec  necesita        etapa                  rec  necesita
//   jura-cave               2    1             jura-lizard-chief (J)   9    8
//   jura-bat-nest           2    1             jura-orc-land           6    5
//   jura-spider-den         3    3             jura-orc-vanguard       8    7
//   jura-spider-boss (J)    4    6             jura-orc-general (J)   13   12
//   jura-forest             3    1             jura-orc-lord (J)      18   16
//   jura-moth-glade         4    5             falmuth-border         20   17
//   jura-goblin-village     5    4             falmuth-fort           21   18
//   jura-ogre-village       6    4             falmuth-commander (J)  22   22
//   jura-wolf-pack          5    5             labyrinth-halls        24   16
//   jura-wolf-lair (J)      8    9             labyrinth-depths       25   19
//   jura-scorched-ruins     6    4             labyrinth-zegion (J)   26   27
//   jura-ifrit-cavern (J)  12   10             carrion-plains         28   26
//   jura-swamp              5    2             carrion-warband        29   27
//   jura-lizard-fortress    7    7             carrion-phobio (J)     30   29
// Reglas: gana a rec+2 en todas; en jefes pierde a rec-3 y el jefe pide más nivel que el resto de su capítulo.
// (El bot no usa equipo, aliados ni pociones: una persona con ellos necesita menos nivel.)
describe("balance with the competent bot", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  it("every stage is winnable by rec+2, bosses need level and are the peak of their chapter", () => {
    const rows = stages.map((stage) => ({ stage: stage.id, chapter: stage.chapter, boss: bossStages.includes(stage.id), recommended: recommended(stage.id), botNeeds: needed(stage.id) }));
    console.table(rows);
    for (const row of rows) {
      expect(wins(row.stage, row.recommended + 2), `${row.stage} at rec+2`).toBe(true);
      if (row.boss) {
        expect(wins(row.stage, row.recommended - 3), `${row.stage} at rec-3`).toBe(false);
        for (const other of rows.filter((r) => r.chapter === row.chapter && r !== row)) expect(row.botNeeds, `${row.stage} vs ${other.stage}`).toBeGreaterThan(other.botNeeds);
      }
    }
  }, 600_000);
});
