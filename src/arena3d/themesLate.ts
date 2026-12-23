// Escenarios de los capítulos 6 a 17, ambientados según la novela (decorado propio; [A] = aproximación nuestra).
import type { Theme } from "./themes";

type Props = Theme["props"];

// ----- cap. 6: el Gran Pantano de los hombres lagarto, sus cuevas y la tierra devorada por la horda orca -----
const swamp: Theme = { sky: 0x8fa89a, ground: [0x3f5236, 0x52663e], path: [0x6a6a46, 0x585a3c], light: [0xe4f2e0, 0x26382a, 1.9], fog: [28, 60], strip: 0x2f6a60, props: [["mangrove", 130, "out"], ["reed", 150, "edge"], ["reed", 80, "in"], ["pool", 40, "in"], ["rock", 30, "edge"]] };
const lizardCave: Theme = { sky: 0x14231f, ground: [0x34463c, 0x42564a], path: [0x5a6a52, 0x4c5c48], light: [0xd0f0e0, 0x1a2a22, 2.2], strip: 0x2a7a6a, props: [["cliff", 90, "out"], ["stalagmite", 80, "edge"], ["banner", 18, "edge"], ["fire", 18, "edge"], ["pebble", 200, "in"]] };
const orcLand: Theme = { sky: 0x8a7a62, ground: [0x55472f, 0x67573a], path: [0x7a6444, 0x6a563a], light: [0xffe4c0, 0x2e2416, 1.9], fog: [30, 62], props: [["deadtree", 130, "out"], ["stump", 60, "edge"], ["skull", 40, "edge"], ["bone", 90, "in"], ["pebble", 160, "in"]] };
const orcCamp: Theme = { ...orcLand, sky: 0x6a4a3a, light: [0xffc090, 0x2a160e, 2], props: [["deadtree", 80, "out"], ["tent", 40, "out"], ["palisade", 22, "edge"], ["banner", 26, "edge"], ["fire", 30, "edge"], ["bone", 80, "in"]] };

// ----- cap. 7: Tempest, Eurazania que llama a la puerta, los bufones y Caribdis en la costa -----
const meadow: Theme = { sky: 0xbfe4f4, ground: [0x55a043, 0x6cb84c], path: [0xc2a06a, 0xad8c5a], light: [0xfff8e8, 0x39603a, 2], motes: [0xfff0b0, 0.4], props: [["tree", 110, "out"], ["house", 26, "out"], ["bluebanner", 18, "edge"], ["lantern", 22, "edge"], ["flower", 140, "in"], ["tuft", 260, "in"]] };
const plains: Theme = { sky: 0xf2cf8a, ground: [0x9a8434, 0xb89c40], path: [0xc99a5c, 0xb4854a], light: [0xfff0c8, 0x5a4018, 2], sun: 0xffd890, props: [["acacia", 70, "out"], ["rock", 50, "edge"], ["grass", 420, "in"], ["grass", 160, "edge"], ["bone", 16, "in"]] };
const coast: Theme = { sky: 0x8ab4c8, ground: [0xd2bc86, 0xc0a872], path: [0xdcc994, 0xcbb580], light: [0xf0faff, 0x4a5a6a, 2], strip: 0x2a7aa8, props: [["palm", 60, "out"], ["cliff", 30, "out"], ["rock", 60, "edge"], ["coral", 60, "edge"], ["coral", 30, "in"], ["pebble", 180, "in"]] };

