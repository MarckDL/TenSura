import type { CombatElement, EnemyDefinition } from "../types/game";
import { createStats } from "../utils/stats";

// Enemigos de los capítulos 8-10 (niveles 19-30) y variantes élite. Historia aproximada (no canon salvo donde se indica):
//   Cap. 8 Frontera de Falmuth [A]: el reino de Falmuth cruza la frontera con su ejército.
//   Cap. 9 Laberinto de Veldora [A]: el laberinto bajo Tempest; Zegion, rey insecto, es [N] (guardián de las plantas profundas).
//   Cap. 10 Bestias de Carrion [N]: Phobio y los beastmen de Carrion atacan Tempest.
// La recompensa de XP sigue la curva 100·n²: ~8·R² por enemigo normal (una etapa de ~6 da ~50·R², la mitad de un nivel) y ~30·R² por jefe.
type Spec = {
  id: string; name: string; kind?: "common" | "boss"; zoneId: string; recommendedLevel: number;
  hp: number; mp?: number; str: number; mag?: number; def: number; spd: number;
  traits: string[]; element?: CombatElement; power: number; resistances?: EnemyDefinition["resistances"];
  materials: string[]; item: string; storyOrder?: number;
};

const make = (spec: Spec): EnemyDefinition => {
  const boss = spec.kind === "boss";
  const level = spec.recommendedLevel;
  const element = spec.element ?? "physical";
  return {
    id: spec.id,
    name: spec.name,
    kind: spec.kind ?? "common",
    zoneId: spec.zoneId,
    recommendedLevel: level,
    baseStats: createStats({ hp: spec.hp, mp: spec.mp ?? 60, str: spec.str, mag: spec.mag ?? 10, def: spec.def, spd: spec.spd }),
    traits: spec.traits,
    immunities: [],
    resistances: spec.resistances ?? {},
    pattern: [{ turn: 1, actionId: `${spec.id}-strike`, power: spec.power, element }],
    basicAttackPower: spec.power,
    basicAttackElement: element,
    rewards: {
      souls: boss ? 3 * level * level : 6 * level,
      experience: boss ? 30 * level * level : Math.round((8 * level * level) / 10) * 10,
      materials: spec.materials,
      skillIds: [],
      itemIds: [spec.item], // reutiliza objetos existentes (items.ts: cada enemigo suelta exactamente uno)
    },
    ...(spec.storyOrder ? { storyOrder: spec.storyOrder } : {}),
    repeatable: true,
    canFlee: !boss,
  };
};

