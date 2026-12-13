import { lethalSkillIds } from "../src/data/endgameEnemies";
import { describe, expect, it } from "vitest";
import { arenaEnemyDefs, createEnemyActor } from "../src/data/arenaEnemies";
import { enemies } from "../src/data/enemies";
import { BOSS_DAMAGE_MULT, ENEMY_DAMAGE_MULT, createActor, damageBetween, dealDamage } from "../src/arena/sim";
import { arenaEnemyPower, damageExtra, cooldownLevelMultiplier, hpLevelMultiplier, levelBonus, referencePlayer } from "../src/arena/enemyScale";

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
        expect(fraction, enemy.id).toBeGreaterThanOrEqual(0.125);
        expect(fraction, enemy.id).toBeLessThanOrEqual(0.24);
      } else {
        expect(fraction, enemy.id).toBeGreaterThanOrEqual(0.06); // x1,35 sobre la banda anterior (0,045-0,12): 3-5 golpes normales bajan la mitad de la vida
        expect(fraction, enemy.id).toBeLessThanOrEqual(0.16);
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

describe("difficulty scales softly with the player's level", () => {
  it("levelBonus is half a level per level over the recommended, capped at +8, and zero without a player level", () => {
    expect(levelBonus(5)).toBe(0);
    expect(levelBonus(5, 3)).toBe(0);
    expect(levelBonus(5, 5)).toBe(0);
    expect(levelBonus(5, 9)).toBe(2);
    expect(levelBonus(5, 10)).toBe(2);
    expect(levelBonus(5, 40)).toBe(8);
  });

  it("an over-leveled player faces more health, harder hits and a faster attack, but the reward is unchanged", () => {
    const base = createEnemyActor("orc-soldier", "a", 0);
    const scaled = createEnemyActor("orc-soldier", "b", 0, 6 + 10); // +5
    expect(scaled.maxHp).toBeCloseTo(base.maxHp * hpLevelMultiplier(5), 5);
    expect(scaled.stats.str).toBeGreaterThan(base.stats.str);
    expect(scaled.perks.haste).toBe(cooldownLevelMultiplier(5));
    expect(arenaEnemyPower(enemies.find((e) => e.id === "orc-soldier")!, 5)).toBe(scaled.stats.str);
    expect(createEnemyActor("orc-soldier", "c", 0, 3).maxHp).toBe(base.maxHp); // por debajo del recomendado, nada
  });

  it("an over-leveled player still feels real damage: the bite keeps at least 60 % of its fraction at a level 10 above", () => {
    const hit = (playerLevel: number) => {
      const foe = createEnemyActor("orc-soldier", "o", 0, playerLevel);
      const player = referencePlayer(playerLevel);
      return damageBetween(foe.stats, { ...player, mp: 0, mag: 0, str: 0, spd: 0 }, 0, "physical") / player.hp;
    };
    expect(hit(16)).toBeGreaterThan(hit(6) * 0.6);
    expect(hit(16)).toBeLessThan(0.25);
  });
});

describe("3rd difficulty round damage multipliers", () => {
  it("normal enemies hit x1.44*1.2 and bosses x1.44*1.6 (literal values)", () => {
    expect(ENEMY_DAMAGE_MULT).toBeCloseTo(1.728, 10);
    expect(BOSS_DAMAGE_MULT).toBeCloseTo(2.304, 10);
    expect(damageExtra("forest-wolf")).toBe(1.2);
    expect(damageExtra("leader-wolf")).toBe(1.6);
  });
});

describe("no special attack takes a quarter of the reference player's health in one blow", () => {
  it("skills (projectiles, javelins, fireballs) and the boss area slam stay under 25 %", () => {
    for (const enemy of enemies) {
      const def = arenaEnemyDefs[enemy.id];
      const foe = createEnemyActor(enemy.id, "x", 0);
      const player = { ...referencePlayer(enemy.recommendedLevel), mp: 0, str: 0, spd: 0 };
      for (const skill of def?.skills ?? []) {
        if (skill.kind !== "projectile" && skill.kind !== "area") continue;
        // Las habilidades letales de los jefes casi imposibles (Hinata, Luminus, Milim, Guy) pueden quitar más, pero nunca un golpe mortal en un solo impacto.
        expect(damageBetween(foe.stats, player, skill.power, skill.element) / player.hp, `${enemy.id} ${skill.id}`).toBeLessThan(lethalSkillIds.includes(skill.id) ? 0.75 : 0.25);
        // Con el multiplicador real de dificultad (jefes x2,3 tras la 3.ª ronda) una habilidad letal no mata de un tiro con la vida llena (tope ENEMY_HIT_CAP = 90 %).
        if (lethalSkillIds.includes(skill.id)) {
          const victim = createActor({ id: "p", side: "player", stats: player, x: 0 });
          const ctx = { actors: [foe, victim], projectiles: [], events: [], corpses: [], spawned: [], timeMs: 0 };
          dealDamage(foe, victim, skill.power, skill.element, ctx, 1);
          expect(victim.hp, `${enemy.id} ${skill.id} con multiplicador`).toBeGreaterThanOrEqual(victim.maxHp * 0.1 - 1);
        }
      }
      if (def?.pattern?.heavy) {
        const buffed = { ...foe.stats, str: foe.stats.str * def.pattern.heavy.damageMult };
        expect(damageBetween(buffed, player, 0, "physical") / player.hp, `${enemy.id} slam`).toBeLessThan(0.25);
      }
    }
  });
});
