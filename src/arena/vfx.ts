import type { CombatElement } from "../types/game";
import { potionsById } from "../data/potions";
import { skillVisuals } from "./skillVisuals";
import { ATTACK_MS } from "./constants";
import type { ArenaActor, ArenaEvent, ArenaPart, ArenaState } from "./types";

// Efectos visuales de habilidades. Esta parte es pura (datos); ArenaScene los dibuja con el tiempo de la escena.
export type Vfx = { kind: "ring" | "burst" | "column" | "aura" | "vortex" | "bubbles" | "cone" | "beam" | "signature"; skillId?: string; x: number; y: number; color: number; radius: number; durationMs: number; tx?: number; ty?: number };

const COLORS: Record<string, number> = { fire: 0xf97316, dark: 0x8b5cf6, magic: 0x60a5fa, physical: 0xe2e8f0, ice: 0x67e8f9, lightning: 0xfde047, holy: 0xfef08a };
export const elementColor = (element: CombatElement | string | undefined): number => COLORS[element ?? "physical"] ?? 0xa78bfa;
export const HEAL_COLOR = 0x4ade80;
export const BUFF_COLOR = 0xfbbf24;
export const SUMMON_COLOR = 0x22d3ee;
export const POTION_HP_COLOR = 0x4ade80;
export const POTION_MP_COLOR = 0x38bdf8;

const healVfx = (part: ArenaPart, actor: ArenaActor, y: number): Vfx[] => [
  { kind: "column", x: actor.x, y: actor.y, color: HEAL_COLOR, radius: 36, durationMs: 700 },
  ...(part.healAllies ? [{ kind: "ring" as const, x: actor.x, y, color: HEAL_COLOR, radius: part.healRangePx ?? 300, durationMs: 500 }] : []),
];

// Efecto de una parte de habilidad según su mecánica: cono (frontal), estela (embestida/cadena/perforante), explosión o anillo (nova/campo).
const partVfx = (part: ArenaPart, actor: ArenaActor, state: ArenaState, y: number): Vfx[] => {
  const color = elementColor(part.element);
  const front = actor.x + actor.facing * 30;
  if (part.kind === "projectile") {
    if (part.pierce) return [{ kind: "beam", x: front, y, color, radius: 8, durationMs: 260, tx: actor.x + actor.facing * 480, ty: y }];
    return [{ kind: "burst", x: front, y, color, radius: part.blastPx ? 34 : 22, durationMs: 220 }];
  }
  if (part.dashPx) return [{ kind: "beam", x: actor.x - actor.facing * part.dashPx, y, color, radius: 12, durationMs: 300, tx: actor.x, ty: y }];
  if (part.chain !== undefined) {
    const foe = state.actors.filter((other) => (other.side === "enemy") !== (actor.side === "enemy") && other.hp > 0 && Math.abs(other.x - actor.x) <= part.rangePx)
      .sort((a, b) => Math.abs(a.x - actor.x) - Math.abs(b.x - actor.x))[0];
    return [{ kind: "ring", x: actor.x, y, color, radius: 40, durationMs: 300 }, ...(foe ? [{ kind: "beam" as const, x: actor.x, y, color, radius: 6, durationMs: 320, tx: foe.x, ty: foe.y - 30 }] : [])];
  }
  if (part.arc === "front") return [{ kind: "cone", x: actor.x, y, color, radius: part.rangePx, durationMs: 380, tx: actor.facing }];
  return [{ kind: "ring", x: actor.x, y, color, radius: part.rangePx || 120, durationMs: 420 }];
};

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
      if (spec.kind === "area" || spec.kind === "projectile") out.push(...partVfx(spec as ArenaPart, actor, state, y));
      else if (spec.kind === "heal") out.push(...healVfx(spec as ArenaPart, actor, y));
      else if (spec.kind === "buff") out.push({ kind: "aura", x: actor.x, y, color: BUFF_COLOR, radius: 44, durationMs: 600 });
      else if (spec.kind === "summon") out.push({ kind: "ring", x: actor.x - actor.facing * 40, y, color: SUMMON_COLOR, radius: 60, durationMs: 500 });
      for (const extra of spec.extra ?? []) out.push(...(extra.kind === "heal" ? healVfx(extra, actor, y) : partVfx(extra, actor, state, y)));
      const visual = skillVisuals[spec.id];
      if (visual) {
        const ahead = spec.field?.aheadPx ?? (spec.dashPx ? -spec.dashPx / 2 : spec.arc === "front" ? spec.rangePx / 2 : spec.kind === "projectile" ? 60 : 0);
        out.push({ kind: "signature", skillId: spec.id, x: actor.x + actor.facing * ahead, y, color: visual.colors[0], radius: visual.size, durationMs: visual.durationMs, tx: actor.facing });
      }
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
