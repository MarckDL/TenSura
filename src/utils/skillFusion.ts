import { toArenaSkill } from "../arena/skills";
import { skillsById } from "../data/skills";
import type { CombatEffectDefinition, CombatElement, FusedSkillRecord, FusionPart, SkillDefinition } from "../types/game";
import { decimal } from "./decimal";

// Reglas de la fusión libre (Degenerate / Fusionist). Documentadas en Obsidian: 09-Propuesta…
export const FUSION_VALUE_FACTOR = 0.8; // poder de cada parte al fusionar
export const FUSION_MP_SECONDARY = 0.4; // el MP de la híbrida = el mayor + 40 % del menor (no se suma entero: el MP del jugador no crece como el poder)
export const FUSION_SOUL_RATE = 3; // almas por punto de poder combinado
export const FUSION_GENERATION_COST = 1.5; // multiplicador por generación de híbrida
export const FUSION_MAX_PARTS = 4; // efectos distintos en una híbrida activa
export const FUSION_MAX_PASSIVE_EFFECTS = 6;
const PASSIVE_SOUL_COST = 150; // por efecto
const HEAL_POWER_WEIGHT = 100; // la curación es una fracción de vida: se pondera para el costo

export const fusionLimit = (workshopLevel: number): number => [0, 5, 10, 20][Math.min(3, Math.max(0, Math.floor(workshopLevel)))];
export const fusedId = (a: string, b: string): string => `fusion:${[a, b].sort().join("+")}`;

type FusionPlayer = { skillIds: string[]; intrinsicSkillIds: string[]; souls: ReturnType<typeof decimal>; fusedSkills: FusedSkillRecord[] };
export type FusionPlan =
  | { ok: true; def: SkillDefinition; record: FusedSkillRecord; soulCost: number; affordable: boolean }
  | { ok: false; reason: string };

const fail = (reason: string): FusionPlan => ({ ok: false, reason });

const activeParts = (def: SkillDefinition): FusionPart[] | null => {
  const spec = toArenaSkill(def);
  if (!spec || (spec.kind !== "projectile" && spec.kind !== "area" && spec.kind !== "heal")) return null;
  const parts = [spec, ...(spec.extra ?? [])].filter((part) => !part.field).map((part) => ({ shape: part.kind as FusionPart["shape"], element: part.element, power: part.power })); // kind ya se comprobó arriba
  return parts.some((part) => part.power > 0) ? parts : null; // sin efecto real (p. ej. Clonación hoy) no sirve para fusionar
};

const passiveEffects = (def: SkillDefinition): CombatEffectDefinition[] | null => {
  if (def.actionType !== "passive" || !def.combatEffect) return null;
  const list = def.combatEffect.kind === "multi" ? def.combatEffect.effects : [def.combatEffect];
  const usable = list.filter((effect) => ["resistance", "regeneration", "advisor", "lifesteal", "reflect", "damage-modifier", "survive"].includes(effect.kind) || (effect.kind === "stat-buff" && effect.durationTurns === undefined));
  return usable.length > 0 ? usable : null;
};

const partWeight = (part: FusionPart) => part.power * (part.shape === "heal" ? HEAL_POWER_WEIGHT : 1);

const mergeParts = (parts: FusionPart[]): FusionPart[] => {
  const merged: FusionPart[] = [];
  for (const part of parts) {
    const same = merged.find((candidate) => candidate.shape === part.shape && candidate.element === part.element);
    if (same) same.power += part.power;
    else merged.push({ ...part });
  }
  return merged.sort((x, y) => y.power - x.power);
};

