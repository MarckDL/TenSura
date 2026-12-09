import { describe, expect, it } from "vitest";
import { applySynergies, activeSynergies } from "../src/arena/synergy";
import { createActor } from "../src/arena/sim";
import { affinityBonuses, namedSynergies } from "../src/data/synergies";
import { skillsById } from "../src/data/skills";

const base = () => createActor({ id: "p", side: "player", defId: "hero", stats: { hp: 100, mp: 50, str: 20, mag: 20, def: 10, spd: 30 }, x: 0 });
const ids = (list: ReturnType<typeof activeSynergies>) => list.map((entry) => entry.id);

describe("skill synergies", () => {
  it("a named synergy needs all its skills; 'anyOf' ones need just enough", () => {
    expect(ids(activeSynergies(["black-ray"]))).not.toContain("dark-reaper");
    expect(ids(activeSynergies(["black-ray", "reaper"]))).toContain("dark-reaper");
    expect(ids(activeSynergies(["sniper"]))).not.toContain("marksman");
    expect(ids(activeSynergies(["sniper", "spearhead"]))).toContain("marksman");
  });

  it("tag affinity: 2 skills of a tag give level I, 3 give level II", () => {
    const one = activeSynergies(["fighter", "traveler"]).find((entry) => entry.id === "affinity-agility");
    expect(one?.name).toMatch(/I$/);
    const two = activeSynergies(["fighter", "traveler", "sniper"]).find((entry) => entry.id === "affinity-agility");
    expect(two?.name).toMatch(/II$/);
    expect(activeSynergies(["fighter"]).some((entry) => entry.id.startsWith("affinity-"))).toBe(false);
  });

  it("applying synergies changes the actor and does not mutate the original", () => {
    const actor = base();
    const next = applySynergies(actor, ["black-ray", "reaper", "flame-breath", "fire-resistance"]);
    expect(next.perks.damage).toBeGreaterThan(0.1);
    expect(next.resistances.fire).toBeGreaterThanOrEqual(0.2);
    expect(actor.perks.damage).toBeUndefined();
    expect(actor.resistances.fire).toBeUndefined();
  });

  it("stat and hp/mp synergies scale pools too", () => {
    const next = applySynergies(base(), ["commander", "guardian"]);
    expect(next.maxHp).toBeCloseTo(108);
    expect(next.stats.hp).toBeCloseTo(108);
  });

  it("every synergy references real skills and uses an applicable effect", () => {
    for (const synergy of namedSynergies) {
      for (const id of synergy.skillIds) expect(skillsById[id], `${synergy.id}:${id}`).toBeDefined();
      const actor = base();
      const next = applySynergies(actor, synergy.skillIds);
      expect(JSON.stringify([next.stats, next.perks, next.resistances, next.regenPctPerSec, next.maxHp])
        !== JSON.stringify([actor.stats, actor.perks, actor.resistances, actor.regenPctPerSec, actor.maxHp]), synergy.id).toBe(true);
    }
    for (const tag of Object.keys(affinityBonuses)) expect(affinityBonuses[tag].effects(2).length).toBeGreaterThan(0);
  });
});

describe("synergies in the game", () => {
  it("buildPlayerActor applies synergies from the equipped loadout", async () => {
    const { usePlayerStore } = await import("../src/store/usePlayerStore");
    const { buildPlayerActor } = await import("../src/arena/fromPlayer");
    usePlayerStore.getState().resetPlayer();
    usePlayerStore.setState((state) => ({ player: { ...state.player, skillIds: ["black-ray", "reaper"], intrinsicSkillIds: [], activeSkillLoadoutIds: ["black-ray", "reaper"], passiveSkillLoadoutIds: [], spiritSkillLoadoutId: null } }));
    expect(buildPlayerActor(usePlayerStore.getState().player).perks.damage).toBeCloseTo(0.12);
    usePlayerStore.setState((state) => ({ player: { ...state.player, activeSkillLoadoutIds: ["black-ray"] } }));
    expect(buildPlayerActor(usePlayerStore.getState().player).perks.damage ?? 0).toBe(0);
  });
});
