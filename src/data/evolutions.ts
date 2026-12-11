import type { DecimalSource } from "break_eternity.js";
import type { EvolutionDefinition } from "../types/game";
import { decimal } from "../utils/decimal";

/*
 * Grafo de evolucion de razas. Fuente: [N] novela (linea canonica), [A] aproximacion
 * (la novela no da esa forma como raza jugable o el nombre/orden es nuestro).
 *
 *  human -> hero                              [A] Heroe: despertar humano (novela: Heroe, aqui simplificado)
 *  goblin -> hobgoblin                        [N] nombrado por Rimuru
 *  hobgoblin -> goblin-lord                   [A] linea de Rigurd/Goblin King
 *  slime -> demon-slime                       [N] Rimuru
 *  demon-slime -> true-demon-lord             [N] Rimuru tras el Festival de la Cosecha
 *  true-demon-lord -> divine-slime            [A] forma final (Rimuru como ser primigenio)
 *  skeleton -> death-knight                   [A]
 *  wolf -> star-wolf                          [N] Tempest Star Wolf (Ranga)
 *  star-wolf -> divine-star-wolf              [A] forma final de Ranga
 *  lizardman -> dragonewt                     [N] Gabil/Souei
 *  orc -> high-orc                            [N] Orcos nombrados
 *  high-orc -> orc-lord                       [N] Geld
 *  orc-lord -> orc-disaster                   [N] Orc Disaster
 *  ogre -> oni -> kijin                       [N] Benimaru y los demas
 *  dwarf -> dwarf-king                        [A]
 *  elf -> high-elf                            [N]
 *  beastfolk -> beast-warrior                 [A] (Guerrero bestia, linea de Phobio)
 *  harpy -> high-harpy                        [A]
 *  vampire -> vampire-noble                   [A]
 *  lesser-demon -> greater-demon -> arch-demon [N] (Diablo: Arch Demon)
 *  lesser-dragon -> true-dragon               [A]
 *  spirit -> greater-spirit -> spirit-lord    [N] espiritu mayor / [A] soberano
 *
 * Todas exigen la ruta 'base-evolution-route' (derrotar a Geld). Las formas finales exigen ademas jefes.
 *  black-spider -> arachne -> tempest-arachne [N] Arachne (Apito/Arachne de Tempest); el orden y la forma "de Tempest" son [A]
 *  naga -> high-naga                          [A] (Naga: raza real de la novela; la evolucion es nuestra)
 */
const evolution = (definition: Omit<EvolutionDefinition, "soulCost"> & { soulCost: DecimalSource }): EvolutionDefinition => ({
  ...definition,
  soulCost: decimal(definition.soulCost),
});

const link = (
  fromRaceId: string,
  toRaceId: string,
  name: string,
  description: string,
  requiredLevel: number,
  soulCost: number,
  materialCosts: Record<string, number>,
  requiredStageIds?: string[],
): EvolutionDefinition => evolution({ id: `${fromRaceId}-to-${toRaceId}`, name, fromRaceId, toRaceId, description, requiredLevel, soulCost, materialCosts, ...(requiredStageIds ? { requiredStageIds } : {}) });

const spiderBoss = "jura-spider-boss";
const wolfLair = "jura-wolf-lair";
const ifrit = "jura-ifrit-cavern";
const lizardChief = "jura-lizard-chief";
const orcLord = "jura-orc-lord";

