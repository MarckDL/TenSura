import type { ShapeKind } from "../arena/shapes";
import { enemiesById } from "./enemies";
import { arenaEnemyPower } from "../arena/enemyScale";
import { createActor, toActorStats } from "../arena/sim";
import type { StatKey } from "../types/game";
import type { ArenaActor, ArenaSkillSpec, Debuff } from "../arena/types";

// Fase de jefe: al bajar de hpBelow (fracción de la vida) se activa una vez (flag) y aplica mejoras y/o invoca refuerzos.
export type BossPhase = {
  flag: string;
  hpBelow: number;
  buffs?: { stat: StatKey; multiplier: number }[]; // permanentes
  summon?: { enemyId: string; count: number };
};

export type ArenaEnemyDef = {
  enemyId: string;
  behavior: "melee" | "boss-wolf" | "boss-ifrit" | "boss-geld" | "boss-spider" | "boss-gabil" | "boss-orc-general";
  hpScale?: number; // multiplica la vida de enemies.ts solo en la arena (el combate por turnos no cambia); calibrado en tests/balanceBot.test.ts
  aggroRange: number;
  attackRange: number; // debe ser <= ATTACK_RANGE (70) o el golpe nunca alcanza
  attackCooldownMs: number;
  skills?: ArenaSkillSpec[]; // el enemigo las lanza solo (hueco 0 primero)
  castRangePx?: number; // distancia máxima a la que las lanza
  regenPctPerSec?: number;
  kite?: { minPx: number }; // a distancia: retrocede si el objetivo está más cerca (salvo acorralado) y dispara skills[0]
  // Embestida: aviso quieto (telegraphMs), luego durante runMs multiplica spd (la velocidad de marcha topa en 310 px/s) y str.
  charge?: { minPx: number; rangePx: number; telegraphMs: number; runMs: number; cooldownMs: number; speedMult: number; strMult: number };
  onHitDebuff?: Debuff; // cada golpe cuerpo a cuerpo que conecta lo aplica
  // Soporte: aplica buffs (y cura) a los enemigos aliados en rangePx; allyDefIds limita a qué especies.
  rally?: { rangePx: number; cooldownMs: number; durationMs: number; buffs: { stat: StatKey; multiplier: number }[]; healPct?: number; allyDefIds?: string[] };
  phases?: BossPhase[];
  // Invocador periódico: cada summonEveryMs (tiempo de la sim) llama a summonDefId mientras haya menos de summonCap vivos.
  summonEveryMs?: number;
  summonDefId?: string;
  summonCap?: number;
  kiteMaxMs?: number; // retroceso continuo máximo (por defecto KITE_MAX_MS) antes de pasar a cuerpo a cuerpo
  shape: { kind: ShapeKind; color: string; w: number; h: number };
};

// Telaraña (aprox. novela: la Araña Negra inmoviliza con hilo): proyectil que ralentiza.
const web: ArenaSkillSpec = { id: "spider-web", kind: "projectile", cooldownMs: 4500, mpCost: 5, power: 6, element: "physical", rangePx: 0, debuff: { stat: "spd", multiplier: 0.6, durationMs: 3000 } };

