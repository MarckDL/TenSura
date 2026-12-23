import type { SkillCategory, SkillDefinition } from "../types/game";
import { decimal } from "../utils/decimal";
import { active, buffs, multi, passive, resist, stat, strike } from "./skillEffects";

/*
 * Cadenas de evolución de habilidades hasta una definitiva (categoría "ultimate"). TODAS las habilidades del
 * sorteo del quiz tienen un camino; son opcionales (no bloquean nada). [N] = nombre/idea de la novela, [A] = aproximación propia.
 * Los requisitos crecen: intermedias nivel 15-20 (jefes de Jura), definitivas nivel 28-40 (jefes de los capítulos nuevos).
 */
type Patch = Partial<SkillDefinition>;
export type ChainSkill = { id: string; name: string; description: string; tags: string[]; category: Extract<SkillCategory, "unique" | "ultimate">; patch: Patch };
export type ChainLink = { from: string; to: string; name: string; description: string; level: number; souls: number; materials: Record<string, number>; stages: string[] };

const ORC = "jura-orc-lord";
const FALMUTH = "falmuth-commander";
const ZEGION = "labyrinth-zegion";
const PHOBIO = "carrion-phobio";
const base = { "Gel de Slime": 8, "Núcleo Ígneo": 3 };
const late = (material: string, amount = 2) => ({ "Núcleo Ígneo": 6, "Núcleo de Orc Lord": 3, [material]: amount });

const sk = (id: string, name: string, description: string, tags: string[], category: ChainSkill["category"], patch: Patch): ChainSkill => ({ id, name, description, tags, category, patch });
const link = (from: string, to: string, name: string, level: number, souls: number, materials: Record<string, number>, stages: string[]): ChainLink =>
  ({ from, to, name, description: `Evolución opcional: culmina en ${name}.`, level, souls, materials, stages });

