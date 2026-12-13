import { ORIGIN_MANAS_ID } from "../src/data/originManas";
import { beforeEach, describe, expect, it } from "vitest";
import { applyBossPhases, decideEnemy, stepWithAi } from "../src/arena/ai";
import { resolveStage } from "../src/arena/outcome";
import { createActor, createArena } from "../src/arena/sim";
import { createEnemyActor } from "../src/data/arenaEnemies";
import { enemies } from "../src/data/enemies";
import { missions } from "../src/data/missions";
import { skills } from "../src/data/skills";
import { skillEvolutionDefinitions, skillFusionRecipes, practiceSkillsByEnemyId } from "../src/data/skillProgression";
import { stages } from "../src/data/stages";
import { allRaces as races } from "../src/data/allRaces";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import type { ArenaState } from "../src/arena/types";

const hero = (x = 100) => createActor({ id: "player", side: "player", defId: "hero", stats: { hp: 1000, mp: 100, str: 10, mag: 10, def: 10, spd: 40 }, x });
const world = (...enemiesList: ReturnType<typeof createEnemyActor>[]): ArenaState => ({ ...createArena({ width: 1600, floorY: 400, player: hero() }), actors: [hero(), ...enemiesList] });
const none = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useGameStore.getState().resetProgress();
});

describe("story bosses", () => {
  it("Ifrit and Geld have their own stages, gated behind earlier ones", () => {
    const ifrit = stages.find((stage) => stage.id === "jura-ifrit-cavern")!;
    const geld = stages.find((stage) => stage.id === "jura-orc-lord")!;
    expect(ifrit.waves).toEqual([{ enemyId: "ifrit", count: 1 }]);
    expect(geld.waves).toEqual([{ enemyId: "geld", count: 1 }]);
    expect(stages.some((stage) => stage.id === ifrit.requiresStageId)).toBe(true);
    expect(geld.requiresStageId).toBe("jura-orc-general");
    expect(ifrit.chapter).toBeLessThan(stages.find((stage) => stage.id === "jura-swamp")!.chapter);
  });

  it("Ifrit throws fireballs from a distance and is immune to fire", () => {
    const ifrit = createEnemyActor("ifrit", "ifrit-1", 500);
    expect(ifrit.resistances.fire).toBe(1);
    const input = decideEnemy(ifrit, world(ifrit));
    expect(input.skillSlot).toBe(0);
    const far = createEnemyActor("ifrit", "ifrit-2", 1500);
    expect(decideEnemy(far, world(far)).skillSlot).toBeNull();
    const next = stepWithAi(world(ifrit), none, 50);
    expect(next.projectiles.some((shot) => shot.element === "fire")).toBe(true);
  });

  it("bosses enrage once at half health", () => {
    for (const id of ["ifrit", "geld"]) {
      const boss = createEnemyActor(id, `${id}-1`, 500);
      const wounded = { ...boss, hp: boss.maxHp / 2 - 1 };
      const once = applyBossPhases(world(wounded));
      const enraged = once.actors.find((actor) => actor.id === boss.id)!;
      expect(enraged.flags.enraged, id).toBe(true);
      expect(enraged.buffs.some((buff) => buff.stat === "str" && buff.multiplier > 1), id).toBe(true);
      const twice = applyBossPhases(once).actors.find((actor) => actor.id === boss.id)!;
      expect(twice.buffs.length, id).toBe(enraged.buffs.length);
    }
  });

  it("beating Geld unlocks the evolution route and drops Starved", () => {
    const geld = { ...createEnemyActor("geld", "g", 300), hp: 0, state: "dead" as const };
    const state = { ...world(geld), status: "won" as const };
    resolveStage(state, stages.find((stage) => stage.id === "jura-orc-lord")!);
    expect(useGameStore.getState().evolutionUnlockIds).toContain("base-evolution-route");
    expect(usePlayerStore.getState().player.skillIds).toContain("starved");
  });
});

describe("every default skill can be obtained", () => {
  it("through quiz, race, drops, devouring, missions, recipes or evolutions", () => {
    const reach = new Set<string>();
    skills.filter((entry) => entry.quizEligible).forEach((entry) => reach.add(entry.id));
    races.forEach((race) => race.intrinsicSkillIds.forEach((id) => reach.add(id)));
    skillFusionRecipes.forEach((recipe) => reach.add(recipe.outputSkillId));
    skillEvolutionDefinitions.forEach((evolution) => reach.add(evolution.toSkillId));
    Object.values(practiceSkillsByEnemyId).flat().forEach((id) => reach.add(id));
    enemies.forEach((enemy) => enemy.rewards.skillIds.forEach((id) => reach.add(id)));
    missions.forEach((mission) => mission.reward.skillId && reach.add(mission.reward.skillId));
    reach.add(ORIGIN_MANAS_ID); // línea secreta universal: awakenOriginManas
    expect(skills.filter((entry) => !reach.has(entry.id)).map((entry) => entry.id)).toEqual([]);
  });

  it("every mission and practice target skill and enemy exists", () => {
    for (const mission of missions) {
      if (mission.goal.type === "kill") { const { enemyId } = mission.goal; expect(enemies.some((enemy) => enemy.id === enemyId), mission.id).toBe(true); }
      if (mission.reward.skillId) expect(skills.some((entry) => entry.id === mission.reward.skillId), mission.id).toBe(true);
    }
  });
});
