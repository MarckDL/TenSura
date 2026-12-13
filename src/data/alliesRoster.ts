import type { AllyDef, AllySkill } from "./allies";
import type { StatKey } from "../types/game";
import type { ArenaSkillSpec, Debuff, PartMech } from "../arena/types";

// Plantillas de habilidad de aliado: sin coste de MP (la IA de compañero las usa por enfriamiento).
type Element = ArenaSkillSpec["element"];
const hit = (level: number, label: string, id: string, power: number, element: Element, cooldownMs: number, rangePx = 95): AllySkill => ({ level, label, spec: { id, kind: "area", cooldownMs, mpCost: 0, power, element, rangePx } });
const bolt = (level: number, label: string, id: string, power: number, element: Element, cooldownMs: number, debuff?: ArenaSkillSpec["debuff"]): AllySkill => ({ level, label, spec: { id, kind: "projectile", cooldownMs, mpCost: 0, power, element, rangePx: 0, ...(debuff ? { debuff } : {}) } });
const heal = (level: number, label: string, id: string, fraction: number, cooldownMs: number): AllySkill => ({ level, label, spec: { id, kind: "heal", cooldownMs, mpCost: 0, power: fraction, element: "physical", rangePx: 0, healAllies: true } });
const buff = (level: number, label: string, id: string, stat: StatKey, multiplier: number, cooldownMs: number, durationMs = 6000): AllySkill => ({ level, label, spec: { id, kind: "buff", cooldownMs, mpCost: 0, power: 0, element: "physical", rangePx: 0, buffStat: stat, buffMultiplier: multiplier, buffAllies: true, durationMs } });

// Habilidades con las mecánicas del motor (cono, cadena, campo/aura, embestida, drenaje, ráfaga, invocación, reflejo): sin MP, la IA de compañero las usa por enfriamiento.
const mech = (level: number, label: string, id: string, kind: "area" | "projectile", power: number, element: Element, cooldownMs: number, rangePx: number, extra: PartMech, debuff?: Debuff): AllySkill =>
  ({ level, label, spec: { id, kind, cooldownMs, mpCost: 0, power, element, rangePx, ...extra, ...(debuff ? { debuff } : {}) } });
const cone = (level: number, label: string, id: string, power: number, element: Element, cooldownMs: number, rangePx: number, drain?: number): AllySkill => mech(level, label, id, "area", power, element, cooldownMs, rangePx, { arc: "front", ...(drain ? { drain } : {}) });
const chain = (level: number, label: string, id: string, power: number, element: Element, cooldownMs: number, rangePx: number, jumps: number): AllySkill => mech(level, label, id, "area", power, element, cooldownMs, rangePx, { chain: jumps, chainRangePx: 200 });
const aura = (level: number, label: string, id: string, powerPerTick: number, element: Element, cooldownMs: number, rangePx: number, durationMs: number, drain?: number, debuff?: Debuff): AllySkill => mech(level, label, id, "area", powerPerTick, element, cooldownMs, rangePx, { field: { durationMs, tickMs: 500, follow: true }, ...(drain ? { drain } : {}) }, debuff);
const dash = (level: number, label: string, id: string, power: number, element: Element, cooldownMs: number, rangePx: number, dashPx: number): AllySkill => mech(level, label, id, "area", power, element, cooldownMs, rangePx, { dashPx });
const barrage = (level: number, label: string, id: string, power: number, element: Element, cooldownMs: number, count: number, pierce: number, blastPx = 0): AllySkill => mech(level, label, id, "projectile", power, element, cooldownMs, 0, { count, pierce, ...(blastPx ? { blastPx, blastMult: 0.5 } : {}) });
const summon = (level: number, label: string, id: string, summonId: string, count: number, cooldownMs: number, durationMs = 14000): AllySkill => ({ level, label, spec: { id, kind: "summon", cooldownMs, mpCost: 0, power: 0, element: "physical", rangePx: 0, summonId, summonCount: count, durationMs } });
const aegis = (level: number, label: string, id: string, multiplier: number, reflect: number, cooldownMs: number): AllySkill => ({ level, label, spec: { id, kind: "buff", cooldownMs, mpCost: 0, power: 0, element: "physical", rangePx: 0, buffs: [{ stat: "def", multiplier }], reflect, durationMs: 7000 } });

type Draft = Omit<AllyDef, "tier" | "namingCost" | "statMultiplier" | "workerMaterial" | "workerPeriodMin" | "trait"> & Partial<Pick<AllyDef, "tier" | "namingCost" | "statMultiplier" | "workerMaterial" | "workerPeriodMin" | "trait">>;
const def = (draft: Draft): AllyDef => ({ namingCost: 150, statMultiplier: 1.2, workerMaterial: "Oreja Goblin", workerPeriodMin: 45, trait: "", tier: 1 as const, ...draft });
// Personaje canon: stats propios, nombre fijo, único.
const canon = (draft: Draft & { canonName: string }): AllyDef => def({ statMultiplier: 1, namingCost: 400, tier: 2, ...draft });