// Niveles: primera evolucion 12-15, intermedias 18-25, finales 30+. Costes y jefes elevados: la evolucion es un hito.
export const evolutions: EvolutionDefinition[] = [
  link("human", "hero", "Despertar de Heroe", "El Humano despierta un poder que desafia al destino.", 15, 3000, { "Hueso Antiguo": 8, "Núcleo Ígneo": 5 }, [ifrit]),
  link("goblin", "hobgoblin", "Ascension Hobgoblin", "El Goblin fortalece su cuerpo y consolida la organizacion de su clan.", 12, 700, { "Oreja Goblin": 8, "Piel de Orc": 3 }, [spiderBoss]),
  link("hobgoblin", "goblin-lord", "Ascension Señor Goblin", "El Hobgoblin lidera a todo un clan y su cuerpo se adapta al mando.", 22, 3000, { "Oreja Goblin": 18, "Piel de Orc": 10 }, [orcLord]),
  link("slime", "demon-slime", "Despertar Demon Slime", "El nucleo del Slime adquiere una densidad magica superior.", 12, 1200, { "Gel de Slime": 12, "Núcleo Ígneo": 3 }, [wolfLair]),
  link("demon-slime", "true-demon-lord", "Ascension Verdadero Rey Demonio", "Festival de la Cosecha: el Demon Slime despierta como Verdadero Rey Demonio, multiplica sus magículas por diez y obtiene Regeneración Infinita, inmunidades extremas y las cuatro habilidades definitivas (Raphael, Beelzebuth, Veldora y Uriel).", 40, 120000, { "Gel de Slime": 25, "Núcleo de Orc Lord": 5, "Núcleo Ígneo": 8, "Corona de Clayman": 2, "Esencia de Luna Sagrada": 3, "Núcleo de Zegion": 4 }, [orcLord, "walpurgis-clayman", "crusade-hinata", "labyrinth-zegion"]),
  link("true-demon-lord", "divine-slime", "Trascendencia Slime Divino", "El Rey Demonio trasciende su linaje hasta una forma primigenia.", 58, 1500000, { "Núcleo de Orc Lord": 10, "Núcleo Ígneo": 30, "Núcleo de Zegion": 10, "Corazón de Hielo": 4, "Cetro de Luminus": 3, "Esencia de Guy": 3, "Corazón de Milim": 3 }, [orcLord, "leon-throne", "velzard-lair", "guy-crimson", "milim-destroyer", "ivarage-awakening"]),
  link("skeleton", "death-knight", "Ascension Caballero de la Muerte", "El Esqueleto se reviste de una armadura de huesos y rencor.", 13, 1500, { "Hueso Antiguo": 15, "Núcleo Ígneo": 3 }, [spiderBoss]),
  link("wolf", "star-wolf", "Ascension Star Wolf", "El Lobo despierta un instinto depredador de rango superior.", 12, 1200, { "Piel de Lobo": 8, "Colmillo de Lobo": 3 }, [wolfLair]),
  link("star-wolf", "divine-star-wolf", "Ascension Lobo Estelar Divino", "El Star Wolf se vuelve una bestia divina de tormenta.", 30, 9000, { "Colmillo de Lobo": 15, "Núcleo Ígneo": 8 }, [wolfLair, ifrit]),
  link("lizardman", "dragonewt", "Ascension Dragonewt", "El Lizardman despierta sangre de dragon y escamas superiores.", 14, 2200, { "Escama Lizardman": 15, "Núcleo Ígneo": 3 }, [lizardChief]),
  link("orc", "high-orc", "Ascension High Orc", "El Orc refina su vitalidad y convierte su cuerpo en una fortaleza.", 13, 1800, { "Piel de Orc": 12, "Hueso Antiguo": 5 }, [wolfLair]),
  link("high-orc", "orc-lord", "Ascension Orc Lord", "El High Orc devora la voluntad de su horda y se corona Orc Lord.", 22, 6000, { "Núcleo de Orc Lord": 3, "Piel de Orc": 18 }, [orcLord]),
  link("orc-lord", "orc-disaster", "Calamidad Orc Disaster", "El Orc Lord, saciado de hambre y poder, se vuelve una calamidad.", 35, 20000, { "Núcleo de Orc Lord": 5, "Núcleo Ígneo": 10 }, [orcLord, ifrit]),
  link("ogre", "oni", "Ascension Oni", "El Ogre despierta el poder oni al recibir nombre.", 12, 1800, { "Piel de Orc": 8, "Núcleo Ígneo": 3 }, [wolfLair]),
  link("oni", "kijin", "Ascension Kijin", "El Oni despierta una forma espiritual de poder kijin.", 24, 4500, { "Núcleo de Orc Lord": 3, "Núcleo Ígneo": 4 }, [orcLord]),
  link("dwarf", "dwarf-king", "Ascension Rey Enano", "El Enano alcanza la maestria de un rey herrero.", 15, 2500, { "Hueso Antiguo": 10, "Núcleo Ígneo": 5 }, [ifrit]),
  link("elf", "high-elf", "Ascension Alto Elfo", "El Elfo se funde con el flujo espiritual del bosque.", 15, 2200, { "Hueso Antiguo": 8, "Núcleo Ígneo": 3 }, [wolfLair]),
  link("beastfolk", "beast-warrior", "Ascension Guerrero Bestia", "El Beastfolk domina su transformacion bestial.", 12, 1800, { "Piel de Lobo": 10, "Colmillo de Lobo": 5 }, [wolfLair]),
  link("harpy", "high-harpy", "Ascension Alta Harpia", "La Harpy domina los vientos a gran altura.", 12, 1800, { "Membrana de Ala": 14, "Núcleo Ígneo": 3 }, [spiderBoss]),
  link("vampire", "vampire-noble", "Ascension Vampiro Noble", "El Vampiro se convierte en un noble de la noche.", 15, 3500, { "Hueso Antiguo": 10, "Núcleo Ígneo": 5 }, [ifrit]),
  link("lesser-demon", "greater-demon", "Ascension Demonio Mayor", "El Demonio menor gana un cuerpo mas estable y mucho poder.", 15, 3500, { "Núcleo Ígneo": 8, "Hueso Antiguo": 8 }, [ifrit]),
  link("greater-demon", "arch-demon", "Ascension Arc-Demonio", "El Demonio mayor alcanza el rango de Arc-Demonio.", 35, 22000, { "Núcleo Ígneo": 14, "Núcleo de Orc Lord": 5 }, [ifrit, orcLord]),
  link("lesser-dragon", "true-dragon", "Ascension Dragon Verdadero", "El Dragon menor madura hasta un dragon verdadero.", 15, 7000, { "Escama Lizardman": 25, "Núcleo Ígneo": 10 }, [ifrit, lizardChief]),
  link("spirit", "greater-spirit", "Ascension Espiritu Mayor", "El Espiritu crece en poder y presencia.", 15, 2200, { "Hueso Antiguo": 8, "Núcleo Ígneo": 5 }, [wolfLair]),
  link("greater-spirit", "spirit-lord", "Ascension Soberano Espiritual", "El Espiritu mayor domina a otros espiritus.", 30, 12000, { "Núcleo Ígneo": 12, "Núcleo de Orc Lord": 3 }, [ifrit]),
  link("black-spider", "arachne", "Ascension Arachne", "La Araña Negra adopta un torso humanoide sobre su cuerpo arácnido.", 12, 1800, { "Seda de Araña": 14, "Caparazón Acorazado": 5 }, [spiderBoss]),
  link("arachne", "tempest-arachne", "Ascension Arachne de Tempest", "La Arachne se consolida como tejedora de la ciudad.", 24, 7500, { "Seda de Araña": 28, "Núcleo Ígneo": 7 }, [ifrit, orcLord]),
  link("naga", "high-naga", "Ascension Alta Naga", "La Naga refina su cuerpo serpentino y su magia.", 14, 2200, { "Escama Lizardman": 14, "Núcleo Ígneo": 3 }, [ifrit]),
];

export const evolutionsById = Object.fromEntries(evolutions.map((definition) => [definition.id, definition])) as Record<string, EvolutionDefinition>;

export const nextRaceIds = (raceId: string) => evolutions.filter((definition) => definition.fromRaceId === raceId).map((definition) => definition.toRaceId);
