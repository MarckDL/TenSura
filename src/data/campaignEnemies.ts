import type { EnemyDefinition } from "../types/game";
import type { ArenaEnemyDef } from "./arenaEnemies";
import { shot, weaken } from "./endgameEnemies";
import { enemySkills } from "./enemySkills";
import { relevel } from "./lateEnemies";

// Variantes de campaña: enemigos propios de cada etapa, con stats interpolados desde una especie base (relevel) y su propia
// apariencia/habilidades. [N] = el evento es canon (novela), el enemigo concreto es aproximación propia [A].
type Variant = {
  id: string; name: string; from: string; level: number; item?: string; traits?: string[];
  boss?: boolean; // jefe de pantalla: kind "boss" y XP 30·L²
  color?: string; shapeKind?: ArenaEnemyDef["shape"]["kind"]; element?: EnemyDefinition["basicAttackElement"];
  arena?: Partial<ArenaEnemyDef>;
};

const lite = { ...enemySkills["enemy-disintegrate"], id: "enemy-disintegrate-lite", power: 110 };

export const variants: Variant[] = [
  { id: "black-serpent", name: "Serpiente Negra Ancestral", from: "black-snake", level: 4, item: "shuna-spider-kimono", color: "#1e1b4b", arena: { hpScale: 2 } }, // cueva, v1 [A]
  { id: "horn-rabbit-alpha", name: "Conejo Cornudo Alfa", from: "horn-rabbit", level: 4, color: "#a16207", arena: { hpScale: 1.9 } },
  { id: "direwolf-alpha", name: "Lobo Colmillo Alfa", from: "forest-wolf", level: 6, color: "#475569", arena: { hpScale: 2.2 } },
  { id: "dwargon-ruffian", name: "Pendenciero de Dwargon", from: "hobgoblin", level: 6, item: "kaijin-magisteel-katana", color: "#78716c", shapeKind: "knight", arena: { hpScale: 1.5 } }, // riña en el bar [N]
  { id: "flame-wisp", name: "Llama de Ifrit", from: "hell-moth", level: 11, element: "fire", color: "#f97316" },
  { id: "ogre-brute", name: "Ogro Bruto", from: "ogre", level: 10, item: "kurobe-black-lightning", color: "#9a3412" },
  { id: "orc-berserker", name: "Orco Frenético", from: "orc-officer", level: 11, color: "#7f1d1d" },
  { id: "dwarf-royal-guard", name: "Guardia Real Enano", from: "falmuth-knight", level: 18, color: "#d97706" },
  { id: "gazel", name: "Gazel Dwargo, Rey Héroe", from: "geld", level: 19, boss: true, shapeKind: "knight", color: "#eab308", arena: { hpScale: 3 } }, // prueba a Rimuru: sobrevivir [N]
  { id: "tear-clown", name: "Tear, la Bufona", from: "carrion-hawk", level: 22, shapeKind: "mage", color: "#a21caf", item: "tear-scythe", arena: { hpScale: 1.6 } },
  { id: "footman-clown", name: "Footman, el Bufón", from: "beastman-berserker", level: 22, color: "#0369a1", arena: { hpScale: 1.5 } },
  { id: "megalodon", name: "Megalodonte", from: "beastman-warrior", level: 23, shapeKind: "snake", color: "#0e7490" },
  { id: "charybdis", name: "Caribdis", from: "phobio", level: 24, boss: true, shapeKind: "snake", color: "#164e63", arena: { hpScale: 3.2 } }, // Milim la destruye [N]
  { id: "child-kenya", name: "Kenya, niño invocado", from: "falmuth-soldier", level: 23, color: "#f59e0b" },
  { id: "child-alice", name: "Alice, niña invocada", from: "falmuth-mage", level: 24, color: "#ec4899" },
  { id: "ramiris-warden", name: "Espíritu Guardián de Ramiris", from: "falmuth-mage", level: 24, shapeKind: "icespirit", color: "#a78bfa", arena: { hpScale: 2.4 } },
  { id: "hinata-ambush", name: "Hinata, la emboscada", from: "hinata", level: 28, boss: true, item: "moonlight-rapier", arena: { skills: [lite] } }, // escapar [N]
  { id: "dragon-faithful", name: "Fiel del Dragón", from: "falmuth-soldier", level: 31, color: "#b91c1c" }, // Eurazania [A]
  { id: "dragon-acolyte", name: "Acólito del Dragón", from: "falmuth-mage", level: 32, color: "#fb7185" },
  { id: "yamza", name: "Yamza, caudillo de los Fieles", from: "falmuth-knight", level: 33, item: "guren-katana", color: "#991b1b", arena: { hpScale: 2.2, skills: [shot("yamza-bolt", 33, 0.1, "dark", 3000)] } },
  { id: "adalmann", name: "Adalmann, el Sabio Caído", from: "clayman", level: 33, boss: true, color: "#6b7280" },
  { id: "milim-walpurgis", name: "Milim, controlada", from: "milim", level: 34, boss: true, arena: { hpScale: 12, skills: [shot("dragon-buster", 34, 0.4, "fire", 5500)] } },
  { id: "roy-substitute", name: "Roy Valentine, falso Luminus", from: "roy-valentine", level: 35, boss: true, arena: { hpScale: 0.5, skills: [shot("blood-lance", 35, 0.01, "dark", 3200, weaken(0.8))] } },
  { id: "church-inquisitor", name: "Inquisidor de la Iglesia", from: "church-paladin", level: 36, item: "curse-sword", color: "#fde047", arena: { hpScale: 1.4 } },
  { id: "edward-sage", name: "Edward, Gran Sabio", from: "church-exorcist", level: 37, item: "dragon-buster", color: "#c4b5fd", arena: { hpScale: 1.8 } },
  { id: "gobta-champion", name: "Gobta, Campeón del Torneo", from: "carrillon-guard", level: 40, item: "gobta-kodachi", shapeKind: "goblin", color: "#65a30d" }, // vence a Masayuki [N]
  { id: "masayuki", name: "Masayuki Hinata, el Héroe", from: "leon", level: 41, boss: true, color: "#38bdf8", item: "excalibur", arena: { hpScale: 1.2, skills: [shot("golden-slash", 41, 0, "magic", 3000, weaken(0.8))] } },
  { id: "dryad-guardian", name: "Dríada del Laberinto", from: "labyrinth-weaver", level: 42, shapeKind: "mage", color: "#15803d" },
  { id: "apito", name: "Apito, Reina Avispa", from: "zegion", level: 45, shapeKind: "moth", color: "#ca8a04", arena: { hpScale: 1.2 } },
  { id: "veldora-guardian", name: "Veldora, guardián del Laberinto", from: "velzard", level: 48, boss: true, color: "#60a5fa", arena: { skills: [shot("veldora-storm", 48, 0.4, "magic", 5500)] } },
  { id: "council-guard", name: "Guardia del Consejo", from: "leon-knight", level: 46, color: "#94a3b8" },
  { id: "imperial-gatekeeper", name: "Guardián de las Ocho Puertas", from: "ludora-juggernaut", level: 52, item: "imperial-magic-armor", color: "#334155" },
  { id: "velgrynd", name: "Velgrynd, Dragona de Fuego", from: "velzard", level: 54, boss: true, color: "#ef4444", element: "fire", arena: { skills: [shot("dragon-buster", 54, 0.4, "fire", 5500)] } },
  { id: "seraph-soldier", name: "Serafín Soldado", from: "dragonoid-soldier", level: 56, shapeKind: "knight", color: "#fef3c7" },
  { id: "seraph-captain", name: "Capitán Serafín", from: "dragonoid-soldier", level: 57, shapeKind: "knight", color: "#fde68a", arena: { hpScale: 2 } },
  { id: "ivarage", name: "Ivarage, el Dios Maligno", from: "guy-crimson", level: 60, boss: true, color: "#581c87", arena: { skills: [shot("crimson-annihilation", 60, 0.45, "dark", 5000)] } },
];