const baseRoster: AllyDef[] = [
  // --- Especies reclutables (misión del tablón o enemigo vencido) ---
  def({ id: "goblin-clan", name: "Clan Goblin", sourceEnemyId: "goblin-scout", namingCost: 100, recruitMissionId: "recruit-goblin", recruitFrom: ["goblin-scout"], evolvesTo: { defId: "hobgoblin-clan", level: 25, cost: 300 },
    trait: "Ágiles y trabajadores: recolectan Oreja Goblin.", workerMaterial: "Oreja Goblin", workerPeriodMin: 20, shape: { kind: "goblin", color: "#86efac", w: 38, h: 58 },
    skills: [heal(1, "Remendar", "ally-mend", 0.15, 10000), hit(8, "Puñalada", "ally-goblin-stab", 14, "physical", 5000), buff(16, "Grito de clan", "ally-goblin-cry", "str", 1.2, 14000)] }),
  def({ id: "hobgoblin-clan", name: "Clan Hobgoblin", sourceEnemyId: "hobgoblin", namingCost: 200, recruitFrom: ["hobgoblin"], evolvesTo: { defId: "goblin-champion", level: 45, cost: 1500, souls: 1500 },
    trait: "Guerreros del clan: recolectan Colmillo de Hobgoblin.", workerMaterial: "Colmillo de Hobgoblin", workerPeriodMin: 50, shape: { kind: "goblin", color: "#4d7c0f", w: 42, h: 62 },
    skills: [buff(1, "Grito de guerra", "ally-hob-warcry", "str", 1.25, 12000), hit(12, "Tajo pesado", "ally-hob-cleave", 22, "physical", 5500), heal(20, "Vendaje", "ally-hob-bandage", 0.2, 11000)] }),
  def({ id: "goblin-champion", name: "Campeón Hobgoblin", sourceEnemyId: "hobgoblin", tier: 3, statMultiplier: 2.8, evolvedOnly: true, namingCost: 0,
    trait: "Hobgoblin evolucionado, líder de guerra.", workerMaterial: "Colmillo de Hobgoblin", workerPeriodMin: 40, shape: { kind: "goblin", color: "#365314", w: 48, h: 70 },
    skills: [buff(1, "Grito de guerra", "ally-hob-warcry", "str", 1.3, 12000), hit(1, "Tajo pesado", "ally-hob-cleave", 30, "physical", 5000), heal(1, "Vendaje", "ally-hob-bandage", 0.25, 10000), aura(1, "Torbellino", "ally-champ-whirl", 18, "physical", 9000, 130, 3000)] }),
  def({ id: "wolf-pack", name: "Lobo del Bosque", sourceEnemyId: "forest-wolf", namingCost: 80, recruitFrom: ["forest-wolf"], evolvesTo: { defId: "storm-wolf", level: 15, cost: 250 },
    trait: "Rápidos: de la manada del bosque; recolectan Colmillo de Lobo.", workerMaterial: "Colmillo de Lobo", workerPeriodMin: 100, shape: { kind: "wolf", color: "#94a3b8", w: 60, h: 40 },
    skills: [hit(1, "Mordisco", "ally-wolf-bite", 12, "physical", 4000, 85), buff(10, "Aullido", "ally-wolf-howl", "spd", 1.2, 14000)] }),
  def({ id: "storm-wolf", name: "Lobo Tormenta", sourceEnemyId: "leader-wolf", tier: 2, recruitMissionId: "recruit-wolf", evolvesTo: { defId: "tempest-star-wolf", level: 40, cost: 2000, souls: 2500 },
    trait: "El más fuerte; en la Forja traen Colmillo de Lobo, muy despacio.", workerMaterial: "Colmillo de Lobo", workerPeriodMin: 90, namingCost: 150, shape: { kind: "wolf", color: "#a5b4fc", w: 64, h: 42 },
    skills: [hit(1, "Garra de tormenta", "ally-storm-claw", 18, "physical", 4500, 95), bolt(15, "Rayo negro", "ally-storm-ray", 24, "dark", 6000), buff(30, "Aullido de tormenta", "ally-storm-howl", "spd", 1.3, 14000)] }),
  def({ id: "tempest-star-wolf", name: "Tempest Star Wolf", sourceEnemyId: "leader-wolf", tier: 3, statMultiplier: 3.0, evolvedOnly: true, namingCost: 0,
    trait: "Lobo Tormenta evolucionado: rayo negro y velocidad de tormenta.", workerMaterial: "Colmillo de Lobo", workerPeriodMin: 60, shape: { kind: "wolf", color: "#c4b5fd", w: 78, h: 52 },
    skills: [hit(1, "Garra de tormenta", "ally-storm-claw", 32, "physical", 4000, 105), bolt(1, "Rayo negro", "ally-storm-ray", 42, "dark", 5000), buff(1, "Aullido de tormenta", "ally-storm-howl", "spd", 1.4, 13000), aura(1, "Tormenta negra", "ally-star-storm", 30, "dark", 10000, 170, 4000)] }),
  def({ id: "lizardman-guard", name: "Guardia Lizardman", sourceEnemyId: "lizardman-scout", namingCost: 120, recruitMissionId: "recruit-lizard", recruitFrom: ["lizardman-scout"], evolvesTo: { defId: "dragonewt-guard", level: 40, cost: 1500, souls: 1500 },
    trait: "Resistentes: recolectan Escama Lizardman.", workerMaterial: "Escama Lizardman", workerPeriodMin: 30, shape: { kind: "lizard", color: "#5eead4", w: 42, h: 64 },
    skills: [bolt(1, "Lanza arrojadiza", "ally-lizard-spear", 12, "physical", 4500), buff(14, "Escamas firmes", "ally-lizard-scales", "def", 1.25, 13000), hit(26, "Coletazo", "ally-lizard-tail", 24, "physical", 6000, 110)] }),
  def({ id: "lizardman-warrior", name: "Guerrero Lizardman", sourceEnemyId: "lizardman-warrior", recruitFrom: ["lizardman-warrior"], evolvesTo: { defId: "dragonewt-guard", level: 40, cost: 1500, souls: 1500 },
    trait: "Lanceros del pantano: recolectan Escama Lizardman.", workerMaterial: "Escama Lizardman", workerPeriodMin: 40, shape: { kind: "lizard", color: "#0f766e", w: 44, h: 66 },
    skills: [bolt(1, "Jabalina", "ally-lizard-javelin", 18, "physical", 4000), hit(10, "Embate de lanza", "ally-lizard-thrust", 26, "physical", 5500, 100), buff(22, "Guardia de escamas", "ally-lizard-scales", "def", 1.3, 13000)] }),
  def({ id: "dragonewt-guard", name: "Dragonewt", sourceEnemyId: "lizardman-warrior", tier: 3, statMultiplier: 2.8, evolvedOnly: true, namingCost: 0,
    trait: "Lizardman evolucionado con sangre de dragón.", workerMaterial: "Escama Lizardman", workerPeriodMin: 35, shape: { kind: "dragonoid", color: "#2dd4bf", w: 50, h: 76 },
    skills: [bolt(1, "Jabalina", "ally-lizard-javelin", 30, "physical", 3800), hit(1, "Embate de lanza", "ally-lizard-thrust", 40, "physical", 5000, 105), buff(1, "Guardia de escamas", "ally-lizard-scales", "def", 1.4, 12000), cone(1, "Aliento de dragón", "ally-dragonewt-breath", 60, "fire", 8000, 220)] }),
  def({ id: "orc-guardian", name: "Guardián Orco", sourceEnemyId: "orc-soldier", recruitMissionId: "recruit-orc", recruitFrom: ["orc-soldier", "orc-officer"], evolvesTo: { defId: "high-orc", level: 40, cost: 1800, souls: 2000 },
    trait: "Corpulentos: los mejores para aguantar golpes; recolectan Piel de Orc.", workerMaterial: "Piel de Orc", workerPeriodMin: 40, shape: { kind: "orc", color: "#bef264", w: 50, h: 68 },
    skills: [buff(1, "Guardia", "ally-guard", "def", 1.3, 12000), hit(12, "Hachazo", "ally-orc-axe", 24, "physical", 5500, 100), heal(24, "Carne curtida", "ally-orc-regen", 0.15, 12000)] }),
  def({ id: "high-orc", name: "Alto Orco", sourceEnemyId: "orc-officer", tier: 3, statMultiplier: 2.6, evolvedOnly: true, namingCost: 0,
    trait: "Orco evolucionado: muralla del grupo.", workerMaterial: "Piel de Orc", workerPeriodMin: 30, shape: { kind: "orc", color: "#84cc16", w: 58, h: 80 },
    skills: [buff(1, "Guardia férrea", "ally-guard", "def", 1.45, 11000), hit(1, "Hachazo", "ally-orc-axe", 40, "physical", 5000, 110), heal(1, "Carne curtida", "ally-orc-regen", 0.2, 11000), aura(1, "Temblor", "ally-orc-quake", 24, "physical", 9000, 160, 3000, undefined, { stat: "spd", multiplier: 0.7, durationMs: 1500 })] }),
  def({ id: "ogre-kin", name: "Clan Ogro", sourceEnemyId: "ogre", recruitFrom: ["ogre"], evolvesTo: { defId: "oni-kin", level: 40, cost: 1800, souls: 2000 },
    trait: "Fuertes y leales: recolectan Piel de Orc.", workerMaterial: "Piel de Orc", workerPeriodMin: 45, shape: { kind: "orc", color: "#fb923c", w: 52, h: 70 },
    skills: [hit(1, "Garrotazo", "ally-ogre-club", 22, "physical", 5000, 100), buff(14, "Furia de ogro", "ally-ogre-rage", "str", 1.3, 13000), hit(28, "Golpe sísmico", "ally-ogre-quake", 36, "physical", 7500, 150)] }),
  def({ id: "oni-kin", name: "Clan Oni", sourceEnemyId: "ogre", tier: 3, statMultiplier: 2.9, evolvedOnly: true, namingCost: 0,
    trait: "Ogro evolucionado a oni: filo y llama.", workerMaterial: "Piel de Orc", workerPeriodMin: 35, shape: { kind: "fighter", color: "#f97316", w: 46, h: 72 },
    skills: [hit(1, "Tajo oni", "ally-oni-slash", 44, "physical", 4500, 105), buff(1, "Furia de oni", "ally-ogre-rage", "str", 1.4, 12000), bolt(1, "Llama oni", "ally-oni-flame", 40, "fire", 6000), chain(1, "Corte demoníaco", "ally-oni-rend", 72, "fire", 9000, 170, 3)] }),
  def({ id: "beastman-kin", name: "Hombre Bestia", sourceEnemyId: "beastman-warrior", recruitFrom: ["beastman-warrior", "beastman-berserker"], evolvesTo: { defId: "beast-champion", level: 45, cost: 2200, souls: 2500 },
    trait: "Guerreros de Carrion: recolectan Garra de Bestia.", workerMaterial: "Garra de Bestia", workerPeriodMin: 60, shape: { kind: "panther", color: "#fbbf24", w: 56, h: 60 },
    skills: [hit(1, "Zarpazo", "ally-beast-claw", 26, "physical", 4500, 95), buff(16, "Frenesí", "ally-beast-frenzy", "spd", 1.3, 13000), hit(30, "Salto salvaje", "ally-beast-pounce", 44, "physical", 7000, 130)] }),
  def({ id: "beast-champion", name: "Campeón Bestia", sourceEnemyId: "beastman-berserker", tier: 3, statMultiplier: 2.8, evolvedOnly: true, namingCost: 0,
    trait: "Hombre bestia evolucionado, un cazador temible.", workerMaterial: "Garra de Bestia", workerPeriodMin: 50, shape: { kind: "lycan", color: "#f59e0b", w: 62, h: 74 },
    skills: [hit(1, "Zarpazo triple", "ally-beast-claw", 46, "physical", 4000, 105), buff(1, "Frenesí", "ally-beast-frenzy", "spd", 1.4, 12000), hit(1, "Salto salvaje", "ally-beast-pounce", 66, "physical", 6500, 140), barrage(1, "Rugido cortante", "ally-beast-roar", 55, "physical", 8000, 3, 2)] }),

  // --- Personajes canon (únicos; se unen al ganar la etapa indicada; las etapas son aproximación propia del orden de la novela) ---
  canon({ id: "gobta", name: "Gobta", canonName: "Gobta", baseStats: { hp: 420, mp: 40, str: 36, mag: 8, def: 22, spd: 40 }, joinStageId: "jura-goblin-village", namingCost: 150,
    trait: "El goblin más cobarde y más afortunado del clan.", workerMaterial: "Oreja Goblin", workerPeriodMin: 18, shape: { kind: "goblin", color: "#a3e635", w: 38, h: 58 },
    skills: [hit(1, "Puñalada", "ally-gobta-stab", 14, "physical", 4000, 85), buff(10, "Suerte de goblin", "ally-gobta-luck", "spd", 1.25, 13000), heal(25, "Remendar", "ally-mend", 0.2, 10000)] }),
  canon({ id: "ranga", name: "Ranga", canonName: "Ranga", baseStats: { hp: 900, mp: 100, str: 62, mag: 30, def: 32, spd: 70 }, joinStageId: "jura-wolf-lair", namingCost: 500, namingSouls: 400,
    trait: "Lobo Tormenta, hijo del líder de la manada: leal a Rimuru.", workerMaterial: "Colmillo de Lobo", workerPeriodMin: 70, shape: { kind: "wolf", color: "#6366f1", w: 70, h: 46 },
    skills: [hit(1, "Garra de tormenta", "ally-ranga-claw", 22, "physical", 4000, 100), bolt(12, "Rayo negro", "ally-ranga-ray", 30, "dark", 5500), buff(24, "Sombra veloz", "ally-ranga-shadow", "spd", 1.35, 13000), hit(40, "Tormenta negra", "ally-ranga-storm", 60, "dark", 9000, 170)] }),
  canon({ id: "benimaru", name: "Benimaru", canonName: "Benimaru", baseStats: { hp: 1300, mp: 220, str: 85, mag: 90, def: 50, spd: 52 }, joinStageId: "jura-ogre-village", namingCost: 600, namingSouls: 600,
    trait: "Príncipe ogro, general del ejército de Tempest: llamas negras.", workerMaterial: "Piel de Orc", workerPeriodMin: 60, shape: { kind: "fighter", color: "#ef4444", w: 42, h: 66 },
    skills: [hit(1, "Tajo carmesí", "ally-beni-slash", 26, "fire", 4000, 105), bolt(10, "Llama negra", "ally-beni-flame", 38, "fire", 6000), buff(22, "Concentración", "ally-beni-focus", "mag", 1.3, 14000), hit(40, "Llamarada del infierno", "ally-beni-inferno", 70, "fire", 10000, 190)] }),
  canon({ id: "shuna", name: "Shuna", canonName: "Shuna", baseStats: { hp: 800, mp: 300, str: 25, mag: 90, def: 38, spd: 40 }, joinStageId: "jura-ogre-village", namingCost: 600, namingSouls: 600,
    trait: "Princesa ogro, hechicera sanadora y tejedora de ropas mágicas.", workerMaterial: "Seda de Araña", workerPeriodMin: 45, shape: { kind: "mage", color: "#f9a8d4", w: 36, h: 62 },
    skills: [heal(1, "Sanación", "ally-shuna-heal", 0.2, 8000), buff(12, "Bendición", "ally-shuna-bless", "def", 1.3, 14000), bolt(24, "Haz de luz", "ally-shuna-ray", 30, "magic", 5500), heal(38, "Gran sanación", "ally-shuna-greater", 0.4, 14000)] }),
  canon({ id: "shion", name: "Shion", canonName: "Shion", baseStats: { hp: 1500, mp: 120, str: 100, mag: 30, def: 56, spd: 38 }, joinStageId: "jura-ogre-village", namingCost: 600, namingSouls: 600,
    trait: "Secretaria y guardaespaldas de Rimuru: fuerza bruta y mala cocina.", workerMaterial: "Piel de Orc", workerPeriodMin: 55, shape: { kind: "fighter", color: "#a855f7", w: 44, h: 68 },
    skills: [hit(1, "Estocada", "ally-shion-thrust", 30, "physical", 4000, 100), buff(10, "Fuerza descomunal", "ally-shion-might", "str", 1.35, 13000), hit(24, "Mandoble de Shion", "ally-shion-cleave", 56, "physical", 7500, 140), hit(40, "Embestida a dos manos", "ally-shion-crash", 85, "physical", 11000, 170)] }),
  canon({ id: "souei", name: "Souei", canonName: "Souei", baseStats: { hp: 1000, mp: 160, str: 80, mag: 55, def: 40, spd: 85 }, joinStageId: "jura-ogre-village", namingCost: 600, namingSouls: 600,
    trait: "Jefe de espías: sigilo, hilos de acero y veneno.", workerMaterial: "Veneno de Serpiente", workerPeriodMin: 50, shape: { kind: "fighter", color: "#475569", w: 38, h: 64 },
    skills: [hit(1, "Corte sombra", "ally-souei-cut", 24, "physical", 3500, 95), bolt(10, "Kunai envenenado", "ally-souei-kunai", 20, "physical", 4500, { stat: "def", multiplier: 0.85, durationMs: 4000 }), buff(22, "Paso de sombra", "ally-souei-shadow", "spd", 1.4, 12000), hit(38, "Hilos de acero", "ally-souei-threads", 54, "physical", 8000, 160)] }),
  canon({ id: "hakurou", name: "Hakurou", canonName: "Hakurou", baseStats: { hp: 1100, mp: 140, str: 92, mag: 24, def: 46, spd: 70 }, joinStageId: "jura-orc-land", namingCost: 700, namingSouls: 900,
    trait: "Maestro de esgrima ogro: el mejor espadachín de Tempest.", workerMaterial: "Piel de Orc", workerPeriodMin: 55, shape: { kind: "fighter", color: "#e2e8f0", w: 38, h: 64 },
    skills: [hit(1, "Iaijutsu", "ally-haku-iai", 28, "physical", 3500, 110), buff(12, "Postura serena", "ally-haku-stance", "str", 1.3, 13000), hit(26, "Corte de las mil hojas", "ally-haku-thousand", 52, "physical", 7000, 140), hit(42, "Corte de luna", "ally-haku-moon", 80, "physical", 10000, 180)] }),
  canon({ id: "kurobe", name: "Kurobe", canonName: "Kurobe", baseStats: { hp: 1150, mp: 100, str: 78, mag: 18, def: 62, spd: 44 }, joinStageId: "jura-orc-land", namingCost: 700, namingSouls: 900,
    trait: "Herrero ogro: forja las mejores armas de la ciudad.", workerMaterial: "Piel de Orc", workerPeriodMin: 35, shape: { kind: "orc", color: "#78716c", w: 48, h: 66 },
    skills: [hit(1, "Martillazo", "ally-kurobe-hammer", 26, "physical", 5000, 100), buff(12, "Armadura reforzada", "ally-kurobe-armor", "def", 1.4, 14000), heal(26, "Reparación", "ally-kurobe-mend", 0.18, 12000), hit(40, "Golpe de yunque", "ally-kurobe-anvil", 60, "physical", 9000, 150)] }),
  canon({ id: "rigur", name: "Rigur", canonName: "Rigur", baseStats: { hp: 1050, mp: 120, str: 82, mag: 20, def: 50, spd: 54 }, joinStageId: "jura-lizard-chief", namingCost: 700, namingSouls: 900,
    trait: "Heredero del jefe lizardman: lanza larga y orgullo.", workerMaterial: "Escama Lizardman", workerPeriodMin: 30, shape: { kind: "lizard", color: "#22d3ee", w: 46, h: 68 },
    skills: [bolt(1, "Jabalina", "ally-rigur-javelin", 20, "physical", 4000), hit(10, "Embate de lanza", "ally-rigur-thrust", 30, "physical", 5000, 105), buff(22, "Guardia del jefe", "ally-rigur-guard", "def", 1.3, 13000), hit(38, "Danza de la lanza", "ally-rigur-dance", 58, "physical", 8000, 150)] }),
  canon({ id: "gabil", name: "Gabil", canonName: "Gabil", baseStats: { hp: 1250, mp: 140, str: 74, mag: 12, def: 44, spd: 60 }, joinStageId: "jura-lizard-chief", namingCost: 700, namingSouls: 900,
    trait: "Capitán de la caballería de lagartos voladores.", workerMaterial: "Escama Lizardman", workerPeriodMin: 32, shape: { kind: "wyvern", color: "#0d9488", w: 60, h: 62 },
    skills: [bolt(1, "Tridente arrojadizo", "ally-gabil-trident", 22, "physical", 4000), hit(10, "Carga alada", "ally-gabil-charge", 32, "physical", 5500, 120), buff(24, "Grito de escuadrón", "ally-gabil-cry", "spd", 1.3, 13000), bolt(36, "Lluvia de tridentes", "ally-gabil-rain", 46, "physical", 8000)] }),
  canon({ id: "diablo", name: "Diablo", canonName: "Diablo", baseStats: { hp: 4200, mp: 900, str: 210, mag: 260, def: 120, spd: 90 }, joinStageId: "walpurgis-clayman", tier: 4, namingCost: 6000, namingSouls: 45000, namingMaterials: { "Corona de Clayman": 3, "Corazón de Milim": 2 },
    trait: "Demonio primordial: elegante, devoto y devastador.", workerMaterial: "Fragmento de Piedra Mágica", workerPeriodMin: 90, shape: { kind: "demon", color: "#7c3aed", w: 48, h: 78 },
    skills: [hit(1, "Garra abisal", "ally-diablo-claw", 60, "dark", 4000, 115), bolt(15, "Rayo de aniquilación", "ally-diablo-ray", 90, "dark", 6000), buff(30, "Reverencia oscura", "ally-diablo-bow", "mag", 1.4, 15000), hit(45, "Muerte absoluta", "ally-diablo-doom", 160, "dark", 12000, 200)] }),
  canon({ id: "testarossa", name: "Testarossa", canonName: "Testarossa", baseStats: { hp: 3600, mp: 800, str: 180, mag: 240, def: 100, spd: 95 }, joinStageId: "crusade-hinata", tier: 4, namingCost: 5000, namingSouls: 40000, namingMaterials: { "Escama Carmesí": 3, "Colmillo de Sangre": 3 },
    trait: "Primordial Blanca: fría, directa y letal.", workerMaterial: "Fragmento de Piedra Mágica", workerPeriodMin: 90, shape: { kind: "vampire", color: "#e2e8f0", w: 42, h: 70 },
    skills: [bolt(1, "Lanza de hielo", "ally-test-lance", 70, "magic", 4500), hit(15, "Corte de escarcha", "ally-test-frost", 80, "magic", 6000, 130), heal(28, "Beso de sangre", "ally-test-blood", 0.25, 12000), hit(45, "Nova de la Primordial", "ally-test-nova", 150, "magic", 12000, 210)] }),
  canon({ id: "ultima", name: "Ultima", canonName: "Ultima", baseStats: { hp: 3800, mp: 850, str: 170, mag: 250, def: 95, spd: 100 }, joinStageId: "crusade-hinata", tier: 4, namingCost: 5000, namingSouls: 40000, namingMaterials: { "Cristal Maldito": 3, "Hilo de Marioneta": 6 },
    trait: "Primordial Violeta: juguetona, con un rayo de destrucción.", workerMaterial: "Fragmento de Piedra Mágica", workerPeriodMin: 90, shape: { kind: "mage", color: "#c084fc", w: 38, h: 64 },
    skills: [bolt(1, "Rayo láser", "ally-ultima-laser", 75, "magic", 4000), buff(15, "Juego de niña", "ally-ultima-play", "spd", 1.4, 13000), hit(28, "Explosión violeta", "ally-ultima-burst", 100, "magic", 7500, 150), bolt(45, "Rayo de destrucción", "ally-ultima-destroy", 170, "magic", 12000)] }),
  canon({ id: "carrera", name: "Carrera", canonName: "Carrera", baseStats: { hp: 3500, mp: 780, str: 190, mag: 220, def: 105, spd: 85 }, joinStageId: "crusade-hinata", tier: 4, namingCost: 5000, namingSouls: 40000, namingMaterials: { "Sangre de Valentine": 3, "Corona de Clayman": 2 },
    trait: "Primordial Amarilla: calculadora, con un sello de reflejo.", workerMaterial: "Fragmento de Piedra Mágica", workerPeriodMin: 90, shape: { kind: "demon", color: "#facc15", w: 42, h: 70 },
    skills: [hit(1, "Garra dorada", "ally-carrera-claw", 65, "dark", 4000, 110), buff(15, "Sello de reflejo", "ally-carrera-seal", "def", 1.45, 14000), bolt(28, "Lanza dorada", "ally-carrera-lance", 90, "dark", 6500), hit(45, "Caída del abismo", "ally-carrera-fall", 150, "dark", 12000, 200)] }),
  canon({ id: "hinata", name: "Hinata", canonName: "Hinata", baseStats: { hp: 3000, mp: 500, str: 200, mag: 130, def: 120, spd: 88 }, joinStageId: "luminus-garden", tier: 4, namingCost: 4500, namingSouls: 30000, namingMaterials: { "Esencia Nocturna": 8, "Sello Sagrado": 6 },
    trait: "La santa caballera de Luminus: esgrima perfecta, ahora de tu lado.", workerMaterial: "Placa de Acero Sagrado", workerPeriodMin: 80, shape: { kind: "knight", color: "#38bdf8", w: 42, h: 70 },
    skills: [hit(1, "Corte de Moonlight", "ally-hinata-moon", 70, "physical", 3500, 120), buff(15, "Barrera sagrada", "ally-hinata-barrier", "def", 1.5, 14000), bolt(28, "Rayo sagrado", "ally-hinata-ray", 85, "magic", 6000), hit(45, "Paso de la Luna Nueva", "ally-hinata-newmoon", 140, "physical", 10000, 190)] }),
];

