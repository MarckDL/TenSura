import type { AllyDef } from "./allies";

export type MissionReward = {
  souls?: number;
  magicules?: number;
  materials?: Record<string, number>;
  skillId?: string;
  recruit?: AllyDef["id"];
};

export type MissionDef = {
  id: string;
  title: string;
  description: string;
  enemyId: string; // se cuenta cada baja en etapas ganadas desde que aceptas la misión
  count: number;
  requiresStageId?: string;
  reward: MissionReward;
};

export const missions: MissionDef[] = [
  { id: "hunt-slimes", title: "Limpieza de la cueva", description: "Los slimes se multiplican. Derrota a 10.", enemyId: "common-slime", count: 10, reward: { souls: 60, magicules: 30 } },
  { id: "hunt-bats", title: "Plaga de murciélagos", description: "Despeja el nido: 10 murciélagos gigantes.", enemyId: "giant-bat", count: 10, requiresStageId: "jura-cave", reward: { souls: 80, materials: { "Membrana de Ala": 3 } } },
  { id: "hunt-wolves", title: "La manada", description: "Reduce a la manada: 15 lobos del bosque.", enemyId: "forest-wolf", count: 15, requiresStageId: "jura-forest", reward: { souls: 150, materials: { "Colmillo de Lobo": 1 } } },
  { id: "recruit-goblin", title: "Reclutar al Clan Goblin", description: "Demuestra tu fuerza ante ellos: derrota a 12 goblins.", enemyId: "goblin-scout", count: 12, requiresStageId: "jura-forest", reward: { recruit: "goblin-clan" } },
  { id: "recruit-wolf", title: "Reclutar al Lobo Tormenta", description: "Derrota al Líder Lobo dos veces para ganar su respeto.", enemyId: "leader-wolf", count: 2, requiresStageId: "jura-wolf-lair", reward: { recruit: "storm-wolf" } },
  { id: "recruit-lizard", title: "Reclutar a los Lizardman", description: "Derrota a 10 exploradores lizardman.", enemyId: "lizardman-scout", count: 10, requiresStageId: "jura-swamp", reward: { recruit: "lizardman-guard" } },
  { id: "hunt-skeletons", title: "Segadores", description: "Destruye a 18 soldados esqueleto.", enemyId: "skeleton-soldier", count: 18, requiresStageId: "jura-ifrit-cavern", reward: { souls: 200, skillId: "reaper" } },
  { id: "recruit-orc", title: "Reclutar a los Orcos", description: "Derrota a 8 soldados orco.", enemyId: "orc-soldier", count: 8, requiresStageId: "jura-orc-land", reward: { recruit: "orc-guardian" } },
  { id: "hunt-orcs", title: "Furia orca", description: "Derrota a 22 soldados orco.", enemyId: "orc-soldier", count: 22, requiresStageId: "jura-ifrit-cavern", reward: { souls: 300, skillId: "berserker" } },
  { id: "hunt-commander", title: "Capitán de la aldea", description: "Dirige el asalto: derrota a 35 goblins.", enemyId: "goblin-scout", count: 35, requiresStageId: "jura-wolf-lair", reward: { souls: 180, skillId: "commander" } },
  { id: "hunt-chosen", title: "La elegida de la manada", description: "Sobrevive a 45 lobos del bosque.", enemyId: "forest-wolf", count: 45, requiresStageId: "jura-wolf-lair", reward: { souls: 250, skillId: "chosen-one" } },
  { id: "hunt-falsifier", title: "Ilusiones del nido", description: "Derrota a 28 murciélagos gigantes.", enemyId: "giant-bat", count: 28, requiresStageId: "jura-bat-nest", reward: { souls: 120, skillId: "falsifier" } },
  { id: "hunt-lust", title: "Banquete de la pradera", description: "Caza 35 conejos cornudos.", enemyId: "horn-rabbit", count: 35, requiresStageId: "jura-wolf-lair", reward: { souls: 150, skillId: "lust" } },
  { id: "hunt-envy", title: "La envidia del pantano", description: "Derrota a 28 exploradores lizardman.", enemyId: "lizardman-scout", count: 28, requiresStageId: "jura-ifrit-cavern", reward: { souls: 220, skillId: "envy" } },
  { id: "hunt-godly", title: "Huesos para la forja", description: "Reúne el material de 36 esqueletos.", enemyId: "skeleton-soldier", count: 36, requiresStageId: "jura-ifrit-cavern", reward: { souls: 260, skillId: "godly-craftsman" } },
  { id: "hunt-divine", title: "Furia imparable", description: "Derrota a 45 soldados orco.", enemyId: "orc-soldier", count: 45, requiresStageId: "jura-orc-lord", reward: { souls: 600, skillId: "divine-berserker" } },
  { id: "hunt-ifrit", title: "Jaula de llamas", description: "Derrota a Ifrit 3 veces.", enemyId: "ifrit", count: 3, requiresStageId: "jura-ifrit-cavern", reward: { souls: 500, skillId: "infinity-prison" } },
  { id: "hunt-spiders", title: "Telarañas en la cueva", description: "Limpia las telarañas: 12 arañas negras.", enemyId: "black-spider", count: 12, requiresStageId: "jura-spider-den", reward: { souls: 120, materials: { "Seda de Araña": 3 } } },
  { id: "hunt-snakes", title: "Silbidos en la oscuridad", description: "Derrota a 12 serpientes negras.", enemyId: "black-snake", count: 12, requiresStageId: "jura-spider-den", reward: { souls: 130, materials: { "Veneno de Serpiente": 3 } } },
  { id: "hunt-observer", title: "Tejedora de redes", description: "Estudia a las arañas negras: derrota a 24.", enemyId: "black-spider", count: 24, requiresStageId: "jura-spider-den", reward: { souls: 160, skillId: "observer" } },
  { id: "hunt-moths", title: "Polvo de alas", description: "Derrota a 15 Hell Moth.", enemyId: "hell-moth", count: 15, requiresStageId: "jura-moth-glade", reward: { souls: 150, materials: { "Polvo de Polilla": 3 } } },
  { id: "hunt-hobgoblins", title: "Los guerreros del clan", description: "Derrota a 12 hobgoblins.", enemyId: "hobgoblin", count: 12, requiresStageId: "jura-ogre-village", reward: { souls: 220, materials: { "Colmillo de Hobgoblin": 3 } } },
  { id: "hunt-unyielding", title: "Coraza inquebrantable", description: "Rompe la coraza de 24 escarabajos acorazados.", enemyId: "armored-beetle", count: 24, requiresStageId: "jura-wolf-lair", reward: { souls: 240, skillId: "unyielding" } },
  { id: "hunt-ogre-rage", title: "Furia del ogro", description: "Derrota a 25 ogros.", enemyId: "ogre", count: 25, requiresStageId: "jura-wolf-lair", reward: { souls: 320, skillId: "ogre-berserker" } },
  { id: "hunt-numb", title: "Veneno adormecedor", description: "Sobrevive a 24 serpientes negras.", enemyId: "black-snake", count: 24, requiresStageId: "jura-wolf-lair", reward: { souls: 260, skillId: "pain-nullification" } },
  { id: "hunt-lizard-warriors", title: "Lanzas del pantano", description: "Derrota a 15 guerreros lizardman.", enemyId: "lizardman-warrior", count: 15, requiresStageId: "jura-ifrit-cavern", reward: { souls: 350, materials: { "Lanza Lizardman": 3 } } },
  { id: "hunt-reflector", title: "Escudo de escamas", description: "Derrota a 30 guerreros lizardman.", enemyId: "lizardman-warrior", count: 30, requiresStageId: "jura-ifrit-cavern", reward: { souls: 450, skillId: "reflector" } },
  { id: "hunt-officers", title: "Decapitar al mando", description: "Derrota a 15 oficiales orco.", enemyId: "orc-officer", count: 15, requiresStageId: "jura-ifrit-cavern", reward: { souls: 450, materials: { "Insignia Orca": 3 } } },
];

export const missionsById = Object.fromEntries(missions.map((mission) => [mission.id, mission])) as Record<string, MissionDef>;
