import { allyDefsById } from "../data/allies";
import type { ShapeKind } from "./shapes";

export type ActorShape = { kind: ShapeKind; color: string; w: number; h: number };

// Silueta del jugador (según su raza) y de los aliados. El jugador va siempre en celeste para reconocerse.
const PLAYER_COLOR = "#38bdf8";
const byFamily: [RegExp, Omit<ActorShape, "color">][] = [
  [/slime|demon-lord/, { kind: "slime", w: 50, h: 40 }],
  [/goblin/, { kind: "goblin", w: 38, h: 58 }],
  [/wolf/, { kind: "wolf", w: 64, h: 42 }],
  [/skeleton|death-knight/, { kind: "skeleton", w: 36, h: 62 }],
  [/orc|ogre|oni|kijin/, { kind: "orc", w: 50, h: 68 }],
  [/lizard|dragon/, { kind: "lizard", w: 42, h: 64 }],
  [/spider|arachne/, { kind: "spider", w: 56, h: 36 }],
  [/naga|snake/, { kind: "snake", w: 70, h: 30 }],
];

export const playerShape = (raceId: string): ActorShape => {
  const match = byFamily.find(([pattern]) => pattern.test(raceId));
  return { ...(match?.[1] ?? { kind: "hero", w: 38, h: 58 }), color: PLAYER_COLOR };
};

export const allyShape = (defId: string): ActorShape | undefined => allyDefsById[defId]?.shape;