const mergeEffects = (effects: CombatEffectDefinition[]): CombatEffectDefinition[] => {
  const merged: CombatEffectDefinition[] = [];
  for (const effect of effects) {
    const same = merged.find((candidate) =>
      candidate.kind === effect.kind &&
      (effect.kind === "resistance" ? (candidate as typeof effect).element === effect.element : effect.kind === "stat-buff" ? (candidate as typeof effect).stat === effect.stat : effect.kind === "damage-modifier" ? (candidate as typeof effect).condition === effect.condition : true));
    if (!same) merged.push({ ...effect });
    else if (effect.kind === "resistance") (same as typeof effect).percent += effect.percent;
    else if (effect.kind === "regeneration") (same as typeof effect).percentMaxHp += effect.percentMaxHp;
    else if (effect.kind === "stat-buff" || effect.kind === "damage-modifier" || effect.kind === "lifesteal" || effect.kind === "reflect") (same as typeof effect).percent += effect.percent;
  }
  return merged;
};

const round2 = (value: number) => Math.round(value * 100) / 100;

const buildDefinition = (a: SkillDefinition, b: SkillDefinition, id: string, name: string, shared: Partial<SkillDefinition>): SkillDefinition => ({
  id,
  name,
  category: "unique",
  origin: "fusion",
  description: `Fusión de ${a.name} y ${b.name}.`,
  compatibilityTags: [...new Set([...a.compatibilityTags, ...b.compatibilityTags])],
  quizEligible: false,
  baseWeight: 0,
  epBonus: decimal(0),
  implemented: true,
  actionType: "active",
  mpCost: decimal(0),
  cooldownTurns: 0,
  power: decimal(0),
  runtimeEffectId: id,
  effectDescription: `Fusión de ${a.name} y ${b.name}.`,
  acquisitionDescription: "Se crea en el Taller de Habilidades.",
  testScenario: "",
  ...shared,
});

const generationOf = (id: string, records: FusedSkillRecord[]) => records.find((record) => record.id === id)?.generation ?? 0;

// Cada aliado trabajando en el Taller abarata la fusión un 5 % (máximo 20 %).
export const workshopWorkerDiscount = (allies: { role: string; buildingId: string | null }[]): number =>
  Math.min(0.2, allies.filter((member) => member.role === "worker" && member.buildingId === "skill-workshop").length * 0.05);

