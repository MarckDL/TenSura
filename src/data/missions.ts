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
  { id: "hunt-bats", title: "Plaga de murciélagos", description: "Despeja el nido: 8 murciélagos gigantes.", enemyId: "giant-bat", count: 8, requiresStageId: "jura-cave", reward: { souls: 80, materials: { "Membrana de Ala": 3 } } },
  { id: "hunt-wolves", title: "La manada", description: "Reduce a la manada: 12 lobos del bosque.", enemyId: "forest-wolf", count: 12, requiresStageId: "jura-forest", reward: { souls: 150, materials: { "Colmillo de Lobo": 1 } } },
  { id: "recruit-goblin", title: "Reclutar al Clan Goblin", description: "Demuestra tu fuerza ante ellos: derrota a 10 goblins.", enemyId: "goblin-scout", count: 10, requiresStageId: "jura-forest", reward: { recruit: "goblin-clan" } },
  { id: "recruit-wolf", title: "Reclutar al Lobo Tormenta", description: "Derrota al Líder Lobo dos veces para ganar su respeto.", enemyId: "leader-wolf", count: 2, requiresStageId: "jura-wolf-lair", reward: { recruit: "storm-wolf" } },
  { id: "recruit-lizard", title: "Reclutar a los Lizardman", description: "Derrota a 8 exploradores lizardman.", enemyId: "lizardman-scout", count: 8, requiresStageId: "jura-swamp", reward: { recruit: "lizardman-guard" } },
  { id: "hunt-skeletons", title: "Segadores", description: "Destruye a 10 soldados esqueleto.", enemyId: "skeleton-soldier", count: 10, requiresStageId: "jura-swamp", reward: { souls: 200, skillId: "reaper" } },
  { id: "recruit-orc", title: "Reclutar a los Orcos", description: "Derrota a 6 soldados orco.", enemyId: "orc-soldier", count: 6, requiresStageId: "jura-orc-land", reward: { recruit: "orc-guardian" } },
  { id: "hunt-orcs", title: "Furia orca", description: "Derrota a 12 soldados orco.", enemyId: "orc-soldier", count: 12, requiresStageId: "jura-orc-land", reward: { souls: 300, skillId: "berserker" } },
  { id: "hunt-commander", title: "Capitán de la aldea", description: "Dirige el asalto: derrota a 20 goblins.", enemyId: "goblin-scout", count: 20, requiresStageId: "jura-goblin-village", reward: { souls: 180, skillId: "commander" } },
  { id: "hunt-chosen", title: "La elegida de la manada", description: "Sobrevive a 25 lobos del bosque.", enemyId: "forest-wolf", count: 25, requiresStageId: "jura-forest", reward: { souls: 250, skillId: "chosen-one" } },
  { id: "hunt-falsifier", title: "Ilusiones del nido", description: "Derrota a 15 murciélagos gigantes.", enemyId: "giant-bat", count: 15, requiresStageId: "jura-bat-nest", reward: { souls: 120, skillId: "falsifier" } },
  { id: "hunt-lust", title: "Banquete de la pradera", description: "Caza 20 conejos cornudos.", enemyId: "horn-rabbit", count: 20, requiresStageId: "jura-goblin-village", reward: { souls: 150, skillId: "lust" } },
  { id: "hunt-envy", title: "La envidia del pantano", description: "Derrota a 15 exploradores lizardman.", enemyId: "lizardman-scout", count: 15, requiresStageId: "jura-swamp", reward: { souls: 220, skillId: "envy" } },
  { id: "hunt-godly", title: "Huesos para la forja", description: "Reúne el material de 20 esqueletos.", enemyId: "skeleton-soldier", count: 20, requiresStageId: "jura-swamp", reward: { souls: 260, skillId: "godly-craftsman" } },
  { id: "hunt-divine", title: "Furia imparable", description: "Derrota a 25 soldados orco.", enemyId: "orc-soldier", count: 25, requiresStageId: "jura-orc-land", reward: { souls: 600, skillId: "divine-berserker" } },
  { id: "hunt-ifrit", title: "Jaula de llamas", description: "Derrota a Ifrit 2 veces.", enemyId: "ifrit", count: 2, requiresStageId: "jura-ifrit-cavern", reward: { souls: 500, skillId: "infinity-prison" } },
];

export const missionsById = Object.fromEntries(missions.map((mission) => [mission.id, mission])) as Record<string, MissionDef>;
