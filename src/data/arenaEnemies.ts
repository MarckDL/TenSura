import type { ShapeKind } from "../arena/shapes";
import { enemiesById } from "./enemies";
import { buildCampaignArenaDefs } from "./campaignEnemies";
import { endgameArenaDefs } from "./endgameEnemies";
import { arenaEnemyPower, cooldownLevelMultiplier, finalBossHp, hpLevelMultiplier, levelBonus } from "../arena/enemyScale";
import { createActor, toActorStats } from "../arena/sim";
import type { StatKey } from "../types/game";
import type { ArenaActor, ArenaSkillSpec, Debuff } from "../arena/types";
import type { AiExtras } from "../arena/aiTypes";

// Fase de jefe: al bajar de hpBelow (fracción de la vida) se activa una vez (flag) y aplica mejoras y/o invoca refuerzos.
export type BossPhase = {
  flag: string;
  hpBelow: number;
  buffs?: { stat: StatKey; multiplier: number }[]; // permanentes
  summon?: { enemyId: string; count: number };
};

export type ArenaEnemyDef = AiExtras & {
  enemyId: string;
  behavior: "melee" | "boss-wolf" | "boss-ifrit" | "boss-geld" | "boss-spider" | "boss-gabil" | "boss-orc-general" | "boss-falmuth" | "boss-zegion" | "boss-phobio" | "boss-endgame";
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
  // --- IA opcional (cada campo activa un comportamiento; src/arena/aiExtras.ts) ---
  // Esquiva proyectiles del jugador: salta (jump), rueda hacia atrás (roll) o rueda hacia el jugador y acaba a su espalda (flank). chance: fracción de proyectiles que ve venir.
  evade?: { mode: "jump" | "roll" | "flank"; chance: number; cooldownMs: number };
  // Tras recibir `hits` golpes en `windowMs`, rueda hacia atrás y se aleja backMs; no vuelve a hacerlo hasta cooldownMs.
  retreat?: { hits: number; windowMs: number; backMs: number; cooldownMs: number };
  // Aviso variable antes de cada golpe: se queda quieto (parpadeo rojo) entre minMs y maxMs, elegido por azar determinista.
  windup?: { minMs: number; maxMs: number };
  // Combo de 2 golpes seguidos (el 2.º con el multiplicador de combo) y luego el enfriamiento completo: sube attackCooldownMs en los datos para compensar.
  combo?: boolean;
  // Patrón de jefe: cicla los pasos. fast = golpe rápido (enfriamiento x fastCooldownMult); heavy = aviso de telegraphMs y golpe en área (radiusPx, daño x damageMult); summon = invoca.
  pattern?: {
    steps: ("fast" | "heavy" | "summon")[];
    fastCooldownMult: number;
    heavy?: { telegraphMs: number; radiusPx: number; damageMult: number };
    summon?: { enemyId: string; count: number; cap: number };
  };
  damagePerk?: number; // élites: bonus de daño (fracción, perks.damage)
};

// Telaraña (aprox. novela: la Araña Negra inmoviliza con hilo): proyectil que ralentiza.
const web: ArenaSkillSpec = { id: "spider-web", kind: "projectile", cooldownMs: 4500, mpCost: 5, power: 6, element: "physical", rangePx: 0, debuff: { stat: "spd", multiplier: 0.6, durationMs: 3000 } };

