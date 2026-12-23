import type { CombatEffectDefinition, CombatElement, SkillDefinition, StatKey } from "../types/game";
import { decimal } from "../utils/decimal";
import { clampRank, rankPassiveMult } from "./skillRanks";

// Efectos concretos de cada habilidad, inspirados en la novela. Se aplican sobre el catálogo en skills.ts.
type Patch = Partial<SkillDefinition>;

// Ventajas que da SOLO poseer la habilidad (no hace falta equiparla): fuera del combate o al devorar.
// practiceBonus: probabilidad de +1 práctica extra por resto; stealChance: probabilidad de copiar una habilidad del enemigo devorado.
export type OwnershipPerks = { devourHeal?: number; devourMp?: number; fragmentBonus?: number; practiceBonus?: number; stealChance?: number; sellBonus?: number; xpBonus?: number };

export const stat = (s: StatKey, percent: number): CombatEffectDefinition => ({ kind: "stat-buff", stat: s, percent });
export const resist = (element: CombatElement, percent: number): CombatEffectDefinition => ({ kind: "resistance", element, percent });
export const multi = (...effects: CombatEffectDefinition[]): CombatEffectDefinition => ({ kind: "multi", effects });

export const passive = (combatEffect: CombatEffectDefinition | undefined, effectDescription: string): Patch => ({
  actionType: "passive", mpCost: decimal(0), cooldownTurns: 0, power: decimal(0), ...(combatEffect ? { combatEffect } : {}), effectDescription,
});
export const active = (mp: number, cooldownTurns: number, combatEffect: CombatEffectDefinition, effectDescription: string, power = 0, element?: CombatElement): Patch => ({
  actionType: "active", mpCost: decimal(mp), cooldownTurns, power: decimal(power), ...(element ? { element } : {}), combatEffect, effectDescription,
});
export const strike = (mp: number, cd: number, element: CombatElement, power: number, shape: "projectile" | "area", text: string, debuff?: { stat: StatKey; percent: number; turns: number }): Patch =>
  active(mp, cd, { kind: "damage", element, power, shape, ...(debuff ? { debuff: { stat: debuff.stat, percent: debuff.percent, durationTurns: debuff.turns } } : {}) }, text, power, element);
export const buffs = (mp: number, cd: number, list: [StatKey, number][], turns: number, text: string, allies = false): Patch =>
  active(mp, cd, { kind: "buffs", buffs: list.map(([s, percent]) => ({ stat: s, percent })), durationTurns: turns, ...(allies ? { allies } : {}) }, text);

export const ownershipPerks: Record<string, OwnershipPerks> = {
  predator: { devourHeal: 0.1, stealChance: 0.03 },
  gluttony: { devourHeal: 0.15, stealChance: 0.1, fragmentBonus: 0.04, practiceBonus: 0.25 },
  beelzebuth: { devourHeal: 0.25, devourMp: 0.1, stealChance: 0.18, fragmentBonus: 0.08, practiceBonus: 0.5 },
  "devouring-core": { devourHeal: 0.2 },
  hunger: { devourHeal: 0.05 },
  mammon: { sellBonus: 0.25 },
  "analytic-devourer": { devourHeal: 0.18 },
  gourmand: { devourMp: 0.1 },
  gourmet: { devourMp: 0.05 },
  researcher: { fragmentBonus: 0.05 },
  degenerate: { fragmentBonus: 0.02 },
  fusionist: { fragmentBonus: 0.02 },
  "godly-craftsman": { sellBonus: 0.15 },
  "material-creation": { sellBonus: 0.05 },
  creator: { sellBonus: 0.05 },
  "human-adaptability": { xpBonus: 0.05 },
};

