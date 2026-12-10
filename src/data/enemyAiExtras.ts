import { arenaEnemyDefs } from "./arenaEnemies";
import type { AiExtras, BossMove, ComboStep, EnemyCombo } from "../arena/aiTypes";

// IA avanzada por especie (campos de AiExtras). Se aplica sobre arenaEnemyDefs al importar (ai.ts lo importa); lo que no exista se ignora.
// Las versiones élite (`-elite`) heredan el comportamiento de su especie.
const sweep = (hpBelow: number, lengthPx = 190, damageMult = 1): BossMove => ({ kind: "sweep", hpBelow, cooldownMs: 7000, telegraphMs: 850, lengthPx, damageMult });
const leap = (hpBelow: number, radiusPx = 130, damageMult = 1.1): BossMove => ({ kind: "leap", hpBelow, cooldownMs: 9000, telegraphMs: 950, radiusPx, damageMult, minPx: 160, rangePx: 520 });
const barrier = (hpBelow: number): BossMove => ({ kind: "barrier", hpBelow, cooldownMs: 16000, durationMs: 4000, defMult: 1.5 });

// Combos (ver ComboStep): golpe/disparo de apertura + pasos distintos. Siempre al menos dos por especie para que no sean predecibles.
const hit = (telegraphMs = 220): ComboStep => ({ kind: "hit", telegraphMs });
const shot = (telegraphMs = 250): ComboStep => ({ kind: "shot", telegraphMs });
const sweepStep = (lengthPx: number, damageMult = 1.1, telegraphMs = 600): ComboStep => ({ kind: "sweep", lengthPx, damageMult, telegraphMs });
const dash = (lengthPx: number, damageMult = 1.1, telegraphMs = 550): ComboStep => ({ kind: "charge", lengthPx, damageMult, telegraphMs });
const jump = (radiusPx: number, damageMult = 1.15, telegraphMs = 700): ComboStep => ({ kind: "leap", radiusPx, damageMult, telegraphMs });
const combo = (id: string, ...steps: ComboStep[]): EnemyCombo => ({ id, steps });

export const combosById: Record<string, EnemyCombo[]> = {
  "forest-wolf": [combo("wolf-bite-bite-leap", hit(180), hit(160), jump(110, 1.1, 650)), combo("wolf-bite-rush", hit(180), dash(200, 1.15, 600))],
  "goblin-scout": [combo("goblin-jab-jab-sweep", hit(260), hit(200), sweepStep(110, 1, 520)), combo("goblin-jab-jab", hit(260), hit(200))],
  hobgoblin: [combo("hob-chop-chop-sweep", hit(240), hit(200), sweepStep(130, 1.1, 600)), combo("hob-chop-leap", hit(240), jump(110, 1.2, 750))],
  "orc-soldier": [combo("orc-smash-smash-sweep", hit(260), hit(220), sweepStep(150, 1.2, 700)), combo("orc-smash-leap-smash", hit(260), jump(110, 1.2, 750), hit(240))],
  "lizardman-scout": [combo("lizard-jab-rush", hit(200), dash(180, 1.1, 550)), combo("lizard-triple", hit(200), hit(180), hit(180))],
  "lizardman-warrior": [combo("lizard-thrust-thrust-sweep", hit(200), hit(180), sweepStep(150, 1.1, 600)), combo("lizard-volley-rush", shot(), shot(), dash(220, 1.2, 650))],
  ogre: [combo("ogre-club-sweep", hit(300), sweepStep(160, 1.2, 700)), combo("ogre-club-leap-sweep", hit(300), jump(130, 1.3, 800), sweepStep(140, 1, 600))],
  "falmuth-knight": [combo("knight-slash-sweep", hit(320), sweepStep(150, 1.2, 800)), combo("knight-slash-slash-leap", hit(300), hit(260), jump(120, 1.3, 900))],
  "falmuth-archer": [combo("archer-double", shot(), shot()), combo("archer-triple", shot(), shot(), shot(300))],
  "falmuth-mage": [combo("mage-double", shot(), shot()), combo("mage-bolt-dive", shot(), shot(), dash(160, 1, 600))],
  "carrion-hawk": [combo("hawk-volley-dive", shot(), shot(), dash(220, 1.1, 500)), combo("hawk-double", shot(), shot())],
  "beastman-warrior": [combo("beast-claw-claw-leap", hit(200), hit(180), jump(120, 1.2, 650)), combo("beast-claw-rush-claw", hit(200), dash(220, 1.2, 500), hit(200))],
  "beastman-berserker": [combo("berserk-claw-rush-claw", hit(180), dash(240, 1.25, 500), hit(180)), combo("berserk-triple-sweep", hit(180), hit(160), sweepStep(140, 1.15, 500))],
  // Jefes: cuatro pasos como máximo.
  "leader-wolf": [combo("alpha-bite-bite-leap-rush", hit(180), hit(160), jump(140, 1.2, 700), dash(240, 1.2, 600)), combo("alpha-bite-rush", hit(180), dash(260, 1.2, 600))],
  gabil: [combo("gabil-thrust-thrust-sweep", hit(200), hit(180), sweepStep(170, 1.15, 650)), combo("gabil-volley-rush", shot(), shot(), dash(240, 1.25, 700))],
  geld: [combo("geld-smash-smash-sweep", hit(260), hit(220), sweepStep(210, 1.2, 800)), combo("geld-smash-leap", hit(260), jump(150, 1.3, 850))],
  "orc-general": [combo("general-chop-sweep-chop-leap", hit(260), sweepStep(200, 1.2, 800), hit(220), jump(150, 1.2, 850)), combo("general-chop-chop-sweep", hit(260), hit(220), sweepStep(190, 1.25, 750))],
  "falmuth-commander": [combo("commander-slash-sweep-slash", hit(300), sweepStep(170, 1.2, 800), hit(240)), combo("commander-slash-leap", hit(300), jump(140, 1.3, 900))],
  zegion: [combo("zegion-slash-sweep-leap", hit(280), sweepStep(220, 1.2, 750), jump(150, 1.3, 900)), combo("zegion-slash-slash-rush", hit(260), hit(220), dash(260, 1.25, 650))],
  phobio: [combo("phobio-claw-rush-claw", hit(180), dash(260, 1.25, 550), hit(180)), combo("phobio-claw-claw-leap", hit(180), hit(160), jump(140, 1.3, 700))],
};

