import type { MissionDef, MissionGoal, MissionReward } from "./missions";
import { HERB } from "./potions";
import { stages } from "./stages";

// Catálogo de misiones por capítulo de la campaña (ids "cNN-…"). Las originales siguen en missions.ts.
// Sin etiqueta = hecho o escena de la novela; las marcadas [A] (approx) son aproximaciones propias (desafíos, metas de progreso, farmeos).
// Las recompensas escalan con el capítulo (ver helpers): los tardíos pagan sumas mucho mayores.
const BASE_SOULS = [60, 100, 160, 260, 380, 600, 1100, 1500, 2000, 3500, 5000, 6500, 8500, 11000, 15000, 20000, 28000];
const souls = (ch: number, k = 1) => Math.round((BASE_SOULS[ch - 1] * k) / 10) * 10;
const magi = (ch: number, k = 1) => Math.round((BASE_SOULS[ch - 1] * k) / 20) * 10;
const pts = (ch: number, k = 1) => Math.max(2, Math.round(ch * 1.2 * k));
const axp = (ch: number, k = 1) => Math.round((120 * 1.33 ** (ch - 1) * k) / 10) * 10;

const AUTO_APPROX = new Set<MissionGoal["type"]>(["clearNoPotion", "clearFast", "bestiary", "upgrade", "level", "skills", "building", "deliver", "evolution"]);
const m = (ch: number, id: string, title: string, description: string, goal: MissionGoal, reward: MissionReward, requiresStageId?: string, o: { a?: boolean; lv?: number } = {}): MissionDef => {
  const approx = o.a ?? AUTO_APPROX.has(goal.type);
  return { id: `c${String(ch).padStart(2, "0")}-${id}`, title, description, chapter: ch, goal, reward, ...(requiresStageId ? { requiresStageId } : {}), ...(o.lv ? { minLevel: o.lv } : {}), ...(approx ? { approx: true } : {}) };
};
const kill = (enemyId: string, count: number): MissionGoal => ({ type: "kill", enemyId, count });
const clear = (stageId: string): MissionGoal => ({ type: "clear", stageId });
const noPotion = (stageId: string): MissionGoal => ({ type: "clearNoPotion", stageId });
const fast = (stageId: string, seconds: number): MissionGoal => ({ type: "clearFast", stageId, seconds });
const deliver = (material: string, count: number): MissionGoal => ({ type: "deliver", material, count });
const owns = (itemId: string): MissionGoal => ({ type: "owns", itemId });
const ally = (defId: string): MissionGoal => ({ type: "ally", count: 1, defId });
const allies = (count: number): MissionGoal => ({ type: "ally", count });
const level = (n: number): MissionGoal => ({ type: "level", level: n });
const upgrade = (n: number): MissionGoal => ({ type: "upgrade", level: n });
const building = (buildingId: string, n: number): MissionGoal => ({ type: "building", buildingId, level: n });

// Especies del capítulo que se pueden derrotar de verdad (en etapas de "derrotar a todos", no sobrevivir/huir).
const defeatable = (ch: number): string[] => [...new Set(stages.filter((stage) => stage.chapter === ch && (!stage.objective || stage.objective.type === "defeat")).flatMap((stage) => stage.waves.map((wave) => wave.enemyId)))];
const lastStage = (ch: number): string => stages.filter((stage) => stage.chapter === ch).at(-1)!.id;
const bestiary = (ch: number, name: string, reward: MissionReward): MissionDef => {
  const enemyIds = defeatable(ch);
  return m(ch, "bestiary", `Bestiario: ${name}`, `Registra en el Bestiario todas las especies del capítulo que se pueden derrotar (${enemyIds.length}).`, { type: "bestiary", enemyIds, count: enemyIds.length }, reward, lastStage(ch));
};
const fresh = (ch: number) => ({ souls: souls(ch, 0.5), magicules: magi(ch, 0.5) });