// --- Evolución de los personajes canon: la primera evolución multiplica los stats ~x2,3 y la segunda ~x4,6 (Lobo Estelar Divino x5), cambia nombre/color/forma y añade 1-2 habilidades propias con las mecánicas del motor.
// El precio (magículas + almas + materiales tardíos) sube con el rango. Las etapas son aproximaciones propias del orden de la novela [A]. ---
type Price = { cost: number; souls: number; materials?: Record<string, number> };
type Step = { id: string; name: string; mult: number; tier: AllyDef["tier"]; color: string; kind: AllyDef["shape"]["kind"]; w: number; h: number; level: number; price: Price; stageId: string; trait: string; skills: AllySkill[] };
const ogreStep1 = (id: string, name: string, color: string, ...skills: AllySkill[]): Step => ({ id, name, mult: 2.3, tier: 3, color, kind: "fighter", w: 46, h: 72, level: 20, price: { cost: 2500, souls: 2500, materials: { "Núcleo de Orc Lord": 3 } }, stageId: "jura-orc-lord", trait: "Nombrado por Rimuru, el ogro evolucionó a Kijin: el desastre orco lo forjó.", skills });
const ogreStep2 = (id: string, name: string, color: string, ...skills: AllySkill[]): Step => ({ id, name, mult: 4.6, tier: 4, color, kind: "orc", w: 52, h: 80, level: 40, price: { cost: 14000, souls: 18000, materials: { "Cristal Maldito": 4 } }, stageId: "walpurgis-clayman", trait: "Tras Walpurgis y el ascenso de Rimuru a Rey Demonio, evolucionó a Oni de alto rango.", skills });
const primal = (id: string, name: string, color: string, kind: Step["kind"], price: Price, level: number, stageId: string, trait: string, w: number, h: number, mult: number, ...skills: AllySkill[]): Step => ({ id, name, mult, tier: 5, color, kind, w, h, level, price, stageId, trait, skills });
const canonChains: Record<string, Step[]> = {
  benimaru: [ogreStep1("benimaru-kijin", "Benimaru, Kijin", "#dc2626", aura(30, "Rey de las Llamas Carmesí", "ally-beni-crimson", 36, "fire", 9000, 190, 4000)),
    ogreStep2("benimaru-oni", "Benimaru, Gran Oni", "#f97316", aura(45, "Infierno de Llamas Negras", "ally-beni-blackflame", 70, "fire", 11000, 250, 5000), barrage(40, "Lanzas de Llama Negra", "ally-beni-spears", 80, "fire", 6500, 4, 2))],
  shion: [ogreStep1("shion-kijin", "Shion, Kijin", "#9333ea", dash(30, "Gran Estocada Kijin", "ally-shion-kijin", 100, "physical", 8000, 160, 220)),
    ogreStep2("shion-oni", "Shion, Oni Divina", "#c026d3", cone(45, "Gran Mandoble Divino", "ally-shion-divine", 420, "physical", 10000, 230), dash(40, "Embestida Divina", "ally-shion-rush", 300, "physical", 6500, 170, 280))],
  shuna: [ogreStep1("shuna-kijin", "Shuna, Kijin", "#f472b6", heal(30, "Sanación Kijin", "ally-shuna-kijin", 0.35, 12000)),
    ogreStep2("shuna-oni", "Shuna, Gran Kijin", "#fb7185", heal(45, "Resurrección menor", "ally-shuna-revive", 0.6, 20000), barrage(40, "Lluvia de luz", "ally-shuna-rain", 70, "magic", 7000, 3, 3))],
  souei: [ogreStep1("souei-kijin", "Souei, Kijin", "#334155", chain(30, "Danza de las Sombras", "ally-souei-kijin", 90, "physical", 7000, 170, 3)),
    ogreStep2("souei-oni", "Souei, Gran Oni", "#1e293b", chain(45, "Mil Hilos Mortales", "ally-souei-oni", 300, "dark", 9500, 200, 5), aura(40, "Niebla de veneno", "ally-souei-fog", 45, "dark", 10000, 170, 4000, undefined, { stat: "def", multiplier: 0.8, durationMs: 3000 }))],
  hakurou: [ogreStep1("hakurou-kijin", "Hakurou, Kijin", "#f1f5f9", dash(30, "Corte Instantáneo", "ally-haku-kijin", 95, "physical", 8000, 160, 260)),
    ogreStep2("hakurou-oni", "Hakurou, Gran Oni", "#e2e8f0", chain(45, "Luna Mil Cortes", "ally-haku-oni", 330, "physical", 10500, 200, 4), cone(40, "Corte de Luna Plena", "ally-haku-fullmoon", 260, "physical", 6500, 200))],
  kurobe: [ogreStep1("kurobe-kijin", "Kurobe, Kijin", "#a8a29e", cone(30, "Yunque Ardiente", "ally-kurobe-kijin", 90, "fire", 8500, 170)),
    ogreStep2("kurobe-oni", "Kurobe, Gran Oni", "#d6d3d1", summon(45, "Forja del Maestro", "ally-kurobe-oni", "construct", 2, 16000), aegis(40, "Armadura de Maestro", "ally-kurobe-aegis", 1.8, 0.25, 14000))],
  gobta: [
    { id: "gobta-hobgoblin", name: "Gobta, Hobgoblin", mult: 2.0, tier: 3, color: "#65a30d", kind: "goblin", w: 44, h: 64, level: 15, price: { cost: 1200, souls: 1000 }, stageId: "jura-ogre-raid", trait: "Evolucionó a hobgoblin al ser nombrado: ya no es tan cobarde.", skills: [dash(20, "Carga del Jinete", "ally-gobta-charge", 45, "physical", 6000, 110, 200)] },
    { id: "gobta-champion", name: "Gobta, Gran Caballero", mult: 3.8, tier: 3, color: "#4d7c0f", kind: "goblin", w: 50, h: 72, level: 35, price: { cost: 8000, souls: 12000, materials: { "Corona Dorada": 3 } }, stageId: "tournament-gobta", trait: "Tras el torneo del Festival, el goblin más afortunado es un caballero legendario.", skills: [dash(40, "Embestida de la Suerte", "ally-gobta-luckcharge", 110, "physical", 9000, 150, 260), summon(36, "Escuadrón Goblin", "ally-gobta-squad", "clone", 2, 18000, 12000)] },
  ],
  ranga: [
    { id: "ranga-star", name: "Ranga, Tempest Star Wolf", mult: 2.4, tier: 3, color: "#818cf8", kind: "wolf", w: 80, h: 54, level: 30, price: { cost: 9000, souls: 12000, materials: { "Colmillo de Sangre": 3 } }, stageId: "walpurgis-clayman", trait: "Evolucionó como lobo estelar cuando Rimuru se convirtió en Rey Demonio.", skills: [chain(30, "Rayo estelar", "ally-ranga-star", 110, "dark", 8000, 300, 3)] },
    { id: "ranga-divine", name: "Ranga, Lobo Estelar Divino", mult: 5.2, tier: 5, color: "#a5b4fc", kind: "wolf", w: 90, h: 60, level: 45, price: { cost: 18000, souls: 30000, materials: { "Corazón de Hielo": 4 } }, stageId: "labyrinth-veldora", trait: "Lobo estelar divino: su sombra devora todo lo que toca.", skills: [aura(45, "Sombra Devoradora", "ally-ranga-shadowmaw", 60, "dark", 10000, 260, 5000, 0.1), chain(48, "Tormenta Estelar", "ally-ranga-divine", 200, "dark", 9000, 320, 5)] },
  ],
  rigur: [{ id: "rigur-dragonewt", name: "Rigur, Dragonewt", mult: 2.3, tier: 3, color: "#06b6d4", kind: "dragonoid", w: 50, h: 76, level: 20, price: { cost: 2500, souls: 2500, materials: { "Núcleo de Orc Lord": 3 } }, stageId: "jura-orc-lord", trait: "Evolucionó a Dragonewt tras el desastre orco.", skills: [dash(30, "Lanza de Dragonewt", "ally-rigur-dragonewt", 95, "physical", 8000, 170, 240)] }],
  gabil: [{ id: "gabil-dragonoid", name: "Gabil, Dragonoide", mult: 2.3, tier: 3, color: "#14b8a6", kind: "dragonoid", w: 64, h: 70, level: 20, price: { cost: 2500, souls: 2500, materials: { "Núcleo de Orc Lord": 3 } }, stageId: "jura-orc-lord", trait: "Evolucionó a dragonoide tras el desastre orco y manda a sus lagartos voladores.", skills: [barrage(30, "Tridentes de Dragón", "ally-gabil-dragon", 90, "fire", 8000, 3, 2)] }],
  diablo: [primal("diablo-noir", "Diablo, Demonio Primordial Noir", "#4c1d95", "demon", { cost: 20000, souls: 50000, materials: { "Corazón de Milim": 4, "Cristal Maldito": 4 } }, 30, "ruminas-roy", "Tras Walpurgis, Rimuru le dio nombre y ascendió a Demonio Primordial.", 52, 84, 2.6,
    barrage(50, "Aniquilación Primordial", "ally-diablo-noir", 300, "dark", 13000, 1, 4, 140), aura(40, "Dominio de Aniquilación", "ally-diablo-domain", 110, "dark", 11000, 280, 5000, 0.15))],
  testarossa: [primal("testarossa-primal", "Testarossa, Primordial Blanca", "#f8fafc", "vampire", { cost: 20000, souls: 50000, materials: { "Corazón de Hielo": 4, "Cetro de Luminus": 3 } }, 40, "leon-throne", "Primordial al servicio de Rimuru, ya ascendida.", 46, 76, 2.4,
    cone(50, "Beso de Sangre Primordial", "ally-test-primal", 420, "magic", 9000, 240, 0.3), aura(45, "Ventisca Eterna", "ally-test-blizzard", 90, "magic", 12000, 260, 5000, undefined, { stat: "spd", multiplier: 0.6, durationMs: 2000 }))],
  ultima: [primal("ultima-primal", "Ultima, Primordial Violeta", "#a855f7", "mage", { cost: 20000, souls: 50000, materials: { "Fragmento de Piedra Mágica": 6, "Núcleo de Zegion": 4 } }, 40, "leon-throne", "Primordial al servicio de Rimuru, ya ascendida.", 42, 70, 2.4,
    barrage(50, "Rayo de Destrucción Total", "ally-ultima-primal", 320, "magic", 13000, 1, 6, 160), barrage(45, "Lluvia láser", "ally-ultima-rain", 110, "magic", 5500, 5, 1))],
  carrera: [primal("carrera-primal", "Carrera, Primordial Amarilla", "#eab308", "demon", { cost: 20000, souls: 50000, materials: { "Quitina del Laberinto": 6, "Bala Demoníaca": 6 } }, 40, "leon-throne", "Primordial al servicio de Rimuru, ya ascendida.", 46, 76, 2.4,
    aura(50, "Abismo Dorado", "ally-carrera-primal", 100, "dark", 11000, 260, 5000, 0.12), aegis(45, "Sello de Reflejo Primordial", "ally-carrera-seal2", 1.8, 0.35, 14000))],
  hinata: [primal("hinata-ascended", "Hinata, Santa Ascendida", "#7dd3fc", "knight", { cost: 16000, souls: 40000, materials: { "Esencia de Luna Sagrada": 4, "Esencia Nocturna": 8 } }, 40, "leon-throne", "La caballera de Luminus, con el poder de la santidad plena.", 46, 76, 2.4,
    dash(50, "Luna Nueva Eterna", "ally-hinata-eternal", 380, "physical", 9000, 230, 300), cone(45, "Corte de Moonlight Eterno", "ally-hinata-eternalcut", 200, "physical", 6000, 200))],
};

