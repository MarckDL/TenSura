import type { CombatElement } from "../types/game";
import type { ArenaEvent, ArenaState } from "./types";

// Efectos visuales de habilidades. Esta parte es pura (datos); ArenaScene los dibuja con el tiempo de la escena.
export type Vfx = { kind: "ring" | "burst" | "column" | "aura"; x: number; y: number; color: number; radius: number; durationMs: number };

const COLORS: Record<string, number> = { fire: 0xf97316, dark: 0x8b5cf6, magic: 0x60a5fa, physical: 0xe2e8f0, ice: 0x67e8f9, lightning: 0xfde047, holy: 0xfef08a };
export const elementColor = (element: CombatElement | string | undefined): number => COLORS[element ?? "physical"] ?? 0xa78bfa;
export const HEAL_COLOR = 0x4ade80;
export const BUFF_COLOR = 0xfbbf24;
export const SUMMON_COLOR = 0x22d3ee;

export const vfxForEvents = (state: ArenaState, events: ArenaEvent[]): Vfx[] => {
  const out: Vfx[] = [];
  for (const event of events) {
    const actor = state.actors.find((candidate) => candidate.id === event.actorId);
    if (event.type === "cast" && actor) {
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
    } else if (event.type === "hit" && event.targetId && event.combo === 2) {
      const target = state.actors.find((candidate) => candidate.id === event.targetId);
      if (target && target.side === "enemy") out.push({ kind: "burst", x: target.x, y: target.y - 36, color: 0xfb923c, radius: 30, durationMs: 200 });
    }
  }
  return out;
};