export const skillEffectPatches: Record<string, Patch> = {
  // --- Poderes únicos ---
  "absolute-severance": strike(22, 4, "physical", 45, "area", "Corte que rompe la defensa: el enemigo golpeado recibe más daño un tiempo.", { stat: "def", percent: -0.4, turns: 3 }),
  analyst: passive(multi({ kind: "advisor" }, stat("mag", 0.15)), "Analiza a los enemigos (nombre y vida) y afina tu poder mágico (+15 %)."),
  berserk: passive({ kind: "damage-modifier", percent: 0.6, condition: "low-hp" }, "Cuanta menos vida te queda, más fuerte golpeas."),
  berserker: buffs(20, 6, [["str", 0.5], ["spd", 0.25], ["def", -0.25]], 6, "Furia: mucha fuerza y velocidad a costa de defensa."),
  bewilder: strike(14, 3, "dark", 22, "projectile", "Confunde al objetivo y reduce su fuerza.", { stat: "str", percent: -0.4, turns: 3 }),
  "chosen-one": passive(multi({ kind: "survive" }, { kind: "regeneration", percentMaxHp: 0.01 }), "El destino te protege: sobrevives con 1 de vida a un golpe mortal (una vez por combate) y te regeneras."),
  commander: buffs(25, 6, [["str", 0.25], ["def", 0.25], ["spd", 0.1]], 6, "Órdenes de batalla: tú y tus aliados ganan fuerza, defensa y velocidad.", true),
  cook: buffs(12, 5, [["str", 0.2], ["def", 0.2], ["mag", 0.2]], 8, "Cocina un festín: bonos temporales a fuerza, defensa y magia."),
  creator: active(35, 6, { kind: "summon", summonId: "construct", durationTurns: 8 }, "Crea un constructo que pelea a tu lado."),
  cloning: active(30, 5, { kind: "summon", summonId: "clone", durationTurns: 8 }, "Crea duplicados temporales durante el combate."),
  "divine-berserker": buffs(35, 9, [["str", 0.8], ["def", 0.3], ["spd", 0.3]], 6, "Furia divina: potencia física enorme."),
  engorger: passive({ kind: "lifesteal", percent: 0.12 }, "Recuperas vida con el daño que infliges."),
  envy: strike(16, 3, "dark", 30, "projectile", "Copia debilidad: el objetivo pierde fuerza.", { stat: "str", percent: -0.3, turns: 3 }),
  falsifier: strike(14, 3, "dark", 22, "projectile", "Falsea su percepción: el objetivo pierde poder mágico.", { stat: "mag", percent: -0.4, turns: 3 }),
  fighter: passive(multi(stat("str", 0.18), stat("spd", 0.08)), "Técnicas de combate: +18 % de fuerza y +8 % de velocidad."),
  gluttony: strike(18, 3, "dark", 35, "area", "Mordisco devorador en área. Al poseerla, devorar cadáveres cura un 15 %."),
  beelzebuth: { actionType: "active", mpCost: decimal(35), cooldownTurns: 5, power: decimal(60), element: "dark", combatEffect: { kind: "fusion", parts: [{ shape: "area", element: "dark", power: 60 }, { shape: "heal", element: "dark", power: 0.12 }] }, effectDescription: "Devoración total: gran golpe oscuro en área que además te cura. Devorar cura un 25 % y devuelve MP." },
  raphael: passive(multi({ kind: "advisor" }, { kind: "damage-modifier", percent: 0.15 }, { kind: "regeneration", percentMaxHp: 0.01 }, stat("mag", 0.35)), "Análisis y optimización: ves a los enemigos, golpeas más fuerte, te regeneras y tu magia crece un 35 %."),
  "battle-master": passive(multi({ kind: "damage-modifier", percent: 0.15 }, stat("def", 0.1)), "Maestría de combate: más daño y defensa."),
  "flame-immunity": passive(multi(resist("fire", 0.5), { kind: "regeneration", percentMaxHp: 0.002 }), "Resistencia mayor al fuego (50 % menos daño; con rangos llega al tope de 90 %) y las llamas te reponen un 0,2 % por segundo."),
  "advanced-analysis": passive(multi({ kind: "advisor" }, stat("mag", 0.12), { kind: "damage-modifier", percent: 0.2, condition: "execute" }), "Análisis completo: ves a los enemigos, +12 % de magia y +20 % de daño contra los casi muertos."),
  "devouring-core": passive(multi({ kind: "lifesteal", percent: 0.08 }, stat("hp", 0.08)), "Núcleo devorador: robas vida al golpear, +8 % de vida y devorar cura un 20 %."),
  "godly-craftsman": passive(stat("def", 0.2), "Maestro herrero: +20 % de defensa y vendes materiales un 15 % más caro."),
  gourmand: passive(stat("hp", 0.22), "Cuerpo bien alimentado (+22 % vida). Devorar devuelve MP."),
  gourmet: passive(multi({ kind: "regeneration", percentMaxHp: 0.02 }, stat("mp", 0.2)), "Buen paladar: regeneras vida, +20 % de MP y devorar devuelve algo de MP."),
  greed: passive(multi(stat("str", 0.13), stat("mag", 0.13)), "Codicia: +13 % de fuerza y magia."),
  guardian: passive(multi(resist("physical", 0.17), resist("magic", 0.17)), "Guardián: reduce el daño físico y mágico (17 %)."),
  "infinity-prison": strike(30, 6, "magic", 25, "area", "Prisión: daña y casi inmoviliza a quien esté cerca.", { stat: "spd", percent: -0.8, turns: 4 }),
  lust: { actionType: "active", mpCost: decimal(18), cooldownTurns: 3, power: decimal(22), element: "dark", combatEffect: { kind: "fusion", parts: [{ shape: "projectile", element: "dark", power: 22 }, { shape: "heal", element: "dark", power: 0.06 }] }, effectDescription: "Drenaje: proyectil oscuro que además te cura." },
  "martial-master": passive(multi({ kind: "damage-modifier", percent: 0.12 }, stat("spd", 0.05)), "Artes marciales: más daño y velocidad."),
  mathematician: passive(stat("mag", 0.25), "Cálculo optimizado: +25 % de magia."),
  merciless: passive({ kind: "damage-modifier", percent: 0.6, condition: "execute" }, "Sin piedad: +60 % de daño contra enemigos con menos del 30 % de vida."),
  murderer: strike(12, 2, "dark", 28, "projectile", "Disparo mortal dirigido."),
  musician: strike(14, 3, "magic", 15, "area", "Onda sonora: daña y ralentiza.", { stat: "spd", percent: -0.35, turns: 3 }),
  observer: passive(multi({ kind: "advisor" }, stat("spd", 0.2)), "Observas a los enemigos (nombre y vida) y te mueves un 20 % más rápido."),
  oppressor: strike(16, 3, "dark", 20, "area", "Presión: debilita la fuerza de los enemigos cercanos.", { stat: "str", percent: -0.4, turns: 3 }),
  "pain-nullification": passive(multi({ kind: "damage-modifier", percent: 0.4, condition: "low-hp" }, resist("physical", 0.1)), "Sin dolor: luchas mejor cuanta menos vida tienes."),
  pride: passive({ kind: "damage-modifier", percent: 0.2 }, "Orgullo: +20 % de daño."),
  reaper: { actionType: "active", mpCost: decimal(16), cooldownTurns: 3, power: decimal(35), element: "dark", combatEffect: { kind: "fusion", parts: [{ shape: "projectile", element: "dark", power: 35 }, { shape: "heal", element: "dark", power: 0.05 }] }, effectDescription: "Siega la energía vital: proyectil oscuro que te cura un 5 %." },
  reflector: passive({ kind: "reflect", percent: 0.3 }, "Devuelve el 30 % del daño que te hacen."),
  reverser: strike(18, 4, "magic", 25, "projectile", "Invierte la guardia del objetivo: pierde defensa.", { stat: "def", percent: -0.3, turns: 3 }),
  researcher: passive(stat("mag", 0.2), "Investigador: +20 % de magia; devorar da más fragmentos de habilidad."),
  "royal-beast": passive(multi(stat("hp", 0.17), stat("str", 0.13)), "Bestia real: +17 % de vida y +13 % de fuerza."),
  seeker: passive(multi({ kind: "advisor" }, stat("spd", 0.1), { kind: "damage-modifier", percent: 0.25, condition: "execute" }), "Buscador: ves a los enemigos, +10 % de velocidad y +25 % de daño contra los casi muertos."),
  seer: passive(multi(resist("physical", 0.15), stat("spd", 0.15)), "Visión del futuro: 15 % menos daño físico y +15 % de velocidad."),
  severer: strike(18, 4, "magic", 35, "area", "Corte mágico: rompe la defensa de los enemigos cercanos.", { stat: "def", percent: -0.3, turns: 3 }),
  "shadow-striker": strike(15, 3, "dark", 45, "area", "Golpe desde la sombra en área."),
  sloth: strike(16, 4, "dark", 15, "area", "Pereza: ralentiza mucho a los enemigos cercanos.", { stat: "spd", percent: -0.5, turns: 4 }),
  sniper: strike(14, 4, "physical", 55, "projectile", "Disparo certero de largo alcance."),
  spearhead: strike(14, 3, "physical", 40, "projectile", "Estocada penetrante a distancia."),
  starved: passive(multi({ kind: "lifesteal", percent: 0.08 }, stat("str", 0.08)), "Hambre: más fuerza y robo de vida."),
  suppressor: strike(14, 3, "magic", 20, "projectile", "Suprime el poder mágico del objetivo.", { stat: "mag", percent: -0.5, turns: 3 }),
  survivor: passive(multi({ kind: "survive" }, stat("def", 0.12)), "Superviviente: sobrevives con 1 de vida a un golpe mortal (una vez por combate) y +12 % de defensa; cada rango añade regeneración."),
  thrower: strike(6, 1, "physical", 30, "projectile", "Lanzamiento rápido y barato."),
  traveler: passive(multi(stat("spd", 0.2), stat("mp", 0.2)), "Viajero: +20 % de velocidad y de MP."),
  tuner: passive(multi(stat("mp", 0.3), resist("magic", 0.1)), "Afinador: +30 % de MP y 10 % menos daño mágico."),
  unyielding: passive(multi(stat("def", 0.22), { kind: "regeneration", percentMaxHp: 0.012 }), "Inquebrantable: +22 % de defensa y regeneración."),
  usurper: strike(16, 3, "dark", 30, "projectile", "Arrebata fuerza al objetivo.", { stat: "str", percent: -0.3, turns: 3 }),
  villain: strike(12, 3, "dark", 18, "area", "Intimidación: baja la fuerza de los enemigos cercanos.", { stat: "str", percent: -0.25, turns: 3 }),
  wrath: passive(multi({ kind: "damage-modifier", percent: 0.4, condition: "low-hp" }, stat("str", 0.08)), "Ira: más fuerza y mucho más daño al estar herido."),

  // --- Evoluciones nombradas (formas aproximadas; los Soberanos de los pecados siguen la novela, los números son de juego) ---
  lucifer: passive(multi({ kind: "damage-modifier", percent: 0.4 }, { kind: "reflect", percent: 0.2 }, stat("str", 0.15)), "Soberano del Orgullo: +40 % de daño, devuelves el 20 % del daño y más fuerza."),
  satan: strike(28, 4, "dark", 50, "area", "Soberano de la Envidia: golpe oscuro en área que arrebata fuerza.", { stat: "str", percent: -0.5, turns: 4 }),
  samael: passive(multi({ kind: "damage-modifier", percent: 0.8, condition: "low-hp" }, stat("str", 0.25), { kind: "lifesteal", percent: 0.08 }), "Soberano de la Ira: mucha fuerza, robo de vida y daño enorme al estar herido."),
  belphegor: strike(30, 5, "dark", 35, "area", "Soberano de la Pereza: golpe en área que casi paraliza a los enemigos.", { stat: "spd", percent: -0.8, turns: 5 }),
  mammon: passive(multi(stat("str", 0.25), stat("mag", 0.25), { kind: "lifesteal", percent: 0.07 }), "Soberano de la Codicia: más fuerza y magia, robo de vida y vendes materiales un 25 % más caro."),
  asmodeus: { actionType: "active", mpCost: decimal(28), cooldownTurns: 4, power: decimal(40), element: "dark", combatEffect: { kind: "fusion", parts: [{ shape: "area", element: "dark", power: 40 }, { shape: "heal", element: "dark", power: 0.12 }] }, effectDescription: "Soberano de la Lujuria: golpe oscuro en área que además te cura un 12 %." },
  "sage-healer": active(25, 6, { kind: "heal", percentMaxHp: 0.35 }, "Curación mayor: recuperas el 35 % de tu vida máxima."),
  "black-storm": strike(32, 3, "dark", 50, "area", "Tormenta de rayos negros en área."),
  "hellflare-breath": strike(20, 3, "fire", 55, "area", "Aliento infernal: quema en área y quiebra la defensa de los enemigos.", { stat: "def", percent: -0.3, turns: 3 }),
  immortal: passive(multi({ kind: "survive" }, { kind: "regeneration", percentMaxHp: 0.012 }, resist("physical", 0.1)), "Inmortal: sobrevives a un golpe mortal, te regeneras y recibes menos daño físico."),
  "soul-reaper": { actionType: "active", mpCost: decimal(22), cooldownTurns: 3, power: decimal(55), element: "dark", combatEffect: { kind: "fusion", parts: [{ shape: "projectile", element: "dark", power: 55 }, { shape: "heal", element: "dark", power: 0.1 }] }, effectDescription: "Siega el alma: proyectil oscuro que te cura un 10 %." },

  // --- Resultados de recetas de fusión ---
  "analytic-devourer": passive(multi({ kind: "advisor" }, { kind: "lifesteal", percent: 0.045 }, stat("mag", 0.08)), "Analizas a los enemigos, robas vida al golpear y ganas magia; devorar cura un 18 %."),
  "superior-regeneration": passive(multi({ kind: "regeneration", percentMaxHp: 0.025 }, stat("hp", 0.1)), "Regeneración superior: recuperas vida muy rápido y tienes más vida máxima."),
  "wind-shot": strike(16, 3, "physical", 60, "projectile", "Disparo cargado de viento: proyectil veloz y potente."),
  "assassin-art": strike(18, 3, "dark", 65, "area", "Ataque de asesino desde las sombras: gran golpe en área."),
  "iron-fortress": passive(multi(resist("physical", 0.22), { kind: "reflect", percent: 0.1 }), "Fortaleza: 22 % menos de daño físico y devuelves el 10 % del daño."),

  // --- Espíritus ---
  "ifrit-summon": { ...active(45, 10, { kind: "summon", summonId: "ifrit", durationTurns: 8 }, "Invocas un espíritu de fuego que combate a tu lado."), actionType: "spirit" },
  "wind-spirit": { ...buffs(14, 6, [["spd", 0.35]], 8, "Los espíritus del viento aceleran a todo tu equipo (+35 % velocidad).", true), actionType: "spirit" },
  "water-spirit": { ...active(18, 7, { kind: "heal", percentMaxHp: 0.2, allies: true, buffs: [{ stat: "spd", percent: 0.2 }], durationTurns: 4 }, "Los espíritus del agua curan el 20 % de la vida a ti y a tus aliados cercanos y os dan +20 % de velocidad."), actionType: "spirit" },
  "earth-spirit": { ...buffs(16, 6, [["def", 0.34], ["str", 0.1]], 8, "Los espíritus de la tierra endurecen a tu equipo (+34 % defensa).", true), actionType: "spirit" },

  // --- Intrínsecas de raza ---
  "absorb-dissolve": passive(multi({ kind: "regeneration", percentMaxHp: 0.01 }, resist("physical", 0.1), { kind: "lifesteal", percent: 0.03 }), "Cuerpo de slime: regeneras, reduces el daño físico y disuelves al golpear (robo de vida)."),
  "undead-body": passive(multi({ kind: "utility", utilityId: "poison-immunity" }, resist("dark", 0.2), { kind: "regeneration", percentMaxHp: 0.005 }), "Cuerpo no-muerto: resiste la oscuridad y regenera un poco."),
  "ultra-smell": passive(multi({ kind: "advisor" }, stat("spd", 0.1), stat("str", 0.08)), "Olfato: detectas a los enemigos, +10 % de velocidad y +8 % de fuerza."),
  "thought-communication": { ...buffs(8, 6, [["str", 0.17], ["spd", 0.17]], 8, "Telepatía: coordina a tu equipo (+17 % fuerza y velocidad).", true), actionType: "spirit" },
  "spirit-communication": { ...buffs(8, 6, [["mag", 0.22], ["def", 0.12]], 8, "Los espíritus os refuerzan (+22 % magia, +12 % defensa).", true), actionType: "spirit" },
  "water-breathing": passive(multi({ kind: "regeneration", percentMaxHp: 0.02 }, stat("mp", 0.2)), "Respiración acuática: regeneras un 2 % por segundo y +20 % de MP."),
  hunger: passive({ kind: "lifesteal", percent: 0.09 }, "Hambre: robas un 9 % del daño como vida; devorar cura algo más."),
  "ogre-berserker": passive(multi({ kind: "damage-modifier", percent: 0.35, condition: "low-hp" }, stat("hp", 0.08)), "Furia de ogro: más daño cuanto más herido estás y +8 % de vida."),
  "magic-sense": passive(multi({ kind: "advisor" }, resist("magic", 0.1)), "Percepción mágica: ves a los enemigos y resistes algo de magia."),
  "beast-transformation": buffs(20, 7, [["str", 0.45], ["spd", 0.33]], 6, "Forma bestial: más fuerza y velocidad."),
  "wind-transform": buffs(12, 5, [["spd", 0.55], ["def", 0.12]], 5, "Cuerpo de viento: velocidad enorme un tiempo."),
  "ultrasonic-waves": strike(12, 2, "magic", 25, "area", "Ondas de sonido: dañan y ralentizan en área.", { stat: "spd", percent: -0.4, turns: 2 }),
  "blood-mist": passive(multi(resist("physical", 0.22), { kind: "lifesteal", percent: 0.035 }), "Niebla de sangre: 22 % menos de daño físico y robas un 3,5 % de vida."),
  charm: strike(12, 4, "magic", 10, "projectile", "Hechizo: el objetivo pierde fuerza (voluntad quebrada).", { stat: "str", percent: -0.5, turns: 3 }),
  "material-creation": passive(stat("mag", 0.18), "Creas objetos simples: +18 % de magia y vendes materiales un 5 % más caro."),
  possess: buffs(18, 5, [["str", 0.33], ["mag", 0.33]], 5, "Posesión: te infundes de energía ajena (+33 % fuerza y magia)."),
  "dragon-eye": passive(multi({ kind: "advisor" }, { kind: "damage-modifier", percent: 0.1 }), "Ojo de dragón: ves debilidades y golpeas un 10 % más."),
};