// Genera las defs evolucionadas encadenadas y enlaza evolvesTo en la def base. Las habilidades nuevas van primero (la IA lanza la primera lista) y las heredadas (x1,4 de potencia) rellenan hasta 4.
const withEvolutions = (defs: AllyDef[]): AllyDef[] => {
  const added: AllyDef[] = [];
  const linked = defs.map((base) => {
    const chain = canonChains[base.id];
    if (!chain) return base;
    let prev: AllyDef = base;
    const built = chain.map((step) => {
      const inherited = [...prev.skills].sort((a, b) => a.level - b.level).slice(-(4 - step.skills.length)).map((skill) => ({ level: 1, label: skill.label, spec: skill.spec.kind === "area" || skill.spec.kind === "projectile" ? { ...skill.spec, power: Math.round(skill.spec.power * 1.4) } : skill.spec }));
      const evolved: AllyDef = { ...prev, id: step.id, name: step.name, tier: step.tier, statMultiplier: step.mult, evolvedOnly: true, namingCost: 0, namingSouls: undefined, namingMaterials: undefined, joinStageId: undefined, recruitMissionId: undefined, evolvesTo: undefined, trait: step.trait, workerPeriodMin: Math.round(prev.workerPeriodMin * 0.8), shape: { kind: step.kind, color: step.color, w: step.w, h: step.h }, skills: [...step.skills, ...inherited] };
      prev.evolvesTo = { defId: step.id, level: step.level, cost: step.price.cost, souls: step.price.souls, ...(step.price.materials ? { materials: step.price.materials } : {}), stageId: step.stageId };
      prev = evolved;
      return evolved;
    });
    added.push(...built);
    return base;
  });
  return [...linked, ...added];
};
export const rosterDefs: AllyDef[] = withEvolutions(baseRoster);