// Stats y recompensas salen de enemies.ts; aquí solo el aspecto y el comportamiento en tiempo real.
export const arenaEnemyDefs: Record<string, ArenaEnemyDef> = {
  "common-slime": { enemyId: "common-slime", behavior: "melee", aggroRange: 350, attackRange: 50, attackCooldownMs: 1400, shape: { kind: "slime", color: "#4cc9f0", w: 44, h: 34 } },
  "goblin-scout": { enemyId: "goblin-scout", behavior: "melee", aggroRange: 400, attackRange: 55, attackCooldownMs: 1300, retreat: { hits: 3, windowMs: 2500, backMs: 700, cooldownMs: 6000 }, shape: { kind: "goblin", color: "#6a994e", w: 36, h: 56 } },
  "horn-rabbit": { enemyId: "horn-rabbit", behavior: "melee", hpScale: 1.3,aggroRange: 450, attackRange: 55, attackCooldownMs: 1100, evade: { mode: "jump", chance: 0.5, cooldownMs: 3000 }, shape: { kind: "rabbit", color: "#d4a373", w: 44, h: 36 } },
  "giant-bat": { enemyId: "giant-bat", behavior: "melee", hpScale: 1.15,aggroRange: 500, attackRange: 50, attackCooldownMs: 1000, evade: { mode: "roll", chance: 0.4, cooldownMs: 3000 }, shape: { kind: "bat", color: "#7b2cbf", w: 50, h: 30 } },
  "forest-wolf": { enemyId: "forest-wolf", behavior: "melee", hpScale: 1.6,aggroRange: 500, attackRange: 60, attackCooldownMs: 1100, evade: { mode: "flank", chance: 0.4, cooldownMs: 3500 }, retreat: { hits: 4, windowMs: 3000, backMs: 600, cooldownMs: 7000 }, shape: { kind: "wolf", color: "#8d99ae", w: 64, h: 42 } },
  "skeleton-soldier": { enemyId: "skeleton-soldier", behavior: "melee", hpScale: 1.9,aggroRange: 450, attackRange: 55, attackCooldownMs: 1200, windup: { minMs: 250, maxMs: 600 }, shape: { kind: "skeleton", color: "#d6d3d1", w: 36, h: 60 } },
  "lizardman-scout": { enemyId: "lizardman-scout", behavior: "melee", hpScale: 2.2,aggroRange: 480, attackRange: 60, attackCooldownMs: 1100, evade: { mode: "roll", chance: 0.4, cooldownMs: 3500 }, shape: { kind: "lizard", color: "#2a9d8f", w: 40, h: 62 } },
  "orc-soldier": { enemyId: "orc-soldier", behavior: "melee", hpScale: 2.5,aggroRange: 450, attackRange: 62, attackCooldownMs: 1300, combo: true, shape: { kind: "orc", color: "#6b705c", w: 50, h: 68 } },
  "black-spider": { enemyId: "black-spider", behavior: "melee", aggroRange: 450, attackRange: 55, attackCooldownMs: 1000, castRangePx: 350, skills: [web], shape: { kind: "spider", color: "#1f1f2e", w: 52, h: 34 } },
  "black-snake": { enemyId: "black-snake", behavior: "melee", aggroRange: 450, attackRange: 60, attackCooldownMs: 1100, onHitDebuff: { stat: "def", multiplier: 0.85, durationMs: 4000 }, shape: { kind: "snake", color: "#3a3a4a", w: 70, h: 26 } },
  "hell-moth": { enemyId: "hell-moth", behavior: "melee", hpScale: 1.6,aggroRange: 520, attackRange: 50, attackCooldownMs: 1000, kite: { minPx: 100 }, kiteMaxMs: 2000, castRangePx: 400, skills: [{ id: "moth-dust", kind: "projectile", cooldownMs: 2500, mpCost: 5, power: 10, element: "magic", rangePx: 0, debuff: { stat: "def", multiplier: 0.85, durationMs: 3000 } }], shape: { kind: "moth", color: "#e76f51", w: 54, h: 34 } },
  "armored-beetle": { enemyId: "armored-beetle", behavior: "melee", hpScale: 1.9,aggroRange: 380, attackRange: 55, attackCooldownMs: 1500, shape: { kind: "beetle", color: "#5c4d3c", w: 56, h: 36 } },
  hobgoblin: { enemyId: "hobgoblin", behavior: "melee", hpScale: 2.2,aggroRange: 450, attackRange: 58, attackCooldownMs: 1200, castRangePx: 300, skills: [{ id: "hobgoblin-warcry", kind: "buff", cooldownMs: 9000, mpCost: 5, power: 0, element: "physical", rangePx: 0, buffs: [{ stat: "str", multiplier: 1.25 }], durationMs: 5000 }], combo: true, shape: { kind: "goblin", color: "#386641", w: 42, h: 62 } },
  ogre: { enemyId: "ogre", behavior: "melee", hpScale: 2.5,aggroRange: 420, attackRange: 64, attackCooldownMs: 1400, charge: { minPx: 160, rangePx: 400, telegraphMs: 600, runMs: 800, cooldownMs: 7000, speedMult: 5, strMult: 1.3 }, windup: { minMs: 300, maxMs: 700 }, shape: { kind: "orc", color: "#bc6c25", w: 54, h: 74 } },
  "lizardman-warrior": { enemyId: "lizardman-warrior", behavior: "melee", hpScale: 2.8,aggroRange: 500, attackRange: 64, attackCooldownMs: 1000, castRangePx: 380, skills: [{ id: "lizard-javelin", kind: "projectile", cooldownMs: 4000, mpCost: 5, power: 18, element: "physical", rangePx: 0 }], evade: { mode: "jump", chance: 0.4, cooldownMs: 3500 }, windup: { minMs: 150, maxMs: 400 }, shape: { kind: "lizard", color: "#1d7874", w: 44, h: 66 } },
  "orc-officer": { enemyId: "orc-officer", behavior: "melee", hpScale: 3.1,aggroRange: 480, attackRange: 66, attackCooldownMs: 1200, rally: { rangePx: 450, cooldownMs: 9000, durationMs: 6000, buffs: [{ stat: "str", multiplier: 1.25 }], allyDefIds: ["orc-soldier", "orc-officer", "orc-general"] }, windup: { minMs: 200, maxMs: 500 }, shape: { kind: "orc", color: "#556b2f", w: 54, h: 72 } },
  "leader-wolf": { enemyId: "leader-wolf", behavior: "boss-wolf", hpScale: 12,aggroRange: 600, attackRange: 65, attackCooldownMs: 700, phases: [{ flag: "summoned", hpBelow: 0.5, summon: { enemyId: "forest-wolf", count: 2 } }], evade: { mode: "flank", chance: 0.3, cooldownMs: 4000 }, pattern: { steps: ["fast", "fast", "heavy"], fastCooldownMult: 0.85, heavy: { telegraphMs: 900, radiusPx: 170, damageMult: 1.15 } }, shape: { kind: "wolf", color: "#2b2d42", w: 96, h: 64 } },
  ifrit: { enemyId: "ifrit", behavior: "boss-ifrit", aggroRange: 800, attackRange: 62, attackCooldownMs: 1100, phases: [{ flag: "enraged", hpBelow: 0.5, buffs: [{ stat: "str", multiplier: 1.4 }] }], castRangePx: 500, skills: [{ id: "ifrit-fireball", kind: "projectile", cooldownMs: 3200, mpCost: 10, power: 5, element: "fire", rangePx: 0 }], pattern: { steps: ["fast", "heavy"], fastCooldownMult: 0.9, heavy: { telegraphMs: 1000, radiusPx: 180, damageMult: 1.05 } }, shape: { kind: "ifrit", color: "#f97316", w: 70, h: 100 } },
  // Araña Negra Gigante (aprox. novela, cueva de Jura): telaraña, a media vida llama crías, al 25 % se enfurece.
  "giant-black-spider": { enemyId: "giant-black-spider", behavior: "boss-spider", hpScale: 2.2, aggroRange: 600, attackRange: 62, attackCooldownMs: 2000, castRangePx: 380, skills: [web], summonEveryMs: 16000, summonDefId: "black-spider", summonCap: 2, phases: [{ flag: "brood", hpBelow: 0.5, summon: { enemyId: "black-spider", count: 1 } }, { flag: "enraged", hpBelow: 0.25, buffs: [{ stat: "str", multiplier: 1.3 }, { stat: "spd", multiplier: 1.3 }] }], pattern: { steps: ["fast", "fast", "fast", "heavy"], fastCooldownMult: 0.85, heavy: { telegraphMs: 1100, radiusPx: 160, damageMult: 1.2 } }, shape: { kind: "spider", color: "#111827", w: 100, h: 60 } },
  // Gabil (aprox.: comandante lizardman presuntuoso): lanza jabalinas, embiste, a media vida llama a su tropa.
  gabil: { enemyId: "gabil", behavior: "boss-gabil", hpScale: 3.3,aggroRange: 700, attackRange: 66, attackCooldownMs: 850, castRangePx: 420, skills: [{ id: "gabil-javelin", kind: "projectile", cooldownMs: 3500, mpCost: 10, power: 10, element: "physical", rangePx: 0 }], charge: { minPx: 180, rangePx: 450, telegraphMs: 700, runMs: 800, cooldownMs: 8000, speedMult: 5, strMult: 1.3 }, phases: [{ flag: "troops", hpBelow: 0.5, summon: { enemyId: "lizardman-warrior", count: 2 } }, { flag: "enraged", hpBelow: 0.25, buffs: [{ stat: "str", multiplier: 1.2 }, { stat: "spd", multiplier: 1.3 }] }], pattern: { steps: ["fast", "fast", "heavy"], fastCooldownMult: 0.85, heavy: { telegraphMs: 900, radiusPx: 170, damageMult: 1.15 } }, shape: { kind: "lizard", color: "#0f766e", w: 56, h: 84 } },
  // Orc General (aprox.: general de la horda de Geld): grito que sube la fuerza de los orcos, embestida, refuerzos y furia.
  "orc-general": { enemyId: "orc-general", behavior: "boss-orc-general", hpScale: 2.9, aggroRange: 700, attackRange: 68, attackCooldownMs: 750, charge: { minPx: 200, rangePx: 450, telegraphMs: 800, runMs: 800, cooldownMs: 9000, speedMult: 5, strMult: 1.3 }, rally: { rangePx: 500, cooldownMs: 10000, durationMs: 6000, buffs: [{ stat: "str", multiplier: 1.25 }], allyDefIds: ["orc-soldier", "orc-officer"] }, phases: [{ flag: "reinforced", hpBelow: 0.6, summon: { enemyId: "orc-soldier", count: 2 } }, { flag: "enraged", hpBelow: 0.3, buffs: [{ stat: "str", multiplier: 1.3 }, { stat: "spd", multiplier: 1.4 }] }], pattern: { steps: ["fast", "fast", "heavy"], fastCooldownMult: 0.85, heavy: { telegraphMs: 900, radiusPx: 190, damageMult: 1 } }, shape: { kind: "orc", color: "#3f4a2a", w: 80, h: 108 } },
  geld: { enemyId: "geld", behavior: "boss-geld", hpScale: 4.2,aggroRange: 700, attackRange: 68, attackCooldownMs: 800, phases: [{ flag: "enraged", hpBelow: 0.5, buffs: [{ stat: "str", multiplier: 1.3 }, { stat: "spd", multiplier: 1.4 }] }], regenPctPerSec: 0.002, pattern: { steps: ["fast", "fast", "heavy"], fastCooldownMult: 0.85, heavy: { telegraphMs: 1000, radiusPx: 200, damageMult: 1 } }, shape: { kind: "orc", color: "#4d5d3a", w: 92, h: 120 } },
};