// Stats y recompensas salen de enemies.ts; aquí solo el aspecto y el comportamiento en tiempo real.
export const arenaEnemyDefs: Record<string, ArenaEnemyDef> = {
  "common-slime": { enemyId: "common-slime", behavior: "melee", aggroRange: 350, attackRange: 50, attackCooldownMs: 1400, shape: { kind: "slime", color: "#4cc9f0", w: 44, h: 34 } },
  "goblin-scout": { enemyId: "goblin-scout", behavior: "melee", aggroRange: 400, attackRange: 55, attackCooldownMs: 1300, shape: { kind: "goblin", color: "#6a994e", w: 36, h: 56 } },
  "horn-rabbit": { enemyId: "horn-rabbit", behavior: "melee", hpScale: 1.3,aggroRange: 450, attackRange: 55, attackCooldownMs: 1100, shape: { kind: "rabbit", color: "#d4a373", w: 44, h: 36 } },
  "giant-bat": { enemyId: "giant-bat", behavior: "melee", hpScale: 1.15,aggroRange: 500, attackRange: 50, attackCooldownMs: 1000, shape: { kind: "bat", color: "#7b2cbf", w: 50, h: 30 } },
  "forest-wolf": { enemyId: "forest-wolf", behavior: "melee", hpScale: 1.6,aggroRange: 500, attackRange: 60, attackCooldownMs: 1100, shape: { kind: "wolf", color: "#8d99ae", w: 64, h: 42 } },
  "skeleton-soldier": { enemyId: "skeleton-soldier", behavior: "melee", hpScale: 1.9,aggroRange: 450, attackRange: 55, attackCooldownMs: 1200, shape: { kind: "skeleton", color: "#d6d3d1", w: 36, h: 60 } },
  "lizardman-scout": { enemyId: "lizardman-scout", behavior: "melee", hpScale: 2.2,aggroRange: 480, attackRange: 60, attackCooldownMs: 1100, shape: { kind: "lizard", color: "#2a9d8f", w: 40, h: 62 } },
  "orc-soldier": { enemyId: "orc-soldier", behavior: "melee", hpScale: 2.5,aggroRange: 450, attackRange: 62, attackCooldownMs: 1300, shape: { kind: "orc", color: "#6b705c", w: 50, h: 68 } },
  "black-spider": { enemyId: "black-spider", behavior: "melee", aggroRange: 450, attackRange: 55, attackCooldownMs: 1000, castRangePx: 350, skills: [web], shape: { kind: "spider", color: "#1f1f2e", w: 52, h: 34 } },
  "black-snake": { enemyId: "black-snake", behavior: "melee", aggroRange: 450, attackRange: 60, attackCooldownMs: 1100, onHitDebuff: { stat: "def", multiplier: 0.85, durationMs: 4000 }, shape: { kind: "snake", color: "#3a3a4a", w: 70, h: 26 } },
  "hell-moth": { enemyId: "hell-moth", behavior: "melee", hpScale: 1.9,aggroRange: 520, attackRange: 50, attackCooldownMs: 1000, kite: { minPx: 100 }, kiteMaxMs: 2000, castRangePx: 400, skills: [{ id: "moth-dust", kind: "projectile", cooldownMs: 2500, mpCost: 5, power: 10, element: "magic", rangePx: 0, debuff: { stat: "def", multiplier: 0.85, durationMs: 3000 } }], shape: { kind: "moth", color: "#e76f51", w: 54, h: 34 } },
  "armored-beetle": { enemyId: "armored-beetle", behavior: "melee", hpScale: 1.9,aggroRange: 380, attackRange: 55, attackCooldownMs: 1500, shape: { kind: "beetle", color: "#5c4d3c", w: 56, h: 36 } },
  hobgoblin: { enemyId: "hobgoblin", behavior: "melee", hpScale: 2.2,aggroRange: 450, attackRange: 58, attackCooldownMs: 1200, castRangePx: 300, skills: [{ id: "hobgoblin-warcry", kind: "buff", cooldownMs: 9000, mpCost: 5, power: 0, element: "physical", rangePx: 0, buffs: [{ stat: "str", multiplier: 1.25 }], durationMs: 5000 }], shape: { kind: "goblin", color: "#386641", w: 42, h: 62 } },
  ogre: { enemyId: "ogre", behavior: "melee", hpScale: 2.5,aggroRange: 420, attackRange: 64, attackCooldownMs: 1400, charge: { minPx: 160, rangePx: 400, telegraphMs: 600, runMs: 800, cooldownMs: 7000, speedMult: 5, strMult: 1.3 }, shape: { kind: "orc", color: "#bc6c25", w: 54, h: 74 } },
  "lizardman-warrior": { enemyId: "lizardman-warrior", behavior: "melee", hpScale: 2.8,aggroRange: 500, attackRange: 64, attackCooldownMs: 1000, castRangePx: 380, skills: [{ id: "lizard-javelin", kind: "projectile", cooldownMs: 4000, mpCost: 5, power: 18, element: "physical", rangePx: 0 }], shape: { kind: "lizard", color: "#1d7874", w: 44, h: 66 } },
  "orc-officer": { enemyId: "orc-officer", behavior: "melee", hpScale: 3.1,aggroRange: 480, attackRange: 66, attackCooldownMs: 1200, rally: { rangePx: 450, cooldownMs: 9000, durationMs: 6000, buffs: [{ stat: "str", multiplier: 1.25 }], allyDefIds: ["orc-soldier", "orc-officer", "orc-general"] }, shape: { kind: "orc", color: "#556b2f", w: 54, h: 72 } },
  "leader-wolf": { enemyId: "leader-wolf", behavior: "boss-wolf", hpScale: 7.5,aggroRange: 600, attackRange: 65, attackCooldownMs: 700, phases: [{ flag: "summoned", hpBelow: 0.5, summon: { enemyId: "forest-wolf", count: 2 } }], shape: { kind: "wolf", color: "#2b2d42", w: 96, h: 64 } },
  ifrit: { enemyId: "ifrit", behavior: "boss-ifrit", aggroRange: 800, attackRange: 62, attackCooldownMs: 1100, phases: [{ flag: "enraged", hpBelow: 0.5, buffs: [{ stat: "str", multiplier: 1.4 }] }], castRangePx: 500, skills: [{ id: "ifrit-fireball", kind: "projectile", cooldownMs: 2200, mpCost: 10, power: 35, element: "fire", rangePx: 0 }], shape: { kind: "ifrit", color: "#f97316", w: 70, h: 100 } },
  // Araña Negra Gigante (aprox. novela, cueva de Jura): telaraña, a media vida llama crías, al 25 % se enfurece.
  "giant-black-spider": { enemyId: "giant-black-spider", behavior: "boss-spider", aggroRange: 600, attackRange: 62, attackCooldownMs: 1100, castRangePx: 380, skills: [web], summonEveryMs: 12000, summonDefId: "black-spider", summonCap: 3, phases: [{ flag: "brood", hpBelow: 0.5, summon: { enemyId: "black-spider", count: 2 } }, { flag: "enraged", hpBelow: 0.25, buffs: [{ stat: "str", multiplier: 1.3 }, { stat: "spd", multiplier: 1.3 }] }], shape: { kind: "spider", color: "#111827", w: 100, h: 60 } },
  // Gabil (aprox.: comandante lizardman presuntuoso): lanza jabalinas, embiste, a media vida llama a su tropa.
  gabil: { enemyId: "gabil", behavior: "boss-gabil", hpScale: 3.85,aggroRange: 700, attackRange: 66, attackCooldownMs: 850, castRangePx: 420, skills: [{ id: "gabil-javelin", kind: "projectile", cooldownMs: 3500, mpCost: 10, power: 25, element: "physical", rangePx: 0 }], charge: { minPx: 180, rangePx: 450, telegraphMs: 700, runMs: 800, cooldownMs: 8000, speedMult: 5, strMult: 1.3 }, phases: [{ flag: "troops", hpBelow: 0.5, summon: { enemyId: "lizardman-warrior", count: 2 } }, { flag: "enraged", hpBelow: 0.25, buffs: [{ stat: "str", multiplier: 1.2 }, { stat: "spd", multiplier: 1.3 }] }], shape: { kind: "lizard", color: "#0f766e", w: 56, h: 84 } },
  // Orc General (aprox.: general de la horda de Geld): grito que sube la fuerza de los orcos, embestida, refuerzos y furia.
  "orc-general": { enemyId: "orc-general", behavior: "boss-orc-general", hpScale: 3.67, aggroRange: 700, attackRange: 68, attackCooldownMs: 750, charge: { minPx: 200, rangePx: 450, telegraphMs: 800, runMs: 800, cooldownMs: 9000, speedMult: 5, strMult: 1.3 }, rally: { rangePx: 500, cooldownMs: 10000, durationMs: 6000, buffs: [{ stat: "str", multiplier: 1.25 }], allyDefIds: ["orc-soldier", "orc-officer"] }, phases: [{ flag: "reinforced", hpBelow: 0.6, summon: { enemyId: "orc-soldier", count: 2 } }, { flag: "enraged", hpBelow: 0.3, buffs: [{ stat: "str", multiplier: 1.3 }, { stat: "spd", multiplier: 1.4 }] }], shape: { kind: "orc", color: "#3f4a2a", w: 80, h: 108 } },
  geld: { enemyId: "geld", behavior: "boss-geld", hpScale: 1.75,aggroRange: 700, attackRange: 68, attackCooldownMs: 800, phases: [{ flag: "enraged", hpBelow: 0.5, buffs: [{ stat: "str", multiplier: 1.3 }, { stat: "spd", multiplier: 1.4 }] }], regenPctPerSec: 0.002, shape: { kind: "orc", color: "#4d5d3a", w: 92, h: 120 } },
};

export const createEnemyActor = (enemyId: string, id: string, x: number): ArenaActor => {
  const enemy = enemiesById[enemyId];
  const resistances = { ...enemy.resistances };
  for (const element of enemy.immunities) resistances[element] = 1;
  const def = arenaEnemyDefs[enemyId];
  const base = toActorStats(enemy.baseStats);
  const power = arenaEnemyPower(enemy);
  const stats = { ...base, hp: base.hp * (def?.hpScale ?? 1), str: power, mag: power };
  return createActor({ id, side: "enemy", defId: enemyId, stats, x, resistances, skills: def?.skills ?? [], regenPctPerSec: def?.regenPctPerSec ?? 0 });
};