// ----- cap. 8: Blumund, el gremio, la academia y la morada de los espíritus de Ramiris -----
const highway: Theme = { sky: 0xb8dcf0, ground: [0x5f9a46, 0x74b052], path: [0xc9b58c, 0xb39e74], light: [0xfff8e8, 0x3a5a3a, 2], props: [["tree", 130, "out"], ["house", 14, "out"], ["rock", 30, "edge"], ["bluebanner", 14, "edge"], ["tuft", 320, "in"], ["flower", 80, "in"]] };
const guild: Theme = { sky: 0x2a1c14, ground: [0x4a3322, 0x573c28], path: [0x8a6038, 0x74502e], light: [0xffe4bc, 0x2a1a10, 2.2], tile: true, props: [["house", 26, "out"], ["pillar", 30, "wall"], ["table", 22, "edge"], ["barrel", 40, "edge"], ["bluebanner", 14, "edge"], ["lantern", 30, "edge"]] };
const academy: Theme = { sky: 0xcfe6fa, ground: [0x6aa84a, 0x7aba56], path: [0xd8d0c0, 0xc6beae], light: [0xffffff, 0x55606a, 1.9], tile: true, motes: [0xffffff, 0.35], landmark: ["tower", 0.65], props: [["tree", 90, "out"], ["tower", 8, "out"], ["hedge", 44, "edge"], ["lantern", 18, "edge"], ["flower", 100, "in"]] };
const spirits: Theme = { sky: 0x1c2450, ground: [0x2c3466, 0x38427a], path: [0x56608e, 0x4a5480], light: [0xd0e8ff, 0x2a1c50, 2.3], motes: [0xaaf8ff, 0.6], fog: [30, 64], props: [["giant", 24, "out"], ["cliff", 50, "out"], ["violet", 30, "edge"], ["crystal", 40, "edge"], ["orb", 60, "edge"], ["orb", 24, "in"], ["mushroom", 50, "in"]] };

// ----- cap. 9: barrera sagrada sobre Tempest, frontera de Falmuth, fuerte, emboscada y ciudad arrasada -----
const falmuthCamp: Props = [["pine", 110, "out"], ["tent", 36, "out"], ["whitebanner", 28, "edge"], ["crate", 30, "edge"], ["fire", 18, "edge"], ["tuft", 240, "in"]];
const barrier: Theme = { ...meadow, sky: 0xe8d8a8, light: [0xfff0c0, 0x5a5030, 2.1], motes: [0xffe890, 0.8], seal: 0xffd860, props: [["house", 40, "out"], ["tree", 50, "out"], ["ward", 30, "edge"], ["beam", 10, "edge"], ["tuft", 260, "in"]] };
const razed: Theme = { sky: 0x6a6468, ground: [0x45403c, 0x554e48], path: [0x6a5e52, 0x5c5248], light: [0xe0d0c8, 0x2a2224, 1.9], fog: [28, 58], motes: [0xff9a4a, 0.9], props: [["ruin", 80, "out"], ["deadtree", 40, "out"], ["ruin", 40, "edge"], ["stump", 30, "edge"], ["fire", 34, "edge"], ["pebble", 220, "in"], ["bone", 30, "in"]] };

// ----- cap. 10: Eurazania, Adalmann, el banquete de Walpurgis y Luminus -----
const eurazania: Theme = { ...plains, sky: 0xe89a62, light: [0xffd0a0, 0x4a2410, 2], motes: [0xffb060, 0.5], props: [["acacia", 50, "out"], ["ruin", 40, "out"], ["rock", 60, "edge"], ["crater", 14, "in"], ["goldbanner", 16, "edge"], ["grass", 260, "in"]] };
const graveyard: Theme = { sky: 0x2a3440, ground: [0x343c38, 0x424a42], path: [0x56584c, 0x4a4c42], light: [0xbcd0e0, 0x182028, 2], sun: 0xb0c8ff, fog: [24, 52], motes: [0x9affc8, 0.3], landmark: ["gate", 1.3], props: [["deadtree", 100, "out"], ["grave", 100, "edge"], ["grave", 40, "out"], ["skull", 30, "edge"], ["bone", 80, "in"]] };
const walpurgis: Theme = { sky: 0x1a0c18, ground: [0x2a1a2a, 0x342234], path: [0x5a4458, 0x3c2c40], light: [0xf0d0e0, 0x30101c, 2.3], tile: true, carpet: 0x6a1428, props: [["darkwall", 55, "wall"], ["blackcolumn", 24, "edge"], ["lantern", 24, "edge"]] };

