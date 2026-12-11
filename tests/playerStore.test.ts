import { xpToReach } from "./helpers/xp";
import { beforeEach, describe, expect, it } from "vitest";
import { usePlayerStore } from "../src/store/usePlayerStore";

describe("usePlayerStore", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetPlayer();
  });

  it("inicia con Slime y 1,805 EP", () => {
    const { player } = usePlayerStore.getState();

    expect(player.raceId).toBe("slime");
    expect(player.ep.eq(1805)).toBe(true);
    expect(player.attributePoints).toBe(0);
    expect(Object.values(player.attributeBonuses).every((value) => value === 0)).toBe(true);
  });

  it("actualiza estadísticas y EP al cambiar de raza", () => {
    usePlayerStore.getState().setRace("goblin");
    const { player } = usePlayerStore.getState();

    expect(player.raceId).toBe("goblin");
    expect(player.stats.str.eq(35)).toBe(true);
    expect(player.ep.eq(1525)).toBe(true);
  });

  it("recalcula EP al añadir bonos", () => {
    usePlayerStore.getState().addEquipmentEp(100);
    usePlayerStore.getState().addPassiveEp(25);
    usePlayerStore.getState().addSkillEp(75);

    expect(usePlayerStore.getState().player.ep.eq(2005)).toBe(true);
  });

  it("ignora una raza inexistente", () => {
    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().setRace("not-a-race");
    const after = usePlayerStore.getState().player;

    expect(after.raceId).toBe(before.raceId);
    expect(after.ep.eq(before.ep)).toBe(true);
  });

  it("reinicia los puntos y bonos manuales junto con el jugador", () => {
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: xpToReach(2), materials: [], skillIds: [] });
    usePlayerStore.getState().allocateAttribute("mag");
    usePlayerStore.getState().resetPlayer();

    const { player } = usePlayerStore.getState();
    expect(player.level).toBe(1);
    expect(player.attributePoints).toBe(0);
    expect(player.attributeBonuses.mag).toBe(0);
    expect(player.stats.mag.eq(35)).toBe(true);
  });

  it("entrega y acumula objetos en el inventario", () => {
    const reward = { souls: 0, experience: 0, materials: [], skillIds: [], itemIds: ["slime-gel-charm"] };
    usePlayerStore.getState().grantCombatRewards(reward);
    usePlayerStore.getState().grantCombatRewards(reward);

    expect(usePlayerStore.getState().player.inventory["slime-gel-charm"]).toBe(2);
  });

  it("equipa objetos, actualiza estadisticas y EP, y permite retirarlos", () => {
    const initial = usePlayerStore.getState().player;
    usePlayerStore.getState().addItem("slime-gel-charm");
    usePlayerStore.getState().equipItem("slime-gel-charm");

    const equipped = usePlayerStore.getState().player;
    expect(equipped.equippedItemIds.accessory).toBe("slime-gel-charm");
    expect(equipped.stats.hp.eq(initial.stats.hp.plus(10))).toBe(true);
    expect(equipped.stats.mp.eq(initial.stats.mp.plus(5))).toBe(true);
    expect(equipped.ep.minus(initial.ep).eq(40)).toBe(true);

    usePlayerStore.getState().unequipItem("accessory");
    const removed = usePlayerStore.getState().player;
    expect(removed.equippedItemIds.accessory).toBeNull();
    expect(removed.stats.hp.eq(initial.stats.hp)).toBe(true);
    expect(removed.ep.eq(initial.ep)).toBe(true);
    expect(removed.inventory["slime-gel-charm"]).toBe(1);
  });

  it("reemplaza un objeto del mismo slot sin perder ninguno", () => {
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: xpToReach(2), materials: [], skillIds: [] });
    usePlayerStore.getState().addItem("slime-gel-charm");
    usePlayerStore.getState().addItem("horned-rabbit-boots");
    usePlayerStore.getState().equipItem("slime-gel-charm");
    usePlayerStore.getState().equipItem("horned-rabbit-boots");

    const player = usePlayerStore.getState().player;
    expect(player.equippedItemIds.accessory).toBe("horned-rabbit-boots");
    expect(player.inventory["slime-gel-charm"]).toBe(1);
    expect(player.inventory["horned-rabbit-boots"]).toBe(1);
    expect(player.stats.spd.eq(32.25)).toBe(true);
  });

  it("bloquea objetos inexistentes, no poseidos y por debajo del nivel", () => {
    const before = usePlayerStore.getState().player;
    usePlayerStore.getState().addItem("not-an-item");
    usePlayerStore.getState().equipItem("not-an-item");
    usePlayerStore.getState().addItem("orc-lord-armor");
    usePlayerStore.getState().equipItem("orc-lord-armor");

    const after = usePlayerStore.getState().player;
    expect(after.inventory["not-an-item"]).toBeUndefined();
    expect(after.equippedItemIds.armor).toBeNull();
    expect(after.ep.eq(before.ep)).toBe(true);
  });

  it("combina bonos de atributos y equipamiento al recalcular", () => {
    usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: xpToReach(2), materials: [], skillIds: [] });
    usePlayerStore.getState().allocateAttribute("hp");
    usePlayerStore.getState().addItem("slime-gel-charm");
    usePlayerStore.getState().equipItem("slime-gel-charm");

    const player = usePlayerStore.getState().player;
    expect(player.stats.hp.toNumber()).toBeCloseTo(121, 8);
    expect(player.attributeBonuses.hp).toBe(1);
  });
});
