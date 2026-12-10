import { beforeEach, describe, expect, it } from "vitest";
import { readKeyboard } from "../src/arena/input";
import { applyPotion } from "../src/arena/potions";
import { ArenaRunner, STEP_MS, type PotionHooks } from "../src/arena/runner";
import { createActor } from "../src/arena/sim";
import { createStageRun } from "../src/arena/stage";
import type { ArenaInput } from "../src/arena/types";
import { FRESH_HERB, HERB, POTION_COOLDOWN_MS, potionSellPrice, potionsById, potions } from "../src/data/potions";
import { stages } from "../src/data/stages";
import { brewPotion, buyHerb, buyPotion, consumePotion, pickPotion, potionCount, sellPotion } from "../src/store/potionActions";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";
import { parseSnapshot, serializePlayer } from "../src/utils/persistence";

const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const hero = () => createActor({ id: "player", side: "player", defId: "hero", stats: { hp: 1000, mp: 100, str: 20, mag: 5, def: 50, spd: 40 }, x: 100 });
const arenaWith = (hp: number, mp = 100) => {
  const run = createStageRun(stages.find((s) => s.id === "jura-cave")!, hero());
  const player = run.arena.actors.find((a) => a.id === "player")!;
  player.hp = hp;
  player.mp = mp;
  return run;
};
const playerOf = (runner: ArenaRunner) => runner.state.actors.find((a) => a.id === "player")!;
const hooks = (stock: Record<string, number>): PotionHooks & { stock: Record<string, number> } => ({
  stock,
  pick: (kind) => Object.keys(stock).find((id) => stock[id] > 0 && potionsById[id].kind === kind) ?? null,
  consume: (id) => { stock[id] -= 1; },
  count: (kind) => Object.keys(stock).filter((id) => potionsById[id].kind === kind).reduce((n, id) => n + stock[id], 0),
});

describe("pociones en combate", () => {
  it("cura 25/50/80 % de la vida máxima", () => {
    for (const [id, fraction] of [["potion-hp-low", 0.25], ["potion-hp-mid", 0.5], ["potion-hp-high", 0.8]] as const) {
      const run = arenaWith(100);
      const next = applyPotion(run.arena, "player", potionsById[id])!;
      expect(next.actors.find((a) => a.id === "player")!.hp).toBeCloseTo(100 + 1000 * fraction);
    }
  });

  it("la de maná recupera el 50 % del maná máximo y no pasa del tope", () => {
    const next = applyPotion(arenaWith(1000, 70).arena, "player", potionsById["potion-mp"])!;
    expect(next.actors.find((a) => a.id === "player")!.mp).toBe(100);
  });

  it("rechaza si ya está al máximo (no malgasta)", () => {
    expect(applyPotion(arenaWith(1000).arena, "player", potionsById["potion-hp-low"])).toBeNull();
  });

  it("Q descuenta una poción, E usa la de maná y sin pociones no hace nada", () => {
    const stock = hooks({ "potion-hp-low": 2, "potion-mp": 1 });
    const runner = new ArenaRunner(arenaWith(100, 10), () => undefined, undefined, undefined, stock);
    runner.tick(STEP_MS, { ...none, potionHp: true });
    expect(stock.stock["potion-hp-low"]).toBe(1);
    expect(playerOf(runner).hp).toBeGreaterThan(300);
    expect(runner.events.some((e) => e.type === "potion")).toBe(true);
    runner.tick(STEP_MS, { ...none, potionMp: true }); // enfriamiento compartido: rechazada
    expect(stock.stock["potion-mp"]).toBe(1);

    const empty = new ArenaRunner(arenaWith(100), () => undefined, undefined, undefined, hooks({}));
    empty.tick(STEP_MS, { ...none, potionHp: true });
    expect(playerOf(empty).hp).toBeLessThan(110);
  });

  it("respeta el enfriamiento de 6 s y el límite de 3 por pelea", () => {
    const stock = hooks({ "potion-hp-low": 10 });
    const runner = new ArenaRunner(arenaWith(10), () => undefined, undefined, undefined, stock);
    const press = () => { runner.tick(STEP_MS, { ...none, potionHp: true }); runner.tick(STEP_MS, none); playerOf(runner).hp = 10; };
    const wait = (ms: number) => { for (let t = 0; t < ms; t += 100) { runner.tick(100, none); playerOf(runner).hp = 10; } };
    press();
    press(); // dentro del enfriamiento
    expect(stock.stock["potion-hp-low"]).toBe(9);
    wait(POTION_COOLDOWN_MS + 200);
    press();
    expect(stock.stock["potion-hp-low"]).toBe(8);
    wait(POTION_COOLDOWN_MS + 200);
    press();
    expect(stock.stock["potion-hp-low"]).toBe(7);
    wait(POTION_COOLDOWN_MS + 200);
    press(); // 4.ª: límite alcanzado
    expect(stock.stock["potion-hp-low"]).toBe(7);
  });

  it("una pulsación mantenida bebe una sola vez", () => {
    const stock = hooks({ "potion-hp-low": 5 });
    const runner = new ArenaRunner(arenaWith(10), () => undefined, undefined, undefined, stock);
    for (let i = 0; i < 20; i++) runner.tick(STEP_MS, { ...none, potionHp: true });
    expect(stock.stock["potion-hp-low"]).toBe(4);
  });

  it("Q y E se leen del teclado", () => {
    expect(readKeyboard((n) => n === "Q").potionHp).toBe(true);
    expect(readKeyboard((n) => n === "E").potionMp).toBe(true);
  });
});