// ----- cap. 11: la Santa Iglesia de Occidente y el castillo de Luminus -----
const holyRoad: Theme = { sky: 0xd8e8fa, ground: [0x6a9a58, 0x80ae66], path: [0xe0d8c4, 0xcec4ae], light: [0xffffff, 0x60607a, 1.9], landmark: ["tower", 0.7], motes: [0xfff0b0, 0.4], props: [["tree", 80, "out"], ["tower", 6, "out"], ["statue", 18, "edge"], ["whitebanner", 30, "edge"], ["tuft", 220, "in"]] };
const tribunal: Theme = { sky: 0x3a3448, ground: [0x6a6674, 0x787482], path: [0xbab4a8, 0x8e887e], light: [0xfff0d8, 0x2a2438, 2.1], tile: true, carpet: 0x1f3a6a, props: [["stained", 55, "wall"], ["column", 20, "edge"], ["whitebanner", 18, "edge"], ["lantern", 20, "edge"]] };
const duel: Theme = { sky: 0x2a3058, ground: [0x3a6a4e, 0x467a58], path: [0x8a8a80, 0x787870], light: [0xc8d8ff, 0x1a2038, 2.1], sun: 0xbcd0ff, motes: [0xfff4c0, 0.5], seal: 0xffe890, props: [["pine", 180, "out"], ["rock", 40, "edge"], ["ward", 14, "edge"], ["tuft", 320, "in"], ["flower", 80, "in"]] };
const nightGarden: Theme = { sky: 0x161236, ground: [0x1e3a34, 0x28483e], path: [0x6a5c7a, 0x58506a], light: [0xc8c0ff, 0x1a1030, 2.2], sun: 0xc0b0ff, motes: [0xff90b0, -0.5], landmark: ["tower", 0.65], props: [["tree", 50, "out"], ["tower", 7, "out"], ["hedge", 80, "edge"], ["lantern", 34, "edge"], ["statue", 10, "edge"], ["flower", 220, "in"]] };
const bloodHall: Theme = { sky: 0x200a14, ground: [0x2c1420, 0x381a28], path: [0x4a2a3a, 0x2e1822], light: [0xffc8d0, 0x2a0810, 2.3], tile: true, carpet: 0x8a1428, props: [["darkwall", 55, "wall"], ["column", 18, "edge"], ["fire", 20, "edge"]] };

// ----- cap. 12: Festival de Fundación de Tempest, con su coliseo -----
const festival: Theme = { sky: 0xf4c4a0, ground: [0x66a04a, 0x78b256], path: [0xd4b48a, 0xc0a076], light: [0xfff0dc, 0x5a3a3a, 2], motes: [0xffb0d0, -0.6], props: [["house", 24, "out"], ["sakura", 60, "out"], ["stall", 30, "edge"], ["lantern", 36, "edge"], ["bluebanner", 16, "edge"], ["flower", 120, "in"]] };
const coliseum: Theme = { sky: 0xa8d4f4, ground: [0xb89c6c, 0xa88c5e], path: [0xdcc48e, 0xcab27e], light: [0xfff8e8, 0x6a5030, 2], motes: [0xffd0e0, -0.7], landmark: ["gate", 1.3], props: [["stand", 55, "wall"], ["tower", 6, "out"], ["bluebanner", 14, "edge"], ["goldbanner", 14, "edge"], ["pebble", 60, "in"]] };

// ----- cap. 13: el Laberinto de Veldora, piso a piso -----
const maze: Theme = { sky: 0x161a2c, ground: [0x32364c, 0x3e425a], path: [0x666c88, 0x50566e], light: [0xd4e0ff, 0x1c1c34, 2.3], tile: true, props: [["mazewall", 55, "wall"], ["crystal", 24, "edge"], ["lantern", 24, "edge"], ["pebble", 60, "in"]] };
const hive: Theme = { sky: 0x08201a, ground: [0x153a2e, 0x1c4a38], path: [0x2f6a4e, 0x255a42], light: [0xd0ffd8, 0x0a2418, 2.3], tile: true, motes: [0xc8f060, 0.4], props: [["cliff", 80, "out"], ["hexpod", 55, "edge"], ["web", 24, "edge"]] };

// ----- cap. 14: Consejo de Occidente, Lubelius (Ruminas) y el país dorado de Leon -----
const council: Theme = { sky: 0x3a2c24, ground: [0x6a5444, 0x786050], path: [0xd8ccb4, 0xa89a82], light: [0xfff0d8, 0x3a2818, 2], tile: true, carpet: 0x2a3a7a, landmark: ["roundtable", 1], props: [["stained", 55, "wall"], ["table", 30, "edge"], ["column", 16, "edge"]] };
const cathedral: Theme = { sky: 0x2a1c34, ground: [0x453a52, 0x52465e], path: [0x9a90a4, 0x726880], light: [0xf0e0ff, 0x241430, 2.2], tile: true, carpet: 0x8a1c34, landmark: ["throne", 1], props: [["stained", 55, "wall"], ["column", 24, "edge"], ["lantern", 24, "edge"]] };
const gold: Theme = { sky: 0xf4d890, ground: [0xb89448, 0xc8a456], path: [0xf0dca0, 0xd0b470], light: [0xfff4d0, 0x6a4a10, 1.8], sun: 0xffe0a0, motes: [0xffe878, 0.5], props: [["goldwall", 55, "wall"], ["column", 16, "edge"], ["goldbanner", 26, "edge"]] };

