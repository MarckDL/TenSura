import { arenaEnemyDefs } from "./arenaEnemies";
import type { AiExtras, BossMove } from "../arena/aiTypes";

// IA avanzada por especie (campos de AiExtras). Se aplica sobre arenaEnemyDefs al importar (ai.ts lo importa); lo que no exista se ignora.
// Las versiones élite (`-elite`) heredan el comportamiento de su especie.
const sweep = (hpBelow: number, lengthPx = 190, damageMult = 1): BossMove => ({ kind: "sweep", hpBelow, cooldownMs: 7000, telegraphMs: 850, lengthPx, damageMult });
const leap = (hpBelow: number, radiusPx = 130, damageMult = 1.1): BossMove => ({ kind: "leap", hpBelow, cooldownMs: 9000, telegraphMs: 950, radiusPx, damageMult, minPx: 160, rangePx: 520 });
const barrier = (hpBelow: number): BossMove => ({ kind: "barrier", hpBelow, cooldownMs: 16000, durationMs: 4000, defMult: 1.5 });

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

for (const [id, extras] of Object.entries(aiExtrasById)) {
  for (const target of [id, `${id}-elite`]) {
    if (arenaEnemyDefs[target]) arenaEnemyDefs[target] = { ...arenaEnemyDefs[target], ...extras };
  }
}