// --- Capítulos 8-10 (niveles 19-30): más IA (evasión, combos, avisos, patrones de jefe) y a distancia que castiga ---
const arrow: ArenaSkillSpec = { id: "falmuth-arrow", kind: "projectile", cooldownMs: 2400, mpCost: 5, power: 8, element: "physical", rangePx: 0 };
const falmuthBolt: ArenaSkillSpec = { id: "falmuth-bolt", kind: "projectile", cooldownMs: 2800, mpCost: 5, power: 8, element: "magic", rangePx: 0, debuff: { stat: "def", multiplier: 0.9, durationMs: 3000 } };
const labyrinthWeb: ArenaSkillSpec = { id: "labyrinth-web", kind: "projectile", cooldownMs: 3500, mpCost: 5, power: 8, element: "physical", rangePx: 0, debuff: { stat: "spd", multiplier: 0.7, durationMs: 3500 } };
const feather: ArenaSkillSpec = { id: "carrion-feather", kind: "projectile", cooldownMs: 2200, mpCost: 5, power: 8, element: "physical", rangePx: 0 };
const falmuthAllies = ["falmuth-soldier", "falmuth-archer", "falmuth-mage", "falmuth-knight", "falmuth-knight-elite"];

Object.assign(arenaEnemyDefs, {
  "falmuth-soldier": { enemyId: "falmuth-soldier", behavior: "melee", aggroRange: 480, attackRange: 58, attackCooldownMs: 1700, combo: true, windup: { minMs: 150, maxMs: 350 }, shape: { kind: "knight", color: "#94a3b8", w: 42, h: 64 } },
  "falmuth-archer": { enemyId: "falmuth-archer", behavior: "melee", aggroRange: 600, attackRange: 50, attackCooldownMs: 1300, castRangePx: 460, skills: [arrow], kite: { minPx: 170 }, kiteMaxMs: 2500, shape: { kind: "archer", color: "#a16207", w: 38, h: 62 } },
  "falmuth-mage": { enemyId: "falmuth-mage", behavior: "melee", aggroRange: 620, attackRange: 50, attackCooldownMs: 1300, castRangePx: 480, skills: [falmuthBolt], kite: { minPx: 190 }, kiteMaxMs: 2500, evade: { mode: "roll", chance: 0.3, cooldownMs: 4000 }, shape: { kind: "mage", color: "#7c3aed", w: 44, h: 64 } },
  "falmuth-knight": { enemyId: "falmuth-knight", behavior: "melee", hpScale: 0.8, aggroRange: 450, attackRange: 62, attackCooldownMs: 1700, windup: { minMs: 300, maxMs: 700 }, shape: { kind: "knight", color: "#cbd5e1", w: 48, h: 70 } },
  "falmuth-commander": { enemyId: "falmuth-commander", behavior: "boss-falmuth", hpScale: 1.96, aggroRange: 700, attackRange: 66, attackCooldownMs: 1400, charge: { minPx: 200, rangePx: 450, telegraphMs: 800, runMs: 800, cooldownMs: 9000, speedMult: 5, strMult: 1.3 }, rally: { rangePx: 500, cooldownMs: 10000, durationMs: 6000, buffs: [{ stat: "str", multiplier: 1.25 }], allyDefIds: falmuthAllies }, pattern: { steps: ["fast", "fast", "heavy", "summon"], fastCooldownMult: 0.85, heavy: { telegraphMs: 1000, radiusPx: 190, damageMult: 1 }, summon: { enemyId: "falmuth-soldier", count: 1, cap: 2 } }, phases: [{ flag: "enraged", hpBelow: 0.4, buffs: [{ stat: "str", multiplier: 1.3 }, { stat: "spd", multiplier: 1.3 }] }], shape: { kind: "knight", color: "#facc15", w: 64, h: 92 } },
  "labyrinth-golem": { enemyId: "labyrinth-golem", behavior: "melee", hpScale: 1.0, aggroRange: 380, attackRange: 66, attackCooldownMs: 1400, windup: { minMs: 400, maxMs: 900 }, charge: { minPx: 150, rangePx: 380, telegraphMs: 700, runMs: 700, cooldownMs: 8000, speedMult: 4, strMult: 1.3 }, shape: { kind: "orc", color: "#78716c", w: 56, h: 76 } },
  "labyrinth-weaver": { enemyId: "labyrinth-weaver", behavior: "melee", aggroRange: 500, attackRange: 55, attackCooldownMs: 1100, castRangePx: 380, skills: [labyrinthWeb], onHitDebuff: { stat: "def", multiplier: 0.9, durationMs: 4000 }, evade: { mode: "jump", chance: 0.5, cooldownMs: 3000 }, shape: { kind: "spider", color: "#166534", w: 56, h: 36 } },
  "labyrinth-knight": { enemyId: "labyrinth-knight", behavior: "melee", aggroRange: 480, attackRange: 60, attackCooldownMs: 1900, combo: true, windup: { minMs: 100, maxMs: 300 }, evade: { mode: "roll", chance: 0.4, cooldownMs: 3500 }, shape: { kind: "skeleton", color: "#44403c", w: 38, h: 64 } },
  zegion: { enemyId: "zegion", behavior: "boss-zegion", hpScale: 5.5, aggroRange: 700, attackRange: 70, attackCooldownMs: 1100, charge: { minPx: 200, rangePx: 450, telegraphMs: 700, runMs: 800, cooldownMs: 8000, speedMult: 5, strMult: 1.3 }, pattern: { steps: ["fast", "fast", "heavy", "summon"], fastCooldownMult: 0.85, heavy: { telegraphMs: 1000, radiusPx: 200, damageMult: 1 }, summon: { enemyId: "labyrinth-weaver", count: 1, cap: 1 } }, phases: [{ flag: "enraged", hpBelow: 0.4, buffs: [{ stat: "str", multiplier: 1.3 }, { stat: "spd", multiplier: 1.3 }] }], shape: { kind: "beetle", color: "#14532d", w: 110, h: 70 } },
  "beastman-warrior": { enemyId: "beastman-warrior", behavior: "melee", aggroRange: 560, attackRange: 62, attackCooldownMs: 1300, combo: true, evade: { mode: "flank", chance: 0.4, cooldownMs: 3000 }, retreat: { hits: 4, windowMs: 3000, backMs: 600, cooldownMs: 7000 }, shape: { kind: "lycan", color: "#a16207", w: 42, h: 64 } },
  "carrion-hawk": { enemyId: "carrion-hawk", behavior: "melee", aggroRange: 620, attackRange: 50, attackCooldownMs: 900, castRangePx: 450, skills: [feather], kite: { minPx: 150 }, kiteMaxMs: 2500, evade: { mode: "roll", chance: 0.4, cooldownMs: 3000 }, shape: { kind: "harpy", color: "#0ea5e9", w: 56, h: 56 } },
  "beastman-berserker": { enemyId: "beastman-berserker", behavior: "melee", hpScale: 1.2, aggroRange: 540, attackRange: 64, attackCooldownMs: 1200, combo: true, charge: { minPx: 170, rangePx: 420, telegraphMs: 500, runMs: 700, cooldownMs: 6500, speedMult: 5, strMult: 1.3 }, shape: { kind: "werewolf", color: "#7f1d1d", w: 64, h: 70 } },
  phobio: { enemyId: "phobio", behavior: "boss-phobio", hpScale: 5, aggroRange: 750, attackRange: 70, attackCooldownMs: 1200, charge: { minPx: 180, rangePx: 450, telegraphMs: 600, runMs: 800, cooldownMs: 7000, speedMult: 5, strMult: 1.3 }, evade: { mode: "flank", chance: 0.4, cooldownMs: 3500 }, retreat: { hits: 6, windowMs: 3000, backMs: 700, cooldownMs: 9000 }, pattern: { steps: ["fast", "fast", "heavy", "summon"], fastCooldownMult: 0.85, heavy: { telegraphMs: 900, radiusPx: 200, damageMult: 1 }, summon: { enemyId: "beastman-warrior", count: 1, cap: 2 } }, phases: [{ flag: "enraged", hpBelow: 0.4, buffs: [{ stat: "str", multiplier: 1.3 }, { stat: "spd", multiplier: 1.3 }] }], shape: { kind: "panther", color: "#0f172a", w: 92, h: 100 } },
} satisfies Record<string, ArenaEnemyDef>);