// Calcula (sin tocar nada) qué saldría de fusionar dos habilidades y cuánto costaría.
export const planFusion = (player: FusionPlayer, aId: string, bId: string, workshopLevel: number, customName?: string, workerDiscount = 0): FusionPlan => {
  if (workshopLevel < 1) return fail("Construye el Taller de Habilidades para fusionar.");
  const owned = (id: string) => player.skillIds.includes(id) || player.intrinsicSkillIds.includes(id);
  if (!owned("degenerate") && !owned("fusionist")) return fail("Necesitas Degenerate o Fusionist para fusionar.");
  if (aId === bId) return fail("Elige dos habilidades distintas.");
  const a = skillsById[aId];
  const b = skillsById[bId];
  if (!a || !b || !owned(aId) || !owned(bId)) return fail("No posees una de las dos habilidades.");
  if (player.fusedSkills.length >= fusionLimit(workshopLevel)) return fail(`Límite de híbridas alcanzado (${fusionLimit(workshopLevel)}). Mejora el Taller o descompón una.`);
  const id = fusedId(aId, bId);
  if (owned(id)) return fail("Ya tienes esa fusión.");
  if (a.actionType !== b.actionType || (a.actionType !== "active" && a.actionType !== "passive")) return fail("Solo se fusionan dos activas o dos pasivas.");
  const name = customName?.trim().slice(0, 40) || `${a.name} + ${b.name}`;
  const generation = 1 + Math.max(generationOf(aId, player.fusedSkills), generationOf(bId, player.fusedSkills));
  const record: FusedSkillRecord = { id, name, parentIds: [aId, bId], generation };
  const discount = (workshopLevel >= 3 ? 0.8 : 1) * (1 - Math.min(0.2, Math.max(0, workerDiscount)));
  const generationFactor = FUSION_GENERATION_COST ** (generation - 1);

  let def: SkillDefinition;
  let rawCost: number;
  if (a.actionType === "active") {
    const partsA = activeParts(a);
    const partsB = activeParts(b);
    const blocked = !partsA ? a : !partsB ? b : null;
    if (blocked || !partsA || !partsB) return fail(`${(blocked ?? a).name} no se puede fusionar: solo valen habilidades de daño o curación.`);
    const parts = mergeParts([...partsA, ...partsB].map((part) => ({ ...part, power: round2(part.power * FUSION_VALUE_FACTOR) })));
    if (parts.length > FUSION_MAX_PARTS) return fail(`Demasiados efectos distintos (máximo ${FUSION_MAX_PARTS}).`);
    const damage = parts.filter((part) => part.shape !== "heal");
    const element: CombatElement = damage[0]?.element ?? "physical";
    def = buildDefinition(a, b, id, name, {
      actionType: "active",
      mpCost: decimal(Math.round(Math.max(a.mpCost.toNumber(), b.mpCost.toNumber()) + FUSION_MP_SECONDARY * Math.min(a.mpCost.toNumber(), b.mpCost.toNumber()))),
      cooldownTurns: Math.ceil((a.cooldownTurns + b.cooldownTurns) / 2), // equilibrio: ni la más larga ni la más corta
      power: decimal(round2(damage.reduce((sum, part) => sum + part.power, 0))),
      element,
      combatEffect: { kind: "fusion", parts },
    });
    rawCost = FUSION_SOUL_RATE * [...partsA, ...partsB].reduce((sum, part) => sum + partWeight(part), 0) * generationFactor;
  } else {
    const effectsA = passiveEffects(a);
    const effectsB = passiveEffects(b);
    const blocked = !effectsA ? a : !effectsB ? b : null;
    if (blocked || !effectsA || !effectsB) return fail(`${(blocked ?? a).name} no se puede fusionar: solo valen pasivas de resistencia, regeneración, análisis o bonos.`);
    if (workshopLevel < 2) return fail("Fusionar pasivas requiere el Taller de Habilidades nivel 2.");
    const effects = mergeEffects([...effectsA, ...effectsB]);
    if (effects.length > FUSION_MAX_PASSIVE_EFFECTS) return fail(`Demasiados efectos distintos (máximo ${FUSION_MAX_PASSIVE_EFFECTS}).`);
    def = buildDefinition(a, b, id, name, { actionType: "passive", combatEffect: { kind: "multi", effects } });
    rawCost = PASSIVE_SOUL_COST * effects.length * generationFactor;
  }
  const soulCost = Math.round(rawCost * discount);
  return { ok: true, def, record, soulCost, affordable: player.souls.gte(soulCost) };
};

// Reconstruye las híbridas guardadas (en orden, porque unas dependen de otras). Ignora registros inválidos.
export const registerFusedSkills = (records: FusedSkillRecord[]): FusedSkillRecord[] => {
  const registered: FusedSkillRecord[] = [];
  for (const record of Array.isArray(records) ? records : []) {
    const valid = record && typeof record.id === "string" && typeof record.name === "string" && Array.isArray(record.parentIds) && record.parentIds.length === 2 && record.parentIds.every((id) => typeof id === "string");
    if (!valid) continue;
    const [aId, bId] = record.parentIds;
    const everything = Object.keys(skillsById);
    const plan = planFusion({ skillIds: everything, intrinsicSkillIds: [], souls: decimal(0), fusedSkills: [] }, aId, bId, 3, record.name);
    // El plan se calcula como si todo fuese propio y sin límite; solo se usa su definición.
    if (!plan.ok && !/Ya tienes/.test(plan.reason)) continue;
    const def = plan.ok ? plan.def : skillsById[record.id];
    if (!def || record.id !== fusedId(aId, bId)) continue;
    skillsById[record.id] = { ...def, name: record.name };
    registered.push({ id: record.id, name: record.name, parentIds: [aId, bId], generation: Number.isFinite(record.generation) ? Math.max(1, Math.floor(record.generation)) : 1 });
  }
  return registered;
};
