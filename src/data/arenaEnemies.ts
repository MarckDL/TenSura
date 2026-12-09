import { enemiesById } from "./enemies";
import { ARENA_ENEMY_POWER_SCALE } from "../arena/constants";
import { createActor, toActorStats } from "../arena/sim";
import type { ArenaActor, ArenaSkillSpec } from "../arena/types";

export type ArenaEnemyDef = {
  enemyId: string;
  behavior: "melee" | "boss-wolf" | "boss-ifrit" | "boss-geld";
  aggroRange: number;
  attackRange: number; // debe ser <= ATTACK_RANGE (70) o el golpe nunca alcanza
  attackCooldownMs: number;
  skills?: ArenaSkillSpec[]; // el enemigo las lanza solo (hueco 0 primero)
  castRangePx?: number; // distancia máxima a la que las lanza
  regenPctPerSec?: number;
  shape: { kind: "blob" | "biped" | "beast" | "bat"; color: string; w: number; h: number };
};

// Stats y recompensas salen de enemies.ts; aquí solo el aspecto y el comportamiento en tiempo real.
export const arenaEnemyDefs: Record<string, ArenaEnemyDef> = {
  "common-slime": { enemyId: "common-slime", behavior: "melee", aggroRange: 350, attackRange: 50, attackCooldownMs: 1400, shape: { kind: "blob", color: "#4cc9f0", w: 44, h: 34 } },
  "goblin-scout": { enemyId: "goblin-scout", behavior: "melee", aggroRange: 400, attackRange: 55, attackCooldownMs: 1300, shape: { kind: "biped", color: "#6a994e", w: 36, h: 56 } },
  "horn-rabbit": { enemyId: "horn-rabbit", behavior: "melee", aggroRange: 450, attackRange: 55, attackCooldownMs: 1100, shape: { kind: "beast", color: "#d4a373", w: 44, h: 36 } },
  "giant-bat": { enemyId: "giant-bat", behavior: "melee", aggroRange: 500, attackRange: 50, attackCooldownMs: 1000, shape: { kind: "bat", color: "#7b2cbf", w: 50, h: 30 } },
  "forest-wolf": { enemyId: "forest-wolf", behavior: "melee", aggroRange: 500, attackRange: 60, attackCooldownMs: 1100, shape: { kind: "beast", color: "#8d99ae", w: 64, h: 42 } },
  "skeleton-soldier": { enemyId: "skeleton-soldier", behavior: "melee", aggroRange: 450, attackRange: 55, attackCooldownMs: 1200, shape: { kind: "biped", color: "#d6d3d1", w: 36, h: 60 } },
  "lizardman-scout": { enemyId: "lizardman-scout", behavior: "melee", aggroRange: 480, attackRange: 60, attackCooldownMs: 1100, shape: { kind: "biped", color: "#2a9d8f", w: 40, h: 62 } },
  "orc-soldier": { enemyId: "orc-soldier", behavior: "melee", aggroRange: 450, attackRange: 62, attackCooldownMs: 1300, shape: { kind: "biped", color: "#6b705c", w: 50, h: 68 } },
  "leader-wolf": { enemyId: "leader-wolf", behavior: "boss-wolf", aggroRange: 600, attackRange: 65, attackCooldownMs: 1000, shape: { kind: "beast", color: "#2b2d42", w: 96, h: 64 } },
  ifrit: { enemyId: "ifrit", behavior: "boss-ifrit", aggroRange: 800, attackRange: 62, attackCooldownMs: 1100, castRangePx: 500, skills: [{ id: "ifrit-fireball", kind: "projectile", cooldownMs: 2200, mpCost: 10, power: 35, element: "fire", rangePx: 0 }], shape: { kind: "biped", color: "#f97316", w: 70, h: 100 } },
  geld: { enemyId: "geld", behavior: "boss-geld", aggroRange: 700, attackRange: 68, attackCooldownMs: 1500, regenPctPerSec: 0.004, shape: { kind: "biped", color: "#4d5d3a", w: 92, h: 120 } },
};

export const createEnemyActor = (enemyId: string, id: string, x: number): ArenaActor => {
  const enemy = enemiesById[enemyId];
  const resistances = { ...enemy.resistances };
  for (const element of enemy.immunities) resistances[element] = 1;
  const base = toActorStats(enemy.baseStats);
  const stats = { ...base, str: base.str * ARENA_ENEMY_POWER_SCALE, mag: base.mag * ARENA_ENEMY_POWER_SCALE };
  const def = arenaEnemyDefs[enemyId];
  return createActor({ id, side: "enemy", defId: enemyId, stats, x, resistances, skills: def?.skills ?? [], regenPctPerSec: def?.regenPctPerSec ?? 0 });
};