export const aiExtrasById: Record<string, AiExtras> = {
  // Pinza: dos o más de la misma partida rodean al jugador por ambos lados.
  "forest-wolf": { flank: true, opportunist: true },
  "goblin-scout": { flank: true },
  "orc-soldier": { flank: true },
  "lizardman-scout": { flank: true },
  "falmuth-soldier": { flank: true },
  "falmuth-knight": { flank: true },
  "beastman-warrior": { flank: true, opportunist: true },
  "beastman-berserker": { opportunist: true },
  // A distancia: cambian de posición; el mago lanza un hechizo en área con aviso en el suelo.
  "falmuth-archer": { reposition: { everyMs: 2200 } },
  "carrion-hawk": { reposition: { everyMs: 1800 } },
  "hell-moth": { reposition: { everyMs: 2000 } },
  "falmuth-mage": { reposition: { everyMs: 2600 }, areaCast: { rangePx: 460, radiusPx: 95, telegraphMs: 1000, cooldownMs: 6500, power: 14, element: "magic" } },
  // Jefes: movimientos nuevos por fase de vida (barrido en línea, salto con onda, barrera).
  "leader-wolf": { opportunist: true, moves: [leap(0.7, 120)] },
  gabil: { moves: [sweep(0.8)] },
  "orc-general": { moves: [sweep(0.75, 200), leap(0.45)] },
  geld: { moves: [sweep(0.8), barrier(0.4)] },
  "falmuth-commander": { moves: [sweep(0.75), barrier(0.4)] },
  zegion: { moves: [sweep(0.8, 210), leap(0.55), barrier(0.3)] },
  phobio: { opportunist: true, moves: [leap(0.8), sweep(0.6, 200, 1.1), barrier(0.3)] },
};

for (const [id, combos] of Object.entries(combosById)) aiExtrasById[id] = { ...aiExtrasById[id], combos };

for (const [id, extras] of Object.entries(aiExtrasById)) {
  for (const target of [id, `${id}-elite`]) {
    if (arenaEnemyDefs[target]) arenaEnemyDefs[target] = { ...arenaEnemyDefs[target], ...extras };
  }
}
