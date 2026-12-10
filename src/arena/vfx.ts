import type { CombatElement } from "../types/game";
import { potionsById } from "../data/potions";
import { ATTACK_MS } from "./constants";
import type { ArenaEvent, ArenaState } from "./types";

// Efectos visuales de habilidades. Esta parte es pura (datos); ArenaScene los dibuja con el tiempo de la escena.
export type Vfx = { kind: "ring" | "burst" | "column" | "aura" | "vortex" | "bubbles"; x: number; y: number; color: number; radius: number; durationMs: number; tx?: number; ty?: number };

const COLORS: Record<string, number> = { fire: 0xf97316, dark: 0x8b5cf6, magic: 0x60a5fa, physical: 0xe2e8f0, ice: 0x67e8f9, lightning: 0xfde047, holy: 0xfef08a };
export const elementColor = (element: CombatElement | string | undefined): number => COLORS[element ?? "physical"] ?? 0xa78bfa;
export const HEAL_COLOR = 0x4ade80;
export const BUFF_COLOR = 0xfbbf24;
export const SUMMON_COLOR = 0x22d3ee;
export const POTION_HP_COLOR = 0x4ade80;
export const POTION_MP_COLOR = 0x38bdf8;

export const vfxForEvents = (state: ArenaState, events: ArenaEvent[]): Vfx[] => {
  const out: Vfx[] = [];
  for (const event of events) {
    if (event.type === "devour" && event.x !== undefined) {
      const player = state.actors.find((candidate) => candidate.id === event.actorId);
      out.push({ kind: "vortex", x: event.x, y: state.floorY - 12, color: 0x7c3aed, radius: 54, durationMs: 1100, tx: player?.x ?? event.x, ty: (player?.y ?? state.floorY) - 30 });
      continue;
    }
    const actor = state.actors.find((candidate) => candidate.id === event.actorId);
    if (event.type === "potion" && actor) {
      // Poción: aura y burbujas que suben (verdes si es de vida, azules si es de maná).
      const color = potionsById[event.skillId ?? ""]?.kind === "mp" ? POTION_MP_COLOR : POTION_HP_COLOR;
      out.push({ kind: "aura", x: actor.x, y: actor.y - 30, color, radius: 40, durationMs: 700 }, { kind: "bubbles", x: actor.x, y: actor.y, color, radius: 36, durationMs: 900 });
    } else if (event.type === "cast" && actor) {
      const spec = actor.skills.find((skill) => skill.id === event.skillId);
      if (!spec) continue;
      const y = actor.y - 30;
      if (spec.kind === "area") out.push({ kind: "ring", x: actor.x, y, color: elementColor(spec.element), radius: spec.rangePx || 120, durationMs: 420 });
      else if (spec.kind === "projectile") out.push({ kind: "burst", x: actor.x + actor.facing * 30, y, color: elementColor(spec.element), radius: 22, durationMs: 220 });
      else if (spec.kind === "heal") {
        out.push({ kind: "column", x: actor.x, y: actor.y, color: HEAL_COLOR, radius: 36, durationMs: 700 });
        if (spec.healAllies) out.push({ kind: "ring", x: actor.x, y, color: HEAL_COLOR, radius: spec.healRangePx ?? 300, durationMs: 500 });
      } else if (spec.kind === "buff") out.push({ kind: "aura", x: actor.x, y, color: BUFF_COLOR, radius: 44, durationMs: 600 });
      else if (spec.kind === "summon") out.push({ kind: "ring", x: actor.x - actor.facing * 40, y, color: SUMMON_COLOR, radius: 60, durationMs: 500 });
    } else if (event.type === "hit" && event.targetId && event.combo !== undefined) {
      const target = state.actors.find((candidate) => candidate.id === event.targetId);
      if (target) out.push({ kind: "burst", x: target.x, y: target.y - 36, color: event.combo === 2 ? 0xfb923c : 0xffffff, radius: event.combo === 2 ? 30 : 16, durationMs: event.combo === 2 ? 200 : 140 });
    }
  }
  return out;
};

// Ataque básico: un tajo curvo que cambia con el paso del combo (arriba-abajo, abajo-arriba y un barrido grande).
export type Slash = { fromDeg: number; toDeg: number; radius: number; width: number; color: number };
const SLASHES: Slash[] = [
  { fromDeg: -70, toDeg: 40, radius: 62, width: 7, color: 0xfef08a },
  { fromDeg: 50, toDeg: -60, radius: 62, width: 7, color: 0xe2e8f0 },
  { fromDeg: -110, toDeg: 70, radius: 80, width: 11, color: 0xfb923c },
];
export const slashFor = (comboStep: number): Slash => SLASHES[Math.min(2, Math.max(0, comboStep))];
// Puntos de la estela hasta `stateMs` (0..ATTACK_MS): el arco se dibuja de la cola a la punta; `facing` lo espeja.
export const slashPoints = (slash: Slash, stateMs: number, facing: 1 | -1, cx: number, cy: number): { x: number; y: number }[] => {
  const progress = Math.min(1, Math.max(0, (stateMs / ATTACK_MS) * 1.6));
  const steps = 8;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((slash.fromDeg + (slash.toDeg - slash.fromDeg) * progress * (i / steps)) * Math.PI) / 180;
    return { x: cx + facing * Math.cos(angle) * slash.radius, y: cy + Math.sin(angle) * slash.radius };
  });
};
