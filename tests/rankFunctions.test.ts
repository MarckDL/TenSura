import { beforeEach, describe, expect, it } from "vitest";
import { analysisLabels } from "../src/arena/hud";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import { applyPassives, toArenaSkill } from "../src/arena/skills";
import { skillsById } from "../src/data/skills";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";
import type { ArenaInput } from "../src/arena/types";

const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const stats = { hp: 1000, mp: 500, str: 10, mag: 10, def: 10, spd: 40 };

describe("rank changes what a skill does, not only its numbers", () => {
  it("Clonación: 1 copia en base, 2 en Avanzada, 3 en Trascendida", () => {
    const counts = [0, 1, 2, 3].map((rank) => {
      const caster = createActor({ id: "p", side: "player", defId: "hero", stats, x: 500, skills: [toArenaSkill(skillsById.cloning, rank)!] });
      const state = { ...createArena({ width: 3000, floorY: 400, player: caster }), actors: [caster] };
      return stepArena(state, { p: { ...none, skillSlot: 0 } }, 16).actors.filter((a) => a.side === "ally").length;
    });
    expect(counts).toEqual([1, 2, 2, 3]);
  });

  it("Gran Sabio: más información en el rótulo con cada rango", () => {
    const text = (rank: number) => {
      const hero = applyPassives(createActor({ id: "p", side: "player", defId: "hero", stats, x: 100 }), ["great-sage"], { "great-sage": rank });
      const foe = createActor({ id: "e", side: "enemy", defId: "ifrit", stats, x: 300, state: "attack" });
      return analysisLabels({ ...createArena({ width: 3000, floorY: 400, player: hero }), actors: [hero, foe] })[0].text;
    };
    expect(text(0)).not.toMatch(/Nv/);
    expect(text(1)).toMatch(/Nv/);
    expect(text(2)).toMatch(/inmune fire/);
    expect(text(3)).toMatch(/ATACA/);
  });
});

describe("fusion of improved skills", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetPlayer?.();
  });
  it("la híbrida hereda el rango medio de sus partes", () => {
    usePlayerStore.setState((s) => ({ player: { ...s.player, souls: decimal(1e9), skillIds: [...s.player.skillIds, "degenerate", "black-ray", "reaper"], skillRanks: { "black-ray": 3, reaper: 1 } } }));
    const res = usePlayerStore.getState().fuseSkills("black-ray", "reaper", 3);
    expect(res.ok).toBe(true);
    const id = Object.keys(usePlayerStore.getState().player.skillRanks).find((k) => k.startsWith("fusion:"));
    expect(usePlayerStore.getState().player.skillRanks[id!]).toBe(2);
  });
});