export const chainSkills: ChainSkill[] = [
  sk("omniscient-analyst", "Ojo Omnisciente", "Analista supremo: lo ve todo.", ["magic", "spirit"], "ultimate",
    passive(multi({ kind: "advisor" }, stat("mag", 0.35), { kind: "damage-modifier", percent: 0.25 }), "Lo ves todo: nombre, vida y debilidades de los enemigos, +35 % de magia y +25 % de daño.")),
  sk("banquet-lord", "Señor del Banquete", "Cook definitivo: un festín que enardece a todo el equipo.", ["craft", "adaptable"], "ultimate",
    buffs(40, 8, [["str", 1], ["def", 1], ["mag", 1], ["spd", 0.4]], 10, "Gran banquete: tú y tus aliados ganan +100 % de fuerza, defensa y magia y +40 % de velocidad durante 15 s.", true)),
  sk("genesis-creator", "Creador del Génesis", "Creator definitivo: erige colosos de la nada.", ["craft", "magic"], "ultimate",
    active(70, 10, { kind: "summon", summonId: "colossus", durationTurns: 10 }, "Creas un coloso de piedra y magia que lucha a tu lado.")),
  sk("absolute-inversion", "Inversión Absoluta", "Degenerate definitivo: invierte la defensa del enemigo.", ["magic", "fusion"], "ultimate",
    strike(40, 5, "magic", 120, "area", "Inversión: golpe mágico en área que destroza la defensa de los enemigos (-60 %).", { stat: "def", percent: -0.6, turns: 5 })),
  sk("supreme-fusion", "Fusión Suprema", "Fusionist definitivo: todo se combina en armonía.", ["fusion", "magic"], "ultimate",
    passive(multi(stat("mag", 0.35), stat("hp", 0.25), stat("mp", 0.4)), "Fusión suprema: +35 % de magia, +25 % de vida y +40 % de MP; fusionar sigue disponible.")),
  sk("guardian-shield", "Escudo Sagrado", "Guardian avanzado: protección firme para ti y los tuyos.", ["resilience", "spirit"], "unique",
    buffs(30, 8, [["def", 0.6]], 8, "Escudo sagrado: tú y tus aliados ganan +60 % de defensa durante 12 s.", true)),
  sk("uriel", "Uriel, Señor de los Votos", "Habilidad definitiva: defensa absoluta bajo un juramento inquebrantable.", ["resilience", "spirit"], "ultimate",
    buffs(55, 10, [["def", 1.5], ["mag", 0.3]], 8, "Barrera de los Votos: tú y tus aliados ganan +150 % de defensa y devuelven el 60 % del daño recibido durante 12 s; al romperse, cada uno libera una onda sagrada en área de gran daño.", true)),
  sk("raguel", "Raguel, Señor de la Caridad", "Habilidad definitiva: sanación total del grupo.", ["nature", "spirit"], "ultimate",
    active(50, 5, { kind: "heal", percentMaxHp: 0.7, allies: true, buffs: [{ stat: "def", percent: 1.2 }, { stat: "mag", percent: 1.2 }], durationTurns: 8 }, "Caridad: curas el 70 % de la vida máxima a ti y a tus aliados cercanos y os bendices (+120 % defensa y magia).")),
  sk("logos-calculator", "Logos, Cálculo Divino", "Mathematician definitivo: cada resultado calculado de antemano.", ["magic", "adaptable"], "ultimate",
    passive(multi(stat("mag", 0.4), { kind: "damage-modifier", percent: 0.25 }, { kind: "damage-modifier", percent: 0.5, condition: "execute" }), "Cálculo divino: +40 % de magia, +25 % de daño y +50 % extra contra enemigos casi muertos.")),
  sk("final-symphony", "Sinfonía Final", "Musician definitivo: una melodía que quiebra ejércitos.", ["spirit", "magic"], "ultimate",
    strike(45, 5, "magic", 110, "area", "Sinfonía final: onda sonora enorme que ralentiza muchísimo a los enemigos (-60 % de velocidad).", { stat: "spd", percent: -0.6, turns: 5 })),
  sk("panopticon", "Panóptico", "Observer definitivo: nada escapa a tu mirada.", ["magic", "adaptable"], "ultimate",
    passive(multi({ kind: "advisor" }, stat("spd", 0.25), { kind: "damage-modifier", percent: 0.25 }, resist("physical", 0.15)), "Lo observas todo: ves a los enemigos, +25 % de velocidad, +25 % de daño y un 15 % menos de daño físico.")),
  sk("absolute-nullification", "Anulación Absoluta", "Pain Nullification definitivo: el dolor no existe.", ["resilience", "strength"], "ultimate",
    passive(multi({ kind: "damage-modifier", percent: 0.9, condition: "low-hp" }, resist("physical", 0.3), stat("def", 0.15), { kind: "regeneration", percentMaxHp: 0.01 }), "Sin dolor: hasta +90 % de daño cuanto más herido estás, 30 % menos de daño físico y regeneración.")),
  sk("supreme-scholar", "Erudito Supremo", "Researcher definitivo: el saber convertido en poder.", ["magic", "craft"], "ultimate",
    passive(multi(stat("mag", 0.4), stat("mp", 0.3), { kind: "lifesteal", percent: 0.06 }), "Erudito supremo: +40 % de magia, +30 % de MP y 6 % de robo de vida.")),
  sk("absolute-tracker", "Rastreador Absoluto", "Seeker definitivo: ningún objetivo escapa.", ["agility", "adaptable"], "ultimate",
    passive(multi({ kind: "advisor" }, stat("spd", 0.3), { kind: "damage-modifier", percent: 0.3 }), "Rastreador absoluto: ves a los enemigos, +30 % de velocidad y +30 % de daño.")),
  sk("destiny-eye", "Ojo del Destino", "Seer definitivo: esquivas lo que aún no ha ocurrido.", ["spirit", "magic"], "ultimate",
    passive(multi(resist("physical", 0.32), resist("magic", 0.32), stat("spd", 0.25)), "Ves el futuro: 32 % menos de daño físico y mágico y +25 % de velocidad.")),
  sk("eternal", "Eterno", "Survivor definitivo: la muerte no te alcanza.", ["resilience", "adaptable"], "ultimate",
    passive(multi({ kind: "survive" }, { kind: "regeneration", percentMaxHp: 0.03 }, resist("physical", 0.3), resist("magic", 0.2)), "Eterno: sobrevives a un golpe mortal, regeneras un 3 % por segundo y resistes daño físico y mágico.")),
  sk("celestial-shot", "Disparo Celestial", "Sniper definitivo: un disparo que atraviesa el cielo.", ["agility", "sky"], "ultimate",
    strike(30, 4, "physical", 150, "projectile", "Disparo celestial: proyectil de enorme poder que quiebra la defensa (-40 %).", { stat: "def", percent: -0.4, turns: 4 })),
  sk("dimension-lord", "Señor de las Dimensiones", "Traveler definitivo: el espacio se pliega a tu voluntad.", ["adaptable", "agility"], "ultimate",
    buffs(35, 6, [["spd", 1.5], ["def", 1]], 11, "Pliegue dimensional: tú y tus aliados ganan +150 % de velocidad y +100 % de defensa durante 16 s.", true)),
  sk("supreme-tuner", "Afinador Supremo", "Tuner definitivo: el equilibrio perfecto de poder.", ["craft", "magic"], "ultimate",
    passive(multi(stat("mp", 0.6), stat("mag", 0.25), stat("str", 0.2)), "Afinación suprema: +60 % de MP, +25 % de magia y +20 % de fuerza.")),
  sk("indomitable", "Indomable", "Unyielding definitivo: una fortaleza que no cae.", ["resilience", "strength"], "ultimate",
    passive(multi(stat("def", 0.4), { kind: "regeneration", percentMaxHp: 0.025 }, resist("physical", 0.4), { kind: "survive" }), "Indomable: +40 % de defensa, 40 % menos de daño físico, regeneración fuerte y sobrevives a un golpe mortal.")),
  // Verdadero Rey Demonio (novela): Rimuru despierta Raphael, Beelzebuth, Uriel y Veldora tras el Festival de la Cosecha.
  sk("veldora-storm", "Veldora, Señor de la Tormenta", "Invoca al Dragón de la Tormenta: su tempestad arrasa el campo.", ["magic", "spirit"], "ultimate",
    active(80, 12, { kind: "summon", summonId: "veldora", durationTurns: 8 }, "Invocas a Veldora: el Dragón de la Tormenta combate a tu lado con tempestades en área.")),
  // Línea secreta (ver skillProgression.ts): Raphael nombrado Ciel despierta como Manas [A].
  sk("ciel-manas", "Ciel, Manas de la Sabiduría", "Manas: la sabiduría con voluntad propia reescribe la realidad.", ["magic", "spirit", "adaptable"], "ultimate",
    strike(120, 14, "magic", 160, "area", "Ciel reescribe la realidad: cadena de saltos que destroza la defensa (-70 %) y drena, y un campo que cubre la pantalla.", { stat: "def", percent: -0.7, turns: 8 })),
  // Más Manas [A] (ver skillProgression.ts): Michael [N, Manas de Lucia], Lucifer y Logos [A originales del juego].
  sk("michael-manas", "Michael, Manas de la Justicia", "Manas: la justicia con voluntad propia dicta sentencia.", ["magic", "spirit"], "ultimate",
    strike(300, 15, "magic", 150, "projectile", "Michael dicta sentencia: un rayo que lo atraviesa todo, quiebra la defensa (-60 %) y deja un carril de juicio que inmoviliza.", { stat: "def", percent: -0.6, turns: 8 })),
  sk("lucifer-manas", "Lucifer, Manas del Orgullo", "Manas: el orgullo con voluntad propia somete a todo el que se acerque.", ["magic", "dark"], "ultimate",
    strike(150, 14, "dark", 150, "area", "Lucifer te rodea de un aura de orgullo: drena a los cercanos (-50 % de fuerza) y te cura mientras dura.", { stat: "str", percent: -0.5, turns: 8 })),
  sk("logos-manas", "Logos, Manas del Cálculo", "Manas: el cálculo con voluntad propia anticipa y destroza.", ["magic", "agility"], "ultimate",
    strike(200, 14, "magic", 150, "area", "Logos calcula la trayectoria perfecta: una embestida en cadena que aturde y quiebra la defensa (-60 %).", { stat: "def", percent: -0.6, turns: 8 })),
  // Manas del Origen [A original]: línea secreta universal (ver originManas.ts), disponible para quien tenga una definitiva Trascendida.
  sk("origin-manas", "Manas del Origen", "Manas: la voluntad del origen de todas las habilidades despierta y reescribe lo ya escrito.", ["magic", "spirit", "adaptable"], "ultimate",
    strike(140, 15, "magic", 160, "area", "El Origen golpea: salta entre varios enemigos, quiebra su defensa (-80 %) y drena, y deja un campo del origen delante de ti.", { stat: "def", percent: -0.8, turns: 8 })),
  // Intrínsecas del Verdadero Rey Demonio.
  sk("infinite-regeneration", "Regeneración Infinita", "El cuerpo de un Rey Demonio se repara sin fin.", ["resilience", "nature"], "unique",
    passive(multi({ kind: "regeneration", percentMaxHp: 0.04 }, resist("physical", 0.2)), "Regeneración infinita: recuperas un 4 % de tu vida por segundo.")),
  sk("extreme-immunity", "Inmunidad Extrema", "Inmune a casi todo daño convencional.", ["resilience", "elemental"], "unique",
    passive(multi(resist("physical", 0.6), resist("magic", 0.5), resist("fire", 0.6), resist("dark", 0.5)), "Inmunidades extremas: gran reducción del daño físico, mágico, de fuego y oscuro (tope 90 %).")),
];