// --- Élites: la misma especie con más vida, +20 % de daño (damagePerk) y una habilidad o comportamiento extra ---
const roar: ArenaSkillSpec = { id: "elite-roar", kind: "buff", cooldownMs: 10000, mpCost: 5, power: 0, element: "physical", rangePx: 0, buffs: [{ stat: "str", multiplier: 1.3 }], durationMs: 6000 };
const guard: ArenaSkillSpec = { id: "elite-guard", kind: "buff", cooldownMs: 9000, mpCost: 5, power: 0, element: "physical", rangePx: 0, buffs: [{ stat: "def", multiplier: 1.4 }], durationMs: 5000 };
Object.assign(arenaEnemyDefs, {
  "ogre-elite": { ...arenaEnemyDefs.ogre, enemyId: "ogre-elite", damagePerk: 0.2, castRangePx: 320, skills: [roar], retreat: { hits: 5, windowMs: 3000, backMs: 600, cooldownMs: 8000 }, shape: { kind: "orc", color: "#7c2d12", w: 58, h: 80 } },
  "lizardman-warrior-elite": { ...arenaEnemyDefs["lizardman-warrior"], enemyId: "lizardman-warrior-elite", damagePerk: 0.2, evade: { mode: "flank", chance: 0.5, cooldownMs: 3000 }, combo: true, attackCooldownMs: 1400, shape: { kind: "lizard", color: "#115e59", w: 46, h: 70 } },
  "orc-officer-elite": { ...arenaEnemyDefs["orc-officer"], enemyId: "orc-officer-elite", damagePerk: 0.2, combo: true, attackCooldownMs: 1700, rally: { rangePx: 450, cooldownMs: 7000, durationMs: 6000, buffs: [{ stat: "str", multiplier: 1.3 }], healPct: 0.1, allyDefIds: ["orc-soldier", "orc-officer", "orc-officer-elite", "orc-general"] }, shape: { kind: "orc", color: "#3f6212", w: 56, h: 76 } },
  "falmuth-knight-elite": { ...arenaEnemyDefs["falmuth-knight"], enemyId: "falmuth-knight-elite", damagePerk: 0.2, castRangePx: 320, skills: [guard], retreat: { hits: 5, windowMs: 3000, backMs: 600, cooldownMs: 8000 }, shape: { kind: "knight", color: "#e2e8f0", w: 52, h: 76 } },
  "beastman-warrior-elite": { ...arenaEnemyDefs["beastman-warrior"], enemyId: "beastman-warrior-elite", damagePerk: 0.2, charge: { minPx: 170, rangePx: 420, telegraphMs: 500, runMs: 700, cooldownMs: 7000, speedMult: 5, strMult: 1.3 }, shape: { kind: "lycan", color: "#92400e", w: 46, h: 68 } },
} satisfies Record<string, ArenaEnemyDef>);

