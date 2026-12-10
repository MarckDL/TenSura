import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearDevourLog, devourAll, devourCorpse, devourLog, resolveStage } from "../src/arena/outcome";
import { createActor, createArena } from "../src/arena/sim";
import { createEnemyActor } from "../src/data/arenaEnemies";
import { enemies } from "../src/data/enemies";
import { combatSummary } from "../src/data/skillHelp";
import { perksAt } from "../src/data/skillEffects";
import { FRAGMENT_BASE_CHANCE, practiceRequiredProgress, practiceSkillsByEnemyId } from "../src/data/skillProgression";
import { skillsById } from "../src/data/skills";
import { stages } from "../src/data/stages";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { groupDevoured, ResultDialog } from "../src/components/City/CombatScreen";
import type { ArenaState } from "../src/arena/types";

vi.mock("../src/components/Arena/ArenaCanvas", () => ({ ArenaCanvas: () => null }));

const stats = { hp: 100, mp: 20, str: 20, mag: 5, def: 5, spd: 40 };
const hero = (hp = 50) => createActor({ id: "player", side: "player", defId: "slime", stats, x: 100, hp, mp: 0 });
const arena = (corpseDefId: string, timeMs = 1000): ArenaState => ({
  ...createArena({ width: 1800, floorY: 400, player: hero() }),
  actors: [hero()],
  corpses: [{ id: "corpse-a", defId: corpseDefId, x: 120 }],
  timeMs,
});
const own = (skillIds: string[], skillRanks: Record<string, number> = {}) =>
  usePlayerStore.setState((s) => ({ player: { ...s.player, skillIds, skillRanks } }));

beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useGameStore.getState().resetProgress();
  clearDevourLog();
});

describe("Depredador por rango: cada rango cambia números reales", () => {
  it("rangos 0..3 dan ventajas y textos estrictamente distintos", () => {
    const perks = [0, 1, 2, 3].map((rank) => JSON.stringify(perksAt("predator", rank)));
    expect(new Set(perks).size).toBe(4);
    const texts = [0, 1, 2, 3].map((rank) => combatSummary(skillsById.predator, rank).replace(/\s*\[[^\]]*\]/, ""));
    expect(new Set(texts).size).toBe(4);
    for (let rank = 1; rank <= 3; rank++) expect(perksAt("predator", rank).devourHeal!).toBeGreaterThan(perksAt("predator", rank - 1).devourHeal!);
    expect(perksAt("predator", 3).stealChance!).toBeGreaterThan(perksAt("predator", 2).stealChance!);
  });

  it("al devorar se cura y recupera MP según el rango de Depredador", () => {
    const healed = [0, 1, 2, 3].map((rank) => {
      own(["predator"], { predator: rank });
      const next = devourCorpse(arena("common-slime"), "player", true);
      return { hp: next.actors[0].hp, mp: next.actors[0].mp };
    });
    expect(healed.map((h) => h.hp)).toEqual([60, 65, 70, 80]);
    expect(healed[1].mp).toBe(0);
    expect(healed[2].mp).toBeCloseTo(1);
    expect(healed[3].mp).toBeCloseTo(2);
  });
});

