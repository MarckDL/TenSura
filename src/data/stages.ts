import type { StageObjective } from "./stageObjectives";
export type StageWave = { enemyId: string; count: number };

export type StageDef = {
  id: string;
  name: string;
  width: number;
  waves: StageWave[];
  requiresStageId?: string;
  chapter: number;
  chapterName: string;
  objective?: StageObjective; // por defecto derrotar a todos (ver stageObjectives.ts)
};

// Campaña lineal por capítulos en el orden oficial de la novela ligera (docs: 18-Cronologia-oficial.md); cada etapa exige la anterior.
// [N] = canon de la novela, [A] = aproximación propia. Los ids de etapa antiguos se conservan (guardados y misiones):
//  1 Cueva (v1) -> 2 Bosque (v1) -> 3 Ranga (v1) -> 4 Dwargon/Shizu/Ifrit (v1) -> 5-6 Ogros y Desastre Orco (v2) -> 7 Alianza, Milim y Caribdis (v2-3)
//  -> 8 Blumund y niños (v4) -> 9 Falmuth y Día de la Ruina (v5) -> 10 Eurazania y Walpurgis (v5-6; "carrillon-*" son ahora Eurazania, Carrion no es jefe)
//  -> 11 Hinata y Luminus (v7) -> 12 Festival y Torneo con Masayuki (v8-9) -> 13 Laberinto de Veldora (v9, abre DESPUÉS del torneo)
//  -> 14 Consejo del Oeste, Ruminas y Leon (v10-11) -> 15 Guerra del Imperio (v12-16) -> 16 Guy, Velzard y serafines (v16-20) -> 17 Milim y final (v20-23).
// Las etapas con objetivo "survive"/"escape" son jefes casi imposibles: se superan resistiendo o huyendo.
const stage = (id: string, name: string, chapter: number, chapterName: string, width: number, waves: StageWave[], requiresStageId?: string, objective?: StageObjective): StageDef =>
  ({ id, name, chapter, chapterName, width, waves, ...(requiresStageId ? { requiresStageId } : {}), ...(objective ? { objective } : {}) });
const w = (enemyId: string, count: number): StageWave => ({ enemyId, count });

