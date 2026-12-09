import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SageAdvicePanel } from "../src/components/UI/SageAdvicePanel";
import { hasSage, sageAdvice } from "../src/data/sageAdvice";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import { toArenaSkill } from "../src/arena/skills";
import { skillsById } from "../src/data/skills";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

beforeEach(() => usePlayerStore.getState().resetPlayer?.());
afterEach(cleanup);
const give = (extra: Record<string, unknown>) => act(() => usePlayerStore.setState((s) => ({ player: { ...s.player, ...extra } })));

describe("sage advice", () => {
  it("is hidden without Great Sage", () => {
    give({ skillIds: [], intrinsicSkillIds: [] });
    const { container } = render(<SageAdvicePanel />);
    expect(container).toBeEmptyDOMElement();
  });

  it("recommends physical skills for a strength build and unlocks more tips with rank", () => {
    give({ intrinsicSkillIds: ["great-sage"], skillIds: ["fighter", "black-ray"], stats: { ...usePlayerStore.getState().player.stats, str: decimal(126), mag: decimal(42) } });
    const player = usePlayerStore.getState().player;
    expect(hasSage(player)).toBe(true);
    const tips = (rank: number) => sageAdvice(player, [], rank).map((t) => t.title);
    expect(sageAdvice(player, [], 0)[0].text).toMatch(/físicas/);
    expect(tips(0)).not.toContain("Siguiente etapa");
    expect(tips(2)).toContain("Siguiente etapa");
    render(<SageAdvicePanel />);
    expect(screen.getByLabelText("Consejos del Gran Sabio")).toHaveTextContent("Enfoque de combate");
  });
});

describe("Healer", () => {
  it("heals allies farther away with rank", () => {
    const stats = { hp: 1000, mp: 500, str: 10, mag: 10, def: 10, spd: 40 };
    const result = (rank: number) => {
      const caster = createActor({ id: "p", side: "player", defId: "hero", stats, x: 100, skills: [toArenaSkill(skillsById.healer, rank)!], hp: 500 });
      const ally = createActor({ id: "a", side: "ally", defId: "x", stats, x: 480, hp: 500 });
      const state = { ...createArena({ width: 3000, floorY: 400, player: caster }), actors: [caster, ally] };
      return stepArena(state, { p: { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: 0, devour: false } }, 16).actors.find((a) => a.id === "a")!.hp;
    };
    expect(result(0)).toBe(500); // 380 px: fuera del radio base (300)
    expect(result(2)).toBeGreaterThan(500); // radio 450
  });
});