// ----- cap. 15: guerra contra el Imperio del Este -----
const imperialCamp: Theme = { sky: 0x7a8290, ground: [0x4a5044, 0x585e50], path: [0x7a7060, 0x6a6254], light: [0xe4e8f0, 0x2a2e30, 2], fog: [30, 62], props: [["pine", 70, "out"], ["tent", 30, "out"], ["cannon", 20, "edge"], ["crate", 44, "edge"], ["banner", 22, "edge"], ["pebble", 160, "in"]] };
const arsenal: Theme = { sky: 0x1c1e28, ground: [0x30343e, 0x3a3e4a], path: [0x6a707c, 0x525864], light: [0xe0e8ff, 0x1c1418, 2.2], tile: true, props: [["metalwall", 55, "wall"], ["cannon", 24, "edge"], ["crate", 36, "edge"], ["violet", 14, "edge"]] };
const redWar: Theme = { sky: 0x7a2418, ground: [0x3a2422, 0x482c28], path: [0x6a3c30, 0x5a3228], light: [0xffa880, 0x300a08, 2.2], sun: 0xff9060, motes: [0xff7030, 1.2], props: [["ruin", 50, "out"], ["cliff", 30, "out"], ["cannon", 12, "edge"], ["banner", 20, "edge"], ["fire", 70, "edge"], ["crater", 12, "in"], ["bone", 50, "in"]] };

// ----- cap. 16: el Palacio de Hielo Blanco de Guy, el glaciar de Velzard y los ángeles -----
const icePalace: Theme = { sky: 0x9ac0e0, ground: [0x8ab0d0, 0x9cc0dc], path: [0xd4e8f6, 0x9ec0dc], light: [0xf0f8ff, 0x3a4a70, 1.7], sun: 0xc8e0ff, tile: true, carpet: 0x8a1420, motes: [0xffffff, -0.6], props: [["icewall", 55, "wall"], ["blackcolumn", 20, "edge"], ["iceshard", 20, "edge"]] };
const glacier: Theme = { sky: 0xb4d0e8, ground: [0xa8c8e0, 0xc0d8ec], path: [0x88b4d4, 0x78a4c8], light: [0xf0f8ff, 0x3a5278, 1.6], sun: 0xd0e8ff, fog: [26, 56], motes: [0xffffff, -2.2], props: [["snowpine", 90, "out"], ["cliff", 24, "out"], ["iceshard", 80, "edge"], ["snowrock", 50, "edge"], ["snowrock", 30, "in"]] };
const iceCave: Theme = { sky: 0x10284a, ground: [0x28507a, 0x34628c], path: [0x6a9cc0, 0x588aae], light: [0xc8f0ff, 0x102048, 2.3], motes: [0xd0f4ff, -0.4], props: [["cliff", 90, "out"], ["iceshard", 120, "edge"], ["crystal", 50, "edge"], ["pebble", 120, "in"]] };
const heaven: Theme = { sky: 0xbcd4fa, ground: [0x9ab4e8, 0xb4c8f0], path: [0xe4e4ec, 0xd4d4e4], light: [0xfff8e0, 0x6a78b0, 1.5], sun: 0xffe8b0, motes: [0xfff0a0, 0.6], props: [["cloud", 80, "out"], ["cloud", 36, "edge"], ["column", 24, "edge"], ["beam", 24, "out"], ["whitebanner", 10, "edge"]] };

