import type { CombatEffectDefinition, StatKey } from "../types/game";

// Sinergias: bonos que aparecen al llevar equipadas (activas, pasivas o de espíritu) ciertas habilidades juntas.
export type Synergy = { id: string; name: string; skillIds: string[]; anyOf?: number; effects: CombatEffectDefinition[]; description: string };

const dmg = (percent: number, condition?: "low-hp" | "execute"): CombatEffectDefinition => ({ kind: "damage-modifier", percent, ...(condition ? { condition } : {}) });
const stat = (s: StatKey, percent: number): CombatEffectDefinition => ({ kind: "stat-buff", stat: s, percent });

// skillIds: se exigen todas, salvo que `anyOf` diga cuántas de la lista bastan.
export const namedSynergies: Synergy[] = [
  { id: "predator-sage", name: "Depredador y Gran Sabio", skillIds: ["predator", "great-sage"], effects: [{ kind: "lifesteal", percent: 0.05 }, stat("mag", 0.08)], description: "Devorar y analizar a la vez: robas un 5 % de vida y +8 % de magia." },
  { id: "dark-reaper", name: "Segador oscuro", skillIds: ["black-ray", "reaper"], effects: [dmg(0.12)], description: "Rayo Negro y Reaper: +12 % de daño." },
  { id: "fire-soul", name: "Alma de fuego", skillIds: ["flame-breath", "fire-resistance"], effects: [{ kind: "resistance", element: "fire", percent: 0.2 }, dmg(0.08)], description: "Aliento de Llamas con resistencia al fuego: +20 % de resistencia al fuego y +8 % de daño." },
  { id: "pain-fury", name: "Furia sin dolor", skillIds: ["berserker", "pain-nullification"], effects: [dmg(0.3, "low-hp")], description: "Cuanto más herido, más fuerte: hasta +30 % de daño extra." },
  { id: "martial-art", name: "Arte marcial", skillIds: ["fighter", "martial-master"], effects: [dmg(0.1), stat("spd", 0.05)], description: "+10 % de daño y +5 % de velocidad." },
  { id: "living-wall", name: "Muralla viva", skillIds: ["guardian", "unyielding"], effects: [{ kind: "resistance", element: "physical", percent: 0.1 }, stat("def", 0.08)], description: "Guardian con Unyielding: +10 % de resistencia física y +8 % de defensa." },
  { id: "second-wind", name: "Segundo aliento", skillIds: ["healer", "regenerative-body"], effects: [{ kind: "regeneration", percentMaxHp: 0.01 }], description: "Healer y Cuerpo Regenerativo: regeneras un 1 % extra de vida por segundo." },
  { id: "marksman", name: "Tirador", skillIds: ["sniper", "thrower", "spearhead"], anyOf: 2, effects: [dmg(0.1)], description: "Dos habilidades de proyectil físico: +10 % de daño." },
  { id: "mind-games", name: "Juegos mentales", skillIds: ["bewilder", "falsifier", "charm", "suppressor"], anyOf: 2, effects: [stat("mag", 0.1)], description: "Dos habilidades que debilitan al objetivo: +10 % de magia." },
  { id: "deadly-sins", name: "Pecados capitales", skillIds: ["pride", "envy", "wrath", "sloth", "greed", "lust", "gluttony"], anyOf: 2, effects: [dmg(0.1), { kind: "lifesteal", percent: 0.03 }], description: "Dos pecados capitales: +10 % de daño y 3 % de robo de vida." },
  { id: "war-chief", name: "Jefe de guerra", skillIds: ["commander", "guardian"], effects: [{ kind: "resistance", element: "magic", percent: 0.1 }, stat("hp", 0.08)], description: "Commander y Guardian: +10 % de resistencia mágica y +8 % de vida." },
  { id: "last-stand", name: "Última resistencia", skillIds: ["survivor", "chosen-one"], effects: [{ kind: "regeneration", percentMaxHp: 0.01 }, dmg(0.15, "low-hp")], description: "Superviviente y Chosen One: regeneras más y golpeas más fuerte al límite." },
  // Definitivas
  { id: "wisdom-hunger", name: "Sabiduría y Hambre", skillIds: ["raphael", "beelzebuth"], effects: [{ kind: "lifesteal", percent: 0.08 }, stat("mag", 0.15)], description: "Raphael y Beelzebuth: devoras con cálculo perfecto (+8 % de robo de vida, +15 % de magia)." },
  { id: "true-demon-lord-set", name: "Cuatro definitivas", skillIds: ["raphael", "beelzebuth", "uriel", "veldora-storm"], anyOf: 3, effects: [dmg(0.25), stat("str", 0.15), stat("mag", 0.15), { kind: "regeneration", percentMaxHp: 0.01 }], description: "Tres de las cuatro definitivas del Rey Demonio: +25 % de daño, +15 % de fuerza y magia y regeneración." },
  { id: "absolute-bulwark", name: "Bastión absoluto", skillIds: ["uriel", "eternal", "indomitable"], anyOf: 2, effects: [{ kind: "resistance", element: "physical", percent: 0.15 }, { kind: "resistance", element: "magic", percent: 0.15 }], description: "Uriel con una definitiva de resistencia: -15 % de daño físico y mágico." },
  { id: "merciful-oath", name: "Juramento misericordioso", skillIds: ["raguel", "uriel"], effects: [{ kind: "regeneration", percentMaxHp: 0.015 }, stat("def", 0.1)], description: "Raguel y Uriel: regeneras un 1,5 % por segundo y +10 % de defensa." },
  { id: "storm-sage", name: "Tormenta sabia", skillIds: ["veldora-storm", "raphael"], effects: [dmg(0.15), stat("mp", 0.2)], description: "Veldora y Raphael: +15 % de daño y +20 % de MP." },
];

// Afinidad: varias habilidades con la misma etiqueta dan un bono pequeño. 2 → nivel 1, 3 o más → nivel 2.
export const affinityBonuses: Record<string, { name: string; effects: (level: 1 | 2) => CombatEffectDefinition[] }> = {
  strength: { name: "Fuerza", effects: (l) => [stat("str", l === 1 ? 0.05 : 0.1)] },
  magic: { name: "Magia", effects: (l) => [stat("mag", l === 1 ? 0.05 : 0.1)] },
  agility: { name: "Agilidad", effects: (l) => [stat("spd", l === 1 ? 0.05 : 0.1)] },
  resilience: { name: "Resistencia", effects: (l) => [stat("def", l === 1 ? 0.05 : 0.1)] },
  predator: { name: "Depredador", effects: (l) => [{ kind: "lifesteal", percent: l === 1 ? 0.02 : 0.04 }] },
  shadow: { name: "Sombra", effects: (l) => [dmg(l === 1 ? 0.04 : 0.08)] },
  spirit: { name: "Espíritu", effects: (l) => [stat("mp", l === 1 ? 0.08 : 0.15)] },
  fire: { name: "Fuego", effects: (l) => [{ kind: "resistance", element: "fire", percent: l === 1 ? 0.08 : 0.15 }] },
};