describe("robo de habilidades con Depredador", () => {
  // Busca un instante de sim en el que la tirada determinista copie (o no) la habilidad; el robo solo depende del tiempo.
  const timeWhere = (copy: boolean, enemyId = "leader-wolf"): number => {
    for (let t = 0; t < 5000; t++) {
      clearDevourLog();
      usePlayerStore.getState().resetPlayer();
      own(["predator"], { predator: 3 });
      devourCorpse(arena(enemyId, t), "player", true);
      if (Boolean(devourLog[0]?.copied) === copy) return t;
    }
    throw new Error("sin instante");
  };

  it("copia la habilidad con el rango del enemigo", () => {
    const t = timeWhere(true);
    usePlayerStore.getState().resetPlayer();
    clearDevourLog();
    own(["predator"], { predator: 3 });
    devourCorpse(arena("leader-wolf", t), "player", true);
    const copied = devourLog[0].copied!;
    const { player } = usePlayerStore.getState();
    expect(player.skillIds).toContain(copied.skillId);
    expect(player.skillRanks[copied.skillId] ?? 0).toBe(copied.rank);
    expect(copied.upgraded).toBe(false);
    expect(copied.rank).toBeGreaterThan(0);
  });

  it("es determinista: mismo tiempo, mismo resultado", () => {
    const t = timeWhere(true);
    const run = () => { usePlayerStore.getState().resetPlayer(); clearDevourLog(); own(["predator"], { predator: 3 }); devourCorpse(arena("leader-wolf", t), "player", true); return JSON.stringify(devourLog); };
    expect(run()).toBe(run());
  });

  it("stealSkill: rango menor sube al del enemigo, rango mayor se conserva", () => {
    own(["predator", "black-ray"], { "black-ray": 1 });
    expect(usePlayerStore.getState().stealSkill("black-ray", 2)).toBe("upgrade");
    expect(usePlayerStore.getState().player.skillRanks["black-ray"]).toBe(2);
    expect(usePlayerStore.getState().stealSkill("black-ray", 1)).toBe("none");
    expect(usePlayerStore.getState().player.skillRanks["black-ray"]).toBe(2);
    expect(usePlayerStore.getState().stealSkill("black-ray", 2)).toBe("none");
  });

  it("sin Depredador (ni Gluttony/Beelzebuth) no hay robo aunque se llame con permiso", () => {
    own(["fighter"]);
    for (let t = 0; t < 400; t++) devourCorpse(arena("leader-wolf", t), "player", true);
    expect(usePlayerStore.getState().player.skillIds).toEqual(["fighter"]);
    expect(devourLog.every((entry) => !entry.copied)).toBe(true);
  });

  it("Gluttony y Beelzebuth también copian", () => {
    for (const id of ["gluttony", "beelzebuth"]) {
      usePlayerStore.getState().resetPlayer();
      own([id]);
      for (let t = 0; t < 400; t++) devourCorpse(arena("leader-wolf", t), "player", true);
      expect(usePlayerStore.getState().player.skillIds.some((s) => ["black-ray", "ultra-smell"].includes(s)), id).toBe(true);
    }
  });

  it("al menos 6 enemigos tienen habilidades copiables con rango válido", () => {
    const withSteal = enemies.filter((enemy) => (enemy.stealableSkills ?? []).length > 0);
    expect(withSteal.length).toBeGreaterThanOrEqual(6);
    for (const enemy of withSteal) for (const { skillId, rank } of enemy.stealableSkills!) {
      expect(skillsById[skillId], enemy.id).toBeDefined();
      expect([0, 1, 2]).toContain(rank);
    }
    expect(withSteal.some((enemy) => enemy.stealableSkills!.some((s) => s.rank > 0))).toBe(true);
  });
});

describe("dificultad de conseguir habilidades por práctica y fragmentos", () => {
  // Antes: 5 devoraciones (12 las poderosas) y 30 % de fragmento. Hoy: mínimo 4x en práctica y >= 3x en fragmentos.
  it("cada habilidad de práctica exige al menos 4 veces más devoraciones que antes", () => {
    const strong = ["martial-master", "royal-beast", "absolute-severance", "pride", "engorger", "severer"];
    for (const skillId of Object.values(practiceSkillsByEnemyId).flat()) {
      expect(practiceRequiredProgress[skillId], skillId).toBeGreaterThanOrEqual((strong.includes(skillId) ? 12 : 5) * 4);
    }
  });

  it("las habilidades de un mismo enemigo no salen todas a la vez", () => {
    const required = practiceSkillsByEnemyId["common-slime"].map((id) => practiceRequiredProgress[id]);
    expect(new Set(required).size).toBe(required.length);
  });

  it("devorar 10 slimes (2 peleas) no da ninguna habilidad por práctica", () => {
    own(["predator"]);
    for (let i = 0; i < 10; i++) devourCorpse(arena("common-slime", i * 997), "player", true);
    const practice = usePlayerStore.getState().player.skillPractice;
    for (const skillId of practiceSkillsByEnemyId["common-slime"]) expect(practice[skillId]).toBeLessThan(practiceRequiredProgress[skillId]);
  });

  it("el fragmento base cae menos de 1 de cada 12 devoraciones de media (antes 3 de cada 10)", () => {
    expect(FRAGMENT_BASE_CHANCE).toBeLessThanOrEqual(0.08);
    own(["predator"]);
    let fragments = 0;
    for (let i = 0; i < 1000; i++) {
      usePlayerStore.setState((s) => ({ player: { ...s.player, skillFragments: {} } }));
      devourCorpse(arena("goblin-scout", i * 31), "player", true);
      fragments += usePlayerStore.getState().player.skillFragments.fighter ?? 0;
    }
    expect(fragments / 1000).toBeLessThan(0.1);
    expect(fragments / 1000).toBeGreaterThan(0.04);
  });
});