// ----- cap. 17: la ira de Milim, el Árbol Divino e Ivarage -----
const wastes: Theme = { sky: 0xd08050, ground: [0x8a4830, 0x9e583a], path: [0xb47048, 0xa0603e], light: [0xffd0a8, 0x4a1c10, 2], sun: 0xffb070, motes: [0xe89060, 0.5], props: [["mesa", 40, "out"], ["ribs", 14, "edge"], ["rock", 80, "edge"], ["crater", 24, "in"], ["skull", 20, "edge"], ["bone", 70, "in"], ["pebble", 160, "in"]] };
const worldTree: Theme = { sky: 0xa8e4d0, ground: [0x2f7a4a, 0x45945a], path: [0x9a7a4e, 0x846840], light: [0xf4ffe8, 0x1e5a3a, 2], motes: [0xd8ff90, -0.5], landmark: ["worldtree", 1], props: [["giant", 36, "out"], ["tree", 70, "out"], ["roots", 44, "edge"], ["beam", 8, "edge"], ["flower", 200, "in"], ["tuft", 200, "in"]] };
const chaos: Theme = { sky: 0x1a0830, ground: [0x241236, 0x301a44], path: [0x46305a, 0x3a264c], light: [0xd8b0ff, 0x200830, 2.4], sun: 0xd080ff, motes: [0xc060ff, 1.4], strip: 0x7a1cae, seal: 0xd040ff, props: [["cliff", 50, "out"], ["shard", 70, "out"], ["shard", 30, "edge"], ["violet", 40, "edge"], ["crater", 16, "in"], ["pebble", 160, "in"]] };

