import { describe, expect, it } from "vitest";
import { stepWithAi } from "../src/arena/ai";
import { pickCombo } from "../src/arena/aiExtras";
import { createActor, createArena } from "../src/arena/sim";
import { arenaEnemyDefs, createEnemyActor, type ArenaEnemyDef } from "../src/data/arenaEnemies";
import { combosById } from "../src/data/enemyAiExtras";
import type { ArenaActor, ArenaInput, ArenaState } from "../src/arena/types";

const none: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const hero = () => createActor({ id: "p", side: "player", defId: "hero", stats: { hp: 1e7, mp: 20, str: 20, mag: 5, def: 50, spd: 40 }, x: 100 });
const find = (state: ArenaState, id: string) => state.actors.find((actor) => actor.id === id)!;

// Duelo contra un jugador inmóvil e inmortal: devuelve el combo elegido en cada ronda y las ventanas de aviso vistas.
const duel = (defId: string, ms: number) => {
  const foe: ArenaActor = { ...createEnemyActor("goblin-scout", "e", 190), defId };
  const base = createArena({ width: 3000, floorY: 400, player: hero() });
  let state: ArenaState = { ...base, actors: [hero(), foe] };
  const rounds: number[] = [];
  const kinds = new Set<string>();
  let lastIdx = -1;
  for (let t = 0; t < ms; t += 16) {
    state = stepWithAi(state, none, 16);
    const enemy = find(state, "e");
    if (enemy.flags.comboRun && enemy.perks.cIdx !== lastIdx) { rounds.push(enemy.perks.cIdx); lastIdx = enemy.perks.cIdx; }
    if (!enemy.flags.comboRun) lastIdx = -1;
    if (enemy.flags.gWinding) kinds.add("ground");
    if (enemy.flags.winding) kinds.add("winding");
  }
  return { state, rounds, kinds };
};

describe("combos de enemigos: datos", () => {
  it("cada especie con combos tiene 2+ combos de 2-4 pasos que empiezan por hit o shot, y mezcla ataques distintos", () => {
    for (const [id, combos] of Object.entries(combosById)) {
      expect(combos.length, id).toBeGreaterThanOrEqual(2);
      for (const combo of combos) {
        expect(combo.steps.length, combo.id).toBeGreaterThanOrEqual(2);
        expect(combo.steps.length, combo.id).toBeLessThanOrEqual(4);
        expect(["hit", "shot"], combo.id).toContain(combo.steps[0].kind);
      }
      expect(combos.some((combo) => new Set(combo.steps.map((step) => step.kind)).size >= 2) || id.includes("archer") || id.includes("mage"), id).toBe(true);
    }
  });

  it("las especies de la petición los tienen, y sus versiones élite los heredan", () => {
    for (const id of ["forest-wolf", "goblin-scout", "orc-soldier", "lizardman-scout", "falmuth-knight", "leader-wolf", "orc-general"]) expect(arenaEnemyDefs[id]?.combos?.length, id).toBeGreaterThanOrEqual(2);
    expect(arenaEnemyDefs["ogre-elite"]?.combos?.length).toBeGreaterThanOrEqual(2);
    expect(arenaEnemyDefs["falmuth-knight-elite"]?.combos?.length).toBeGreaterThanOrEqual(2);
  });
});

describe("pickCombo", () => {
  it("es determinista y nunca repite el combo anterior", () => {
    const def = arenaEnemyDefs["goblin-scout"] as ArenaEnemyDef;
    const actor = { ...createEnemyActor("goblin-scout", "g1", 0) };
    for (let n = 0; n < 40; n++) {
      const a = { ...actor, perks: { ...actor.perks, cn: n, clast: n % 2 } };
      const first = pickCombo(a, def, "hit");
      expect(first).toBe(pickCombo(a, def, "hit"));
      expect(first).not.toBe(a.perks.clast);
    }
  });
  it("varía entre combos al encadenar rondas (no siempre el mismo)", () => {
    const def = arenaEnemyDefs["goblin-scout"] as ArenaEnemyDef;
    const picks = new Set<number>();
    let actor = createEnemyActor("goblin-scout", "g2", 0);
    for (let n = 0; n < 12; n++) { const i = pickCombo(actor, def, "hit"); picks.add(i); actor = { ...actor, perks: { ...actor.perks, cn: n + 1, clast: i } }; }
    expect(picks.size).toBe(2);
  });
  it("un combo de disparo solo sale al disparar, uno de golpe solo al golpear", () => {
    const def = arenaEnemyDefs["lizardman-warrior"] as ArenaEnemyDef;
    const actor = createEnemyActor("lizardman-warrior", "l", 0);
    expect(def.combos![pickCombo(actor, def, "hit")].steps[0].kind).toBe("hit");
    expect(def.combos![pickCombo(actor, def, "shot")].steps[0].kind).toBe("shot");
  });
});

describe("combos en combate", () => {
  it("un goblin ejecuta combos distintos ronda tras ronda, con aviso en el suelo en los pasos de zona, y daña", () => {
    const { state, rounds, kinds } = duel("goblin-scout", 30000);
    expect(rounds.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < rounds.length; i++) expect(rounds[i]).not.toBe(rounds[i - 1]);
    expect(new Set(rounds).size).toBe(2);
    expect(kinds.has("ground")).toBe(true);
    expect(kinds.has("winding")).toBe(true);
    expect(find(state, "p").hp).toBeLessThan(1e7);
  });

  it("un jefe con pasos largos (lobo alfa) completa combos de 3-4 pasos sin atascarse", () => {
    const { rounds, kinds } = duel("leader-wolf", 40000);
    expect(rounds.length).toBeGreaterThanOrEqual(2);
    expect(kinds.has("ground")).toBe(true);
  });

  it("un arquero encadena disparos del combo (varios proyectiles seguidos)", () => {
    const def = "t-archer-combo";
    arenaEnemyDefs[def] = { ...arenaEnemyDefs["falmuth-archer"], enemyId: def, combos: combosById["falmuth-archer"], reposition: undefined };
    const foe: ArenaActor = { ...createEnemyActor("falmuth-archer", "a", 450), defId: def };
    let state: ArenaState = { ...createArena({ width: 3000, floorY: 400, player: hero() }), actors: [hero(), foe] };
    let shots = 0;
    const seen = new Set<string>();
    for (let t = 0; t < 8000; t += 16) {
      state = stepWithAi(state, none, 16);
      for (const p of state.projectiles) if (!seen.has(p.id)) { seen.add(p.id); shots += 1; }
    }
    expect(shots).toBeGreaterThanOrEqual(4);
    delete arenaEnemyDefs[def];
  });
});
