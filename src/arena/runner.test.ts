import { expect, it } from "vitest";
import { stages } from "../data/stages";
import { competentBot } from "./bot";
import { buildPlayerActor } from "./fromPlayer";
import { ArenaRunner, STEP_MS } from "./runner";
import { createStageRun } from "./stage";
import { usePlayerStore } from "../store/usePlayerStore";

const make = () => new ArenaRunner(createStageRun(stages[0], buildPlayerActor(usePlayerStore.getState().player), [], 1, true), () => {});

it("previous/alpha permiten interpolar sin cambiar la simulación", () => {
  const whole = make(), split = make();
  for (let i = 0; i < 60; i++) whole.tick(STEP_MS, competentBot(whole.state));
  // medios fotogramas: el primero no simula (alpha ~0,5) y el segundo da el paso
  for (let i = 0; i < 60; i++) {
    const input = competentBot(split.state), before = split.state;
    split.tick(STEP_MS / 2, input);
    expect(split.state).toBe(before);
    expect(split.alpha).toBeGreaterThan(0.4);
    split.tick(STEP_MS / 2 + 1e-9, input);
    expect(split.previous).toBe(before);
    expect(split.alpha).toBeLessThan(0.1);
  }
  expect(split.state).toEqual(whole.state);
});
