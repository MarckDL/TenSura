import { beforeEach, describe, expect, it } from "vitest";
import { buildCompanions } from "../src/arena/companions";
import { createActor } from "../src/arena/sim";
import { createStageRun } from "../src/arena/stage";
import { toActorStats } from "../src/arena/sim";
import { enemiesById } from "../src/data/enemies";
import { stages } from "../src/data/stages";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { useMissionStore } from "../src/store/useMissionStore";

const HOUR = 3_600_000;
const city = (levels: Record<string, number>, magicules = 500) => useCityStore.setState({ buildingLevels: levels, magicules });
const ally = () => useAllyStore.getState();

beforeEach(() => {
  useCityStore.getState().resetCity();
  useAllyStore.getState().resetAllies();
  useGameStore.getState().resetProgress();
  useMissionStore.getState().resetMissions();
  useMissionStore.setState({ completed: ["recruit-goblin"] }); // el clan goblin ya está reclutado en estos tests
});

describe("naming allies", () => {
  it("spends magicules and creates an instance", () => {
    city({ "council-hall": 1 });
    expect(ally().nameAlly("goblin-clan", "  Gobta ")).toBe(true);
    expect(ally().allies).toHaveLength(1);
    expect(ally().allies[0]).toMatchObject({ defId: "goblin-clan", name: "Gobta", level: 1, role: "idle", buildingId: null });
    expect(useCityStore.getState().magicules).toBe(400);
  });

  it("fails without the council hall, with an empty or duplicate name, or without magicules", () => {
    city({});
    expect(ally().nameAlly("goblin-clan", "Gobta")).toBe(false);
    city({ "council-hall": 1 });
    expect(ally().nameAlly("goblin-clan", "   ")).toBe(false);
    expect(ally().nameAlly("goblin-clan", "Gobta")).toBe(true);
    expect(ally().nameAlly("goblin-clan", "gobta")).toBe(false);
    city({ "council-hall": 1 }, 99);
    expect(ally().nameAlly("goblin-clan", "Otro")).toBe(false);
    expect(ally().allies).toHaveLength(1);
  });

  it("a species that was not recruited by mission cannot be named", () => {
    city({ "council-hall": 1 });
    expect(ally().nameAlly("storm-wolf", "Lobo")).toBe(false);
    useMissionStore.setState({ completed: ["recruit-goblin", "recruit-wolf"] });
    expect(ally().nameAlly("storm-wolf", "Lobo")).toBe(true);
  });
});

describe("roles", () => {
  const two = () => {
    city({ "council-hall": 1, forge: 1 }, 1000);
    ally().nameAlly("goblin-clan", "Uno");
    ally().nameAlly("goblin-clan", "Dos");
    return ally().allies.map((member) => member.id);
  };

  it("companions are limited by the council hall level", () => {
    const [a, b] = two();
    expect(ally().companionSlots()).toBe(1);
    expect(ally().assign(a, "companion")).toBe(true);
    expect(ally().assign(b, "companion")).toBe(false);
    city({ "council-hall": 2, forge: 1 }, 0);
    expect(ally().companionSlots()).toBe(2);
    expect(ally().assign(b, "companion")).toBe(true);
  });

  it("a worker needs a built building", () => {
    const [a] = two();
    expect(ally().assign(a, "worker", "skill-workshop")).toBe(false);
    expect(ally().assign(a, "worker")).toBe(false);
    expect(ally().assign(a, "worker", "forge")).toBe(true);
    expect(ally().allies[0]).toMatchObject({ role: "worker", buildingId: "forge" });
    expect(ally().assign(a, "idle")).toBe(true);
    expect(ally().allies[0].buildingId).toBeNull();
  });
});

describe("magicule production", () => {
  it("collect pays 5 per building level per minute, +10% per worker, capped at 8 hours", () => {
    city({ "council-hall": 1 }, 0);
    useCityStore.getState().collect(1000, []); // primera llamada: solo fija la hora
    expect(useCityStore.getState().magicules).toBe(0);
    useCityStore.getState().collect(1000 + 100 * HOUR, [{ id: "w", defId: "goblin-clan", level: 1, role: "worker", buildingId: "council-hall" }]);
    expect(useCityStore.getState().magicules).toBe(Math.floor(5 * 1.1 * 480));
  });
});

describe("companions in the arena", () => {
  it("appear as ally actors with 1.2x the source enemy stats", () => {
    city({ "council-hall": 1 });
    ally().nameAlly("goblin-clan", "Gobta");
    ally().assign(ally().allies[0].id, "companion");
    const companions = buildCompanions(ally().allies);
    expect(companions).toHaveLength(1);
    expect(companions[0].side).toBe("ally");
    const base = toActorStats(enemiesById["goblin-scout"].baseStats);
    expect(companions[0].stats.str).toBeCloseTo(base.str * 1.2);
    expect(companions[0].maxHp).toBeCloseTo(base.hp * 1.2);

    const hero = createActor({ id: "player", side: "player", defId: "hero", stats: base, x: 100 });
    const run = createStageRun(stages[0], hero, companions);
    expect(run.arena.actors.filter((actor) => actor.side === "ally")).toHaveLength(1);
  });
});
