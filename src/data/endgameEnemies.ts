import type { ArenaEnemyDef } from "./arenaEnemies";
import type { CombatElement, EnemyDefinition } from "../types/game";
import type { ArenaSkillSpec, Debuff } from "../arena/types";
import { enemySkills } from "./enemySkills";
import { createStats } from "../utils/stats";

// Capítulos 11-20 (niveles 31-60): arcos tardíos de la novela. [N] = canon de la novela, [A] = aproximación propia.
// Las formas (shape.kind) son siluetas canon de arena/shapes.ts; `look` anota la apariencia canon de referencia.
// Fórmulas: normal hp 7·L², str 4,8·L, def 3·L; jefe hp 14·L², str 5,2·L, def 3,4·L. El daño real en la arena lo fija
// arenaEnemyPower (enemyScale.ts) y el hpScale de cada enemigo, calibrado con tests/balanceBot.test.ts.
type Shape = ArenaEnemyDef["shape"];
type Row = {
  id: string; name: string; level: number; boss?: boolean; zone: string;
  look: string; // apariencia canon (para el agente de apariencias)
  shape: Shape; traits: string[]; element?: CombatElement; spd?: number; hpMult?: number;
  materials: string[]; item: string;
  arena: Omit<ArenaEnemyDef, "enemyId" | "behavior" | "shape" | "aggroRange" | "attackRange" | "attackCooldownMs"> & Partial<Pick<ArenaEnemyDef, "aggroRange" | "attackRange" | "attackCooldownMs">>;
};

// La mordida base de un jefe ya quita hasta el 24 % de la vida de referencia (enemyScale.ts), así que las habilidades normales de jefe suman poco
// poder y valen por sus efectos; solo las letales (Desintegrar, Rayo Nocturno, Dragon Buster, Aniquilación Carmesí) pegan fuerte (tests/enemyDamage.test.ts).
// Poder de habilidad como fracción de la vida del jugador de referencia a ese nivel (daño = 2·fuerza + poder − def).
const power = (level: number, fraction: number): number => Math.round(fraction * (90 + 10 * level));
const shot = (id: string, level: number, fraction: number, element: CombatElement, cooldownMs: number, debuff?: Debuff): ArenaSkillSpec =>
  ({ id, kind: "projectile", cooldownMs, mpCost: 5, power: power(level, fraction), element, rangePx: 0, ...(debuff ? { debuff } : {}) });
const buff = (id: string, cooldownMs: number, durationMs: number, buffs: { stat: "str" | "def" | "spd"; multiplier: number }[]): ArenaSkillSpec =>
  ({ id, kind: "buff", cooldownMs, mpCost: 5, power: 0, element: "physical", rangePx: 0, buffs, durationMs });
const slow = (multiplier = 0.6, durationMs = 3000): Debuff => ({ stat: "spd", multiplier, durationMs });
const weaken = (multiplier = 0.8, durationMs = 4000): Debuff => ({ stat: "def", multiplier, durationMs });
const enraged = (hpBelow: number, str = 1.3, spd = 1.25) => ({ flag: "enraged", hpBelow, buffs: [{ stat: "str" as const, multiplier: str }, { stat: "spd" as const, multiplier: spd }] });
const heavy = (telegraphMs: number, radiusPx: number, damageMult = 1) => ({ telegraphMs, radiusPx, damageMult });
const charge = (cooldownMs = 8000) => ({ minPx: 180, rangePx: 450, telegraphMs: 700, runMs: 800, cooldownMs, speedMult: 5, strMult: 1.3 });

