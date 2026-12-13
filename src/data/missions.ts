import { allyDefsById, type AllyDef } from "./allies";
import { enemiesById } from "./enemies";
import { itemsById } from "./items";
import { missionCatalog } from "./missionCatalog";
import { stages } from "./stages";

export type MissionReward = {
  souls?: number;
  magicules?: number;
  materials?: Record<string, number>;
  skillId?: string;
  recruit?: AllyDef["id"];
  items?: Record<string, number>; // equipo por id (el rango sale de items.ts)
  attributePoints?: number;
  fragments?: Record<string, number>; // fragmentos de habilidad
  potions?: Record<string, number>; // pociones (potions.ts)
  allyXp?: number; // experiencia que recibe cada aliado
};

// Qué hay que hacer. "kill" cuenta bajas desde que aceptas; el resto se mide sobre el estado actual (ver store/missionProgress.ts).
export type MissionGoal =
  | { type: "kill"; enemyId: string; count: number }
  | { type: "clear"; stageId: string }
  | { type: "clearNoPotion"; stageId: string } // ganar la etapa sin beber ninguna poción
  | { type: "clearFast"; stageId: string; seconds: number } // ganarla en menos de N segundos de simulación
  | { type: "deliver"; material: string; count: number } // se entregan al reclamar
  | { type: "bestiary"; enemyIds: string[]; count: number } // especies distintas ya derrotadas
  | { type: "owns"; itemId: string } // tener (o llevar equipado) ese objeto
  | { type: "upgrade"; level: number } // algún objeto mejorado a +N
  | { type: "level"; level: number }
  | { type: "skills"; count: number; rank?: number } // N habilidades (al menos de ese rango)
  | { type: "ally"; count: number; defId?: string } // N aliados, o uno concreto de esa especie
  | { type: "allyLevel"; level: number }
  | { type: "building"; buildingId: string; level: number }
  | { type: "evolution"; count: number };

export type MissionDef = {
  id: string;
  title: string;
  description: string;
  chapter: number;
  goal: MissionGoal;
  requiresStageId?: string;
  minLevel?: number;
  approx?: boolean; // [A]: aproximación propia, no es un hecho de la novela
  reward: MissionReward;
};

type LegacyMission = { id: string; title: string; description: string; enemyId: string; count: number; requiresStageId?: string; reward: MissionReward };

// Las misiones originales (ids antiguos conservados: guardados y aliados las referencian). Su capítulo sale de la etapa que exigen.
const legacy: LegacyMission[] = [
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

const chapterOfStage = (stageId?: string): number => stages.find((stage) => stage.id === stageId)?.chapter ?? 1;

export const missions: MissionDef[] = [
  ...legacy.map(({ enemyId, count, ...rest }): MissionDef => ({ ...rest, chapter: chapterOfStage(rest.requiresStageId), goal: { type: "kill", enemyId, count } })),
  ...missionCatalog,
];

export const missionsById = Object.fromEntries(missions.map((mission) => [mission.id, mission])) as Record<string, MissionDef>;

export type MissionKind = "hunt" | "boss" | "stage" | "challenge" | "gather" | "recruit" | "collect" | "craft" | "growth";
export const missionKindLabel: Record<MissionKind, string> = { hunt: "Caza", boss: "Jefe", stage: "Etapa", challenge: "Desafío", gather: "Recolección", recruit: "Reclutamiento", collect: "Colección", craft: "Fabricación", growth: "Progreso" };
export const missionKind = (mission: MissionDef): MissionKind => {
  const { goal } = mission;
  if (mission.reward.recruit) return "recruit";
  switch (goal.type) {
    case "kill": return enemiesById[goal.enemyId]?.kind === "boss" ? "boss" : "hunt";
    case "clear": return "stage";
    case "clearNoPotion": case "clearFast": return "challenge";
    case "deliver": return "gather";
    case "bestiary": return "collect";
    case "owns": case "upgrade": case "building": return "craft";
    case "ally": case "allyLevel": return "recruit";
    default: return "growth";
  }
};

export type RewardKind = "souls" | "materials" | "gear" | "allies" | "skills" | "points" | "supplies";
export const rewardKindLabel: Record<RewardKind, string> = { souls: "Almas", materials: "Materiales", gear: "Equipo", allies: "Aliados", skills: "Habilidades", points: "Puntos", supplies: "Consumibles" };
const HERBS = ["Hierba Hipokute", "Hierba Hipokute Fresca"];
export const rewardKinds = ({ reward }: MissionDef): RewardKind[] => {
  const mats = Object.keys(reward.materials ?? {});
  const kinds: [RewardKind, boolean][] = [
    ["souls", Boolean(reward.souls || reward.magicules)],
    ["materials", mats.some((name) => !HERBS.includes(name))],
    ["gear", Boolean(reward.items)],
    ["allies", Boolean(reward.recruit || reward.allyXp)],
    ["skills", Boolean(reward.skillId || reward.fragments)],
    ["points", Boolean(reward.attributePoints)],
    ["supplies", Boolean(reward.potions || mats.some((name) => HERBS.includes(name)))],
  ];
  return kinds.filter(([, on]) => on).map(([kind]) => kind);
};

// Texto corto del objetivo para la tarjeta.
export const goalText = (goal: MissionGoal): string => {
  const stageName = (id: string) => stages.find((stage) => stage.id === id)?.name ?? id;
  switch (goal.type) {
    case "kill": return `${enemiesById[goal.enemyId]?.name ?? goal.enemyId} ×${goal.count}`;
    case "clear": return `Completar «${stageName(goal.stageId)}»`;
    case "clearNoPotion": return `Completar «${stageName(goal.stageId)}» sin pociones`;
    case "clearFast": return `Completar «${stageName(goal.stageId)}» en menos de ${goal.seconds} s`;
    case "deliver": return `Entregar ${goal.count}× ${goal.material}`;
    case "bestiary": return `${goal.count} especies distintas derrotadas`;
    case "owns": return `Tener «${itemsById[goal.itemId]?.name ?? goal.itemId}»`;
    case "upgrade": return `Mejorar un objeto a +${goal.level}`;
    case "level": return `Alcanzar el nivel ${goal.level}`;
    case "skills": return goal.rank ? `${goal.count} habilidades de rango ${goal.rank}+` : `${goal.count} habilidades`;
    case "ally": return goal.defId ? `Nombrar a ${allyDefsById[goal.defId]?.name ?? goal.defId}` : `Tener ${goal.count} aliados`;
    case "allyLevel": return `Un aliado de nivel ${goal.level}`;
    case "building": return `Edificio al nivel ${goal.level}`;
    case "evolution": return "Evolucionar tu raza";
  }
};
