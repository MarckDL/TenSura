import { describe, expect, it } from "vitest";
import { evolutions } from "../src/data/evolutions";
import { allRacesById } from "../src/data/allRaces";
import { items, itemsById } from "../src/data/items";
import { recipes } from "../src/data/recipes";
import { shopOffers } from "../src/data/shopOffers";
import { enemiesById } from "../src/data/enemies";
import { stages } from "../src/data/stages";
import { evolutionPowerGainPercent, evolutionPowerRatio } from "../src/utils/evolutionPower";
import { statsForLevel } from "../src/utils/progression";
import { summarizeEquipment } from "../src/utils/equipment";
import { decimal } from "../src/utils/decimal";
import { buildPlayerActor } from "../src/arena/fromPlayer";
import { usePlayerStore } from "../src/store/usePlayerStore";

const keys = ["hp", "mp", "str", "mag", "def", "spd"] as const;
const targets = new Set(evolutions.map((e) => e.toRaceId));
const isFirst = (e: (typeof evolutions)[number]) => !targets.has(e.fromRaceId);
const hasNext = (e: (typeof evolutions)[number]) => evolutions.some((n) => n.fromRaceId === e.toRaceId);

describe("impacto de las evoluciones", () => {
  it("tabla antes/después a nivel 17: ratio mínimo por estadística", () => {
    for (const e of evolutions) {
      const before = statsForLevel(e.fromRaceId, 17);
      const after = statsForLevel(e.toRaceId, 17);
      const ratios = keys.map((k) => after[k].div(before[k]).toNumber());
      const min = Math.min(...ratios);
      const floor = isFirst(e) ? 1.5 : 1.7;
      expect(min, `${e.id} min ${min.toFixed(2)}`).toBeGreaterThanOrEqual(floor);
      if (isFirst(e)) expect(evolutionPowerRatio(e.fromRaceId, e.toRaceId), e.id).toBeGreaterThanOrEqual(1.8);
    }
  });

  it("Verdadero Rey Demonio: x4 y MP x14 sobre Demon Slime", () => {
    const from = allRacesById["demon-slime"].baseStats;
    const to = allRacesById["true-demon-lord"].baseStats;
    expect(to.str.div(from.str).toNumber()).toBeCloseTo(4, 1);
    expect(to.mp.div(from.mp).toNumber()).toBeCloseTo(14, 0);
    expect(evolutionPowerGainPercent("slime", "demon-slime")).toBeGreaterThanOrEqual(80);
  });

  it("requisitos más duros: niveles, jefes y costes", () => {
    for (const e of evolutions) {
      if (isFirst(e)) { expect(e.requiredLevel, e.id).toBeGreaterThanOrEqual(12); expect(e.requiredLevel, e.id).toBeLessThanOrEqual(15); expect(e.requiredStageIds?.length ?? 0, e.id).toBeGreaterThan(0); }
      else if (hasNext(e) || e.requiredLevel < 30) expect(e.requiredLevel, e.id).toBeGreaterThanOrEqual(18);
      for (const id of e.requiredStageIds ?? []) expect(stages.some((s) => s.id === id), id).toBe(true);
    }
  });

  it("evolucionar sube HP/STR/MAG/DEF a nivel 17 y el daño del actor en arena", () => {
    const snapshot = (raceId: string) => {
      usePlayerStore.setState((s) => ({ player: { ...s.player, raceId, level: 17 } }));
      usePlayerStore.getState().unequipItem("weapon"); // fuerza recalculate con la nueva raza
      return usePlayerStore.getState().player;
    };
    const before = snapshot("slime");
    const actorBefore = buildPlayerActor(before);
    const after = snapshot("demon-slime");
    const actorAfter = buildPlayerActor(after);
    for (const k of ["hp", "str", "mag", "def"] as const) expect(after.stats[k].gt(before.stats[k].mul(1.5)), k).toBe(true);
    expect(actorAfter.stats.str).toBeGreaterThan(actorBefore.stats.str * 1.5);
    expect(actorAfter.stats.mag).toBeGreaterThan(actorBefore.stats.mag * 1.5);
  });
});

describe("equipo de mago y equipo vivo", () => {
  it("hay equipo de mago desde el nivel 1-3 hasta el 30, con fuentes válidas", () => {
    const mage = items.filter((i) => (i.statBonuses.mag?.gt(0) || i.statBonuses.mp?.gt(0)) && (i.sourceShopOfferId || i.sourceRecipeId));
    expect(Math.min(...mage.map((i) => i.requiredLevel))).toBeLessThanOrEqual(3);
    expect(Math.max(...mage.map((i) => i.requiredLevel))).toBeGreaterThanOrEqual(30);
    for (const item of items) {
      if (item.sourceRecipeId) expect(recipes.some((r) => r.id === item.sourceRecipeId && r.outputItemId === item.id)).toBe(true);
      if (item.sourceShopOfferId) expect(shopOffers.some((o) => o.id === item.sourceShopOfferId && o.itemId === item.id)).toBe(true);
    }
    for (const r of recipes) expect(enemiesById[r.requiredEnemyId], r.id).toBeTruthy();
  });

  it("el equipo vivo crece con el nivel y con la MAG", () => {
    const equip = { weapon: "crafted-sage-staff", armor: null, accessory: "crafted-resonant-amulet" } as const;
    const low = summarizeEquipment(equip, { level: 10, mag: decimal(40) }).statBonuses;
    const high = summarizeEquipment(equip, { level: 30, mag: decimal(200) }).statBonuses;
    expect(high.mag.gt(low.mag)).toBe(true);
    // ambos objetos son rango Unique (x1,4, floor por término)
    const u = (n: number) => Math.floor(n * 1.4);
    const amulet = itemsById["crafted-resonant-amulet"].statBonuses.mag.toNumber();
    expect(low.mag.toNumber()).toBe(u(20) + u(amulet) + u(40 * 0.3) + u(10 * 0.5) + u(40 * 0.25));
    expect(high.mp.gt(low.mp)).toBe(true);
    // sin contexto no hay bono dinámico (compatibilidad)
    expect(summarizeEquipment(equip).statBonuses.mag.toNumber()).toBe(u(20) + u(amulet));
  });

  it("equiparlo en la tienda de estado sube las estadísticas del jugador al subir de nivel", () => {
    usePlayerStore.getState().resetPlayer();
    usePlayerStore.setState((s) => ({ player: { ...s.player, level: 25, inventory: { "crafted-sage-staff": 1 } } }));
    usePlayerStore.getState().equipItem("crafted-sage-staff");
    const lvl25 = usePlayerStore.getState().player.stats.mag;
    usePlayerStore.setState((s) => ({ player: { ...s.player, level: 35 } }));
    usePlayerStore.getState().unequipItem("armor"); // recalculate
    expect(usePlayerStore.getState().player.stats.mag.gt(lvl25)).toBe(true);
  });
});
