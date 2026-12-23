import { describe, expect, it } from "vitest";
import { toArenaSkill } from "../src/arena/skills";
import { summonDefs } from "../src/arena/summons";
import type { ArenaPart, ArenaSkillSpec } from "../src/arena/types";
import { ownershipPerks } from "../src/data/skillEffects";
import { skills } from "../src/data/skills";
import type { CombatEffectDefinition, SkillDefinition } from "../src/types/game";
import { REFERENCE_STATS, skillScore } from "../src/utils/loadoutRecommendation";

// Firma de efecto: QUÉ hace una habilidad, sin números ni elemento (un proyectil igual con otro color cuenta como copia).
const partAtoms = (part: ArenaPart): string => [
  part.kind, part.pierce && "pierce", (part.count ?? 1) > 1 && "volley", part.blastPx && "blast", part.arc && "cone",
  part.chain !== undefined && "chain", part.drain && "drain", part.field && (part.field.follow ? "aura" : "field"), part.dashPx && "dash",
  part.debuff && `debuff:${part.debuff.stat}`, part.debuff?.stunMs && "stun", part.healAllies && "allies",
].filter(Boolean).join("+");

const spellAtoms = (spec: ArenaSkillSpec): string[] => [
  ...[spec as ArenaPart, ...(spec.extra ?? [])].map(partAtoms),
  ...(spec.buffs ?? []).map((buff) => `buff:${buff.stat}${buff.multiplier < 1 ? "-" : "+"}`),
  spec.buffAllies ? "group" : "", spec.reflect ? "reflect" : "", spec.burst ? "burst" : "",
  spec.summonId ? `summon:${spec.summonId}:${(summonDefs[spec.summonId].skills ?? []).map((s) => partAtoms(s as ArenaPart)).join(",")}` : "",
];

const passiveAtom = (effect: CombatEffectDefinition): string =>
  effect.kind === "resistance" ? `res:${effect.element}` : effect.kind === "stat-buff" ? `stat:${effect.stat}` : effect.kind === "damage-modifier" ? `dmg:${effect.condition ?? "all"}` : effect.kind === "utility" ? `utility:${effect.utilityId}` : effect.kind;

const effectsOf = (def: SkillDefinition): CombatEffectDefinition[] => !def.combatEffect ? [] : def.combatEffect.kind === "multi" ? def.combatEffect.effects : [def.combatEffect];

const signature = (def: SkillDefinition): string => {
  const spec = toArenaSkill(def);
  const atoms = spec ? spellAtoms(spec) : effectsOf(def).map(passiveAtom);
  return [...atoms, ...Object.keys(ownershipPerks[def.id] ?? {}).map((key) => `perk:${key}`)].filter(Boolean).sort().join("|");
};

// Valor de una pasiva [A]: puntos por 100 % de cada efecto (0,25 = un 25 % de fuerza siempre activa).
const RES = { physical: 1, magic: 0.8, fire: 0.6, dark: 0.5 };
const STAT = { str: 1, mag: 1, hp: 1, def: 0.8, spd: 0.7, mp: 0.5 };
const PERK: Record<string, number> = { devourHeal: 0.3, devourMp: 0.3, fragmentBonus: 1, practiceBonus: 0.1, stealChance: 0.5, sellBonus: 0.6, xpBonus: 2 };
const passiveValue = (def: SkillDefinition): number => effectsOf(def).reduce((sum, e) => sum + (
  e.kind === "resistance" ? e.percent * RES[e.element]
    : e.kind === "stat-buff" ? e.percent * STAT[e.stat]
    : e.kind === "regeneration" ? e.percentMaxHp * 6
    : e.kind === "lifesteal" ? e.percent * 2
    : e.kind === "reflect" ? e.percent
    : e.kind === "damage-modifier" ? e.percent * (e.condition === "low-hp" ? 0.5 : e.condition === "execute" ? 0.4 : 1.5)
    : e.kind === "survive" ? 0.15 : e.kind === "advisor" ? 0.1 : e.kind === "utility" ? 0.1 : 0), 0)
  + Object.entries(ownershipPerks[def.id] ?? {}).reduce((sum, [key, value]) => sum + value * PERK[key], 0);

// Dones del Verdadero Rey Demonio: regalo de raza muy avanzada, van aparte del resto de las Únicas (pedido previo del usuario).
const EXEMPT = ["infinite-regeneration", "extreme-immunity"];
const tier = (def: SkillDefinition) => (def.id.includes("manas") ? "manas" : def.category);
const median = (values: number[]) => { const s = [...values].sort((a, b) => a - b); return (s[Math.floor((s.length - 1) / 2)] + s[Math.ceil((s.length - 1) / 2)]) / 2; };

const groups: Record<string, { id: string; value: number }[]> = {};
for (const def of skills) {
  const spec = toArenaSkill(def);
  if (def.id === "predator" || EXEMPT.includes(def.id)) continue; // Depredador se usa con la tecla de devorar: no se lanza ni es pasiva
  const key = `${tier(def)}/${spec ? "activa" : "pasiva"}`;
  (groups[key] ??= []).push({ id: def.id, value: spec ? skillScore(spec, REFERENCE_STATS) : passiveValue(def) });
}

describe("habilidades: efecto único y valor parejo", () => {
  it("no hay dos habilidades con la misma firma de efecto", () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const def of skills) {
      const key = signature(def);
      if (seen.has(key)) clashes.push(`${def.id} = ${seen.get(key)} [${key}]`);
      else seen.set(key, def.id);
    }
    expect(clashes).toEqual([]);
  });

  it("dentro de cada nivel (rango 0) todas valen mediana ±30 %", () => {
    const out: string[] = [];
    for (const [name, list] of Object.entries(groups)) {
      const mid = median(list.map((entry) => entry.value));
      console.log(name, `mediana ${mid.toFixed(2)}`, list.map((e) => `${e.id}=${+e.value.toFixed(2)}`).join(" "));
      for (const entry of list) if (entry.value < mid * 0.7 - 1e-9 || entry.value > mid * 1.3 + 1e-9) out.push(`${name} ${entry.id} ${entry.value.toFixed(2)} fuera de ${(mid * 0.7).toFixed(2)}..${(mid * 1.3).toFixed(2)}`);
    }
    expect(out).toEqual([]);
  });
});
