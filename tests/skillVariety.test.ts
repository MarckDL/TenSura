import { describe, expect, it } from "vitest";
import { expectedDamage, toArenaSkill } from "../src/arena/skills";
import { skillMechanics } from "../src/data/skillMechanics";
import { skills, skillsById } from "../src/data/skills";
import { combatSummary } from "../src/data/skillHelp";
import type { ArenaPart, ArenaSkillSpec } from "../src/arena/types";

const parts = (spec: ArenaSkillSpec): ArenaPart[] => [spec as ArenaPart, ...(spec.extra ?? [])];
const mechanicsOf = (spec: ArenaSkillSpec): string[] => parts(spec).flatMap((part) => [
  part.pierce ? "pierce" : "", part.count && part.count > 1 ? "volley" : "", part.blastPx ? "blast" : "", part.arc ? "cone" : "",
  part.chain !== undefined ? "chain" : "", part.drain ? "drain" : "", part.field && !part.field.follow ? "field" : "", part.field?.follow ? "aura" : "",
  part.dashPx ? "dash" : "", part.debuff?.stunMs ? "stun" : "",
]).filter(Boolean);
const active = skills.filter((skill) => toArenaSkill(skill));

describe("variedad de habilidades", () => {
  it("al menos 8 mecánicas distintas repartidas en 25 habilidades o más", () => {
    const used = new Set<string>();
    let withMechanic = 0;
    for (const skill of active) {
      const list = mechanicsOf(toArenaSkill(skill)!);
      list.forEach((mech) => used.add(mech));
      if (list.length > 0) withMechanic += 1;
    }
    expect(used.size).toBeGreaterThanOrEqual(8);
    expect(withMechanic).toBeGreaterThanOrEqual(25);
    for (const mech of ["pierce", "volley", "blast", "cone", "chain", "drain", "field", "aura", "dash", "stun"]) expect(used.has(mech), mech).toBe(true);
  });

  it("ya no hay copias: ninguna pareja de habilidades de daño comparte forma, elemento, poder y mecánica", () => {
    const seen = new Map<string, string>();
    for (const skill of active) {
      const spec = toArenaSkill(skill)!;
      if (spec.kind !== "projectile" && spec.kind !== "area") continue;
      const key = JSON.stringify({ ...spec, id: undefined, cooldownMs: undefined, mpCost: undefined });
      expect(seen.get(key), `${skill.id} es copia de ${seen.get(key)}`).toBeUndefined();
      seen.set(key, skill.id);
    }
  });

  it("el catálogo refleja la mecánica: MP, recarga y poder salen de la misma tabla", () => {
    for (const [id, tuning] of Object.entries(skillMechanics)) {
      const def = skillsById[id];
      expect(def, id).toBeDefined();
      expect(def.mpCost.toNumber(), id).toBe(tuning.mp);
      expect(def.cooldownTurns, id).toBe(tuning.cd);
      expect(def.effectDescription, id).toBe(tuning.text);
      expect(toArenaSkill(def)!.cooldownMs, id).toBe(Math.max(1500, tuning.cd * 1500));
    }
  });
});

describe("rangos: más área, menos recarga, más daño y un extra propio en el 3", () => {
  const mechSkills = Object.keys(skillMechanics).map((id) => skillsById[id]);
  it.each(mechSkills.map((def) => [def.id, def] as const))("%s", (_id, def) => {
    const [r0, r1, r2, r3] = [0, 1, 2, 3].map((rank) => toArenaSkill(def, rank)!);
    const stats = { str: 20, mag: 30 };
    for (const [lo, hi] of [[r0, r1], [r1, r2], [r2, r3]]) {
      expect(hi.cooldownMs).toBeLessThan(lo.cooldownMs);
      expect(expectedDamage(hi, stats)).toBeGreaterThan(expectedDamage(lo, stats));
    }
    expect(r3.cooldownMs).toBeCloseTo(r0.cooldownMs * 0.64, 5);
    expect(r1.cooldownMs).toBeCloseTo(r0.cooldownMs * 0.88, 5);
    const first = (spec: ArenaSkillSpec) => parts(spec).find((part) => part.kind !== "heal")!;
    if (first(r0).rangePx > 0) expect(first(r2).rangePx).toBeCloseTo(first(r0).rangePx * 1.5, 5); // +25 % por rango
    if (first(r0).dashPx) expect(first(r1).dashPx).toBeCloseTo(first(r0).dashPx! * 1.25, 5);
    if (first(r0).blastPx) expect(first(r3).blastPx).toBeCloseTo(first(r0).blastPx! * 1.75, 5);
    // El rango 3 suma un efecto propio de su mecánica respecto del 2.
    const m = (spec: ArenaSkillSpec) => JSON.stringify(parts(spec).map(({ pierce, count, chain, drain, field, debuff }) => ({ pierce, count, chain, drain, tick: field?.tickMs, stun: debuff?.stunMs })));
    expect(m(r3)).not.toBe(m(r2));
    expect(combatSummary(def, 3)).not.toBe(combatSummary(def, 2));
  });
});