// Capítulos 11-20 (niveles 31-60, endgameEnemies.ts).
Object.assign(arenaEnemyDefs, endgameArenaDefs);
Object.assign(arenaEnemyDefs, buildCampaignArenaDefs(arenaEnemyDefs));

// Los enemigos normales aguantan más (feedback: los básicos y las habilidades los eliminaban al instante); los jefes se calibran con su hpScale.
// Sube de x1 (nivel 1: el primer slime sigue siendo fácil) a x1,4 desde el nivel 5.
export const normalHpMult = (recommendedLevel: number): number => 1 + 0.1 * (Math.min(5, Math.max(1, recommendedLevel)) - 1);

// playerLevel (opcional): escala suave de vida, daño y ritmo según cuánto supera el jugador el nivel del enemigo (ver enemyScale.ts).
// Los jefes ganan vida extra desde que el poder de las habilidades escala con el stat del jugador (recalibrado con tests/balanceBot.test.ts).
export const BOSS_HP_MULT = 1.5;
// Ajuste de dificultad pedido tras pruebas (2.ª ronda): todos los enemigos con un 20 % más de vida.
// 3.ª ronda: normales (y élites) x1,3 más de vida; jefes x1,4 más (BOSS_HP_EXTRA sustituye al x1,3 y se compone con BOSS_HP_MULT).
export const ENEMY_HP_MULT = 1.2 * 1.3;
// 6.ª ronda: normales y élites (kind distinto de boss) x1,25 más de vida; los jefes no cambian.
export const NORMAL_HP_EXTRA = 1.25;
export const BOSS_HP_EXTRA = 1.2 * 1.4;

