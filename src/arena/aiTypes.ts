import type { CombatElement } from "../types/game";

// Campos opcionales de IA avanzada de ArenaEnemyDef (se leen en aiExtras.ts).
// Ataque con aviso en el suelo: quieto durante telegraphMs (zona roja), luego golpea la zona fijada al empezar. Esquivable moviéndose, rodando o saltando.
export type BossMove =
  | { kind: "sweep"; hpBelow: number; cooldownMs: number; telegraphMs: number; lengthPx: number; damageMult: number } // barrido en línea hacia donde mira
  | { kind: "leap"; hpBelow: number; cooldownMs: number; telegraphMs: number; radiusPx: number; damageMult: number; minPx: number; rangePx: number } // salta sobre el jugador y la onda lo golpea
  | { kind: "barrier"; hpBelow: number; cooldownMs: number; durationMs: number; defMult: number }; // escudo: sube la DEF un rato

export type AreaCast = { rangePx: number; radiusPx: number; telegraphMs: number; cooldownMs: number; power: number; element: CombatElement }; // mago: hechizo en área con aviso en el suelo

// Combos de enemigo: secuencia de 2-4 golpes distintos. El primer paso es el ataque que dispara el combo (hit: golpe cuerpo a cuerpo; shot: la habilidad a distancia).
// hit = golpe normal con un aviso corto (parpadeo rojo); sweep = barrido con aviso en el suelo; charge = como sweep pero avanza hasta el final de la zona;
// leap = salta sobre el jugador (zona en su posición); shot = otro disparo sin esperar el enfriamiento.
export type ComboStep =
  | { kind: "hit"; telegraphMs?: number }
  | { kind: "shot"; telegraphMs?: number }
  | { kind: "sweep" | "charge"; lengthPx: number; telegraphMs: number; damageMult: number }
  | { kind: "leap"; radiusPx: number; telegraphMs: number; damageMult: number };
export type EnemyCombo = { id: string; steps: ComboStep[] };

export type AiExtras = {
  combos?: EnemyCombo[]; // se elige uno por ronda de ataque: determinista y nunca el mismo dos veces seguidas (ver pickCombo)
  flank?: boolean; // en grupo se reparten a ambos lados del jugador (pinza)
  reposition?: { everyMs: number }; // a distancia: alterna entre acercarse y alejarse de la banda cómoda cada everyMs
  areaCast?: AreaCast;
  moves?: BossMove[]; // fases por % de vida: cada movimiento se activa al bajar de hpBelow
  opportunist?: boolean; // ataca al herido/debuffeado (o que acaba de beber una poción) y le pega más rápido
};