export const missionCatalog: MissionDef[] = [
  // 1 · Cueva de Jura
  m(1, "no-potion-cave", "Primeros pasos sin pociones", "Sal de la Cueva de Jura sin beber ninguna poción.", noPotion("jura-cave"), { souls: souls(1, 0.7), potions: { "potion-hp-low": 2 } }),
  m(1, "gel-sea", "Mar de gel", "Los slimes no paran de brotar: derrota a 40.", kill("common-slime", 40), { souls: souls(1, 0.8), items: { "slime-gel-charm": 1 } }),
  m(1, "silk-for-rimuru", "Seda para la ropa de Rimuru", "Reúne 8 sedas de araña y entrégalas.", deliver("Seda de Araña", 8), { items: { "spider-silk-cloak": 1 }, ...fresh(1) }, "jura-spider-den"),
  m(1, "ancient-serpent", "La Serpiente Ancestral", "Acaba con 3 serpientes negras ancestrales.", kill("black-serpent", 3), { souls: souls(1, 1.5), items: { "serpent-fang-ring": 1 } }, "jura-snake-pit"),
  m(1, "veldora-meeting", "Encuentro con Veldora", "Aguanta en la cámara sellada del Dragón de la Tormenta.", clear("jura-veldora-seal"), { souls: souls(1, 2), attributePoints: pts(1), materials: { "Veneno de Serpiente": 2 } }, "jura-snake-pit"),
  m(1, "giant-spider", "Madriguera de la Araña Negra Gigante", "Derrota a la Araña Negra Gigante.", kill("giant-black-spider", 1), { souls: souls(1, 3), fragments: { "shadow-striker": 1 }, items: { "black-spider-fang": 1 } }, "jura-veldora-seal"),
  m(1, "fast-bats", "Relámpago en el nido", "Limpia el Nido de Murciélagos en menos de 90 segundos.", fast("jura-bat-nest", 90), { souls: souls(1, 1), potions: { "potion-hp-low": 2 } }, "jura-cave"),
  bestiary(1, "Cueva de Jura", { souls: souls(1, 1.2), potions: { "potion-hp-low": 3 } }),

  // 2 · Bosque de Jura
  m(2, "defend-goblins", "Defiende la aldea goblin", "Resiste a la manada de lobos que ataca la aldea.", clear("jura-goblin-rescue"), { souls: souls(2, 2), allyXp: axp(2), materials: { "Oreja Goblin": 4 } }, "jura-goblin-village"),
  m(2, "name-gobta", "Nombra a Gobta", "El goblin más animoso quiere un nombre. Nómbralo.", ally("gobta"), { souls: souls(2, 1.2), allyXp: axp(2, 1.5), materials: { "Oreja Goblin": 5 } }, "jura-goblin-village"),
  m(2, "moth-dust", "Polvo de polilla para el herrero", "Reúne 8 polvos de polilla y entrégalos.", deliver("Polvo de Polilla", 8), { items: { "moth-scale-charm": 1 }, ...fresh(2) }, "jura-moth-glade"),
  m(2, "alpha-rabbits", "Cacería de conejos cornudos", "Derrota a 3 conejos cornudos alfa.", kill("horn-rabbit-alpha", 3), { souls: souls(2, 1), items: { "horned-rabbit-boots": 1 } }, "jura-horn-hunt"),
  m(2, "beetle-shells", "Corazas de la selva", "Rompe la coraza de 20 escarabajos acorazados.", kill("armored-beetle", 20), { souls: souls(2, 1), items: { "beetle-carapace": 1 }, fragments: { "body-armor": 1 } }, "jura-moth-glade", { a: true }),
  m(2, "forest-no-potion", "El bosque, sin pociones", "Despeja la Aldea Goblin sin beber pociones.", noPotion("jura-goblin-village"), { souls: souls(2, 1.2), potions: { "potion-hp-low": 3 }, materials: { [HERB]: 3 } }, "jura-horn-hunt"),
  m(2, "hobgoblin-drill", "Entrenamiento hobgoblin", "Derrota a 15 hobgoblins.", kill("hobgoblin", 15), { souls: souls(2, 1.4), items: { "hobgoblin-cleaver": 1 } }, "jura-goblin-village", { a: true }),
  bestiary(2, "Bosque de Jura", { souls: souls(2, 1.2), potions: { "potion-hp-low": 3 }, materials: { [HERB]: 4 } }),

  // 3 · Líder Lobo y Ranga
  m(3, "night-siege", "Sobrevive al asedio nocturno", "Defiende la aldea durante la noche de los lobos.", clear("jura-wolf-night"), { souls: souls(3, 1.5), potions: { "potion-hp-mid": 2 } }, "jura-wolf-tracks"),
  m(3, "name-ranga", "Nombra a Ranga", "El hijo del Líder Lobo te jura lealtad. Dale un nombre.", ally("ranga"), { souls: souls(3, 1.5), allyXp: axp(3, 1.5), materials: { "Colmillo de Lobo": 3 } }, "jura-wolf-lair"),
  m(3, "wolf-pelts", "Pieles para los hermanos", "Reúne 12 pieles de lobo y entrégalas.", deliver("Piel de Lobo", 12), { items: { "wolf-fang-dagger": 1 }, ...fresh(3) }, "jura-wolf-pack"),
  m(3, "howler-ridge", "Rastro de los Colmillos", "Sigue el rastro de la manada: derrota a 12 lobos acechadores.", kill("wolf-stalker", 12), { souls: souls(3, 1.2), fragments: { "wind-transform": 1 } }, "jura-wolf-tracks", { a: true }),
  m(3, "dwargon-road", "Rumbo a Dwargon", "Cruza el camino a Dwargon sin ser alcanzado.", clear("jura-dwargon-road"), { souls: souls(3, 1.8), items: { "black-ray-talisman": 1 }, attributePoints: pts(3) }, "jura-wolf-lair"),
  m(3, "council-2", "Una Sala del Consejo mayor", "Mejora la Sala del Consejo al nivel 2.", building("council-hall", 2), { souls: souls(3, 1), allyXp: axp(3) }, "jura-wolf-ridge"),
  bestiary(3, "Líder Lobo y Ranga", { souls: souls(3, 1.2), potions: { "potion-hp-mid": 2 } }),

  // 4 · Dwargon y Shizu
  m(4, "tavern-brawl", "Riña en la taberna de Dwargon", "Echa a 10 pendencieros de la taberna.", kill("dwargon-ruffian", 10), { souls: souls(4, 1), items: { "kaijin-magisteel-katana": 1 } }, "jura-dwargon-road", { a: true }),
  m(4, "shizu-flames", "Las llamas de Shizu", "Sobrevive a las llamas de Ifrit que consumen a Shizu.", clear("shizu-flames"), { souls: souls(4, 2), allyXp: axp(4), potions: { "potion-antidote": 2 }, fragments: { "fire-resistance": 1 } }, "jura-scorched-ruins"),
  m(4, "craft-bone-armor", "Fabrica una Armadura de Hueso", "Forja la Armadura de Hueso Reforzada.", owns("crafted-bone-armor"), { souls: souls(4, 1), materials: { "Hueso Antiguo": 6 } }, "dwargon-tunnels"),
  m(4, "tunnel-bones", "Huesos del túnel", "Reúne 15 huesos antiguos y entrégalos.", deliver("Hueso Antiguo", 15), { souls: souls(4, 1.2), items: { "bone-plate": 1 } }, "dwargon-tunnels"),
  m(4, "ifrit-no-potion", "Ifrit sin pociones", "Derrota a Ifrit sin beber una sola poción.", noPotion("jura-ifrit-cavern"), { souls: souls(4, 3), items: { "legend-shizu-mask": 1 }, attributePoints: pts(4) }, "shizu-flames"),
  m(4, "wisp-ashes", "Ruinas Calcinadas", "Despeja las ruinas calcinadas: derrota a 15 ogros.", kill("ogre", 15), { souls: souls(4, 1.3), materials: { "Núcleo Ígneo": 1 } }, "shizu-flames", { a: true }),
  m(4, "level-12", "Listo para la evolución", "Alcanza el nivel 12.", level(12), { souls: souls(4, 1), attributePoints: pts(4) }, undefined, { lv: 8 }),
  bestiary(4, "Dwargon y Shizu", { souls: souls(4, 1.2), potions: { "potion-hp-mid": 2, "potion-antidote": 1 } }),

  // 5 · Ogros y Desastre Orco I
  m(5, "ogre-survivors", "Los supervivientes ogros", "Acaba con los hobgoblins y ogros que arrasan la aldea.", clear("jura-ogre-village"), { souls: souls(5, 1.5), allyXp: axp(5), materials: { "Cuerno de Ogro": 3 } }, "jura-ifrit-cavern"),
  m(5, "name-benimaru", "Nombra a Benimaru", "El príncipe ogro acepta un nombre de Rimuru.", ally("benimaru"), { souls: souls(5, 1.4), allyXp: axp(5, 1.5), items: { "ogre-club": 1 } }, "jura-ogre-village"),
  m(5, "name-shuna", "Nombra a Shuna", "La princesa ogro también merece un nombre.", ally("shuna"), { souls: souls(5, 1.2), allyXp: axp(5, 1.2), potions: { "potion-hp-mid": 3 }, materials: { [HERB]: 4 } }, "jura-ogre-village"),
  m(5, "name-shion", "Nombra a Shion", "La guardiana de Benimaru se une a Tempest.", ally("shion"), { souls: souls(5, 1.2), allyXp: axp(5, 1.2), magicules: magi(5, 1) }, "jura-ogre-village"),
  m(5, "name-souei", "Nombra a Souei", "El espía del clan, silencioso y letal.", ally("souei"), { souls: souls(5, 1.2), allyXp: axp(5, 1.2), fragments: { "shadow-striker": 1 } }, "jura-ogre-village"),
  m(5, "shaman-shrine", "Santuario del Chamán Ogro", "Derrota a 10 chamanes ogro.", kill("ogre-shaman", 10), { souls: souls(5, 1.3), items: { "ogre-club": 1 } }, "jura-ogre-raid", { a: true }),
  m(5, "orc-vanguard", "Frena la vanguardia orca", "Derrota a 30 soldados orco.", kill("orc-soldier", 30), { souls: souls(5, 1.4), materials: { "Piel de Orc": 6 } }, "jura-orc-scouts"),
  m(5, "river-no-potion", "Emboscada en el río, sin pociones", "Supera la emboscada orca sin beber pociones.", noPotion("jura-orc-ambush"), { souls: souls(5, 2), potions: { "potion-hp-mid": 2 } }, "jura-orc-scouts"),
  m(5, "treyni-grove", "La arboleda de Treyni", "Resiste en la arboleda de la dríada.", clear("jura-treyni-grove"), { souls: souls(5, 2), attributePoints: pts(5), fragments: { "spirit-communication": 1 } }, "jura-orc-ambush"),
  m(5, "ogre-horns", "Cuernos para el martillo", "Reúne 15 cuernos de ogro y entrégalos.", deliver("Cuerno de Ogro", 15), { items: { "crafted-guardian-hammer": 1 }, ...fresh(5) }, "jura-ogre-raid"),
  m(5, "forge-2", "La Forja crece", "Mejora la Forja al nivel 2.", building("forge", 2), { souls: souls(5, 1.2), materials: { "Insignia Orca": 3 } }, "jura-ogre-shrine"),
  bestiary(5, "Ogros y Desastre Orco I", { souls: souls(5, 1.2), potions: { "potion-hp-mid": 3 } }),

  // 6 · Desastre Orco II
  m(6, "lizard-alliance", "Alianza con los Lizardman", "Gana la confianza de los Lizardman en la fortaleza.", clear("jura-lizard-chief"), { souls: souls(6, 1.5), allyXp: axp(6), items: { "gabil-trident": 1 } }, "jura-lizard-fortress"),
  m(6, "name-gabil", "Nombra a Gabil", "El comandante lizardman se une a Tempest.", ally("gabil"), { souls: souls(6, 1.2), allyXp: axp(6, 1.5), materials: { "Escama Lizardman": 5 } }, "jura-lizard-chief"),
  m(6, "name-hakurou", "Nombra a Hakurou", "El viejo maestro de armas del clan ogro.", ally("hakurou"), { souls: souls(6, 1.2), allyXp: axp(6, 1.5), fragments: { "martial-master": 1 } }, "jura-orc-land"),
  m(6, "name-kurobe", "Nombra a Kurobe", "El herrero del clan ogro se instala en la forja.", ally("kurobe"), { souls: souls(6, 1.2), allyXp: axp(6, 1.5), materials: { "Núcleo Ígneo": 1 } }, "jura-orc-land"),
  m(6, "orc-general", "El Orc General", "Derrota al Orc General en su tienda.", kill("orc-general", 1), { souls: souls(6, 2.5), items: { "orc-general-blade": 1 }, attributePoints: pts(6) }, "jura-orc-war-camp"),
  m(6, "orc-lord", "Geld, el Orc Lord", "Acaba con el Orc Lord y su Hambre insaciable.", kill("geld", 1), { souls: souls(6, 4), items: { "orc-lord-armor": 1 }, attributePoints: pts(6, 2), materials: { "Núcleo de Orc Lord": 2 } }, "jura-orc-general"),
  m(6, "gabil-no-potion", "Gabil sin pociones", "Derrota a Gabil sin beber pociones.", noPotion("jura-lizard-chief"), { souls: souls(6, 2), potions: { "potion-hp-mid": 3 } }, "jura-lizard-fortress"),
  m(6, "orc-insignias", "Insignias de la horda", "Reúne 12 insignias orcas y entrégalas.", deliver("Insignia Orca", 12), { souls: souls(6, 1.2), items: { "officer-insignia": 1 } }, "jura-orc-vanguard"),
  m(6, "fast-vanguard", "Contra el reloj en la vanguardia", "Derrota a la Vanguardia Orca en menos de 150 segundos.", fast("jura-orc-vanguard", 150), { souls: souls(6, 1.6), potions: { "potion-hp-high": 1 } }, "jura-orc-land"),
  m(6, "first-evolution", "Tu primera evolución", "Evoluciona tu raza por primera vez.", { type: "evolution", count: 1 }, { souls: souls(6, 2), attributePoints: pts(6), fragments: { "great-sage": 1 } }, "jura-orc-lord"),
  bestiary(6, "Desastre Orco II", { souls: souls(6, 1.5), potions: { "potion-hp-high": 2 } }),

  // 7 · Alianza de Jura, Milim y Caribdis
  m(7, "gazel-trial", "La prueba del Rey Héroe", "Sobrevive a la prueba de Gazel Dwargo.", clear("gazel-trial"), { souls: souls(7, 2), items: { "legend-gazel-armor": 1 }, attributePoints: pts(7) }, "jura-orc-lord"),
  m(7, "gazel-no-potion", "Gazel sin pociones", "Aguanta la prueba de Gazel sin beber pociones.", noPotion("gazel-trial"), { souls: souls(7, 2), potions: { "potion-hp-high": 2 } }, "jura-orc-lord"),
  m(7, "carrion-plains", "Las llanuras de Carrion", "Derrota a 30 guerreros bestia.", kill("beastman-warrior", 30), { souls: souls(7, 1), materials: { "Garra de Bestia": 6 } }, "gazel-trial", { a: true }),
  m(7, "carrion-feathers", "Plumas al viento", "Reúne 15 plumas de Carrion y entrégalas.", deliver("Pluma de Carrion", 15), { items: { "crafted-carrion-feather": 1 }, ...fresh(7) }, "carrion-plains"),
  m(7, "beast-kin", "Los hombres bestia se unen", "Recluta a un guerrero bestia de Carrion.", { type: "ally", count: 1, defId: "beastman-kin" }, { souls: souls(7, 1.2), allyXp: axp(7, 1.5) }, "carrion-plains", { a: true }),
  m(7, "phobio", "Phobio, el Leopardo Negro", "Derrota al Tres Brazos de Carrion en su tienda.", kill("phobio", 1), { souls: souls(7, 2.5), materials: { "Colmillo de Phobio": 1 }, attributePoints: pts(7) }, "carrion-warband"),
  m(7, "clown-pair", "Los bufones de Clayman", "Derrota a 8 bufones de Tear.", kill("tear-clown", 8), { souls: souls(7, 1.5), fragments: { murderer: 1 } }, "carrion-phobio"),
  m(7, "megalodon-coast", "Costa de los megalodontes", "Derrota a 20 megalodontes.", kill("megalodon", 20), { souls: souls(7, 1.5), materials: { "Garra de Bestia": 8 } }, "tempest-clowns", { a: true }),
  m(7, "charybdis", "Caribdis", "Resiste las fauces del monstruo de Caribdis.", clear("charybdis-maw"), { souls: souls(7, 3), magicules: magi(7, 2), attributePoints: pts(7, 1.5) }, "charybdis-sea"),
  m(7, "craft-phantom", "Forja la Hoja Fantasma", "Fabrica la Hoja Fantasma con el colmillo de Phobio.", owns("crafted-phantom-blade"), { souls: souls(7, 2), attributePoints: pts(7) }, "carrion-phobio"),
  m(7, "level-22", "Fuerza de Rey Demonio", "Alcanza el nivel 22.", level(22), { souls: souls(7, 1.5), attributePoints: pts(7) }, undefined, { lv: 18 }),
  bestiary(7, "Alianza de Jura", { souls: souls(7, 1.5), potions: { "potion-hp-high": 2 } }),

  // 8 · Blumund y los niños invocados
  m(8, "blumund-road", "Camino de Blumund", "Derrota a 25 soldados de Falmuth en el camino.", kill("falmuth-soldier", 25), { souls: souls(8, 1), materials: { "Insignia de Falmuth": 6 } }, "charybdis-maw", { a: true }),
  m(8, "guild-brawlers", "Gremio de Aventureros", "Derrota a 15 matones del gremio.", kill("guild-brawler", 15), { souls: souls(8, 1), potions: { "potion-hp-mid": 3 } }, "blumund-highway", { a: true }),
  m(8, "kabal-challenge", "El reto de Kabal", "Derrota a Kabal, el líder de aventureros.", kill("kabal", 3), { souls: souls(8, 1.5), materials: { "Placa de Acero Sagrado": 3 } }, "blumund-guild"),
  m(8, "shizus-children", "Rescata a los hijos de Shizu", "Salva a los niños invocados de la corrupción.", clear("blumund-children"), { souls: souls(8, 2.5), attributePoints: pts(8), allyXp: axp(8, 2) }, "blumund-kabal"),
  m(8, "ramiris-trial", "La prueba de Ramiris", "Supera la prueba de los espíritus guardianes.", clear("ramiris-trial"), { souls: souls(8, 2.5), items: { "crafted-sacred-plate": 1 }, fragments: { "spirit-communication": 2 } }, "ramiris-abode"),
  m(8, "ramiris-no-potion", "Ramiris sin pociones", "Despeja la Morada de los Espíritus sin pociones.", noPotion("ramiris-abode"), { souls: souls(8, 2), potions: { "potion-hp-high": 3 } }, "blumund-children"),
  m(8, "craft-sacred-plate", "Fabrica la Placa de Acero Sagrado", "Forja la armadura de acero sagrado de Falmuth.", owns("crafted-sacred-plate"), { souls: souls(8, 1.5), materials: { "Placa de Acero Sagrado": 2 } }, "blumund-kabal"),
  m(8, "growing-city", "Una ciudad de aliados", "Ten 6 aliados en Tempest.", allies(6), { souls: souls(8, 1.5), allyXp: axp(8, 2), magicules: magi(8, 1) }, "blumund-highway"),
  m(8, "upgrade-3", "Equipo bien afilado", "Mejora un objeto a +3.", upgrade(3), { souls: souls(8, 1.5), materials: { "Insignia de Falmuth": 5 } }, "blumund-guild"),
  m(8, "garden-2", "Huerto de Tempest", "Mejora el Huerto al nivel 2.", building("garden", 2), { souls: souls(8, 1), potions: { "potion-hp-high": 2 }, materials: { [HERB]: 6 } }, "blumund-guild"),
  bestiary(8, "Blumund", { souls: souls(8, 1.5), potions: { "potion-hp-high": 2 } }),

  // 9 · Día de la Ruina: Falmuth
  m(9, "anti-magic-barrier", "Barrera anti-magia", "Aguanta bajo la barrera anti-magia de Falmuth.", clear("falmuth-barrier"), { souls: souls(9, 1.5), attributePoints: pts(9) }, "ramiris-trial"),
  m(9, "falmuth-knights", "Caballeros de Falmuth", "Derrota a 25 caballeros de Falmuth.", kill("falmuth-knight", 25), { souls: souls(9, 1.3), materials: { "Placa de Acero Sagrado": 6 } }, "falmuth-border", { a: true }),
  m(9, "silence-mages", "Magos silenciados", "Derrota a 20 magos de Falmuth.", kill("falmuth-mage", 20), { souls: souls(9, 1.2), fragments: { "magic-resistance": 1 } }, "falmuth-barrier", { a: true }),
  m(9, "hinata-ambush", "Sobrevive a la emboscada de Hinata", "Escapa de la espada de la Santa Caballera.", clear("falmuth-ambush"), { souls: souls(9, 2.5), potions: { "potion-hp-high": 3 }, attributePoints: pts(9, 1.5) }, "falmuth-fort"),
  m(9, "day-of-ruin", "El Día de la Ruina", "Defiende Tempest arrasada y resiste el ataque.", clear("falmuth-razed"), { souls: souls(9, 2.5), magicules: magi(9, 2), allyXp: axp(9, 1.5) }, "falmuth-ambush"),
  m(9, "falmuth-commander", "El Comandante de Falmuth", "Derrota al Comandante de Falmuth.", kill("falmuth-commander", 1), { souls: souls(9, 3), materials: { "Sello del Comandante": 1 }, attributePoints: pts(9, 1.5) }, "falmuth-razed"),
  m(9, "craft-commander-seal", "Fabrica el Sello del Comandante", "Funde el sello del comandante en un accesorio.", owns("crafted-commander-seal"), { souls: souls(9, 1.8), materials: { "Insignia de Falmuth": 8 } }, "falmuth-razed"),
  m(9, "border-no-potion", "El paso fronterizo, sin pociones", "Supera el Paso Fronterizo sin pociones.", noPotion("falmuth-border"), { souls: souls(9, 1.8), potions: { "potion-hp-high": 2 } }, "falmuth-barrier"),
  m(9, "fast-fort", "Contra el reloj en el fuerte", "Toma el Fuerte Invadido en menos de 200 segundos.", fast("falmuth-fort", 200), { souls: souls(9, 1.8), potions: { "potion-hp-high": 2 } }, "falmuth-border"),
  m(9, "level-28", "Salto de poder", "Alcanza el nivel 28.", level(28), { souls: souls(9, 1.5), attributePoints: pts(9) }, undefined, { lv: 24 }),
  bestiary(9, "Día de la Ruina", { souls: souls(9, 1.5), potions: { "potion-hp-high": 3 } }),

  // 10 · Eurazania y Walpurgis
  m(10, "defend-eurazania", "Defiende Eurazania", "Derrota a 30 Fieles del Dragón.", kill("dragon-faithful", 30), { souls: souls(10, 1.2), materials: { "Insignia de Falmuth": 8 } }, "falmuth-commander", { a: true }),
  m(10, "yamza", "Yamza y los Fieles del Dragón", "Derrota al caudillo Yamza.", kill("yamza", 1), { souls: souls(10, 1.5), items: { "curse-sword": 1 } }, "carrillon-plains"),
  m(10, "adalmann", "Adalmann, el Sabio Caído", "Derrota al Sabio Caído.", kill("adalmann", 1), { souls: souls(10, 2.5), materials: { "Cristal Maldito": 3 }, attributePoints: pts(10) }, "carrillon-citadel"),
  m(10, "defend-walpurgis", "Defiende Tempest en Walpurgis", "Resiste el ataque de Milim durante el banquete.", clear("walpurgis-milim"), { souls: souls(10, 3), magicules: magi(10, 2), attributePoints: pts(10, 1.5) }, "walpurgis-gates"),
  m(10, "five-fingers", "Los Cinco Dedos", "Derrota a 20 hechiceros de hilos.", kill("clayman-sorcerer", 20), { souls: souls(10, 1.5), fragments: { "great-sage": 2 } }, "walpurgis-milim", { a: true }),
  m(10, "clayman", "La caída de Clayman", "Derrota a Clayman, Rey Demonio Titiritero.", kill("clayman", 1), { souls: souls(10, 3), items: { "legend-clayman-strings": 1 }, materials: { "Corona de Clayman": 1 } }, "walpurgis-hall"),
  m(10, "name-diablo", "Nombra a Diablo", "El demonio primordial acepta servir a Rimuru.", ally("diablo"), { souls: souls(10, 2), allyXp: axp(10, 2), magicules: magi(10, 1.5) }, "walpurgis-clayman"),
  m(10, "false-luminus", "Roy Valentine, el falso Luminus", "Derrota al sustituto de Luminus.", kill("roy-substitute", 1), { souls: souls(10, 3.5), items: { "legend-roy-fang": 1 }, attributePoints: pts(10, 1.5) }, "walpurgis-clayman"),
  m(10, "gates-no-potion", "Las puertas, sin pociones", "Cruza las Puertas del Banquete sin pociones.", noPotion("walpurgis-gates"), { souls: souls(10, 2), potions: { "potion-hp-high": 3 } }, "carrillon-throne"),
  m(10, "workshop-2", "Taller de habilidades", "Mejora el Taller de Habilidades al nivel 2.", building("skill-workshop", 2), { souls: souls(10, 1.5), fragments: { analyst: 2 } }, "carrillon-citadel"),
  bestiary(10, "Eurazania y Walpurgis", { souls: souls(10, 1.5), potions: { "potion-hp-high": 3 } }),

  // 11 · Hinata y la Iglesia
  m(11, "crusade-vanguard", "Vanguardia de la Cruzada", "Derrota a 30 paladines de la Santa Iglesia.", kill("church-paladin", 30), { souls: souls(11, 1.2), materials: { "Sello Sagrado": 6 } }, "ruminas-roy", { a: true }),
  m(11, "exorcists", "Exorcistas de la Iglesia", "Derrota a 25 exorcistas.", kill("church-exorcist", 25), { souls: souls(11, 1.2), materials: { "Agua Bendita": 6 } }, "crusade-vanguard", { a: true }),
  m(11, "survive-hinata", "Sobrevive a Hinata", "Aguanta el duelo con la Santa Caballera.", clear("crusade-hinata"), { souls: souls(11, 3), items: { "dragon-buster": 1 }, attributePoints: pts(11, 1.5) }, "crusade-leaders"),
  m(11, "name-testarossa", "Nombra a Testarossa", "La demonio primordial se une a Tempest.", ally("testarossa"), { souls: souls(11, 2), allyXp: axp(11, 2), magicules: magi(11, 1.5) }, "crusade-hinata"),
  m(11, "name-ultima", "Nombra a Ultima", "La demonio de la Luz se une a Tempest.", ally("ultima"), { souls: souls(11, 2), allyXp: axp(11, 2), magicules: magi(11, 1.5) }, "crusade-hinata"),
  m(11, "edward-sages", "Edward y los Sabios", "Derrota a 5 sabios de Edward.", kill("edward-sage", 5), { souls: souls(11, 1.5), fragments: { analyst: 2 } }, "crusade-hinata", { a: true }),
  m(11, "night-garden", "El Jardín de la Noche", "Derrota a 25 sombras de Luminus.", kill("night-shade", 25), { souls: souls(11, 1.3), materials: { "Esencia Nocturna": 5 } }, "crusade-edward", { a: true }),
  m(11, "luminus-throne", "Luminus Valentine", "Resiste ante la Reina de la Noche.", clear("luminus-queen"), { souls: souls(11, 3.5), items: { "legend-luminus-scepter": 1 }, attributePoints: pts(11, 2) }, "luminus-hall"),
  m(11, "name-hinata", "Nombra a Hinata", "La Santa Caballera se une a Tempest.", ally("hinata"), { souls: souls(11, 2.5), allyXp: axp(11, 2.5), magicules: magi(11, 2) }, "luminus-garden"),
  m(11, "inquisition-no-potion", "La Inquisición, sin pociones", "Despeja el Tribunal de la Inquisición sin pociones.", noPotion("crusade-inquisition"), { souls: souls(11, 2), potions: { "potion-hp-high": 4 } }, "crusade-vanguard"),
  m(11, "fast-vanguard-11", "Contra el reloj en la Cruzada", "Derrota a la Vanguardia de la Cruzada en menos de 200 segundos.", fast("crusade-vanguard", 200), { souls: souls(11, 1.8), potions: { "potion-hp-high": 3 } }, "ruminas-roy"),
  bestiary(11, "Hinata y la Iglesia", { souls: souls(11, 1.5), potions: { "potion-hp-high": 4 } }),

  // 12 · Festival de Fundación y Torneo
  m(12, "festival-prep", "Preparativos del Festival", "Derrota a 30 guardianes bestia de Carrillon.", kill("carrillon-guard", 30), { souls: souls(12, 1.2), materials: { "Melena de Carrillon": 5 } }, "luminus-queen", { a: true }),
  m(12, "elite-quartet", "El Cuarteto Élite", "Derrota a 20 garras aladas de Carrillon.", kill("carrillon-talon", 20), { souls: souls(12, 1.3), materials: { "Pluma Real": 4 } }, "festival-prep", { a: true }),
  m(12, "gobta-semifinal", "Semifinal contra Gobta", "Derrota a Gobta en el torneo.", kill("gobta-champion", 4), { souls: souls(12, 1.8), items: { "gobta-kodachi": 1 } }, "tournament-quartet"),
  m(12, "financial-sabotage", "Sabotaje financiero", "Resiste el sabotaje al Festival de Fundación.", clear("festival-sabotage"), { souls: souls(12, 2.5), magicules: magi(12, 2), attributePoints: pts(12) }, "tournament-gobta"),
  m(12, "masayuki-final", "Final contra Masayuki", "Gana la final del torneo contra el Héroe Masayuki.", kill("masayuki", 1), { souls: souls(12, 3.5), items: { "legend-sage-grimoire": 1 }, attributePoints: pts(12, 1.5) }, "festival-sabotage"),
  m(12, "tournament-no-potion", "El torneo, sin pociones", "Gana el Cuarteto Élite sin pociones.", noPotion("tournament-quartet"), { souls: souls(12, 2), potions: { "potion-hp-high": 4 } }, "festival-prep"),
  m(12, "fast-gobta", "Contra el reloj ante Gobta", "Derrota a Gobta y los suyos en menos de 150 segundos.", fast("tournament-gobta", 150), { souls: souls(12, 1.8), potions: { "potion-hp-high": 3 } }, "tournament-quartet"),
  m(12, "level-40", "Campeón del Torneo", "Alcanza el nivel 40.", level(40), { souls: souls(12, 1.5), attributePoints: pts(12) }, undefined, { lv: 36 }),
  m(12, "upgrade-6", "Maestro de la forja", "Mejora un objeto a +6.", upgrade(6), { souls: souls(12, 2), materials: { "Corona Dorada": 1 } }, "tournament-quartet"),
  m(12, "skills-12", "Colección de habilidades", "Posee 12 habilidades.", { type: "skills", count: 12 }, { souls: souls(12, 1.5), fragments: { predator: 2 } }, "festival-prep"),
  bestiary(12, "Festival de Fundación", { souls: souls(12, 1.5), potions: { "potion-hp-high": 4 } }),

  // 13 · Laberinto de Veldora
  m(13, "labyrinth-opening", "Apertura del Laberinto", "Resiste la inauguración del Laberinto de Veldora.", clear("labyrinth-opening"), { souls: souls(13, 1.5), magicules: magi(13, 1) }, "tournament-masayuki"),
  m(13, "stone-golems", "Gólems de piedra", "Derrota a 25 gólems del Laberinto.", kill("labyrinth-golem", 25), { souls: souls(13, 1.3), materials: { "Fragmento de Piedra Mágica": 8 } }, "labyrinth-opening", { a: true }),
  m(13, "weavers", "Tejedoras del Laberinto", "Derrota a 20 tejedoras.", kill("labyrinth-weaver", 20), { souls: souls(13, 1.3), materials: { "Quitina del Laberinto": 8 } }, "labyrinth-opening", { a: true }),
  m(13, "skeleton-knights", "Caballeros esqueleto", "Derrota a 25 caballeros esqueleto.", kill("labyrinth-knight", 25), { souls: souls(13, 1.5), fragments: { guardian: 2 } }, "labyrinth-halls", { a: true }),
  m(13, "apito", "Apito, Reina Avispa", "Derrota a Apito en los pisos del Laberinto.", kill("apito", 1), { souls: souls(13, 3), materials: { "Núcleo de Zegion": 1 }, attributePoints: pts(13) }, "labyrinth-depths"),
  m(13, "zegion", "Zegion, Rey Insecto", "Derrota al Rey Insecto.", kill("zegion", 1), { souls: souls(13, 3.5), items: { "crafted-zegion-crown": 1 }, attributePoints: pts(13, 1.5) }, "labyrinth-wardens"),
  m(13, "veldora-guardian", "Veldora, guardián del Laberinto", "Resiste ante el Dragón de la Tormenta.", clear("labyrinth-veldora"), { souls: souls(13, 4), attributePoints: pts(13, 2), items: { "crafted-labyrinth-staff": 1 } }, "labyrinth-zegion"),
  m(13, "craft-golem-bulwark", "Fabrica el Baluarte de Gólem", "Forja el Baluarte de Gólem.", owns("crafted-golem-bulwark"), { souls: souls(13, 2), materials: { "Quitina del Laberinto": 4 } }, "labyrinth-halls"),
  m(13, "halls-no-potion", "Las salas, sin pociones", "Despeja las Salas del Laberinto sin pociones.", noPotion("labyrinth-halls"), { souls: souls(13, 2), potions: { "potion-hp-high": 4 } }, "labyrinth-opening"),
  m(13, "fast-halls", "Contra el reloj en las salas", "Despeja las Profundidades en menos de 220 segundos.", fast("labyrinth-depths", 220), { souls: souls(13, 1.8), potions: { "potion-hp-high": 3 } }, "labyrinth-halls"),
  m(13, "council-3", "Gran Sala del Consejo", "Mejora la Sala del Consejo al nivel 3.", building("council-hall", 3), { souls: souls(13, 1.5), allyXp: axp(13, 2) }, "labyrinth-halls"),
  bestiary(13, "Laberinto de Veldora", { souls: souls(13, 1.5), potions: { "potion-hp-high": 4 } }),

  // 14 · Consejo de Occidente y Ruminas
  m(14, "council-guards", "La Sala del Consejo de Occidente", "Derrota a 30 guardias del Consejo.", kill("council-guard", 30), { souls: souls(14, 1.2), materials: { "Hebilla Dorada": 6 } }, "labyrinth-veldora", { a: true }),
  m(14, "demon-gunners", "Pistoleros demonio", "Derrota a 25 pistoleros de Leon.", kill("leon-gunner", 25), { souls: souls(14, 1.2), materials: { "Bala Demoníaca": 6 } }, "council-hall", { a: true }),
  m(14, "ruminas-vampires", "Vampiros de Ruminas", "Derrota a 30 vampiros de Ruminas.", kill("ruminas-vampire", 30), { souls: souls(14, 1.3), materials: { "Colmillo de Sangre": 6 } }, "council-hall", { a: true }),
  m(14, "lubelius-concert", "Concierto en Lubelius", "Sobrevive al concierto de Ruminas.", clear("ruminas-concert"), { souls: souls(14, 2.5), magicules: magi(14, 2), attributePoints: pts(14) }, "ruminas-crypt"),
  m(14, "night-templars", "Templarios de la Noche", "Derrota a 25 templarios.", kill("ruminas-templar", 25), { souls: souls(14, 1.5), fragments: { "blood-mist": 1 } }, "ruminas-nave", { a: true }),
  m(14, "leon-cromwell", "Leon Cromwell, Rey Demonio Dorado", "Derrota al Rey Demonio Dorado.", kill("leon", 1), { souls: souls(14, 4), items: { "legend-leon-blade": 1 }, attributePoints: pts(14, 2) }, "leon-court"),
  m(14, "gold-gate-no-potion", "La Puerta de Oro, sin pociones", "Cruza la Puerta de Oro sin pociones.", noPotion("leon-gate"), { souls: souls(14, 2), potions: { "potion-hp-high": 5 } }, "ruminas-concert"),
  m(14, "fast-gate", "Contra el reloj en la Puerta de Oro", "Cruza la Puerta de Oro en menos de 240 segundos.", fast("leon-gate", 240), { souls: souls(14, 1.8), potions: { "potion-hp-high": 4 } }, "ruminas-concert"),
  m(14, "golden-crowns", "Coronas doradas", "Reúne 2 coronas doradas y entrégalas.", deliver("Corona Dorada", 2), { souls: souls(14, 2), items: { "tear-scythe": 1 } }, "leon-court"),
  m(14, "grand-army", "Un ejército de Tempest", "Ten 10 aliados en Tempest.", allies(10), { souls: souls(14, 1.8), allyXp: axp(14, 2), magicules: magi(14, 1.5) }, "council-hall"),
  m(14, "forge-3", "Forja maestra", "Mejora la Forja al nivel 3.", building("forge", 3), { souls: souls(14, 1.5), materials: { "Hebilla Dorada": 4 } }, "ruminas-nave"),
  bestiary(14, "Consejo de Occidente y Ruminas", { souls: souls(14, 1.5), potions: { "potion-hp-high": 5 } }),

  // 15 · Guerra del Imperio
  m(15, "imperial-spies", "Espías imperiales", "Derrota a 40 soldados imperiales.", kill("ludora-trooper", 40), { souls: souls(15, 1.2), materials: { "Placa Imperial": 8 } }, "leon-throne", { a: true }),
  m(15, "magic-armors", "Armaduras Mágicas Imperiales", "Derrota a 25 armaduras mágicas.", kill("ludora-juggernaut", 25), { souls: souls(15, 1.3), materials: { "Núcleo de Maná Imperial": 6 } }, "imperial-spies", { a: true }),
  m(15, "eight-gates", "Las Ocho Puertas Impenetrables", "Derrota a 20 guardianes de las Ocho Puertas.", kill("imperial-gatekeeper", 20), { souls: souls(15, 1.5), items: { "imperial-magic-armor": 1 } }, "ludora-arsenal"),
  m(15, "red-purge", "La Purga Roja", "Resiste la Purga Roja del ejército imperial.", clear("imperial-purge"), { souls: souls(15, 2), attributePoints: pts(15) }, "imperial-gates"),
  m(15, "veldora-velgrynd", "Veldora contra Velgrynd", "Escapa del choque de las dos dragonas.", clear("velgrynd-clash"), { souls: souls(15, 3), magicules: magi(15, 2), potions: { "potion-hp-high": 5 }, attributePoints: pts(15, 1.5) }, "imperial-purge"),
  m(15, "grand-marshal", "El Gran Mariscal", "Derrota al Gran Mariscal Imperial.", kill("ludora-marshal", 1), { souls: souls(15, 4), items: { "legend-marshal-star": 1 }, attributePoints: pts(15, 2) }, "velgrynd-clash"),
  m(15, "outpost-no-potion", "El puesto imperial, sin pociones", "Toma el Puesto Imperial sin pociones.", noPotion("ludora-outpost"), { souls: souls(15, 2), potions: { "potion-hp-high": 5 } }, "imperial-spies"),
  m(15, "fast-arsenal", "Contra el reloj en el Arsenal", "Toma el Arsenal Mágico en menos de 260 segundos.", fast("ludora-arsenal", 260), { souls: souls(15, 1.8), potions: { "potion-hp-high": 4 } }, "ludora-outpost"),
  m(15, "craft-benimaru-katana", "La katana de Benimaru", "Forja la Katana de Benimaru en alta forja.", owns("legend-benimaru-katana"), { souls: souls(15, 2), fragments: { "fire-resistance": 3 } }, "ludora-outpost"),
  m(15, "upgrade-8", "Forja de guerra", "Mejora un objeto a +8.", upgrade(8), { souls: souls(15, 2), materials: { "Núcleo de Maná Imperial": 4 } }, "ludora-outpost"),
  m(15, "level-50", "Listo para el Imperio", "Alcanza el nivel 50.", level(50), { souls: souls(15, 1.8), attributePoints: pts(15) }, undefined, { lv: 46 }),
  bestiary(15, "Guerra del Imperio", { souls: souls(15, 1.5), potions: { "potion-hp-high": 5 } }),

  // 16 · Guy Crimson, Velzard y los Serafines
  m(16, "crimson-servants", "Servidores Primordiales", "Derrota a 40 servidores de Guy.", kill("crimson-servant", 40), { souls: souls(16, 1.2), materials: { "Ceniza Carmesí": 8 } }, "ludora-marshal", { a: true }),
  m(16, "chaos-archdemons", "Archidemonios del Caos", "Derrota a 30 archidemonios.", kill("crimson-archdemon", 30), { souls: souls(16, 1.4), materials: { "Fragmento del Caos": 5 } }, "guy-gates", { a: true }),
  m(16, "flee-guy", "Huida del Rey Primordial", "Escapa de Guy Crimson.", clear("guy-crimson"), { souls: souls(16, 3), magicules: magi(16, 2), attributePoints: pts(16, 1.5) }, "guy-court"),
  m(16, "eternal-glacier", "El Glaciar Eterno", "Derrota a 30 dragones menores de hielo.", kill("frost-drake", 30), { souls: souls(16, 1.4), materials: { "Escama de Hielo": 8 } }, "guy-crimson", { a: true }),
  m(16, "blizzard-spirits", "Espíritus de la ventisca", "Derrota a 30 espíritus de la ventisca.", kill("ice-spirit", 30), { souls: souls(16, 1.4), materials: { "Cristal de Hielo": 8 } }, "velzard-glacier", { a: true }),
  m(16, "velzard", "Velzard, Dragona de Hielo", "Derrota a la Dragona de Hielo.", kill("velzard", 1), { souls: souls(16, 4), items: { "legend-velzard-heart": 1 }, attributePoints: pts(16, 2) }, "velzard-caverns"),
  m(16, "angel-skirmish", "Primera escaramuza angélica", "Derrota a 40 serafines soldado.", kill("seraph-soldier", 40), { souls: souls(16, 1.8), materials: { "Escama Carmesí": 8 } }, "velzard-lair"),
  m(16, "seraph-captains", "Los capitanes serafín", "Derrota a 15 capitanes serafín.", kill("seraph-captain", 15), { souls: souls(16, 2), fragments: { "regenerative-body": 2 } }, "angel-skirmish"),
  m(16, "court-no-potion", "La Corte Primordial, sin pociones", "Despeja la Corte Primordial sin pociones.", noPotion("guy-court"), { souls: souls(16, 2), potions: { "potion-hp-high": 5 } }, "guy-gates"),
  m(16, "fast-gates", "Contra el reloj en las Puertas del Caos", "Despeja las Puertas del Caos en menos de 260 segundos.", fast("guy-gates", 260), { souls: souls(16, 1.8), potions: { "potion-hp-high": 5 } }, "ludora-marshal"),
  m(16, "level-56", "A las puertas de los dioses", "Alcanza el nivel 56.", level(56), { souls: souls(16, 1.8), attributePoints: pts(16) }, undefined, { lv: 52 }),
  bestiary(16, "Guy, Velzard y los Serafines", { souls: souls(16, 1.5), potions: { "potion-hp-high": 5 } }),

  // 17 · Ira de Milim y el Final
  m(17, "dragon-wastes", "Yermo de Dragones", "Derrota a 40 soldados dragonoides.", kill("dragonoid-soldier", 40), { souls: souls(17, 1.2), materials: { "Escama Carmesí": 10 } }, "angel-captain", { a: true }),
  m(17, "war-wyverns", "Wyverns de guerra", "Derrota a 30 wyverns de guerra.", kill("milim-wyvern", 30), { souls: souls(17, 1.4), materials: { "Ala de Wyvern": 8 } }, "milim-wastes", { a: true }),
  m(17, "milim-wrath", "La Ira de Milim", "Escapa de Milim, Destroyer.", clear("milim-destroyer"), { souls: souls(17, 3), magicules: magi(17, 2), attributePoints: pts(17, 1.5), items: { "legend-milim-gauntlet": 1 } }, "milim-front"),
  m(17, "seraph-arrows", "Lluvia de saetas", "Derrota a 25 arqueros serafín.", kill("seraph-archer", 25), { souls: souls(17, 1.6), fragments: { sniper: 3 } }, "milim-destroyer", { a: true }),
  m(17, "world-tree", "Batalla del Árbol Divino", "Resiste el asedio de los serafines.", clear("worldtree-siege"), { souls: souls(17, 3), allyXp: axp(17, 3), attributePoints: pts(17) }, "worldtree-archers", { a: true }),
  m(17, "chaos-tide", "Marea del Caos", "Derrota a 30 vástagos del Caos.", kill("chaos-spawn", 30), { souls: souls(17, 1.8), materials: { "Ceniza Carmesí": 10 } }, "worldtree-siege", { a: true }),
  m(17, "ivarage-awakening", "El despertar de Ivarage", "Sobrevive al despertar del Dios Maligno.", clear("ivarage-awakening"), { souls: souls(17, 5), items: { "guren-katana": 1 }, attributePoints: pts(17, 2) }, "ivarage-herald"),
  m(17, "final-no-potion", "El Frente Dragonoide, sin pociones", "Despeja el Frente Dragonoide sin pociones.", noPotion("milim-front"), { souls: souls(17, 2), potions: { "potion-hp-high": 5 } }, "milim-wastes"),
  m(17, "fast-wastes", "Contra el reloj en el Yermo", "Despeja el Yermo de Dragones en menos de 280 segundos.", fast("milim-wastes", 280), { souls: souls(17, 1.8), potions: { "potion-hp-high": 5 } }, "angel-captain"),
  m(17, "ally-level-40", "Guardianes veteranos", "Lleva a un aliado al nivel 40.", { type: "allyLevel", level: 40 }, { souls: souls(17, 2), allyXp: axp(17, 3), magicules: magi(17, 2) }, "worldtree-archers"),
  m(17, "upgrade-10", "Equipo al máximo", "Mejora un objeto a +10.", upgrade(10), { souls: souls(17, 2.5), items: { excalibur: 1 } }, "worldtree-siege"),
  m(17, "skills-30", "Maestro de habilidades", "Posee 30 habilidades.", { type: "skills", count: 30, rank: 1 }, { souls: souls(17, 2.5), fragments: { gluttony: 3, predator: 3 } }, "worldtree-siege"),
  bestiary(17, "Ira de Milim y el Final", { souls: souls(17, 2), potions: { "potion-hp-high": 5 } }),
];
