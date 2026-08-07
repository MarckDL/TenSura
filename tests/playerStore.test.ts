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
});
