import { xpToReach } from "./helpers/xp";
import { beforeEach, describe, expect, it } from "vitest";
import { buildPlayerActor } from "../src/arena/fromPlayer";
import { createStageRun, stepStage } from "../src/arena/stage";
import { stages } from "../src/data/stages";
import { usePlayerStore } from "../src/store/usePlayerStore";
import type { ArenaInput } from "../src/arena/types";

// Un bot simple (se acerca, mira al objetivo y ataca; no esquiva ni usa habilidades) como regla mínima:
// si él puede completar la etapa a ese nivel, una persona con esquiva y habilidades también.
const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };

const bot = (run: ReturnType<typeof createStageRun>): ArenaInput => {
  const me = run.arena.actors.find((actor) => actor.side === "player")!;
  const foes = run.arena.actors.filter((actor) => actor.side === "enemy" && actor.hp > 0);
  if (foes.length === 0) return none;
  const target = foes.reduce((best, foe) => (Math.abs(foe.x - me.x) < Math.abs(best.x - me.x) ? foe : best));
  const dx = target.x - me.x;
  return { ...none, left: dx < -8, right: dx > 8, attack: Math.abs(dx) <= 60 };
};

const playStage = (stageId: string, experience: number) => {
  usePlayerStore.getState().resetPlayer();
  if (experience > 0) usePlayerStore.getState().grantCombatRewards({ souls: 0, experience, materials: [], skillIds: [] });
  const stage = stages.find((candidate) => candidate.id === stageId)!;
  let run = createStageRun(stage, buildPlayerActor(usePlayerStore.getState().player));
  for (let ms = 0; run.arena.status === "running" && ms < 180_000; ms += 1000 / 60) run = stepStage(run, bot(run), 1000 / 60);
  return { status: run.arena.status, level: usePlayerStore.getState().player.level };
};

describe("demo balance (bot playthrough)", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  // 3.ª ronda (normales vida x1,3 y daño x1,2; jefes vida x1,4 y daño x1,6): el bot simple (no esquiva) necesita 2 niveles en la cueva, 6 en el bosque y 26 con la araña.
  it("the cave is clearable by the plain bot at level 2 (level 1 loses after the 3rd difficulty round; a real player dodges)", () => {
    expect(playStage("jura-cave", xpToReach(2))).toEqual({ status: "won", level: 2 });
  });

  it("the forest is clearable at level 10 (the plain bot lost at 6-9 after the 6th difficulty round: normal hp x1.25 more)", () => {
    expect(playStage("jura-forest", xpToReach(10))).toEqual({ status: "won", level: 10 });
  });

  it("the leader wolf needs more than a plain bot: it loses at levels 3, 6 and even 8 (the competent bot in balanceBot.test.ts wins at 8)", () => {
    expect(playStage("jura-wolf-lair", xpToReach(3))).toEqual({ status: "lost", level: 3 });
    // El bot simple no esquiva ni usa habilidades: ya no gana al jefe (el balance de jefes se mide con el bot competente).
    expect(playStage("jura-wolf-lair", xpToReach(6))).toEqual({ status: "lost", level: 6 });
    expect(playStage("jura-wolf-lair", xpToReach(8))).toEqual({ status: "lost", level: 8 });
  });

  it("the giant black spider (level 4) is too strong for level 3 but beatable by the plain bot at level 27 (hpScale 2.2 restored) (it does not dodge; deterministic)", () => {
    expect(playStage("jura-spider-boss", xpToReach(3))).toEqual({ status: "lost", level: 3 });
    expect(playStage("jura-spider-boss", xpToReach(27))).toEqual({ status: "won", level: 27 });
  });
});
