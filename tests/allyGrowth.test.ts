import { beforeEach, describe, expect, it } from "vitest";
import { resolveStage } from "../src/arena/outcome";
import { buildCompanions } from "../src/arena/companions";
import { createActor, createArena, toActorStats } from "../src/arena/sim";
import { createEnemyActor } from "../src/data/arenaEnemies";
import { addAllyXp, ALLY_MAX_LEVEL, allyPowerFactor, allyStats, allyXpToNext } from "../src/data/allyGrowth";
import { enemiesById } from "../src/data/enemies";
import { stages } from "../src/data/stages";
import { tickCity } from "../src/store/cityTick";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { planFusion, workshopWorkerDiscount } from "../src/utils/skillFusion";
import { decimal } from "../src/utils/decimal";

const MIN = 60_000;
const member = (patch: Record<string, unknown> = {}) => ({ id: "ally-1", defId: "goblin-clan", name: "Gobta", level: 1, xp: 0, role: "idle", buildingId: null, ...patch }) as never;

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useAllyStore.getState().resetAllies();
  useGameStore.getState().resetProgress();
});

describe("ally growth rules", () => {
  it("xp needed grows with level and power grows 8 % per level", () => {
    expect([allyXpToNext(1), allyXpToNext(2), allyXpToNext(10)]).toEqual([100, 150, 550]);
    expect(allyPowerFactor(1)).toBe(1);
    expect(allyPowerFactor(6)).toBeCloseTo(1.4);
  });

  it("addAllyXp can level several times at once and stops at the cap", () => {
    expect(addAllyXp({ level: 1, xp: 0 }, 260)).toEqual({ level: 3, xp: 10 }); // 100 + 150
    expect(addAllyXp({ level: ALLY_MAX_LEVEL - 1, xp: 0 }, 1_000_000)).toEqual({ level: ALLY_MAX_LEVEL, xp: 0 });
    expect(addAllyXp({ level: 1, xp: 5 }, -50)).toEqual({ level: 1, xp: 5 });
  });

  it("allyStats scales the source enemy by multiplier, level and power bonus", () => {
    const base = toActorStats(enemiesById["goblin-scout"].baseStats);
    expect(allyStats("goblin-clan", 1).str).toBeCloseTo(base.str * 1.2);
    expect(allyStats("goblin-clan", 6).str).toBeCloseTo(base.str * 1.2 * 1.4);
    expect(allyStats("goblin-clan", 1, 0.1).hp).toBeCloseTo(base.hp * 1.2 * 1.1);
    expect(allyStats("goblin-clan", 6).spd).toBe(base.spd); // la velocidad no escala
  });

  it("companions in the arena use the ally level", () => {
    const low = buildCompanions([member({ role: "companion" })])[0];
    const high = buildCompanions([member({ role: "companion", level: 6 })])[0];
    expect(high.maxHp).toBeCloseTo(low.maxHp * 1.4);
  });
});

describe("ally xp from fights", () => {
  const won = (kills: string[]) => {
    const actors = [createActor({ id: "player", side: "player", defId: "x", stats: { hp: 100, mp: 1, str: 1, mag: 1, def: 1, spd: 1 }, x: 0 }),
      ...kills.map((id, index) => ({ ...createEnemyActor(id, `e${index}`, 300), hp: 0, state: "dead" as const }))];
    return { ...createArena({ width: 1800, floorY: 400, player: actors[0] }), actors, status: "won" as const };
  };

  it("only companions earn half of the experience after a win, and levels apply", () => {
    useAllyStore.setState({ allies: [member({ id: "a", role: "companion" }), member({ id: "b", name: "B", role: "idle" }), member({ id: "c", name: "C", role: "worker", buildingId: "forge" })] });
    resolveStage(won(["giant-bat", "giant-bat"]), stages[0]); // 2 * 110 xp -> companions get 110
    const [a, b, c] = useAllyStore.getState().allies;
    expect(a).toMatchObject({ level: 2, xp: 10 });
    expect(b).toMatchObject({ level: 1, xp: 0 });
    expect(c).toMatchObject({ level: 1, xp: 0 });
  });

  it("a lost fight gives the allies nothing", () => {
    useAllyStore.setState({ allies: [member({ role: "companion" })] });
    resolveStage({ ...won(["giant-bat"]), status: "lost" }, stages[0]);
    expect(useAllyStore.getState().allies[0]).toMatchObject({ level: 1, xp: 0 });
  });
});