describe("registro de lo absorbido", () => {
  it("devourAll lo registra y resolveStage lo copia a la recompensa y lo vacía", () => {
    own(["predator"]);
    const cave = stages.find((stage) => stage.id === "jura-cave")!;
    const dead = { ...createEnemyActor("common-slime", "a", 400), hp: 0, state: "dead" as const };
    const state: ArenaState = { ...arena("common-slime"), actors: [hero(), dead], corpses: [{ id: "c1", defId: "common-slime", x: 120 }, { id: "c2", defId: "common-slime", x: 900 }], status: "won" };
    devourAll(state, "player", true);
    expect(devourLog).toHaveLength(2);
    const { rewards } = resolveStage(state, cave);
    expect(rewards?.devoured).toHaveLength(2);
    expect(rewards?.devoured?.[0].practice["hunger"]).toBe(1);
    expect(devourLog).toHaveLength(0);
  });

  it("una derrota o un reloj que retrocede descarta el registro viejo", () => {
    own(["predator"]);
    devourCorpse(arena("common-slime", 5000), "player", true);
    devourCorpse(arena("common-slime", 100), "player", true);
    expect(devourLog).toHaveLength(1);
    resolveStage({ ...arena("common-slime"), status: "lost" }, stages[0]);
    expect(devourLog).toHaveLength(0);
  });
});

describe("ventana de victoria", () => {
  const rewards = { souls: 1, experience: 1, materials: [], skillIds: [], devoured: [
    { enemyId: "common-slime", practice: { hunger: 1 }, fragments: { "absorb-dissolve": 1 }, copied: { skillId: "black-ray", rank: 2, upgraded: false }, healFraction: 0.2, mpFraction: 0.05 },
  ] };

  it("muestra «Absorbido con Depredador» con práctica, fragmentos, copia, curación y MP", () => {
    render(<ResultDialog result={{ won: true, rewards, levelsGained: 0 }} onClose={() => undefined} />);
    expect(screen.getByText("Absorbido con Depredador")).toBeInTheDocument();
    expect(screen.getByText(/Slime común/)).toBeInTheDocument();
    expect(screen.getByText(/Práctica: .*Hambre \+1/)).toBeInTheDocument();
    expect(screen.getByText(/Fragmentos: .*Absorción y Disolución ×1/)).toBeInTheDocument();
    expect(screen.getByText(/Copiaste Rayo Negro · Superior/)).toBeInTheDocument();
    expect(screen.getByText(/Curación 20 %.*MP 5 %/)).toBeInTheDocument();
  });

  it("no muestra la sección si no se devoró nada", () => {
    render(<ResultDialog result={{ won: true, rewards: { ...rewards, devoured: [] }, levelsGained: 0 }} onClose={() => undefined} />);
    expect(screen.queryByText("Absorbido con Depredador")).toBeNull();
  });

  it("agrupa los iguales: «Slime común ×4» suma práctica y fragmentos y junta las copias", () => {
    const one = { enemyId: "common-slime", practice: { hunger: 1 }, fragments: {}, healFraction: 0.2, mpFraction: 0 };
    const devoured = [one, one, { ...one, fragments: { "absorb-dissolve": 1 } }, { ...one, copied: { skillId: "black-ray", rank: 1, upgraded: false } }, { ...one, enemyId: "goblin-scout", practice: { fighter: 1 } }];
    const groups = groupDevoured(devoured);
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ enemyId: "common-slime", count: 4, practice: { hunger: 4 }, fragments: { "absorb-dissolve": 1 } });
    expect(groups[0].copies).toEqual([{ skillId: "black-ray", rank: 1, upgraded: false, times: 1 }]);
    const view = render(<ResultDialog result={{ won: true, rewards: { ...rewards, devoured }, levelsGained: 0 }} onClose={() => undefined} />);
    const list = view.getByLabelText("Absorbido con Depredador");
    expect(list.querySelectorAll("li")).toHaveLength(2);
    expect(list).toHaveTextContent("×4");
    expect(list).toHaveTextContent("Hambre +4");
    expect(list).toHaveTextContent("cada una");
  });
});