// Depredador mejora a mano en cada rango (curación, MP, fragmentos, práctica y copia de habilidades); el resto escala por rankPassiveMult.
const predatorRanks: OwnershipPerks[] = [
  { devourHeal: 0.1, stealChance: 0.03 },
  { devourHeal: 0.15, stealChance: 0.05 },
  { devourHeal: 0.2, devourMp: 0.05, fragmentBonus: 0.04, practiceBonus: 0.25, stealChance: 0.08 },
  { devourHeal: 0.3, devourMp: 0.1, fragmentBonus: 0.08, practiceBonus: 0.5, stealChance: 0.12 },
];

// Ventajas de poseer la habilidad según su rango.
export const perksAt = (id: string, rank = 0): OwnershipPerks => {
  const r = clampRank(rank);
  if (id === "predator") return predatorRanks[r];
  const base = ownershipPerks[id];
  if (!base || r === 0) return base ?? {};
  const m = rankPassiveMult(r);
  return Object.fromEntries(Object.entries(base).map(([key, value]) => [key, Math.min(1, Math.round(value * m * 1e4) / 1e4)]));
};

const maxPerks: (keyof OwnershipPerks)[] = ["devourHeal", "practiceBonus", "stealChance"];
// Mejor valor (curación, práctica extra, copia) o suma (el resto) de una ventaja entre las habilidades poseídas, con su rango.
export const ownedPerk = (perk: keyof OwnershipPerks, ownedIds: string[], ranks: Record<string, number> = {}): number => {
  const values = ownedIds.map((id) => perksAt(id, ranks[id] ?? 0)[perk] ?? 0);
  return maxPerks.includes(perk) ? Math.max(0, ...values) : values.reduce((total, value) => total + value, 0);
};