describe("definitivas", () => {
  const best = (rank: number, stats: { str: number; mag: number }) => Math.max(...active
    .filter((skill) => skill.category !== "ultimate")
    .map((skill) => expectedDamage(toArenaSkill(skill, rank)!, stats)));
  const ultimates = active.filter((skill) => skill.category === "ultimate" && expectedDamage(toArenaSkill(skill)!, { str: 30, mag: 30 }) > 0);

  it("hay varias definitivas de daño", () => {
    expect(ultimates.map((skill) => skill.id)).toEqual(expect.arrayContaining(["satan", "belphegor", "asmodeus", "beelzebuth", "absolute-inversion", "final-symphony", "celestial-shot", "veldora-storm"]));
  });
  it.each([0, 3])("en rango %i cada definitiva de daño hace ≥3× el daño total de la mejor habilidad normal (mismos stats)", (rank) => {
    for (const stats of [{ str: 30, mag: 30 }, { str: 20, mag: 60 }, { str: 60, mag: 20 }]) {
      const top = best(rank, stats);
      for (const skill of ultimates) expect(expectedDamage(toArenaSkill(skill, rank)!, stats), `${skill.id} ${JSON.stringify(stats)}`).toBeGreaterThanOrEqual(3 * top);
    }
  });
  it("cuestan más MP y recargan más que cualquier normal", () => {
    const normal = active.filter((skill) => skill.category !== "ultimate" && skill.actionType === "active" && toArenaSkill(skill)!.kind !== "buff");
    const maxMp = Math.max(...normal.map((skill) => toArenaSkill(skill)!.mpCost));
    for (const skill of ultimates) {
      const spec = toArenaSkill(skill)!;
      expect(spec.mpCost, skill.id).toBeGreaterThanOrEqual(maxMp);
      expect(spec.cooldownMs, skill.id).toBeGreaterThanOrEqual(9000);
    }
  });
  it("mecánicas únicas: Beelzebuth devora y cura, Veldora cubre la pantalla, Celestial atraviesa a todos, Satan encadena", () => {
    const beel = toArenaSkill(skillsById.beelzebuth)!;
    expect(beel.drain).toBeGreaterThanOrEqual(0.8);
    expect(beel.extra?.some((part) => part.kind === "heal")).toBe(true);
    const storm = toArenaSkill(skillsById["veldora-storm"])!;
    expect(storm.kind).toBe("summon");
    expect(storm.extra?.[0].rangePx).toBeGreaterThanOrEqual(600);
    expect(toArenaSkill(skillsById["celestial-shot"])!.pierce).toBeGreaterThanOrEqual(99);
    expect(toArenaSkill(skillsById.satan)!.chain).toBeGreaterThanOrEqual(4);
    expect(toArenaSkill(skillsById.uriel)!.reflect).toBeGreaterThanOrEqual(0.6);
  });
  it("su área es mucho mayor que la de las normales", () => {
    const radius = (id: string) => Math.max(...parts(toArenaSkill(skillsById[id])!).map((part) => part.rangePx));
    const normalMax = Math.max(...active.filter((s) => s.category !== "ultimate").map((s) => Math.max(...parts(toArenaSkill(s)!).filter((p) => p.chain === undefined).map((p) => p.rangePx)))); // el alcance de una cadena no es área
    for (const id of ["satan", "belphegor", "asmodeus", "beelzebuth", "absolute-inversion", "final-symphony", "veldora-storm"]) expect(radius(id), id).toBeGreaterThan(normalMax * 1.1);
  });
});