export const lateEnemies: EnemyDefinition[] = [
  // --- Cap. 8: Frontera de Falmuth ---
  make({ id: "falmuth-soldier", name: "Soldado de Falmuth", zoneId: "falmuth-border", recommendedLevel: 19, hp: 2300, str: 90, def: 60, spd: 30, traits: ["humano", "ejército de Falmuth"], power: 30, materials: ["Insignia de Falmuth"], item: "orc-war-axe" }),
  make({ id: "falmuth-archer", name: "Arquero de Falmuth", zoneId: "falmuth-border", recommendedLevel: 20, hp: 1900, str: 70, def: 52, spd: 34, traits: ["humano", "a distancia"], power: 26, materials: ["Insignia de Falmuth"], item: "lizard-spear" }),
  make({ id: "falmuth-mage", name: "Mago de Falmuth", zoneId: "falmuth-border", recommendedLevel: 21, hp: 1900, str: 30, mag: 95, def: 50, spd: 30, traits: ["humano", "mago"], element: "magic", power: 34, materials: ["Insignia de Falmuth"], item: "black-ray-talisman" }),
  make({ id: "falmuth-knight", name: "Caballero de Falmuth", zoneId: "falmuth-fort", recommendedLevel: 21, hp: 3000, str: 100, def: 85, spd: 18, traits: ["humano", "armadura pesada"], power: 36, resistances: { physical: 0.1 }, materials: ["Placa de Acero Sagrado"], item: "officer-insignia" }),
  make({ id: "falmuth-commander", name: "Comandante de Falmuth", kind: "boss", zoneId: "falmuth-command", recommendedLevel: 22, hp: 8000, mp: 200, str: 110, def: 80, spd: 30, traits: ["humano", "comandante", "jefe de capítulo"], power: 45, materials: ["Sello del Comandante", "Placa de Acero Sagrado"], item: "orc-general-blade", storyOrder: 4 }),
  // --- Cap. 9: Laberinto de Veldora ---
  make({ id: "labyrinth-golem", name: "Gólem del Laberinto", zoneId: "labyrinth", recommendedLevel: 23, hp: 3500, str: 110, def: 95, spd: 12, traits: ["constructo", "armadura de piedra"], power: 40, resistances: { physical: 0.15 }, materials: ["Fragmento de Piedra Mágica"], item: "ogre-club" }),
  make({ id: "labyrinth-weaver", name: "Tejedora del Laberinto", zoneId: "labyrinth", recommendedLevel: 24, hp: 2500, str: 85, mag: 40, def: 60, spd: 36, traits: ["insecto", "veneno"], power: 30, materials: ["Quitina del Laberinto"], item: "serpent-fang-ring" }),
  make({ id: "labyrinth-knight", name: "Caballero Esqueleto del Laberinto", zoneId: "labyrinth", recommendedLevel: 25, hp: 3200, str: 115, def: 78, spd: 28, traits: ["no-muerto", "guardián"], power: 40, resistances: { physical: 0.1 }, materials: ["Fragmento de Piedra Mágica", "Quitina del Laberinto"], item: "gabil-trident" }),
  make({ id: "zegion", name: "Zegion, Rey Insecto", kind: "boss", zoneId: "labyrinth-depths", recommendedLevel: 26, hp: 10000, mp: 250, str: 130, def: 90, spd: 40, traits: ["insecto", "guardián del laberinto", "jefe de capítulo"], power: 52, materials: ["Núcleo de Zegion", "Quitina del Laberinto"], item: "ifrit-core", storyOrder: 5 }),
  // --- Cap. 10: Bestias de Carrion ---
  make({ id: "beastman-warrior", name: "Guerrero Bestia", zoneId: "carrion-plains", recommendedLevel: 27, hp: 5200, str: 130, def: 80, spd: 46, traits: ["beastman", "guerrero"], power: 46, materials: ["Garra de Bestia"], item: "wolf-fang-dagger" }),
  make({ id: "carrion-hawk", name: "Halcón de Carrion", zoneId: "carrion-plains", recommendedLevel: 28, hp: 3800, str: 100, def: 66, spd: 52, traits: ["beastman", "volador", "a distancia"], power: 38, materials: ["Pluma de Carrion"], item: "bat-leather-armor" }),
  make({ id: "beastman-berserker", name: "Berserker de Carrion", zoneId: "carrion-warband", recommendedLevel: 29, hp: 6000, str: 150, def: 88, spd: 44, traits: ["beastman", "frenesí"], power: 54, materials: ["Garra de Bestia", "Pluma de Carrion"], item: "hobgoblin-cleaver" }),
  make({ id: "phobio", name: "Phobio, Leopardo Negro", kind: "boss", zoneId: "carrion-warband", recommendedLevel: 30, hp: 12000, mp: 300, str: 160, def: 100, spd: 60, traits: ["beastman", "comandante", "jefe de capítulo"], power: 62, materials: ["Colmillo de Phobio", "Garra de Bestia"], item: "black-ray-talisman", storyOrder: 6 }),
];

// Variante élite de un enemigo existente: mismo nivel (la etapa no cambia de nivel recomendado), más vida y defensa y mejor botín; en la arena lleva una habilidad extra (arenaEnemies.ts).
export const makeElite = (base: EnemyDefinition): EnemyDefinition => ({
  ...base,
  id: `${base.id}-elite`,
  name: `${base.name} Élite`,
  baseStats: createStats({
    hp: base.baseStats.hp.mul(1.3).toNumber(), mp: base.baseStats.mp.mul(1.5).toNumber(), str: base.baseStats.str.mul(1.2).toNumber(),
    mag: base.baseStats.mag.mul(1.2).toNumber(), def: base.baseStats.def.mul(1.1).toNumber(), spd: base.baseStats.spd.mul(1.1).toNumber(),
  }),
  traits: [...base.traits, "élite"],
  rewards: { ...base.rewards, souls: base.rewards.souls * 2, experience: Math.round(base.rewards.experience * 2.2), skillIds: [] },
  nextEnemyId: undefined,
  stealableSkillIds: undefined,
  stealableSkills: undefined,
});

export const eliteBaseIds = ["ogre", "lizardman-warrior", "orc-officer", "falmuth-knight", "beastman-warrior"];