describe("pociones: inventario, tienda y alquimia", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());
  const give = (souls: number, materials: Record<string, number> = {}) => usePlayerStore.setState((s) => ({
    player: { ...s.player, souls: decimal(souls), materials: Object.fromEntries(Object.entries(materials).map(([k, v]) => [k, decimal(v)])) },
  }));

  it("compra poción: gasta Almas y suma al inventario; sin Almas no compra", () => {
    give(30);
    expect(buyPotion("potion-hp-low")).toBe(false);
    give(100);
    expect(buyPotion("potion-hp-low")).toBe(true);
    expect(usePlayerStore.getState().player.souls.toNumber()).toBe(60);
    expect(potionCount("hp")).toBe(1);
    expect(buyPotion("__proto__")).toBe(false);
  });

  it("prepara una poción con hierbas y gel; falla sin materiales", () => {
    give(100, { [HERB]: 1, "Gel de Slime": 1 });
    expect(brewPotion("brew-hp-low")).toBe(false);
    give(100, { [HERB]: 2, "Gel de Slime": 1 });
    expect(brewPotion("brew-hp-low")).toBe(true);
    const { player } = usePlayerStore.getState();
    expect(player.inventory["potion-hp-low"]).toBe(1);
    expect(player.materials[HERB]).toBeUndefined();
    expect(player.souls.toNumber()).toBe(95);
  });

  it("compra hierbas y el precio de compra supera al de venta", () => {
    give(100);
    expect(buyHerb(FRESH_HERB, 2)).toBe(true);
    expect(usePlayerStore.getState().player.materials[FRESH_HERB].toNumber()).toBe(2);
    expect(buyHerb("Oreja Goblin")).toBe(false);
  });

  it("consumir descuenta; pickPotion elige la más débil", () => {
    usePlayerStore.setState((s) => ({ player: { ...s.player, inventory: { "potion-hp-high": 1, "potion-hp-low": 1 } } }));
    expect(pickPotion("hp")).toBe("potion-hp-low");
    expect(consumePotion("potion-hp-low")).toBe(true);
    expect(consumePotion("potion-hp-low")).toBe(false);
    expect(pickPotion("hp")).toBe("potion-hp-high");
  });

  it("el guardado conserva pociones y descarta ids desconocidos", () => {
    const raw = { ...serializePlayer(usePlayerStore.getState().player), inventory: { "potion-mp": 2, bogus: 3 } };
    const snapshot = parseSnapshot(JSON.stringify({ version: 2, savedAt: 1, player: raw, quiz: { status: "idle", currentQuestionIndex: 0, answers: {}, rerollsUsed: 0, currentResult: null }, stages: { clearedStageIds: [] }, city: { buildingLevels: {}, magicules: 0, lastCollectAt: 0 }, allies: { allies: [] } }));
    expect(snapshot?.player.inventory).toEqual({ "potion-mp": 2 });
  });
});

describe("antídoto y venta de pociones", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());

  it("el antídoto quita los debilitamientos, conserva los buffs y se rechaza si no hay ninguno", () => {
    const run = arenaWith(1000);
    const player = run.arena.actors.find((a) => a.id === "player")!;
    expect(applyPotion(run.arena, "player", potionsById["potion-antidote"])).toBeNull();
    player.buffs = [{ stat: "spd", multiplier: 0.5, remainingMs: 4000 }, { stat: "str", multiplier: 1.3, remainingMs: 4000 }];
    const next = applyPotion(run.arena, "player", potionsById["potion-antidote"])!;
    expect(next.actors.find((a) => a.id === "player")!.buffs).toEqual([{ stat: "str", multiplier: 1.3, remainingMs: 4000 }]);
  });

  it("R bebe el antídoto y se descuenta", () => {
    expect(readKeyboard((n) => n === "R").potionCure).toBe(true);
    const run = arenaWith(1000);
    run.arena.actors.find((a) => a.id === "player")!.buffs = [{ stat: "def", multiplier: 0.6, remainingMs: 4000 }];
    const stock = hooks({ "potion-antidote": 1 });
    const runner = new ArenaRunner(run, () => undefined, undefined, undefined, stock);
    runner.tick(STEP_MS, { ...none, potionCure: true });
    expect(stock.stock["potion-antidote"]).toBe(0);
    expect(playerOf(runner).buffs.filter((b) => b.multiplier < 1)).toEqual([]);
  });

  it("vender paga el 50 % del precio de compra y falla sin existencias", () => {
    expect(sellPotion("potion-hp-low")).toBe(false);
    usePlayerStore.setState((s) => ({ player: { ...s.player, souls: decimal(0), inventory: { "potion-hp-high": 1 } } }));
    expect(sellPotion("potion-hp-high")).toBe(true);
    expect(usePlayerStore.getState().player.souls.toNumber()).toBe(130);
    expect(usePlayerStore.getState().player.inventory["potion-hp-high"]).toBeUndefined();
    expect(sellPotion("__proto__")).toBe(false);
    for (const potion of potions) expect(potionSellPrice(potion)).toBeLessThan(potion.price);
  });

  it("se prepara el antídoto con hierba y veneno de serpiente", () => {
    usePlayerStore.setState((s) => ({ player: { ...s.player, souls: decimal(50), materials: { [HERB]: decimal(1), "Veneno de Serpiente": decimal(1) } } }));
    expect(brewPotion("brew-antidote")).toBe(true);
    expect(usePlayerStore.getState().player.inventory["potion-antidote"]).toBe(1);
  });
});