export const createEnemyActor = (enemyId: string, id: string, x: number, playerLevel?: number): ArenaActor => {
  const enemy = enemiesById[enemyId];
  const resistances = { ...enemy.resistances };
  for (const element of enemy.immunities) resistances[element] = 1;
  const def = arenaEnemyDefs[enemyId];
  const bonus = levelBonus(enemy.recommendedLevel, playerLevel);
  const base = toActorStats(enemy.baseStats);
  const power = arenaEnemyPower(enemy, bonus);
  const stats = { ...base, hp: base.hp * (enemy.kind === "boss" ? BOSS_HP_EXTRA : ENEMY_HP_MULT * NORMAL_HP_EXTRA) * (def?.hpScale ?? 1) * finalBossHp(enemyId) * (enemy.kind === "common" ? normalHpMult(enemy.recommendedLevel) : enemy.kind === "boss" ? BOSS_HP_MULT : 1) * hpLevelMultiplier(bonus), str: power, mag: power };
  const actor = createActor({ id, side: "enemy", defId: enemyId, stats, x, resistances, skills: [...(def?.skills ?? []), ...(def?.pattern?.heavy ? [{ id: `${enemyId}-slam`, kind: "area" as const, cooldownMs: 100, mpCost: 0, power: 0, element: "physical" as const, rangePx: def.pattern.heavy.radiusPx }] : [])], regenPctPerSec: def?.regenPctPerSec ?? 0 });
  // perks: playerLevel (lo heredan las invocaciones), haste (multiplicador del enfriamiento de ataque), damage (élites)
  return { ...actor, perks: { ...actor.perks, ...(playerLevel === undefined ? {} : { playerLevel }), haste: cooldownLevelMultiplier(bonus), ...(def?.damagePerk ? { damage: def.damagePerk } : {}) } };
};