export const LATE_THEMES: Record<string, Theme> = {
  "jura-swamp": swamp,
  "jura-lizard-fortress": { ...lizardCave, props: [["cliff", 70, "out"], ["stonewall", 40, "wall"], ["banner", 20, "edge"], ["fire", 24, "edge"], ["pebble", 160, "in"]] },
  "jura-lizard-chief": { ...lizardCave, landmark: ["throne", 1], props: [["cliff", 90, "out"], ["pillar", 22, "edge"], ["banner", 20, "edge"], ["fire", 24, "edge"], ["pebble", 140, "in"]] },
  "jura-orc-land": orcLand,
  "jura-orc-vanguard": { ...orcLand, sky: 0x9a8a6a, props: [["deadtree", 100, "out"], ["banner", 40, "edge"], ["palisade", 10, "edge"], ["skull", 24, "edge"], ["bone", 80, "in"], ["pebble", 140, "in"]] },
  "jura-orc-war-camp": orcCamp,
  "jura-orc-general": { ...orcCamp, sky: 0x4a2c28, landmark: ["bigtent", 1.1] },
  // Geld cae en el pantano devorado por la horda [N]
  "jura-orc-lord": { ...swamp, sky: 0x5a3a3a, ground: [0x3a3426, 0x4a4030], path: [0x60503a, 0x50422e], light: [0xffc0a0, 0x2a1410, 2.1], strip: 0x5a3a48, motes: [0xc080a0, 0.5], props: [["deadtree", 100, "out"], ["skull", 40, "edge"], ["bone", 120, "in"], ["pool", 36, "in"], ["banner", 18, "edge"], ["fire", 16, "edge"]] },

  "gazel-trial": meadow,
  "carrion-plains": plains,
  "carrion-warband": { ...plains, sky: 0xe8b070, props: [["acacia", 50, "out"], ["tent", 16, "out"], ["goldbanner", 30, "edge"], ["rock", 30, "edge"], ["grass", 400, "in"]] },
  "carrion-phobio": { ...plains, sky: 0x8a5a58, light: [0xffc8a0, 0x3a1c18, 2], landmark: ["bigtent", 1.1], props: [["acacia", 50, "out"], ["tent", 20, "out"], ["goldbanner", 24, "edge"], ["fire", 30, "edge"], ["grass", 300, "in"]] },
  "tempest-clowns": { ...meadow, sky: 0x584a78, light: [0xd8c8ff, 0x241838, 2], sun: 0xc0a8ff, motes: [0xc890ff, 0.4], props: [["tree", 150, "out"], ["house", 14, "out"], ["lantern", 30, "edge"], ["violet", 16, "edge"], ["tuft", 280, "in"]] },
  "charybdis-sea": coast,
  "charybdis-maw": { ...coast, sky: 0x3a4a62, ground: [0x6a6a60, 0x7a786a], path: [0x8a8470, 0x7a7462], light: [0xc8dcf0, 0x1c2838, 2], strip: 0x1a4a70, fog: [28, 60], motes: [0xb8d8f0, -6], props: [["cliff", 70, "out"], ["rock", 90, "edge"], ["coral", 20, "edge"], ["ribs", 8, "edge"], ["pebble", 220, "in"]] },

  "blumund-highway": highway,
  "blumund-guild": guild,
  "blumund-kabal": { ...highway, sky: 0xe8c498, light: [0xffe4c0, 0x4a3420, 2], props: [["house", 30, "out"], ["palisade", 16, "edge"], ["barrel", 40, "edge"], ["bluebanner", 22, "edge"], ["pebble", 120, "in"]] },
  "blumund-children": academy,
  "ramiris-abode": spirits,
  "ramiris-trial": { ...spirits, sky: 0x2a2458, tile: true, seal: 0x90f0ff, landmark: ["statue", 3], props: [["cliff", 60, "out"], ["column", 24, "edge"], ["orb", 60, "edge"], ["crystal", 26, "edge"]] },

  "falmuth-barrier": barrier,
  "falmuth-border": { ...highway, sky: 0xa8b8c8, ground: [0x6a8244, 0x7a944e], light: [0xf0f0f8, 0x38402c, 1.9], props: [["pine", 120, "out"], ["cliff", 30, "out"], ["whitebanner", 24, "edge"], ["palisade", 10, "edge"], ["rock", 50, "edge"], ["tuft", 280, "in"]] },
  "falmuth-fort": { ...highway, sky: 0x9aa4b4, ground: [0x6a6458, 0x7a7466], path: [0x9a9080, 0x80786a], tile: true, landmark: ["gate", 1.3], props: [["stonewall", 55, "wall"], ["tower", 7, "out"], ["whitebanner", 20, "edge"], ["crate", 30, "edge"], ["barrel", 24, "edge"]] },
  "falmuth-ambush": { ...duel, sky: 0x4a3458, seal: undefined, motes: [0xffe890, 0.9], props: [["pine", 200, "out"], ["ward", 24, "edge"], ["rock", 40, "edge"], ["tuft", 320, "in"]] },
  "falmuth-razed": razed,
  "falmuth-commander": { ...highway, sky: 0x2a2c48, light: [0xc0c8f0, 0x1a1828, 2.1], sun: 0xb8c0ff, ground: [0x4a5a38, 0x566840], path: [0x76664c, 0x665842], landmark: ["bigtent", 1.1], props: falmuthCamp },

  "carrillon-plains": eurazania,
  "carrillon-citadel": { ...eurazania, sky: 0xc86a48, tile: true, path: [0xd4a870, 0xb48c5c], landmark: ["gate", 1.3], props: [["ruin", 60, "out"], ["stonewall", 30, "wall"], ["column", 16, "edge"], ["goldbanner", 16, "edge"], ["fire", 18, "edge"], ["pebble", 160, "in"]] },
  "carrillon-throne": graveyard,
  "walpurgis-gates": { ...walpurgis, sky: 0x2a0c14, light: [0xffc0c8, 0x300810, 2.2], landmark: ["gate", 1.4], props: [["darkwall", 40, "wall"], ["statue", 18, "edge"], ["fire", 24, "edge"]] },
  "walpurgis-milim": { ...walpurgis, landmark: ["roundtable", 1], motes: [0xff80b0, 0.9], props: [["darkwall", 40, "wall"], ["blackcolumn", 24, "edge"], ["ruin", 20, "edge"], ["crater", 14, "in"], ["pebble", 120, "in"]] },
  "walpurgis-hall": { ...walpurgis, landmark: ["roundtable", 1.1] },
  "walpurgis-clayman": { ...walpurgis, sky: 0x1c0828, light: [0xe0c0ff, 0x1c0830, 2.3], carpet: 0x4a1a6a, seal: 0xc060ff, landmark: ["throne", 1.1], props: [["darkwall", 55, "wall"], ["blackcolumn", 20, "edge"], ["web", 30, "edge"], ["violet", 14, "edge"]] },
  "ruminas-roy": { ...bloodHall, landmark: ["throne", 1] },

  "crusade-vanguard": holyRoad,
  "crusade-inquisition": tribunal,
  "crusade-leaders": { ...tribunal, sky: 0xa8b8e0, ground: [0x8a8a96, 0x9a9aa6], path: [0xd8d2c0, 0xbab4a4], light: [0xfff8e8, 0x4a4a70, 1.7], landmark: ["statue", 3], props: [["stained", 40, "wall"], ["statue", 18, "edge"], ["column", 18, "edge"], ["whitebanner", 14, "edge"]] },
  "crusade-hinata": duel,
  "crusade-edward": { ...tribunal, sky: 0x2a2458, carpet: 0x3a1c6a, seal: 0xc4b5fd, motes: [0xd0c0ff, 0.6], props: [["stained", 55, "wall"], ["pillar", 24, "edge"], ["violet", 14, "edge"], ["orb", 30, "edge"]] },
  "luminus-garden": nightGarden,
  "luminus-hall": bloodHall,
  "luminus-queen": { ...bloodHall, sky: 0x1c0c30, light: [0xe8c8ff, 0x20083a, 2.3], motes: [0xff6080, -0.4], landmark: ["throne", 1.2], seal: 0xe0407a, props: [["darkwall", 55, "wall"], ["blackcolumn", 24, "edge"], ["hedge", 24, "edge"]] },

  "festival-prep": festival,
  "tournament-quartet": coliseum,
  "tournament-gobta": { ...coliseum, sky: 0xc4e0f8, motes: [0xfff090, -0.8] },
  "festival-sabotage": { ...festival, sky: 0x4a3a68, light: [0xd8c8ff, 0x2a1c3c, 2.1], sun: 0xffc890, motes: [0xffd070, 0.4], props: [["house", 30, "out"], ["stall", 44, "edge"], ["lantern", 60, "edge"], ["crate", 30, "edge"], ["pebble", 100, "in"]] },
  "tournament-masayuki": { ...coliseum, sky: 0xf0b478, light: [0xffe0b8, 0x5a3420, 2], sun: 0xffc878 },

  "labyrinth-opening": maze,
  "labyrinth-halls": { ...maze, sky: 0x201a14, ground: [0x46382a, 0x544434], path: [0x8a7456, 0x6e5c44], light: [0xffe8c0, 0x241a10, 2.3], props: [["mazewall", 55, "wall"], ["pillar", 24, "edge"], ["fire", 24, "edge"], ["bone", 40, "in"]] },
  "labyrinth-depths": { ...maze, sky: 0x0c1430, ground: [0x1e2c54, 0x283866], path: [0x46609a, 0x364c80], motes: [0x80e8ff, 0.4], props: [["mazewall", 44, "wall"], ["crystal", 70, "edge"], ["violet", 24, "edge"], ["pebble", 100, "in"]] },
  // piso de la jungla de las dríadas y Apito [A]
  "labyrinth-wardens": { ...worldTree, sky: 0x2c5a44, landmark: undefined, motes: [0xfff080, 0.5], props: [["giant", 30, "out"], ["tree", 100, "out"], ["hexpod", 16, "edge"], ["mushroom", 80, "edge"], ["flower", 280, "in"]] },
  "labyrinth-zegion": hive,
  "labyrinth-veldora": { ...maze, sky: 0x140c30, ground: [0x261c48, 0x302458], path: [0x54448a, 0x3e3270], light: [0xd8c8ff, 0x180c38, 2.4], seal: true, motes: [0xa0d0ff, 3], props: [["cliff", 70, "out"], ["violet", 100, "edge"], ["column", 20, "edge"], ["pebble", 100, "in"]] },

  "council-hall": council,
  "ruminas-nave": cathedral,
  "ruminas-crypt": { ...cathedral, sky: 0x1a060e, ground: [0x2e1c24, 0x3a242e], path: [0x5c4048, 0x44303a], light: [0xffc0c8, 0x200610, 2.3], carpet: undefined, landmark: undefined, strip: 0x8a101c, props: [["cliff", 50, "out"], ["grave", 80, "edge"], ["pillar", 30, "edge"], ["fire", 24, "edge"], ["skull", 24, "edge"], ["bone", 60, "in"]] },
  "ruminas-concert": { ...cathedral, sky: 0x2c1c50, light: [0xffd8f0, 0x2a1448, 2.3], carpet: undefined, motes: [0xffc0e8, 0.8], landmark: ["stage", 1.2], props: [["stained", 40, "wall"], ["lantern", 50, "edge"], ["beam", 14, "edge"], ["sakura", 14, "out"]] },
  "leon-gate": { ...gold, tile: true, landmark: ["gate", 1.4], props: [["goldwall", 40, "wall"], ["tower", 8, "out"], ["goldbanner", 26, "edge"], ["statue", 12, "edge"]] },
  "leon-court": { ...gold, tile: true, carpet: 0x9a2420 },
  "leon-throne": { ...gold, sky: 0x8a5a28, light: [0xffe8b0, 0x3a2000, 2], tile: true, carpet: 0x9a2420, landmark: ["throne", 1.2], seal: 0xffd860 },

  "imperial-spies": { ...imperialCamp, sky: 0x1c2438, light: [0xaac0e8, 0x101828, 2.1], sun: 0xa8c0ff, ground: [0x26402e, 0x304c36], path: [0x5a5040, 0x4c4436], props: [["pine", 230, "out"], ["rock", 60, "edge"], ["crate", 14, "edge"], ["tuft", 320, "in"]] },
  "ludora-outpost": imperialCamp,
  "ludora-arsenal": arsenal,
  "imperial-gates": { ...arsenal, sky: 0x2a2620, ground: [0x46423a, 0x524e44], path: [0x8a8474, 0x6e685c], light: [0xfff0d8, 0x201c18, 2.2], landmark: ["gate", 1.6], props: [["stonewall", 55, "wall"], ["cliff", 30, "out"], ["statue", 16, "edge"], ["fire", 18, "edge"]] },
  "imperial-purge": redWar,
  "velgrynd-clash": { ...redWar, sky: 0x9a2a10, strip: 0xff5a14, motes: [0xffa030, 2], props: [["cliff", 80, "out"], ["stalagmite", 60, "edge"], ["fire", 100, "edge"], ["crater", 20, "in"], ["pebble", 160, "in"]] },
  "ludora-marshal": { ...imperialCamp, sky: 0x3a2024, light: [0xffd0c0, 0x1c0c10, 2.1], tile: true, carpet: 0x7a1820, landmark: ["bigtent", 1.2], props: [["metalwall", 40, "wall"], ["banner", 30, "edge"], ["cannon", 14, "edge"], ["lantern", 20, "edge"]] },

  "guy-gates": { ...icePalace, carpet: undefined, landmark: ["gate", 1.5], props: [["icewall", 40, "wall"], ["peak", 6, "out"], ["iceshard", 40, "edge"], ["statue", 12, "edge"]] },
  "guy-court": icePalace,
  "guy-crimson": { ...icePalace, sky: 0x7a5a80, light: [0xffd0d8, 0x2a2050, 2], sun: 0xff9090, landmark: ["gate", 1.5] },
  "velzard-glacier": glacier,
  "velzard-caverns": iceCave,
  "velzard-lair": { ...glacier, sky: 0x8ab0d8, fog: [24, 52], motes: [0xffffff, -4], seal: 0x60c8ff, landmark: ["peak", 1.3], props: [["peak", 8, "out"], ["iceshard", 100, "edge"], ["snowrock", 40, "edge"], ["ribs", 6, "edge"]] },
  "angel-skirmish": heaven,
  "angel-captain": { ...heaven, sky: 0xf4d8b0, light: [0xfff0c8, 0x8a6a90, 1.6], seal: 0xffe070, landmark: ["gate", 1.3] },

  "milim-wastes": wastes,
  "milim-front": { ...wastes, sky: 0xa84830, motes: [0xff7830, 1], props: [["mesa", 40, "out"], ["banner", 30, "edge"], ["ribs", 8, "edge"], ["fire", 30, "edge"], ["crater", 24, "in"], ["pebble", 160, "in"]] },
  "milim-destroyer": { ...wastes, sky: 0x6a1c28, light: [0xffa0a0, 0x300810, 2.2], strip: 0xff4a14, motes: [0xff5080, 2], props: [["mesa", 60, "out"], ["rock", 70, "edge"], ["fire", 40, "edge"], ["crater", 40, "in"], ["pebble", 160, "in"]] },
  "worldtree-archers": worldTree,
  "worldtree-siege": { ...worldTree, sky: 0xd8c890, light: [0xfff0c8, 0x3a4a20, 2], motes: [0xffc060, 0.8], props: [["giant", 36, "out"], ["roots", 60, "edge"], ["whitebanner", 14, "edge"], ["fire", 24, "edge"], ["flower", 120, "in"], ["tuft", 260, "in"]] },
  "ivarage-herald": { ...chaos, seal: undefined, landmark: ["worldtree", 0.9] },
  "ivarage-awakening": chaos,
};