const rows: Row[] = [
  // ===== Cap. 11: Banquete de Walpurgis [N] (Clayman, Rey Demonio titiritero) =====
  { id: "clayman-puppet", name: "Marioneta de Clayman", level: 31, zone: "walpurgis", look: "marioneta de madera/armadura con hilos visibles, humanoide rígido", shape: { kind: "puppet", color: "#8b5e3c", w: 38, h: 62 }, traits: ["marioneta", "ejército de Clayman"], materials: ["Hilo de Marioneta"], item: "scale-shield", arena: { hpScale: 1.0, combo: true, windup: { minMs: 150, maxMs: 400 }, attackCooldownMs: 1700 } },
  { id: "clayman-sorcerer", name: "Hechicero de Hilos", level: 32, zone: "walpurgis", look: "mago con túnica y máscara de payaso, manos con hilos de magia", shape: { kind: "mage", color: "#7e22ce", w: 38, h: 62 }, traits: ["demonio menor", "mago", "a distancia"], element: "dark", materials: ["Cristal Maldito"], item: "crafted-magicule-staff", arena: { hpScale: 1.0, aggroRange: 650, castRangePx: 480, skills: [shot("strings-bolt", 32, 0.07, "dark", 2600, slow(0.7))], kite: { minPx: 200 }, kiteMaxMs: 2500, evade: { mode: "roll", chance: 0.35, cooldownMs: 4000 } } },
  { id: "clayman", name: "Clayman, Rey Demonio Titiritero", level: 34, boss: true, zone: "walpurgis", look: "hombre delgado de pelo naranja con maquillaje de payaso y capa; hilos de marioneta en los dedos", shape: { kind: "puppet", color: "#c2410c", w: 54, h: 92 }, traits: ["rey demonio", "titiritero", "jefe de capítulo"], element: "dark", materials: ["Corona de Clayman", "Cristal Maldito"], item: "legend-clayman-strings", arena: { hpScale: 1.44, aggroRange: 800, castRangePx: 520, skills: [shot("puppet-strings", 34, 0.01, "dark", 3200, slow(0.55, 3500))], kite: { minPx: 160 }, kiteMaxMs: 3000, pattern: { steps: ["fast", "heavy", "fast", "summon"], fastCooldownMult: 0.85, heavy: heavy(1000, 190), summon: { enemyId: "clayman-puppet", count: 2, cap: 3 } }, phases: [{ flag: "five-fingers", hpBelow: 0.5, summon: { enemyId: "clayman-sorcerer", count: 2 } }, enraged(0.3)] } },

  // ===== Cap. 12: Cruzada de la Santa Iglesia [N] (Hinata Sakaguchi). Objetivo: sobrevivir =====
  { id: "church-paladin", name: "Paladín de la Santa Iglesia", level: 35, zone: "crusade", look: "caballero humano con armadura plateada y tabardo blanco, espada y escudo", shape: { kind: "knight", color: "#e2e8f0", w: 46, h: 72 }, traits: ["humano", "paladín", "armadura sagrada"], materials: ["Sello Sagrado"], item: "scale-shield", arena: { hpScale: 0.7, windup: { minMs: 250, maxMs: 600 }, attackCooldownMs: 1600, retreat: { hits: 5, windowMs: 3000, backMs: 600, cooldownMs: 8000 } } },
  { id: "church-exorcist", name: "Exorcista de la Iglesia", level: 36, zone: "crusade", look: "clérigo humano con túnica blanca y báculo, lanza luz sagrada", shape: { kind: "mage", color: "#fde68a", w: 38, h: 62 }, traits: ["humano", "clérigo", "a distancia"], element: "magic", materials: ["Agua Bendita"], item: "crafted-magicule-staff", arena: { hpScale: 0.7, aggroRange: 650, castRangePx: 480, skills: [shot("holy-lance", 36, 0.08, "magic", 2400, weaken(0.8))], kite: { minPx: 200 }, kiteMaxMs: 2500 } },
  { id: "hinata", name: "Hinata Sakaguchi, Santa Caballera", level: 38, boss: true, zone: "crusade", look: "mujer humana de pelo negro corto, armadura blanca ligera y katana; la heroína más fuerte de la Iglesia", shape: { kind: "knight", color: "#f8fafc", w: 44, h: 76 }, traits: ["humana", "héroe", "maestra de esgrima", "jefe de capítulo"], element: "magic", spd: 1.2, hpMult: 1.4, materials: ["Esencia de Luna Sagrada", "Agua Bendita"], item: "legend-hinata-saber",
    // Desintegrar: golpe a distancia devastador; el cap. se supera sobreviviendo 90 s (objective survive) o, con mucho nivel, derrotándola.
    arena: { hpScale: 4.0, aggroRange: 900, attackRange: 66, attackCooldownMs: 800, castRangePx: 170, skills: [enemySkills["enemy-disintegrate"]], evade: { mode: "flank", chance: 0.5, cooldownMs: 3000 }, combo: true, pattern: { steps: ["fast", "fast", "heavy"], fastCooldownMult: 0.8, heavy: heavy(700, 170) }, phases: [enraged(0.5, 1.25, 1.3)] } },

  // ===== Cap. 13: Tierra de Carrillon [A] (Rey Demonio de las bestias) =====
  { id: "carrillon-guard", name: "Guardián Bestia de Carrillon", level: 39, zone: "carrillon", look: "hombre-lobo (lycan) humanoide con armadura ligera y garras", shape: { kind: "lycan", color: "#b45309", w: 44, h: 66 }, traits: ["beastman", "guardia real"], materials: ["Melena de Carrillon"], item: "crafted-wolf-bow", arena: { hpScale: 1.0, combo: true, evade: { mode: "flank", chance: 0.4, cooldownMs: 3000 }, charge: charge(7000), attackCooldownMs: 1300 } },
  { id: "carrillon-talon", name: "Garra Alada de Carrillon", level: 40, zone: "carrillon", look: "hombre-ave (harpía) con alas de cuervo y lanzas arrojadizas", shape: { kind: "harpy", color: "#1e3a8a", w: 56, h: 60 }, traits: ["beastman", "volador", "a distancia"], materials: ["Pluma Real"], item: "lizard-spear", arena: { hpScale: 1.0, aggroRange: 650, castRangePx: 470, skills: [shot("talon-spear", 40, 0.08, "physical", 2200)], kite: { minPx: 170 }, kiteMaxMs: 2500, evade: { mode: "roll", chance: 0.45, cooldownMs: 3000 } } },
  { id: "carrillon", name: "Carrillon, Rey Demonio Bestia", level: 42, boss: true, zone: "carrillon", look: "hombre alto con melena de león dorada y capa; enorme fuerza física", shape: { kind: "werewolf", color: "#ca8a04", w: 90, h: 100 }, traits: ["rey demonio", "bestia", "jefe de capítulo"], spd: 1.2, materials: ["Corona Bestial", "Melena de Carrillon"], item: "legend-carrillon-mane", arena: { hpScale: 4.0, aggroRange: 800, castRangePx: 450, skills: [shot("roar-wave", 42, 0.01, "physical", 3500)], charge: charge(6500), evade: { mode: "flank", chance: 0.4, cooldownMs: 3500 }, pattern: { steps: ["fast", "fast", "heavy", "summon"], fastCooldownMult: 0.8, heavy: heavy(900, 210), summon: { enemyId: "carrillon-guard", count: 2, cap: 3 } }, phases: [enraged(0.5, 1.3, 1.25)] } },

  // ===== Cap. 14: Imperio de Ludora [A] (ejército marcial imperial) =====
  { id: "ludora-trooper", name: "Soldado Imperial de Ludora", level: 43, zone: "ludora", look: "soldado humano con armadura mágica gris y fusil de maná", shape: { kind: "knight", color: "#64748b", w: 40, h: 64 }, traits: ["humano", "ejército imperial", "a distancia"], materials: ["Placa Imperial"], item: "orc-war-axe", arena: { hpScale: 1.0, aggroRange: 650, castRangePx: 480, skills: [shot("mana-rifle", 43, 0.08, "magic", 2000)], kite: { minPx: 180 }, kiteMaxMs: 2500 } },
  { id: "ludora-juggernaut", name: "Armadura Mágica Imperial", level: 44, zone: "ludora", look: "mecha/armadura gigante con núcleo de maná brillante", shape: { kind: "mecha", color: "#475569", w: 70, h: 80 }, traits: ["constructo", "armadura mágica"], materials: ["Núcleo de Maná Imperial"], item: "beetle-carapace", spd: 0.6, hpMult: 1.0, arena: { hpScale: 1.2, aggroRange: 480, attackRange: 66, attackCooldownMs: 1900, windup: { minMs: 400, maxMs: 800 }, charge: charge(8000) } },
  { id: "ludora-marshal", name: "Gran Mariscal Imperial", level: 45, boss: true, zone: "ludora", look: "oficial humano de uniforme militar oscuro con abrigo largo y espada de maná", shape: { kind: "knight", color: "#334155", w: 52, h: 84 }, traits: ["humano", "mariscal", "jefe de capítulo"], materials: ["Estrella de Mariscal", "Núcleo de Maná Imperial"], item: "legend-marshal-star", arena: { hpScale: 1.1, aggroRange: 800, castRangePx: 520, skills: [shot("marshal-barrage", 45, 0.01, "magic", 3000, weaken(0.8))], kite: { minPx: 150 }, kiteMaxMs: 2500, pattern: { steps: ["fast", "fast", "heavy", "summon"], fastCooldownMult: 0.85, heavy: heavy(900, 200), summon: { enemyId: "ludora-trooper", count: 2, cap: 4 } }, phases: [enraged(0.4, 1.3, 1.2)] } },

  // ===== Cap. 15: Dominio de Leon Cromwell [N] (Rey Demonio Dorado) =====
  { id: "leon-knight", name: "Caballero Dorado de Leon", level: 46, zone: "leon", look: "caballero humano con armadura dorada y yelmo con cresta", shape: { kind: "knight", color: "#facc15", w: 46, h: 74 }, traits: ["humano", "caballero", "guardia de Leon"], materials: ["Hebilla Dorada"], item: "crafted-bone-armor", arena: { hpScale: 1.0, windup: { minMs: 200, maxMs: 500 }, combo: true, attackCooldownMs: 1700 } },
  { id: "leon-gunner", name: "Pistolero Demonio de Leon", level: 47, zone: "leon", look: "demonio humanoide con gabardina negra y pistolas de maná", shape: { kind: "demon", color: "#44403c", w: 38, h: 64 }, traits: ["demonio", "pistolero", "a distancia"], element: "dark", materials: ["Bala Demoníaca"], item: "black-ray-talisman", arena: { hpScale: 1.0, aggroRange: 650, castRangePx: 500, skills: [shot("demon-bullet", 47, 0.09, "dark", 1800)], kite: { minPx: 200 }, kiteMaxMs: 2500, evade: { mode: "roll", chance: 0.4, cooldownMs: 3000 } } },
  { id: "leon", name: "Leon Cromwell, Rey Demonio Dorado", level: 48, boss: true, zone: "leon", look: "joven rubio de ojos dorados con armadura de oro y espada de luz; héroe caído", shape: { kind: "knight", color: "#eab308", w: 50, h: 82 }, traits: ["rey demonio", "espadachín", "jefe de capítulo"], element: "magic", spd: 1.25, materials: ["Corona Dorada", "Hebilla Dorada"], item: "legend-leon-blade", arena: { hpScale: 4.0, aggroRange: 850, castRangePx: 540, skills: [shot("golden-slash", 48, 0.01, "magic", 3000, weaken(0.8))], evade: { mode: "flank", chance: 0.5, cooldownMs: 3000 }, combo: true, attackCooldownMs: 1500, pattern: { steps: ["fast", "fast", "heavy", "summon"], fastCooldownMult: 0.8, heavy: heavy(800, 200), summon: { enemyId: "leon-knight", count: 2, cap: 3 } }, phases: [enraged(0.5, 1.3, 1.3)] } },

  // ===== Cap. 16: Catedral de Ruminas [N] (Roy Valentine, caballero vampiro) =====
  { id: "ruminas-vampire", name: "Vampiro de Ruminas", level: 49, zone: "ruminas", look: "noble humanoide pálido de ojos rojos con capa y alas de murciélago", shape: { kind: "vampire", color: "#7f1d1d", w: 44, h: 70 }, traits: ["vampiro", "volador"], element: "dark", materials: ["Colmillo de Sangre"], item: "serpent-fang-ring", arena: { hpScale: 1.0, castRangePx: 420, skills: [shot("blood-fang", 49, 0.08, "dark", 2400, weaken(0.85))], kite: { minPx: 140 }, kiteMaxMs: 2000, evade: { mode: "roll", chance: 0.45, cooldownMs: 3000 } } },
  { id: "ruminas-templar", name: "Templario de la Noche", level: 49, zone: "ruminas", look: "caballero con armadura negra y capa roja, espada larga", shape: { kind: "knight", color: "#1f2937", w: 46, h: 74 }, traits: ["vampiro", "caballero"], materials: ["Colmillo de Sangre", "Sello Sagrado"], item: "orc-lord-armor", arena: { hpScale: 1.0, windup: { minMs: 200, maxMs: 500 }, combo: true, attackCooldownMs: 1700, retreat: { hits: 5, windowMs: 3000, backMs: 600, cooldownMs: 8000 } } },
  { id: "roy-valentine", name: "Roy Valentine, Gran Caballero Vampiro", level: 50, boss: true, zone: "ruminas", look: "caballero vampiro alto de pelo plateado, armadura negra y capa; pariente de Luminus", shape: { kind: "vampire", color: "#991b1b", w: 52, h: 84 }, traits: ["vampiro", "guardián", "jefe de capítulo"], element: "dark", spd: 1.2, materials: ["Sangre de Valentine", "Colmillo de Sangre"], item: "legend-roy-fang", arena: { hpScale: 2.0, aggroRange: 850, castRangePx: 500, skills: [shot("blood-lance", 50, 0.01, "dark", 3200, weaken(0.8))], regenPctPerSec: 0.004, evade: { mode: "flank", chance: 0.4, cooldownMs: 3500 }, combo: true, attackCooldownMs: 1500, pattern: { steps: ["fast", "fast", "heavy", "summon"], fastCooldownMult: 0.8, heavy: heavy(850, 200), summon: { enemyId: "ruminas-vampire", count: 2, cap: 3 } }, phases: [enraged(0.5, 1.3, 1.25)] } },

  // ===== Cap. 17: Luminus Valentine [N] (Reina vampiro, Rey Demonio). Objetivo: sobrevivir =====
  { id: "night-shade", name: "Sombra de Luminus", level: 51, zone: "luminus", look: "silueta de sombra con ojos rojos y garras, sin rostro", shape: { kind: "demon", color: "#3b0764", w: 44, h: 66 }, traits: ["sombra", "vampiro", "a distancia"], element: "dark", materials: ["Esencia Nocturna"], item: "serpent-fang-ring", arena: { hpScale: 1.0, castRangePx: 450, skills: [shot("shadow-spike", 51, 0.08, "dark", 2200, slow(0.7))], kite: { minPx: 140 }, kiteMaxMs: 2000, evade: { mode: "roll", chance: 0.45, cooldownMs: 3000 } } },
  { id: "luminus-guard", name: "Guardia de Sangre", level: 51, zone: "luminus", look: "vampiro de armadura carmesí con alabarda", shape: { kind: "knight", color: "#9f1239", w: 56, h: 78 }, traits: ["vampiro", "guardia"], materials: ["Esencia Nocturna", "Colmillo de Sangre"], item: "crafted-scale-mail", arena: { hpScale: 1.1, windup: { minMs: 300, maxMs: 700 }, attackCooldownMs: 1700, charge: charge(7500) } },
  { id: "luminus", name: "Luminus Valentine, Reina de la Noche", level: 52, boss: true, zone: "luminus", look: "joven rubia con ojos rosados, vestido negro y gótico; aura de poder absoluto", shape: { kind: "vampire", color: "#be185d", w: 48, h: 80 }, traits: ["rey demonio", "vampiro", "jefe de capítulo"], element: "dark", spd: 1.15, hpMult: 1.4, materials: ["Cetro de Luminus", "Esencia Nocturna"], item: "legend-luminus-scepter", arena: { hpScale: 4.0, aggroRange: 900, castRangePx: 600, skills: [shot("nightfall-ray", 52, 0.4, "dark", 6500)], regenPctPerSec: 0.006, kite: { minPx: 220 }, kiteMaxMs: 3500, pattern: { steps: ["fast", "heavy", "fast", "summon"], fastCooldownMult: 0.8, heavy: heavy(800, 220), summon: { enemyId: "night-shade", count: 2, cap: 3 } }, phases: [enraged(0.5, 1.3, 1.3)] } },

  // ===== Cap. 18: Velzard, la Dragona de Hielo [A] (Dragón Verdadero) =====
  { id: "frost-drake", name: "Dragón Menor de Hielo", level: 53, zone: "velzard", look: "wyvern/draco de escamas azul hielo, sin brazos, con alas", shape: { kind: "wyvern", color: "#7dd3fc", w: 70, h: 64 }, traits: ["dragón menor", "hielo"], element: "magic", materials: ["Escama de Hielo"], item: "crafted-scale-mail", arena: { hpScale: 1.1, castRangePx: 420, skills: [shot("frost-breath", 53, 0.08, "magic", 2800, slow(0.7))], charge: charge(7000), attackCooldownMs: 1500 } },
  { id: "ice-spirit", name: "Espíritu de la Ventisca", level: 54, zone: "velzard", look: "espíritu de hielo femenino flotante, cabello de cristales", shape: { kind: "icespirit", color: "#bae6fd", w: 50, h: 70 }, traits: ["espíritu", "hielo", "a distancia"], element: "magic", materials: ["Cristal de Hielo"], item: "crafted-magicule-staff", arena: { hpScale: 1.0, aggroRange: 650, castRangePx: 500, skills: [shot("ice-shard", 54, 0.09, "magic", 2000, slow(0.65))], kite: { minPx: 200 }, kiteMaxMs: 2500, evade: { mode: "roll", chance: 0.4, cooldownMs: 3000 } } },
  { id: "velzard", name: "Velzard, Dragona de Hielo", level: 54, boss: true, zone: "velzard", look: "mujer de largo cabello plateado azulado con vestido blanco; su forma verdadera es un dragón de hielo", shape: { kind: "dragonoid", color: "#38bdf8", w: 80, h: 110 }, traits: ["dragón verdadero", "hielo", "jefe de capítulo"], element: "magic", materials: ["Corazón de Hielo", "Escama de Hielo"], item: "legend-velzard-heart", arena: { hpScale: 13, aggroRange: 900, castRangePx: 560, skills: [shot("absolute-zero", 54, 0.01, "magic", 3600, slow(0.5, 3500))], pattern: { steps: ["fast", "heavy", "fast", "summon"], fastCooldownMult: 0.85, heavy: heavy(1000, 240), summon: { enemyId: "ice-spirit", count: 2, cap: 3 } }, phases: [enraged(0.5, 1.3, 1.2)] } },

  // ===== Cap. 19: Ira de Milim Nava [N] (Rey Demonio Destroyer). Objetivo: escapar =====
  { id: "dragonoid-soldier", name: "Soldado Dragonoide de Milim", level: 55, zone: "milim", look: "humanoide con alas y cola de dragón, armadura roja ligera", shape: { kind: "dragonoid", color: "#dc2626", w: 46, h: 70 }, traits: ["dragonoide", "ejército de Milim"], materials: ["Escama Carmesí"], item: "lizard-spear", arena: { hpScale: 1.0, castRangePx: 420, skills: [shot("dragon-spit", 55, 0.08, "fire", 2400)], charge: charge(6500), combo: true, attackCooldownMs: 1400 } },
  { id: "milim-wyvern", name: "Wyvern de Guerra", level: 56, zone: "milim", look: "wyvern grande de alas membranosas y cola con púa", shape: { kind: "wyvern", color: "#9a3412", w: 80, h: 70 }, traits: ["wyvern", "volador"], element: "fire", materials: ["Escama Carmesí", "Ala de Wyvern"], item: "crafted-hellflare-wand", arena: { hpScale: 1.0, aggroRange: 700, castRangePx: 480, skills: [shot("wyvern-fire", 56, 0.09, "fire", 2000)], kite: { minPx: 180 }, kiteMaxMs: 2500, evade: { mode: "roll", chance: 0.4, cooldownMs: 3000 } } },
  { id: "milim", name: "Milim Nava, Destroyer", level: 57, boss: true, zone: "milim", look: "niña de coletas rosas con vestido de combate; poder de dragón de nivel desastre", shape: { kind: "fighter", color: "#f472b6", w: 40, h: 64 }, traits: ["rey demonio", "primordial", "destroyer", "jefe de capítulo"], element: "fire", spd: 1.3, hpMult: 1.6, materials: ["Corazón de Milim", "Escama Carmesí"], item: "legend-milim-gauntlet",
    // Casi imposible de derrotar: el capítulo se supera huyendo hasta la salida (objective escape).
    arena: { hpScale: 12, aggroRange: 1000, castRangePx: 620, skills: [shot("dragon-buster", 57, 0.4, "fire", 5500)], charge: charge(5500), evade: { mode: "flank", chance: 0.5, cooldownMs: 2500 }, combo: true, attackCooldownMs: 1200, pattern: { steps: ["fast", "fast", "heavy"], fastCooldownMult: 0.75, heavy: heavy(700, 230) }, phases: [enraged(0.5, 1.35, 1.1)] } },

  // ===== Cap. 20: Guy Crimson [N] (Rey Demonio Primordial supremo). Objetivo: escapar =====
  { id: "crimson-servant", name: "Servidor Primordial de Guy", level: 58, zone: "guy", look: "demonio humanoide de armadura carmesí con alas negras y espada de fuego", shape: { kind: "demon", color: "#b91c1c", w: 46, h: 76 }, traits: ["demonio", "servidor de Guy"], element: "fire", materials: ["Ceniza Carmesí"], item: "orc-lord-armor", arena: { hpScale: 1.0, castRangePx: 450, skills: [shot("crimson-flare", 58, 0.09, "fire", 2200)], windup: { minMs: 200, maxMs: 450 }, combo: true, attackCooldownMs: 1500 } },
  { id: "crimson-archdemon", name: "Archidemonio del Caos", level: 59, zone: "guy", look: "demonio alto de piel gris, cuernos retorcidos y alas rotas, aura oscura", shape: { kind: "demon", color: "#4c1d95", w: 66, h: 96 }, traits: ["demonio superior", "caos"], element: "dark", materials: ["Ceniza Carmesí", "Fragmento del Caos"], item: "crafted-orc-relic", arena: { hpScale: 1.3, aggroRange: 650, castRangePx: 500, skills: [shot("chaos-bolt", 59, 0.1, "dark", 2400, weaken(0.8))], pattern: { steps: ["fast", "heavy"], fastCooldownMult: 0.9, heavy: heavy(900, 200) } } },
  { id: "guy-crimson", name: "Guy Crimson, Rey Demonio Primordial", level: 60, boss: true, zone: "guy", look: "hombre de pelo carmesí largo con armadura roja y capa; presencia aplastante", shape: { kind: "demon", color: "#7f1d1d", w: 56, h: 92 }, traits: ["rey demonio", "primordial", "el más fuerte", "jefe de capítulo"], element: "dark", spd: 1.35, hpMult: 2.0, materials: ["Esencia de Guy", "Ceniza Carmesí"], item: "legend-guy-crown",
    // Superior en todo: el capítulo se supera escapando hasta la salida (objective escape).
    arena: { hpScale: 6.0, aggroRange: 1100, castRangePx: 650, skills: [shot("crimson-annihilation", 60, 0.45, "dark", 5000, weaken(0.75))], charge: charge(5000), evade: { mode: "flank", chance: 0.6, cooldownMs: 2500 }, combo: true, attackCooldownMs: 1100, pattern: { steps: ["fast", "heavy", "fast", "summon"], fastCooldownMult: 0.75, heavy: heavy(700, 250), summon: { enemyId: "crimson-servant", count: 2, cap: 3 } }, phases: [enraged(0.6, 1.3, 1.1), enraged(0.3, 1.3, 1.1)].map((phase, index) => ({ ...phase, flag: `enraged${index}` })) } },
];

