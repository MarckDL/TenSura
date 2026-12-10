import type { CombatElement } from "../types/game";

// Campos opcionales de IA avanzada de ArenaEnemyDef (se leen en aiExtras.ts).
// Ataque con aviso en el suelo: quieto durante telegraphMs (zona roja), luego golpea la zona fijada al empezar. Esquivable moviéndose, rodando o saltando.
export type BossMove =
  | { kind: "sweep"; hpBelow: number; cooldownMs: number; telegraphMs: number; lengthPx: number; damageMult: number } // barrido en línea hacia donde mira
  | { kind: "leap"; hpBelow: number; cooldownMs: number; telegraphMs: number; radiusPx: number; damageMult: number; minPx: number; rangePx: number } // salta sobre el jugador y la onda lo golpea
  | { kind: "barrier"; hpBelow: number; cooldownMs: number; durationMs: number; defMult: number }; // escudo: sube la DEF un rato

export type AreaCast = { rangePx: number; radiusPx: number; telegraphMs: number; cooldownMs: number; power: number; element: CombatElement }; // mago: hechizo en área con aviso en el suelo

export type AiExtras = {
  flank?: boolean; // en grupo se reparten a ambos lados del jugador (pinza)
  reposition?: { everyMs: number }; // a distancia: alterna entre acercarse y alejarse de la banda cómoda cada everyMs
  areaCast?: AreaCast;
  moves?: BossMove[]; // fases por % de vida: cada movimiento se activa al bajar de hpBelow
  opportunist?: boolean; // ataca al herido/debuffeado (o que acaba de beber una poción) y le pega más rápido
};
