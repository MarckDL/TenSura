import { describe, expect, it } from "vitest";
import { createEnemyActor } from "../src/data/arenaEnemies";
import { enemies } from "../src/data/enemies";
import { damageBetween } from "../src/arena/sim";
import { referencePlayer } from "../src/arena/enemyScale";

// Un golpe básico de cada enemigo contra un jugador de referencia de su nivel recomendado, sin resistencias.
const hitFraction = (id: string) => {
  const enemy = enemies.find((entry) => entry.id === id)!;
  const foe = createEnemyActor(id, "x", 0);
  const player = referencePlayer(enemy.recommendedLevel);
  return damageBetween(foe.stats, { ...player, mp: 0, mag: 0, str: 0, spd: 0 }, 0, "physical") / player.hp;
};

describe("enemy damage follows the enemy's level", () => {
  it("every normal enemy takes a real bite out of a player at its level, and a boss a big one", () => {
    for (const enemy of enemies) {
      const fraction = hitFraction(enemy.id);
      if (enemy.kind === "boss") {
        expect(fraction, enemy.id).toBeGreaterThanOrEqual(0.1);
        expect(fraction, enemy.id).toBeLessThanOrEqual(0.22);
      } else {
        expect(fraction, enemy.id).toBeGreaterThanOrEqual(0.045);
        expect(fraction, enemy.id).toBeLessThanOrEqual(0.12);
      }
    }
  });

  it("is never a one-hit kill and the first slime still does more than 1 damage", () => {
    const slime = createEnemyActor("common-slime", "s", 0);
    const player = referencePlayer(1);
    expect(damageBetween(slime.stats, { ...player, str: 0, mag: 0, mp: 0, spd: 0 }, 0, "physical")).toBeGreaterThan(2);
    for (const enemy of enemies) expect(hitFraction(enemy.id), enemy.id).toBeLessThan(0.25);
  });

  it("a player far above the recommended level takes noticeably less", () => {
    const foe = createEnemyActor("orc-soldier", "o", 0);
    const low = referencePlayer(6);
    const high = referencePlayer(30);
    const dmg = (p: typeof low) => damageBetween(foe.stats, { ...p, mp: 0, mag: 0, str: 0, spd: 0 }, 0, "physical") / p.hp;
    expect(dmg(high)).toBeLessThan(dmg(low) * 0.6);
  });

  it("enemy magic scales the same way (Ifrit's fireballs hurt)", () => {
    const ifrit = createEnemyActor("ifrit", "i", 0);
    const player = referencePlayer(12);
    const fireball = damageBetween(ifrit.stats, { ...player, str: 0, mag: 0, mp: 0, spd: 0 }, 35, "fire");
    expect(fireball / player.hp).toBeGreaterThan(0.15);
  });
});