const build = (row: Row): EnemyDefinition => {
  const level = row.level;
  const element = row.element ?? "physical";
  const spd = Math.round(1.6 * level * (row.spd ?? 1));
  // La vida crece más despacio que L² a partir del nivel 30 (el daño del jugador crece ~linealmente con el nivel) y la defensa es ~1,8·L.
  const hpBase = 7 * 900 * (level / 30) ** 1.2;
  const stats = row.boss
    ? createStats({ hp: Math.round(2 * hpBase * (row.hpMult ?? 1)), mp: 400, str: Math.round(5.2 * level), mag: Math.round(5.2 * level), def: Math.round(2.2 * level), spd })
    : createStats({ hp: Math.round(hpBase * (row.hpMult ?? 1)), mp: 80, str: Math.round(4.8 * level), mag: element === "physical" ? 12 : Math.round(4.8 * level), def: Math.round(1.8 * level), spd });
  return {
    id: row.id, name: row.name, kind: row.boss ? "boss" : "common", zoneId: row.zone, recommendedLevel: level, baseStats: stats,
    traits: row.traits, immunities: [], resistances: row.boss ? { [element]: 0.2 } : {},
    pattern: [{ turn: 1, actionId: `${row.id}-strike`, power: Math.round(1.7 * level), element }],
    basicAttackPower: Math.round(1.7 * level), basicAttackElement: element,
    // XP más generosa que en los capítulos 8-10 (9·L² normal, 35·L² jefe) para subir de nivel repitiendo etapas.
    rewards: { souls: row.boss ? 4 * level * level : 8 * level, experience: row.boss ? 35 * level * level : 10 * level * level, materials: row.materials, skillIds: [], itemIds: [row.item] },
    repeatable: true, canFlee: !row.boss,
  };
};

