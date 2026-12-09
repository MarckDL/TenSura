import type { CombatElement, StatKey } from "../types/game";

export type ArenaInput = {
  left: boolean;
  right: boolean;
  jump: boolean;
  attack: boolean;
  dodge: boolean;
  skillSlot: 0 | 1 | 2 | 3 | null;
  devour: boolean;
};

export type ActorStats = { hp: number; mp: number; str: number; mag: number; def: number; spd: number };

export type ActorSide = "player" | "enemy" | "ally";

export type ActorState = "idle" | "run" | "attack" | "dodge" | "hurt" | "dead";

// Una parte de una habilidad: lo que hace de verdad al lanzarse. Las híbridas tienen varias.
export type ArenaPart = {
  kind: "projectile" | "area" | "heal";
  power: number; // heal: fracción de la vida máxima
  element: CombatElement;
  rangePx: number; // area: radio
};

export type ArenaSkillSpec = {
  id: string;
  kind: "projectile" | "area" | "heal" | "buff" | "summon";
  cooldownMs: number;
  mpCost: number;
  power: number; // heal: fracción de la vida máxima
  element: CombatElement;
  rangePx: number; // area: radio
  extra?: ArenaPart[]; // partes adicionales de una habilidad híbrida
  buffStat?: StatKey;
  buffMultiplier?: number;
  durationMs?: number; // buff y summon
};

export type Buff = { stat: StatKey; multiplier: number; remainingMs: number };

export type ArenaActor = {
  id: string;
  side: ActorSide;
  defId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  stats: ActorStats;
  state: ActorState;
  stateMs: number;
  comboStep: number; // 0..2: posición del golpe actual en la cadena
  comboMs: number; // ventana restante para encadenar
  invulnMs: number;
  cooldownsMs: Record<string, number>;
  resistances: Partial<Record<CombatElement, number>>;
  buffs: Buff[];
  flags: Record<string, boolean>;
  skills: ArenaSkillSpec[];
  regenPctPerSec: number;
  lifetimeMs?: number;
};

export type Projectile = {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  vx: number;
  damage: number;
  element: CombatElement;
  ttlMs: number;
};

export type Corpse = { id: string; defId: string; x: number };

export type ArenaEvent = {
  type: "hit" | "kill" | "cast" | "corpse" | "howl" | "summon";
  actorId: string;
  targetId?: string;
  amount?: number;
  combo?: number; // en "hit" cuerpo a cuerpo: paso de la cadena (0..2)
  skillId?: string;
};

export type ArenaStatus = "running" | "won" | "lost";

export type ArenaState = {
  timeMs: number;
  floorY: number;
  width: number;
  actors: ArenaActor[];
  projectiles: Projectile[];
  corpses: Corpse[];
  events: ArenaEvent[];
  status: ArenaStatus;
};
