import { beforeEach, describe, expect, it } from "vitest";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import type { ArenaState } from "../src/arena/types";
import { expectedTotalDamage, toArenaSkill } from "../src/arena/skills";
import { skills, skillsById } from "../src/data/skills";
import { recommendActives, recommendLoadout, REFERENCE_STATS } from "../src/utils/loadoutRecommendation";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { statsForLevel } from "../src/utils/progression";

// Slime nivel 56 (jugador de referencia): daño total esperado por lanzamiento a rango 0 y 3.
const stats = REFERENCE_STATS;
const total = (id: string, rank: number) => expectedTotalDamage(toArenaSkill(skillsById[id], rank)!, stats);
const casts = skills.filter((s) => (s.actionType === "active" || s.actionType === "spirit") && toArenaSkill(s));
const isManas = (id: string) => id.includes("manas");
const ultimates = casts.filter((s) => s.category === "ultimate" && !isManas(s.id));
const normals = casts.filter((s) => s.category !== "ultimate");
const bestNormal = (rank: number) => Math.max(...normals.map((s) => total(s.id, rank)));
// Definitivas que de verdad hacen daño (las de soporte puro se miden por utilidad, ver loadoutRecommendation).
const damaging = ultimates.filter((s) => total(s.id, 0) > 0).map((s) => s.id);

describe("definitivas mucho más fuertes", () => {
  it("cada definitiva con daño a rango 0 hace >= 12x (8x de poder de rango 3 x 1,5) la mejor no definitiva a rango 0", () => {
    console.table(Object.fromEntries([...normals.map((s) => s.id), ...ultimates.map((s) => s.id)].map((id) => [id, { r0: Math.round(total(id, 0)), r3: Math.round(total(id, 3)) }])));
    expect(damaging).toEqual(expect.arrayContaining(["satan", "belphegor", "asmodeus", "beelzebuth", "absolute-inversion", "final-symphony", "celestial-shot", "veldora-storm", "genesis-creator", "uriel"]));
    for (const id of damaging) expect(total(id, 0), id).toBeGreaterThanOrEqual(12 * bestNormal(0));
  });
  it("a rango 3 la definitiva supera >= 1,5x a la mejor normal a rango 3", () => {
    for (const id of damaging) expect(total(id, 3), id).toBeGreaterThanOrEqual(1.5 * bestNormal(3));
  });
  it("las Únicas quedan entre las normales y las definitivas (>= 2x la mejor intrínseca de daño directo, y muy por debajo de la peor definitiva)", () => {
    const direct = (category: string) => Math.max(...normals.filter((s) => s.category === category && s.actionType === "active").map((s) => total(s.id, 0)));
    expect(direct("unique")).toBeGreaterThanOrEqual(2 * direct("intrinsic"));
    expect(Math.min(...damaging.map((id) => total(id, 0)))).toBeGreaterThanOrEqual(12 * direct("unique"));
  });
  it("Ciel/Manas vale >= 1,5x la mejor definitiva", () => {
    const best = Math.max(...ultimates.map((s) => total(s.id, 0)));
    expect(total("ciel-manas", 0)).toBeGreaterThanOrEqual(1.5 * best);
  });
  it("Uriel: barrera para el grupo, reflejo >= 60 % y onda sagrada al romperse", () => {
    const uriel = toArenaSkill(skillsById.uriel)!;
    expect(uriel.reflect).toBeGreaterThanOrEqual(0.6);
    expect(uriel.burst!.power).toBeGreaterThan(0);
    const big = { hp: 1e6, mp: 500, str: 10, mag: 265, def: 10, spd: 10 };
    const none = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false } as const;
    const caster = createActor({ id: "p", side: "player", defId: "hero", stats: big, x: 100, skills: [uriel] });
    const foe = createActor({ id: "e", side: "enemy", defId: "x", stats: big, x: 300 });
    let state: ArenaState = { ...createArena({ width: 3000, floorY: 400, player: caster }), actors: [caster, foe] };
    state = stepArena(state, { p: { ...none, skillSlot: 0 } }, 16);
    const hpAt = (s: ArenaState) => s.actors.find((a) => a.id === "e")!.hp;
    const before = hpAt(state);
    expect(before).toBe(1e6); // al lanzar la barrera aún no hay daño
    for (let t = 0; t < (uriel.durationMs ?? 0) + 200; t += 100) state = stepArena(state, { p: none }, 100);
    expect(hpAt(state)).toBeLessThan(before - 10000); // la onda sagrada al romperse
  });
});

describe("recomendación de loadout", () => {
  const owned = ["gluttony", "beelzebuth", "veldora-storm", "uriel", "bewilder", "reaper", "black-storm"];
  it("con 3+ definitivas equipa 3 distintas y rellena con la mejor no definitiva", () => {
    const ids = recommendActives(owned, {});
    expect(ids).toHaveLength(4);
    expect(ids.slice(0, 3).sort()).toEqual(["beelzebuth", "uriel", "veldora-storm"]);
    expect(skillsById[ids[3]].category).not.toBe("ultimate");
  });
  it("con una mezcla más grande sigue incluyendo un rol de soporte/control", () => {
    const ids = recommendActives([...owned, "celestial-shot", "absolute-inversion", "satan"], {});
    expect(ids.filter((id) => skillsById[id].category === "ultimate")).toHaveLength(3);
    expect(ids).toContain("uriel");
  });
  it("valora la utilidad: la curación y la barrera puntúan frente a una normal de poco daño", () => {
    const ids = recommendActives(["uriel", "reaper", "thrower", "bewilder"], {});
    expect(ids[0]).toBe("uriel");
  });
  it("«Restaurar recomendado» del store aplica la recomendación con los rangos del jugador", () => {
    usePlayerStore.getState().resetPlayer();
    usePlayerStore.getState().captureSkills(owned);
    usePlayerStore.setState((s) => ({ player: { ...s.player, stats: statsForLevel(s.player.raceId, 56, s.player.attributeBonuses), activeSkillLoadoutIds: ["bewilder"] } }));
    usePlayerStore.getState().resetSkillLoadout();
    expect(usePlayerStore.getState().player.activeSkillLoadoutIds.slice(0, 3).sort()).toEqual(["beelzebuth", "uriel", "veldora-storm"]);
    expect(recommendLoadout(owned).activeSkillLoadoutIds).toHaveLength(4);
  });
  beforeEach(() => usePlayerStore.getState().resetPlayer());
});
