import { beforeEach, describe, expect, it } from "vitest";
import { buildPlayerActor } from "../src/arena/fromPlayer";
import { usePlayerStore } from "../src/store/usePlayerStore";

const passives = ["physical-resistance", "fire-resistance", "regenerative-body", "traveler", "fighter", "mathematician"];
const actives = ["black-ray", "reaper", "thrower", "sniper", "sloth"];

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  usePlayerStore.setState((state) => ({ player: { ...state.player, skillIds: [...passives, ...actives], intrinsicSkillIds: [] } }));
});

describe("loadout of 4 active and 4 passive skills", () => {
  it("keeps four of each and drops the rest", () => {
    usePlayerStore.getState().setPassiveSkillLoadout(passives);
    usePlayerStore.getState().setActiveSkillLoadout(actives);
    const { player } = usePlayerStore.getState();
    expect(player.passiveSkillLoadoutIds).toHaveLength(4);
    expect(player.activeSkillLoadoutIds).toHaveLength(4);
  });

  it("all four passives apply in the arena and all four actives become slots", () => {
    usePlayerStore.getState().setPassiveSkillLoadout(passives);
    usePlayerStore.getState().setActiveSkillLoadout(actives);
    const actor = buildPlayerActor(usePlayerStore.getState().player);
    expect(actor.skills).toHaveLength(4);
    expect(actor.resistances.physical).toBeGreaterThan(0); // 1.ª
    expect(actor.resistances.fire).toBeGreaterThan(0); // 2.ª
    expect(actor.regenPctPerSec).toBeGreaterThan(0); // 3.ª
    const base = usePlayerStore.getState().player.stats.spd;
    expect(actor.stats.spd).toBeGreaterThan(base.toNumber()); // 4.ª (Viajero)
  });
});
