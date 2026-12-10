import type { ArenaSkillSpec } from "../arena/types";

/*
 * Habilidades reutilizables para jefes y enemigos poderosos (novela). Son ArenaSkillSpec listas para
 * asignar a un enemigo: `enemySkills["enemy-disintegrate"]`. Sin MP (los enemigos no pagan). [N] = existe en la novela, [A] = aproximación.
 */
const spec = (s: Omit<ArenaSkillSpec, "mpCost">): ArenaSkillSpec => ({ mpCost: 0, ...s });
const debuff = (stat: "hp" | "mp" | "str" | "mag" | "def" | "spd", multiplier: number, seconds: number) => ({ stat, multiplier, durationMs: seconds * 1000 });

const list: ArenaSkillSpec[] = [
  spec({ id: "enemy-disintegrate", kind: "area", cooldownMs: 9000, power: 180, element: "magic", rangePx: 170, debuff: debuff("def", 0.5, 5) }), // [N] Desintegrar (Hinata)
  spec({ id: "enemy-energy-ray", kind: "projectile", cooldownMs: 5000, power: 120, element: "magic", rangePx: 0 }), // [N] Rayo de energía
  spec({ id: "enemy-storm", kind: "area", cooldownMs: 8000, power: 100, element: "magic", rangePx: 270 }), // [N] Tormenta (Veldora)
  spec({ id: "enemy-demon-freeze", kind: "area", cooldownMs: 10000, power: 70, element: "magic", rangePx: 300, debuff: debuff("spd", 0.3, 4) }), // [N] Congelación de Rey Demonio
  spec({ id: "enemy-demon-domination", kind: "area", cooldownMs: 12000, power: 60, element: "dark", rangePx: 320, debuff: debuff("str", 0.5, 5) }), // [N] Dominación de Rey Demonio
  spec({ id: "enemy-hellflare", kind: "area", cooldownMs: 8000, power: 150, element: "fire", rangePx: 230 }), // [N] Llama infernal
  spec({ id: "enemy-space-slash", kind: "projectile", cooldownMs: 6000, power: 140, element: "physical", rangePx: 0, debuff: debuff("def", 0.7, 4) }), // [N] Corte espacial
  spec({ id: "enemy-roar", kind: "area", cooldownMs: 7000, power: 40, element: "physical", rangePx: 290, debuff: debuff("spd", 0.6, 4) }), // [A] Grito
  spec({ id: "enemy-drain", kind: "projectile", cooldownMs: 6000, power: 60, element: "dark", rangePx: 0, extra: [{ kind: "heal", power: 0.1, element: "dark", rangePx: 0 }] }), // [N] Drenaje
  spec({ id: "enemy-gravity-crush", kind: "area", cooldownMs: 9000, power: 110, element: "dark", rangePx: 220, debuff: debuff("spd", 0.4, 4) }), // [N] Aplastamiento gravitatorio
  spec({ id: "enemy-poison-breath", kind: "area", cooldownMs: 7000, power: 50, element: "dark", rangePx: 240, debuff: debuff("def", 0.8, 5) }), // [A] Aliento venenoso
  spec({ id: "enemy-holy-judgement", kind: "projectile", cooldownMs: 8000, power: 160, element: "magic", rangePx: 0 }), // [N] Juicio sagrado (magia sagrada)
  spec({ id: "enemy-blade-storm", kind: "area", cooldownMs: 4000, power: 90, element: "physical", rangePx: 200 }), // [A] Tormenta de filos
  spec({ id: "enemy-war-cry", kind: "buff", cooldownMs: 12000, power: 0, element: "physical", rangePx: 0, buffs: [{ stat: "str", multiplier: 1.4 }, { stat: "spd", multiplier: 1.2 }], buffAllies: true, durationMs: 6000 }), // [A] Grito de guerra
  spec({ id: "enemy-aegis", kind: "buff", cooldownMs: 14000, power: 0, element: "magic", rangePx: 0, buffs: [{ stat: "def", multiplier: 1.8 }], buffAllies: true, durationMs: 6000 }), // [A] Égida
  spec({ id: "enemy-regeneration", kind: "heal", cooldownMs: 12000, power: 0.15, element: "magic", rangePx: 0 }), // [N] Regeneración
  spec({ id: "enemy-soul-reap", kind: "projectile", cooldownMs: 7000, power: 130, element: "dark", rangePx: 0, extra: [{ kind: "heal", power: 0.08, element: "dark", rangePx: 0 }] }), // [N] Siega de almas
  spec({ id: "enemy-meteor-rain", kind: "area", cooldownMs: 11000, power: 120, element: "fire", rangePx: 300 }), // [A] Lluvia de meteoros
  spec({ id: "enemy-web-bind", kind: "area", cooldownMs: 8000, power: 30, element: "physical", rangePx: 220, debuff: debuff("spd", 0.2, 3) }), // [N] Hilo pegajoso (Arachne)
];

export const enemySkills = Object.fromEntries(list.map((entry) => [entry.id, entry])) as Record<string, ArenaSkillSpec>;
export const enemySkillIds = list.map((entry) => entry.id);