describe("workers in buildings", () => {
  const setup = (allies: unknown[], levels: Record<string, number>) => {
    useCityStore.setState({ buildingLevels: levels, magicules: 0, lastCollectAt: 0, workerProgress: {} });
    useAllyStore.setState({ allies: allies as never });
    tickCity(1000); // fija la hora
  };
  const forgeWorker = (patch: Record<string, unknown> = {}) => member({ role: "worker", buildingId: "forge", ...patch });

  it("a forge worker produces materials of its species, one per period, with the remainder carried over", () => {
    setup([forgeWorker()], { forge: 1 });
    tickCity(1000 + 30 * MIN); // 30 min con periodo 20 -> 1 unidad y 10 min de resto
    expect(usePlayerStore.getState().player.materials["Oreja Goblin"]?.toNumber()).toBe(1);
    tickCity(1000 + 40 * MIN); // +10 min -> segunda unidad
    expect(usePlayerStore.getState().player.materials["Oreja Goblin"]?.toNumber()).toBe(2);
  });

  it("a higher-level worker is faster and a slow species (storm wolf) is slower", () => {
    setup([forgeWorker({ level: 11 })], { forge: 1 }); // periodo 20 / 1.5
    tickCity(1000 + 40 * MIN);
    expect(usePlayerStore.getState().player.materials["Oreja Goblin"]?.toNumber()).toBe(3);
    usePlayerStore.getState().resetPlayer();
    setup([forgeWorker({ defId: "storm-wolf" })], { forge: 1 });
    tickCity(1000 + 80 * MIN);
    expect(usePlayerStore.getState().player.materials["Colmillo de Lobo"]).toBeUndefined();
    tickCity(1000 + 90 * MIN);
    expect(usePlayerStore.getState().player.materials["Colmillo de Lobo"]?.toNumber()).toBe(1);
  });

  it("workers earn 2 xp per minute and level up", () => {
    setup([forgeWorker()], { forge: 1 });
    tickCity(1000 + 60 * MIN); // 120 xp -> nivel 2 con 20
    expect(useAllyStore.getState().allies[0]).toMatchObject({ level: 2, xp: 20 });
  });

  it("only council hall workers raise magicule production (+10 %, +1 % per level)", () => {
    const run = (allies: unknown[]) => {
      setup(allies, { "council-hall": 1 });
      tickCity(1000 + 10 * MIN);
      return useCityStore.getState().magicules;
    };
    const none = run([]);
    const forge = run([forgeWorker()]);
    const council = run([member({ role: "worker", buildingId: "council-hall", level: 11 })]);
    expect(none).toBe(50); // 5 por nivel * 10 min
    expect(forge).toBe(none);
    expect(council).toBe(Math.floor(50 * 1.2));
  });

  it("idle and companion allies produce nothing and gain no worker xp", () => {
    setup([member({ role: "idle" }), member({ id: "b", name: "B", role: "companion" })], { forge: 1 });
    tickCity(1000 + 120 * MIN);
    expect(usePlayerStore.getState().player.materials["Oreja Goblin"]).toBeUndefined();
    expect(useAllyStore.getState().allies.every((entry) => entry.xp === 0)).toBe(true);
  });
});

describe("workshop workers", () => {
  it("each worker cuts fusion cost by 5 %, up to 20 %", () => {
    const workers = (count: number) => Array.from({ length: count }, (_, i) => member({ id: `w${i}`, role: "worker", buildingId: "skill-workshop" }));
    expect([0, 1, 2, 9].map((n) => workshopWorkerDiscount(workers(n)))).toEqual([0, 0.05, 0.1, 0.2]);
    expect(workshopWorkerDiscount([member({ role: "worker", buildingId: "forge" })])).toBe(0);
  });

  it("planFusion applies the discount to the soul cost", () => {
    const player = { skillIds: ["degenerate", "black-ray"], intrinsicSkillIds: ["flame-breath"], souls: decimal(5000), fusedSkills: [] };
    const plain = planFusion(player, "black-ray", "flame-breath", 1);
    const cheaper = planFusion(player, "black-ray", "flame-breath", 1, undefined, 0.1);
    if (!plain.ok || !cheaper.ok) throw new Error("fusion failed");
    expect(cheaper.soulCost).toBe(Math.round(plain.soulCost * 0.9));
  });
});