export const buildCampaignEnemies = (all: EnemyDefinition[]): EnemyDefinition[] => variants.map((v) => {
  const base = all.find((enemy) => enemy.id === v.from)!;
  const level = v.level;
  const out = relevel(base, level, {
    id: v.id, name: v.name, traits: v.traits ?? [...base.traits.filter((t) => !t.startsWith("jefe")), v.boss ? "jefe de capítulo" : "variante de campaña"],
    kind: v.boss ? "boss" : base.kind === "boss" ? "common" : base.kind, canFlee: !v.boss, nextEnemyId: undefined, stealableSkillIds: undefined, stealableSkills: undefined, storyOrder: undefined,
    ...(v.element ? { basicAttackElement: v.element } : {}),
  });
  const xp = v.boss ? (level > 30 ? 21 : 30) * level * level : out.rewards.experience;
  out.rewards = { ...out.rewards, experience: xp, skillIds: [], itemIds: [v.item ?? base.rewards.itemIds?.[0] ?? "slime-gel-charm"], evolutionUnlockId: undefined };
  return out;
});

export const buildCampaignArenaDefs = (defs: Record<string, ArenaEnemyDef>): Record<string, ArenaEnemyDef> =>
  Object.fromEntries(variants.map((v) => {
    const base = defs[v.from];
    return [v.id, { ...base, enemyId: v.id, shape: { ...base.shape, kind: v.shapeKind ?? base.shape.kind, color: v.color ?? base.shape.color }, ...(v.boss ? { behavior: "boss-endgame" as const } : {}), ...v.arena }];
  }));