export const lethalSkillIds = ["enemy-disintegrate", "nightfall-ray", "dragon-buster", "crimson-annihilation"];

export const endgameEnemies: EnemyDefinition[] = rows.map(build);

export const endgameArenaDefs: Record<string, ArenaEnemyDef> = Object.fromEntries(rows.map((row) => [row.id, {
  aggroRange: row.boss ? 800 : 520, attackRange: row.boss ? 70 : 60, attackCooldownMs: row.boss ? 1100 : 1200,
  ...row.arena, hpScale: (row.arena.hpScale ?? 1) * (row.boss ? 1 : 0.75), enemyId: row.id, behavior: row.boss ? "boss-endgame" : "melee", shape: row.shape,
} satisfies ArenaEnemyDef]));

// Apariencia canon de cada enemigo nuevo (para redibujar sus formas).
export const endgameLooks: Record<string, string> = Object.fromEntries(rows.map((row) => [row.id, row.look]));

// Materiales nuevos: valen más que los de capítulos anteriores (~2·nivel; el primero de cada jefe, ~6·nivel).
export const endgameMaterialValues: Record<string, number> = {};
for (const row of rows) row.materials.forEach((material, index) => { endgameMaterialValues[material] ??= row.level * (row.boss && index === 0 ? 6 : 2); });
