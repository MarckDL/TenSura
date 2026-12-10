import { beforeEach, describe, expect, it } from "vitest";
import { buildPlayerActor, usesMagicBasic } from "../src/arena/fromPlayer";
import { createActor, createArena, damageBetween, stepArena } from "../src/arena/sim";
import type { ArenaActor, ArenaInput, ArenaState } from "../src/arena/types";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { parseSnapshot, serializePlayer } from "../src/utils/persistence";
import { decimal } from "../src/utils/decimal";

const mageStats = { hp: 100, mp: 30, str: 5, mag: 30, def: 5, spd: 40 };
const dummyStats = { hp: 1000, mp: 0, str: 1, mag: 1, def: 10, spd: 1 };
const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const attack = { ...none, attack: true };
const find = (state: ArenaState, id: string) => state.actors.find((a) => a.id === id)!;
const scene = (magic: boolean, mp = 30): ArenaState => {
  const p = createActor({ id: "p", side: "player", defId: "hero", stats: mageStats, x: 100, mp, flags: magic ? { magicBasic: true } : {} });
  const dummy = createActor({ id: "e", side: "enemy", defId: "common-slime", stats: dummyStats, x: 400 });
  return { ...createArena({ width: 2000, floorY: 400, player: p }), actors: [p, dummy] as ArenaActor[] };
};
const run = (state: ArenaState, input: ArenaInput, ms: number) => {
  for (let t = 0; t < ms; t += 16) state = stepArena(state, { p: input }, 16);
  return state;
};

describe("ataque básico mágico", () => {
  it("lanza un proyectil de magia (sin golpe cuerpo a cuerpo) y gasta 3 MP", () => {
    let state = stepArena(scene(true), { p: attack }, 16);
    expect(state.projectiles).toHaveLength(1);
    expect(state.projectiles[0].element).toBe("magic");
    expect(find(state, "p").mp).toBeCloseTo(27, 0);
    expect(find(state, "p").state).not.toBe("attack");
    state = run(state, none, 800);
    // mag×2 + 8 − def del enemigo, mismas fórmulas que las habilidades
    const expected = damageBetween(mageStats, dummyStats, 8, "magic");
    expect(expected).toBe(30 * 2 + 8 - 10);
    expect(find(state, "e").hp).toBe(1000 - expected);
  });

  it("alcanza a distancia, fuera del rango cuerpo a cuerpo", () => {
    const state = run(scene(true), attack, 16);
    expect(Math.abs(find(state, "e").x - find(state, "p").x)).toBeGreaterThan(200);
    expect(run(state, none, 800).actors.find((a) => a.id === "e")!.hp).toBeLessThan(1000);
  });

  it("cooldown de 420 ms: mantener J no dispara cada frame ni cae a puño", () => {
    let state = scene(true, 100);
    let casts = 0;
    for (let t = 0; t < 1300; t += 16) {
      state = stepArena(state, { p: attack }, 16);
      casts += state.events.filter((e) => e.type === "cast").length;
      expect(find(state, "p").state).not.toBe("attack");
    }
    expect(casts).toBe(4); // t = 0, 432, 864, 1296
  });

  it("el 3.er disparo seguido sale cargado (+50 %)", () => {
    let state = scene(true, 100);
    const hits: number[] = [];
    for (let t = 0; t < 2600; t += 16) {
      state = stepArena(state, { p: attack }, 16);
      for (const event of state.events) if (event.type === "hit" && event.targetId === "e") hits.push(event.amount!);
    }
    const base = 30 * 2 + 8 - 10;
    expect(hits.slice(0, 3)).toEqual([base, base, Math.floor(base * 1.5)]);
  });

  it("sin MP cae a puño (cuerpo a cuerpo)", () => {
    const state = stepArena(scene(true, 2), { p: attack }, 16);
    expect(state.projectiles).toHaveLength(0);
    expect(find(state, "p").state).toBe("attack");
  });

  it("el modo melee no cambia: ataca con puño y no gasta MP", () => {
    const state = stepArena(scene(false), { p: attack }, 16);
    expect(state.projectiles).toHaveLength(0);
    expect(find(state, "p").state).toBe("attack");
    expect(find(state, "p").mp).toBeGreaterThanOrEqual(30);
  });
});

describe("selección del modo", () => {
  it("auto: mágico si mag ≥ str × 1,2", () => {
    expect(usesMagicBasic("auto", { str: 10, mag: 12 })).toBe(true);
    expect(usesMagicBasic(undefined, { str: 10, mag: 11.9 })).toBe(false);
    expect(usesMagicBasic("auto", { str: 0, mag: 0 })).toBe(false);
    expect(usesMagicBasic("melee", { str: 1, mag: 100 })).toBe(false);
    expect(usesMagicBasic("magic", { str: 100, mag: 1 })).toBe(true);
  });

  beforeEach(() => usePlayerStore.getState().resetPlayer());
  const withStats = (str: number, mag: number) => usePlayerStore.setState((s) => ({ player: { ...s.player, stats: { ...s.player.stats, str: decimal(str), mag: decimal(mag) } } }));

  it("buildPlayerActor aplica el modo del jugador", () => {
    withStats(10, 30);
    expect(buildPlayerActor(usePlayerStore.getState().player).flags.magicBasic).toBe(true);
    usePlayerStore.getState().setBasicAttackMode("melee");
    expect(buildPlayerActor(usePlayerStore.getState().player).flags.magicBasic).toBeFalsy();
    withStats(30, 10);
    usePlayerStore.getState().setBasicAttackMode("magic");
    expect(buildPlayerActor(usePlayerStore.getState().player).flags.magicBasic).toBe(true);
  });

  it("el modo se guarda y un valor inválido se descarta", () => {
    usePlayerStore.getState().setBasicAttackMode("magic");
    const base = (mode: unknown) => JSON.stringify({ version: 2, savedAt: 1, player: { ...serializePlayer(usePlayerStore.getState().player), basicAttackMode: mode }, quiz: { status: "idle", currentQuestionIndex: 0, answers: {}, rerollsUsed: 0, currentResult: null }, stages: { clearedStageIds: [] }, city: { buildingLevels: {}, magicules: 0, lastCollectAt: 0 }, allies: { allies: [] } });
    expect(parseSnapshot(base("magic"))?.player.basicAttackMode).toBe("magic");
    expect(parseSnapshot(base("hax"))?.player.basicAttackMode).toBeUndefined();
    usePlayerStore.getState().setBasicAttackMode("nope" as never);
    expect(usePlayerStore.getState().player.basicAttackMode).toBe("magic");
  });
});