// Enlaces nuevos (las cadenas ya existentes de skillProgression.ts siguen allí). Las definitivas de la novela [N]: Raphael, Beelzebuth, Uriel, Veldora; el resto [A].
export const chainLinks: ChainLink[] = [
  link("analyst", "omniscient-analyst", "Ojo Omnisciente", 28, 12000, late("Sello del Comandante"), [FALMUTH]),
  link("cook", "banquet-lord", "Señor del Banquete", 28, 12000, late("Núcleo de Zegion"), [ZEGION]),
  link("creator", "genesis-creator", "Creador del Génesis", 32, 18000, late("Colmillo de Phobio"), [PHOBIO]),
  link("degenerate", "absolute-inversion", "Inversión Absoluta", 30, 15000, late("Núcleo de Zegion"), [ZEGION]),
  link("fusionist", "supreme-fusion", "Fusión Suprema", 28, 12000, late("Sello del Comandante"), [FALMUTH]),
  link("guardian", "guardian-shield", "Escudo Sagrado", 18, 3500, base, [ORC]),
  link("guardian-shield", "uriel", "Uriel, Señor de los Votos", 34, 25000, late("Colmillo de Phobio", 3), [ZEGION, PHOBIO]),
  link("sage-healer", "raguel", "Raguel, Señor de la Caridad", 30, 15000, late("Sello del Comandante"), [FALMUTH, ZEGION]),
  link("mathematician", "logos-calculator", "Logos, Cálculo Divino", 30, 15000, late("Núcleo de Zegion"), [ZEGION]),
  link("musician", "final-symphony", "Sinfonía Final", 28, 12000, late("Sello del Comandante"), [FALMUTH]),
  link("observer", "panopticon", "Panóptico", 28, 12000, late("Sello del Comandante"), [FALMUTH]),
  link("pain-nullification", "absolute-nullification", "Anulación Absoluta", 30, 15000, late("Colmillo de Phobio"), [PHOBIO]),
  link("researcher", "supreme-scholar", "Erudito Supremo", 28, 12000, late("Núcleo de Zegion"), [ZEGION]),
  link("seeker", "absolute-tracker", "Rastreador Absoluto", 28, 12000, late("Colmillo de Phobio"), [PHOBIO]),
  link("seer", "destiny-eye", "Ojo del Destino", 30, 15000, late("Sello del Comandante"), [FALMUTH]),
  link("immortal", "eternal", "Eternidad", 32, 18000, late("Colmillo de Phobio"), [PHOBIO]),
  link("thrower", "sniper", "Lanzador Experto", 16, 3000, base, [ORC]),
  link("sniper", "celestial-shot", "Disparo Celestial", 30, 15000, late("Núcleo de Zegion"), [ZEGION]),
  link("traveler", "dimension-lord", "Señor de las Dimensiones", 30, 15000, late("Núcleo de Zegion"), [ZEGION]),
  link("tuner", "supreme-tuner", "Afinador Supremo", 28, 12000, late("Sello del Comandante"), [FALMUTH]),
  link("unyielding", "indomitable", "Indomable", 30, 15000, late("Colmillo de Phobio"), [PHOBIO]),
];

export const chainPatches: Record<string, Patch> = Object.fromEntries(chainSkills.map((entry) => [entry.id, entry.patch]));
export const chainEvolutionDefinitions = chainLinks.map((entry) => ({
  id: `evolve-${entry.from}-${entry.to}`, fromSkillId: entry.from, toSkillId: entry.to, name: entry.name, description: entry.description,
  requiredLevel: entry.level, soulCost: decimal(entry.souls), materialCosts: entry.materials, requiredStageIds: entry.stages,
}));
