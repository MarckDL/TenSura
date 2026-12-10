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

const wolfLair = "jura-wolf-lair";
const ifrit = "jura-ifrit-cavern";
const orcLord = "jura-orc-lord";

export const evolutions: EvolutionDefinition[] = [
  link("human", "hero", "Despertar de Heroe", "El Humano despierta un poder que desafia al destino.", 20, 1200, { "Hueso Antiguo": 4, "Núcleo Ígneo": 2 }, [ifrit]),
  link("goblin", "hobgoblin", "Ascension Hobgoblin", "El Goblin fortalece su cuerpo y consolida la organizacion de su clan.", 8, 250, { "Oreja Goblin": 3, "Piel de Orc": 1 }),
  link("hobgoblin", "goblin-lord", "Ascension Señor Goblin", "El Hobgoblin lidera a todo un clan y su cuerpo se adapta al mando.", 20, 1000, { "Oreja Goblin": 8, "Piel de Orc": 4 }, [orcLord]),
  link("slime", "demon-slime", "Despertar Demon Slime", "El nucleo del Slime adquiere una densidad magica superior.", 8, 500, { "Gel de Slime": 5, "Núcleo Ígneo": 1 }),
  link("demon-slime", "true-demon-lord", "Ascension Verdadero Rey Demonio", "El Demon Slime se alza como un verdadero Rey Demonio tras cosechar almas.", 25, 6000, { "Gel de Slime": 10, "Núcleo de Orc Lord": 2, "Núcleo Ígneo": 3 }, [orcLord]),
  link("true-demon-lord", "divine-slime", "Trascendencia Slime Divino", "El Rey Demonio trasciende su linaje hasta una forma primigenia.", 40, 12000, { "Núcleo de Orc Lord": 3, "Núcleo Ígneo": 5 }, [orcLord, ifrit, wolfLair]),
  link("skeleton", "death-knight", "Ascension Caballero de la Muerte", "El Esqueleto se reviste de una armadura de huesos y rencor.", 12, 600, { "Hueso Antiguo": 6, "Núcleo Ígneo": 1 }),
  link("wolf", "star-wolf", "Ascension Star Wolf", "El Lobo despierta un instinto depredador de rango superior.", 8, 500, { "Piel de Lobo": 3, "Colmillo de Lobo": 1 }),
  link("star-wolf", "divine-star-wolf", "Ascension Lobo Estelar Divino", "El Star Wolf se vuelve una bestia divina de tormenta.", 30, 4000, { "Colmillo de Lobo": 6, "Núcleo Ígneo": 3 }, [wolfLair, ifrit]),
  link("lizardman", "dragonewt", "Ascension Dragonewt", "El Lizardman despierta sangre de dragon y escamas superiores.", 14, 900, { "Escama Lizardman": 6, "Núcleo Ígneo": 1 }),
  link("orc", "high-orc", "Ascension High Orc", "El Orc refina su vitalidad y convierte su cuerpo en una fortaleza.", 10, 750, { "Piel de Orc": 5, "Hueso Antiguo": 2 }),
  link("high-orc", "orc-lord", "Ascension Orc Lord", "El High Orc devora la voluntad de su horda y se corona Orc Lord.", 22, 2500, { "Núcleo de Orc Lord": 1, "Piel de Orc": 8 }, [orcLord]),
  link("orc-lord", "orc-disaster", "Calamidad Orc Disaster", "El Orc Lord, saciado de hambre y poder, se vuelve una calamidad.", 35, 8000, { "Núcleo de Orc Lord": 2, "Núcleo Ígneo": 4 }, [orcLord, ifrit]),
  link("ogre", "oni", "Ascension Oni", "El Ogre despierta el poder oni al recibir nombre.", 10, 800, { "Piel de Orc": 3, "Núcleo Ígneo": 1 }),
  link("oni", "kijin", "Ascension Kijin", "El Oni despierta una forma espiritual de poder kijin.", 12, 1000, { "Núcleo de Orc Lord": 1, "Núcleo Ígneo": 1 }, [orcLord]),
  link("dwarf", "dwarf-king", "Ascension Rey Enano", "El Enano alcanza la maestria de un rey herrero.", 18, 1000, { "Hueso Antiguo": 4, "Núcleo Ígneo": 2 }, [ifrit]),
  link("elf", "high-elf", "Ascension Alto Elfo", "El Elfo se funde con el flujo espiritual del bosque.", 15, 900, { "Hueso Antiguo": 3, "Núcleo Ígneo": 1 }),
  link("beastfolk", "beast-warrior", "Ascension Guerrero Bestia", "El Beastfolk domina su transformacion bestial.", 12, 700, { "Piel de Lobo": 4, "Colmillo de Lobo": 2 }),
  link("harpy", "high-harpy", "Ascension Alta Harpia", "La Harpy domina los vientos a gran altura.", 12, 700, { "Membrana de Ala": 6, "Núcleo Ígneo": 1 }),
  link("vampire", "vampire-noble", "Ascension Vampiro Noble", "El Vampiro se convierte en un noble de la noche.", 18, 1500, { "Hueso Antiguo": 4, "Núcleo Ígneo": 2 }, [ifrit]),
  link("lesser-demon", "greater-demon", "Ascension Demonio Mayor", "El Demonio menor gana un cuerpo mas estable y mucho poder.", 18, 1500, { "Núcleo Ígneo": 3, "Hueso Antiguo": 3 }, [ifrit]),
  link("greater-demon", "arch-demon", "Ascension Arc-Demonio", "El Demonio mayor alcanza el rango de Arc-Demonio.", 35, 9000, { "Núcleo Ígneo": 6, "Núcleo de Orc Lord": 2 }, [ifrit, orcLord]),
  link("lesser-dragon", "true-dragon", "Ascension Dragon Verdadero", "El Dragon menor madura hasta un dragon verdadero.", 25, 3000, { "Escama Lizardman": 10, "Núcleo Ígneo": 4 }, [ifrit]),
  link("spirit", "greater-spirit", "Ascension Espiritu Mayor", "El Espiritu crece en poder y presencia.", 15, 900, { "Hueso Antiguo": 3, "Núcleo Ígneo": 2 }),
  link("greater-spirit", "spirit-lord", "Ascension Soberano Espiritual", "El Espiritu mayor domina a otros espiritus.", 30, 5000, { "Núcleo Ígneo": 5, "Núcleo de Orc Lord": 1 }, [ifrit]),
  link("black-spider", "arachne", "Ascension Arachne", "La Araña Negra adopta un torso humanoide sobre su cuerpo arácnido.", 12, 800, { "Seda de Araña": 6, "Caparazón Acorazado": 2 }),
  link("arachne", "tempest-arachne", "Ascension Arachne de Tempest", "La Arachne se consolida como tejedora de la ciudad.", 24, 3000, { "Seda de Araña": 12, "Núcleo Ígneo": 3 }, [ifrit, orcLord]),
  link("naga", "high-naga", "Ascension Alta Naga", "La Naga refina su cuerpo serpentino y su magia.", 14, 900, { "Escama Lizardman": 6, "Núcleo Ígneo": 1 }, [ifrit]),
];

export const evolutionsById = Object.fromEntries(evolutions.map((definition) => [definition.id, definition])) as Record<string, EvolutionDefinition>;

export const nextRaceIds = (raceId: string) => evolutions.filter((definition) => definition.fromRaceId === raceId).map((definition) => definition.toRaceId);