export const stages: StageDef[] = [
  stage("jura-cave", "Cueva de Jura", 1, "Cueva de Jura", 1800, [w("common-slime", 3), w("giant-bat", 2)], undefined),
  stage("jura-bat-nest", "Nido de Murciélagos", 1, "Cueva de Jura", 2000, [w("giant-bat", 3), w("common-slime", 3), w("giant-bat", 4)], "jura-cave"),
  stage("jura-spider-den", "Guarida de la Araña Negra", 1, "Cueva de Jura", 2200, [w("giant-bat", 2), w("black-snake", 2), w("black-spider", 2), w("black-spider", 2)], "jura-bat-nest"),
  stage("jura-snake-pit", "Foso de la Serpiente Negra", 1, "Cueva de Jura", 2200, [w("giant-bat", 2), w("black-snake", 3), w("black-serpent", 1)], "jura-spider-den"),
  stage("jura-veldora-seal", "Cámara sellada de Veldora", 1, "Cueva de Jura", 1800, [w("giant-bat", 4), w("black-snake", 2), w("giant-bat", 3)], "jura-snake-pit", { type: "survive", seconds: 30 }),
  stage("jura-spider-boss", "Madriguera de la Araña Negra Gigante", 1, "Cueva de Jura", 1600, [w("giant-black-spider", 1)], "jura-veldora-seal"),
  stage("jura-forest", "Bosque de Jura", 2, "Bosque de Jura", 2600, [w("goblin-scout", 3), w("horn-rabbit", 2), w("forest-wolf", 2)], "jura-spider-boss"),
  stage("jura-moth-glade", "Claro de las Polillas", 2, "Bosque de Jura", 2400, [w("horn-rabbit", 3), w("hell-moth", 2), w("armored-beetle", 2)], "jura-forest"),
  stage("jura-horn-hunt", "Caza de conejos cornudos", 2, "Bosque de Jura", 2400, [w("horn-rabbit", 4), w("forest-wolf", 2), w("horn-rabbit-alpha", 1)], "jura-moth-glade"),
  stage("jura-goblin-village", "Aldea Goblin", 2, "Bosque de Jura", 2400, [w("goblin-scout", 5), w("horn-rabbit", 4), w("goblin-scout", 4), w("hobgoblin", 2)], "jura-horn-hunt"),
  stage("jura-goblin-rescue", "Rescate de los goblins", 2, "Bosque de Jura", 2400, [w("forest-wolf", 3), w("hobgoblin", 2), w("forest-wolf", 3)], "jura-goblin-village", { type: "survive", seconds: 60 }),
  stage("jura-wolf-pack", "Manada de Colmillos", 3, "Líder Lobo y Ranga", 2600, [w("forest-wolf", 5), w("hobgoblin", 3), w("forest-wolf", 5)], "jura-goblin-rescue"),
  stage("jura-wolf-tracks", "Rastro de los Colmillos", 3, "Líder Lobo y Ranga", 2600, [w("wolf-stalker", 3), w("forest-wolf", 3), w("wolf-stalker", 2)], "jura-wolf-pack"),
  stage("jura-wolf-night", "Asedio nocturno a la aldea", 3, "Líder Lobo y Ranga", 2400, [w("wolf-howler", 2), w("forest-wolf", 4), w("wolf-stalker", 3), w("wolf-howler", 2)], "jura-wolf-tracks", { type: "survive", seconds: 45 }),
  stage("jura-wolf-ridge", "Cresta de los Colmillos", 3, "Líder Lobo y Ranga", 2600, [w("forest-wolf", 4), w("hobgoblin", 2), w("direwolf-alpha", 1)], "jura-wolf-night"),
  stage("jura-wolf-lair", "Guarida del Líder Lobo", 3, "Líder Lobo y Ranga", 1600, [w("leader-wolf", 1)], "jura-wolf-ridge"),
  stage("jura-dwargon-road", "Camino a Dwargon", 3, "Líder Lobo y Ranga", 3000, [w("forest-wolf", 3), w("direwolf-alpha", 1), w("forest-wolf", 3)], "jura-wolf-lair", { type: "escape", exitX: 2750 }),
  stage("dwargon-brawl", "Riña en la taberna de Dwargon", 4, "Dwargon y Shizu", 2200, [w("dwargon-ruffian", 3), w("hobgoblin", 1)], "jura-dwargon-road"),
  stage("dwargon-tunnels", "Túneles de Dwargon", 4, "Dwargon y Shizu", 2600, [w("giant-bat", 3), w("skeleton-soldier", 3), w("armored-beetle", 2)], "dwargon-brawl"),
  stage("jura-scorched-ruins", "Ruinas Calcinadas", 4, "Dwargon y Shizu", 2600, [w("skeleton-soldier", 3), w("hell-moth", 2), w("skeleton-soldier", 3), w("ogre", 2)], "dwargon-tunnels"),
  stage("shizu-flames", "Las llamas de Shizu", 4, "Dwargon y Shizu", 1800, [w("flame-wisp", 3), w("flame-wisp", 3), w("flame-wisp", 2)], "jura-scorched-ruins", { type: "survive", seconds: 40 }),
  stage("jura-ifrit-cavern", "Caverna de Ifrit", 4, "Dwargon y Shizu", 1600, [w("ifrit", 1)], "shizu-flames"),
  stage("jura-ogre-village", "Aldea Ogro", 5, "Ogros y Desastre Orco I", 2600, [w("hobgoblin", 2), w("ogre", 2), w("ogre-brute", 2), w("ogre", 1), w("ogre-elite", 1)], "jura-ifrit-cavern"),
  stage("jura-ogre-raid", "Asalto a la aldea goblin", 5, "Ogros y Desastre Orco I", 2600, [w("ogre", 3), w("ogre-brute", 3), w("ogre-brute", 2)], "jura-ogre-village"),
  stage("jura-ogre-shrine", "Santuario del Chamán Ogro", 5, "Ogros y Desastre Orco I", 2600, [w("ogre-shaman", 2), w("ogre-brute", 2), w("ogre-shaman", 2), w("ogre", 2)], "jura-ogre-raid"),
  stage("jura-orc-scouts", "Exploradores orcos", 5, "Ogros y Desastre Orco I", 2800, [w("orc-soldier", 4), w("orc-berserker", 2), w("orc-soldier", 3)], "jura-ogre-shrine"),
  stage("jura-orc-ambush", "Emboscada orca en el río", 5, "Ogros y Desastre Orco I", 2800, [w("orc-archer", 3), w("orc-soldier", 3), w("orc-archer", 3), w("orc-berserker", 1)], "jura-orc-scouts"),
  stage("jura-treyni-grove", "Arboleda de Treyni", 5, "Ogros y Desastre Orco I", 2400, [w("orc-soldier", 3), w("orc-berserker", 2), w("orc-soldier", 3), w("orc-berserker", 2)], "jura-orc-ambush", { type: "survive", seconds: 60 }),
  stage("jura-swamp", "Pantano Lizardman", 6, "Desastre Orco II", 2600, [w("lizardman-scout", 4), w("skeleton-soldier", 4), w("lizardman-scout", 4)], "jura-treyni-grove"),
  stage("jura-lizard-fortress", "Fortaleza Lizardman", 6, "Desastre Orco II", 2800, [w("lizardman-scout", 3), w("black-snake", 3), w("lizardman-warrior", 3), w("lizardman-warrior", 2), w("lizardman-warrior-elite", 1)], "jura-swamp"),
  stage("jura-lizard-chief", "Cámara de Gabil", 6, "Desastre Orco II", 1800, [w("gabil", 1)], "jura-lizard-fortress"),
  stage("jura-orc-land", "Territorio Orco", 6, "Desastre Orco II", 2800, [w("orc-soldier", 3), w("skeleton-soldier", 2), w("orc-soldier", 3)], "jura-lizard-chief"),
  stage("jura-orc-vanguard", "Vanguardia Orca", 6, "Desastre Orco II", 3000, [w("orc-soldier", 3), w("lizardman-warrior", 2), w("orc-officer", 2), w("orc-officer", 1), w("orc-officer-elite", 1)], "jura-orc-land"),
  stage("jura-orc-war-camp", "Campamento de guerra orco", 6, "Desastre Orco II", 3000, [w("orc-officer", 2), w("orc-berserker", 2), w("orc-soldier", 3), w("orc-berserker", 2)], "jura-orc-vanguard"),
  stage("jura-orc-general", "Tienda del Orc General", 6, "Desastre Orco II", 1800, [w("orc-general", 1)], "jura-orc-war-camp"),
  stage("jura-orc-lord", "Campamento del Orc Lord", 6, "Desastre Orco II", 1800, [w("geld", 1)], "jura-orc-general"),
  stage("gazel-trial", "Prueba de Gazel", 7, "Alianza de Jura, Milim y Caribdis", 2200, [w("dwarf-royal-guard", 3), w("gazel", 1)], "jura-orc-lord", { type: "survive", seconds: 45 }),
  stage("carrion-plains", "Llanuras de Carrion", 7, "Alianza de Jura, Milim y Caribdis", 3200, [w("beastman-warrior", 4), w("carrion-hawk", 3), w("beastman-warrior", 4)], "gazel-trial"),
  stage("carrion-warband", "Horda de Carrion", 7, "Alianza de Jura, Milim y Caribdis", 3400, [w("beastman-berserker", 2), w("carrion-hawk", 3), w("beastman-warrior", 3), w("beastman-warrior-elite", 1), w("beastman-berserker", 2)], "carrion-plains"),
  stage("carrion-phobio", "Tienda de Phobio", 7, "Alianza de Jura, Milim y Caribdis", 2000, [w("phobio", 1)], "carrion-warband"),
  stage("tempest-clowns", "Los bufones de Clayman", 7, "Alianza de Jura, Milim y Caribdis", 2800, [w("tear-clown", 2), w("footman-clown", 2), w("tear-clown", 1), w("footman-clown", 1)], "carrion-phobio"),
  stage("charybdis-sea", "Costa de los megalodontes", 7, "Alianza de Jura, Milim y Caribdis", 2800, [w("megalodon", 4), w("megalodon", 3)], "tempest-clowns"),
  stage("charybdis-maw", "Las fauces de Caribdis", 7, "Alianza de Jura, Milim y Caribdis", 2400, [w("charybdis", 1)], "charybdis-sea", { type: "survive", seconds: 60 }),
  stage("blumund-highway", "Camino de Blumund", 8, "Blumund y los niños invocados", 3000, [w("falmuth-soldier", 4), w("falmuth-archer", 3), w("falmuth-soldier", 3)], "charybdis-maw"),
  stage("blumund-guild", "Gremio de Aventureros", 8, "Blumund y los niños invocados", 2600, [w("guild-brawler", 3), w("guild-ranger", 2), w("guild-brawler", 2)], "blumund-highway"),
  stage("blumund-kabal", "El reto de Kabal", 8, "Blumund y los niños invocados", 2400, [w("guild-ranger", 2), w("kabal", 1), w("guild-brawler", 2)], "blumund-guild"),
  stage("blumund-children", "Los niños de Shizu", 8, "Blumund y los niños invocados", 2200, [w("child-kenya", 1), w("child-alice", 1), w("child-kenya", 2), w("child-alice", 2)], "blumund-kabal"),
  stage("ramiris-abode", "Morada de los Espíritus", 8, "Blumund y los niños invocados", 2600, [w("ramiris-warden", 2), w("child-alice", 2), w("ramiris-warden", 2)], "blumund-children"),
  stage("ramiris-trial", "Prueba de Ramiris", 8, "Blumund y los niños invocados", 2400, [w("ramiris-warden", 2), w("ramiris-warden", 2)], "ramiris-abode"),
  stage("falmuth-barrier", "Barrera anti-magia", 9, "Día de la Ruina: Falmuth", 2600, [w("falmuth-mage", 3), w("falmuth-archer", 3), w("falmuth-mage", 2)], "ramiris-trial", { type: "survive", seconds: 60 }),
  stage("falmuth-border", "Paso Fronterizo de Falmuth", 9, "Día de la Ruina: Falmuth", 3000, [w("falmuth-soldier", 4), w("falmuth-archer", 3), w("falmuth-soldier", 3), w("falmuth-archer", 2)], "falmuth-barrier"),
  stage("falmuth-fort", "Fuerte Invadido", 9, "Día de la Ruina: Falmuth", 3200, [w("falmuth-knight", 2), w("falmuth-mage", 3), w("falmuth-archer", 3), w("falmuth-soldier", 3), w("falmuth-knight-elite", 1), w("falmuth-knight", 2)], "falmuth-border"),
  stage("falmuth-ambush", "Emboscada de Hinata", 9, "Día de la Ruina: Falmuth", 3600, [w("hinata-ambush", 1)], "falmuth-fort", { type: "escape", exitX: 3350 }),
  stage("falmuth-razed", "Tempest arrasada", 9, "Día de la Ruina: Falmuth", 2800, [w("falmuth-soldier", 4), w("falmuth-knight", 3), w("falmuth-mage", 3)], "falmuth-ambush", { type: "survive", seconds: 60 }),
  stage("falmuth-commander", "Tienda del Comandante de Falmuth", 9, "Día de la Ruina: Falmuth", 2000, [w("falmuth-commander", 1)], "falmuth-razed"),
  stage("carrillon-plains", "Defensa de Eurazania", 10, "Eurazania y Walpurgis", 3400, [w("dragon-faithful", 4), w("dragon-acolyte", 3), w("dragon-faithful", 3)], "falmuth-commander"),
  stage("carrillon-citadel", "Yamza y los Fieles del Dragón", 10, "Eurazania y Walpurgis", 3600, [w("dragon-acolyte", 3), w("dragon-faithful", 3), w("yamza", 1), w("dragon-faithful", 2)], "carrillon-plains"),
  stage("carrillon-throne", "Adalmann, el Sabio Caído", 10, "Eurazania y Walpurgis", 2400, [w("adalmann", 1)], "carrillon-citadel"),
  stage("walpurgis-gates", "Puertas del Banquete", 10, "Eurazania y Walpurgis", 3200, [w("clayman-puppet", 4), w("clayman-sorcerer", 2), w("clayman-puppet", 3)], "carrillon-throne"),
  stage("walpurgis-milim", "Milim ataca Walpurgis", 10, "Eurazania y Walpurgis", 2600, [w("milim-walpurgis", 1)], "walpurgis-gates", { type: "survive", seconds: 60 }),
  stage("walpurgis-hall", "Salón de los Cinco Dedos", 10, "Eurazania y Walpurgis", 3400, [w("clayman-sorcerer", 3), w("clayman-puppet", 3), w("clayman-sorcerer", 2), w("clayman-puppet", 2)], "walpurgis-milim"),
  stage("walpurgis-clayman", "Trono de Clayman", 10, "Eurazania y Walpurgis", 2200, [w("clayman", 1)], "walpurgis-hall"),
  stage("ruminas-roy", "Roy Valentine, el falso Luminus", 10, "Eurazania y Walpurgis", 2400, [w("roy-substitute", 1)], "walpurgis-clayman"),
  stage("crusade-vanguard", "Vanguardia de la Cruzada", 11, "Hinata y la Iglesia", 3200, [w("church-paladin", 4), w("church-exorcist", 2), w("church-paladin", 3)], "ruminas-roy"),
  stage("crusade-inquisition", "Tribunal de la Inquisición", 11, "Hinata y la Iglesia", 3400, [w("church-exorcist", 3), w("church-paladin", 3), w("church-exorcist", 2), w("church-paladin", 2)], "crusade-vanguard"),
  stage("crusade-leaders", "Los líderes de la Iglesia", 11, "Hinata y la Iglesia", 3000, [w("church-inquisitor", 2), w("church-paladin", 3), w("church-inquisitor", 2)], "crusade-inquisition"),
  stage("crusade-hinata", "Duelo con Hinata", 11, "Hinata y la Iglesia", 2400, [w("hinata", 1)], "crusade-leaders", { type: "survive", seconds: 90 }),
  stage("crusade-edward", "Edward y los Sabios", 11, "Hinata y la Iglesia", 2800, [w("edward-sage", 1), w("church-exorcist", 3), w("edward-sage", 2)], "crusade-hinata"),
  stage("luminus-garden", "Jardín de la Noche", 11, "Hinata y la Iglesia", 3400, [w("night-shade", 4), w("luminus-guard", 3), w("night-shade", 3)], "crusade-edward"),
  stage("luminus-hall", "Salón de la Sangre", 11, "Hinata y la Iglesia", 3600, [w("luminus-guard", 3), w("night-shade", 3), w("luminus-guard", 3), w("night-shade", 2)], "luminus-garden"),
  stage("luminus-queen", "Trono de Luminus", 11, "Hinata y la Iglesia", 2600, [w("luminus", 1)], "luminus-hall", { type: "survive", seconds: 100 }),
  stage("festival-prep", "Preparativos del Festival", 12, "Festival de Fundación y Torneo", 3000, [w("carrillon-guard", 4), w("carrillon-talon", 3), w("carrillon-guard", 3)], "luminus-queen"),
  stage("tournament-quartet", "Torneo: el Cuarteto Élite", 12, "Festival de Fundación y Torneo", 2600, [w("carrillon-guard", 3), w("carrillon-talon", 3), w("carrillon-guard", 2)], "festival-prep"),
  stage("tournament-gobta", "Torneo: semifinal contra Gobta", 12, "Festival de Fundación y Torneo", 2000, [w("gobta-champion", 2), w("carrillon-guard", 2), w("gobta-champion", 2)], "tournament-quartet"),
  stage("festival-sabotage", "Sabotaje financiero", 12, "Festival de Fundación y Torneo", 2800, [w("carrillon-talon", 3), w("carrillon-guard", 3), w("carrillon-talon", 3)], "tournament-gobta", { type: "survive", seconds: 60 }),
  stage("tournament-masayuki", "Torneo: final contra Masayuki", 12, "Festival de Fundación y Torneo", 2200, [w("masayuki", 1)], "festival-sabotage"),
  stage("labyrinth-opening", "Apertura del Laberinto", 13, "Laberinto de Veldora", 2800, [w("dryad-guardian", 2), w("labyrinth-weaver", 2), w("dryad-guardian", 2)], "tournament-masayuki", { type: "survive", seconds: 60 }),
  stage("labyrinth-halls", "Salas del Laberinto", 13, "Laberinto de Veldora", 3000, [w("labyrinth-golem", 2), w("labyrinth-weaver", 2), w("labyrinth-golem", 2)], "labyrinth-opening"),
  stage("labyrinth-depths", "Profundidades del Laberinto", 13, "Laberinto de Veldora", 3200, [w("labyrinth-knight", 3), w("labyrinth-weaver", 2), w("labyrinth-golem", 1), w("labyrinth-knight", 2)], "labyrinth-halls"),
  stage("labyrinth-wardens", "Jefes de piso", 13, "Laberinto de Veldora", 3400, [w("labyrinth-golem", 2), w("dryad-guardian", 2), w("labyrinth-knight", 3), w("apito", 1)], "labyrinth-depths"),
  stage("labyrinth-zegion", "Cámara de Zegion", 13, "Laberinto de Veldora", 2000, [w("zegion", 1)], "labyrinth-wardens"),
  stage("labyrinth-veldora", "Veldora, guardián del Laberinto", 13, "Laberinto de Veldora", 2600, [w("veldora-guardian", 1)], "labyrinth-zegion", { type: "survive", seconds: 60 }),
  stage("council-hall", "Sala del Consejo", 14, "Consejo de Occidente y Ruminas", 3200, [w("council-guard", 4), w("leon-gunner", 2), w("council-guard", 3)], "labyrinth-veldora"),
  stage("ruminas-nave", "Nave de la Catedral", 14, "Consejo de Occidente y Ruminas", 3400, [w("ruminas-vampire", 4), w("ruminas-templar", 3), w("ruminas-vampire", 2)], "council-hall"),
  stage("ruminas-crypt", "Cripta Carmesí", 14, "Consejo de Occidente y Ruminas", 3600, [w("ruminas-templar", 3), w("ruminas-vampire", 3), w("ruminas-templar", 3), w("ruminas-vampire", 2)], "ruminas-nave"),
  stage("ruminas-concert", "Concierto en Lubelius", 14, "Consejo de Occidente y Ruminas", 3000, [w("ruminas-vampire", 3), w("ruminas-templar", 3), w("ruminas-vampire", 3)], "ruminas-crypt", { type: "survive", seconds: 60 }),
  stage("leon-gate", "Puerta de Oro", 14, "Consejo de Occidente y Ruminas", 3400, [w("leon-knight", 4), w("leon-gunner", 3), w("leon-knight", 3)], "ruminas-concert"),
  stage("leon-court", "Corte Dorada", 14, "Consejo de Occidente y Ruminas", 3600, [w("leon-gunner", 3), w("leon-knight", 3), w("leon-gunner", 3), w("leon-knight", 2)], "leon-gate"),
  stage("leon-throne", "Sala del Trono de Leon", 14, "Consejo de Occidente y Ruminas", 2400, [w("leon", 1)], "leon-court"),
  stage("imperial-spies", "Espías imperiales", 15, "Guerra del Imperio", 3000, [w("ludora-trooper", 4), w("ludora-trooper", 3)], "leon-throne"),
  stage("ludora-outpost", "Puesto Imperial", 15, "Guerra del Imperio", 3400, [w("ludora-trooper", 4), w("ludora-juggernaut", 2), w("ludora-trooper", 3)], "imperial-spies"),
  stage("ludora-arsenal", "Arsenal Mágico", 15, "Guerra del Imperio", 3600, [w("ludora-juggernaut", 2), w("ludora-trooper", 4), w("ludora-juggernaut", 2), w("ludora-trooper", 2)], "ludora-outpost"),
  stage("imperial-gates", "Las Ocho Puertas Impenetrables", 15, "Guerra del Imperio", 3400, [w("imperial-gatekeeper", 2), w("ludora-trooper", 3), w("imperial-gatekeeper", 2)], "ludora-arsenal"),
  stage("imperial-purge", "Purga Roja", 15, "Guerra del Imperio", 3600, [w("ludora-trooper", 3), w("ludora-juggernaut", 2), w("ludora-trooper", 3)], "imperial-gates"),
  stage("velgrynd-clash", "Veldora contra Velgrynd", 15, "Guerra del Imperio", 4000, [w("velgrynd", 1)], "imperial-purge", { type: "escape", exitX: 3750 }),
  stage("ludora-marshal", "Cuartel del Gran Mariscal", 15, "Guerra del Imperio", 2400, [w("ludora-marshal", 1)], "velgrynd-clash"),
  stage("guy-gates", "Puertas del Caos", 16, "Guy Crimson, Velzard y los Serafines", 3400, [w("crimson-servant", 4), w("crimson-archdemon", 3), w("crimson-servant", 3)], "ludora-marshal"),
  stage("guy-court", "Corte Primordial", 16, "Guy Crimson, Velzard y los Serafines", 3600, [w("crimson-archdemon", 3), w("crimson-servant", 3), w("crimson-archdemon", 3), w("crimson-servant", 2)], "guy-gates"),
  stage("guy-crimson", "Huida del Rey Primordial", 16, "Guy Crimson, Velzard y los Serafines", 4600, [w("guy-crimson", 1)], "guy-court", { type: "escape", exitX: 4350 }),
  stage("velzard-glacier", "Glaciar Eterno", 16, "Guy Crimson, Velzard y los Serafines", 3400, [w("frost-drake", 3), w("ice-spirit", 3), w("frost-drake", 3)], "guy-crimson"),
  stage("velzard-caverns", "Cavernas de Cristal", 16, "Guy Crimson, Velzard y los Serafines", 3600, [w("ice-spirit", 3), w("frost-drake", 3), w("ice-spirit", 3), w("frost-drake", 2)], "velzard-glacier"),
  stage("velzard-lair", "Cumbre de Velzard", 16, "Guy Crimson, Velzard y los Serafines", 2600, [w("velzard", 1)], "velzard-caverns"),
  stage("angel-skirmish", "Primera escaramuza angélica", 16, "Guy Crimson, Velzard y los Serafines", 3400, [w("seraph-soldier", 4), w("seraph-soldier", 4)], "velzard-lair"),
  stage("angel-captain", "El capitán serafín", 16, "Guy Crimson, Velzard y los Serafines", 3400, [w("seraph-soldier", 3), w("seraph-captain", 2)], "angel-skirmish"),
  stage("milim-wastes", "Yermo de Dragones", 17, "Ira de Milim y el Final", 3400, [w("dragonoid-soldier", 4), w("milim-wyvern", 3), w("dragonoid-soldier", 3)], "angel-captain"),
  stage("milim-front", "Frente Dragonoide", 17, "Ira de Milim y el Final", 3600, [w("milim-wyvern", 3), w("dragonoid-soldier", 3), w("milim-wyvern", 3), w("dragonoid-soldier", 2)], "milim-wastes"),
  stage("milim-destroyer", "Huida de Milim", 17, "Ira de Milim y el Final", 4400, [w("milim", 1)], "milim-front", { type: "escape", exitX: 4150 }),
  stage("worldtree-archers", "Lluvia de saetas serafines", 17, "Ira de Milim y el Final", 3600, [w("seraph-archer", 2), w("seraph-soldier", 1)], "milim-destroyer"),
  stage("worldtree-siege", "Batalla del Árbol Divino", 17, "Ira de Milim y el Final", 3600, [w("seraph-soldier", 4), w("seraph-captain", 2), w("seraph-soldier", 4)], "worldtree-archers"),
  stage("ivarage-herald", "Marea del Caos", 17, "Ira de Milim y el Final", 3400, [w("chaos-spawn", 1), w("seraph-captain", 1), w("chaos-spawn", 1)], "worldtree-siege"),
  stage("ivarage-awakening", "El despertar de Ivarage", 17, "Ira de Milim y el Final", 2600, [w("ivarage", 1)], "ivarage-herald", { type: "survive", seconds: 90 }),
];
