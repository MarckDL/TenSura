import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AlliesPanel } from "../src/components/City/AlliesPanel";
import { decideAlly } from "../src/arena/ai";
import { buildCompanions } from "../src/arena/companions";
import { FINAL_BOSS_TUNING } from "../src/arena/enemyScale";
import { createActor, createArena } from "../src/arena/sim";
import { allyDefs, allyDefsById, evolutionPrice, namingPrice } from "../src/data/allies";
import { allySkillBoost, allyStats } from "../src/data/allyGrowth";
import { recruitCost } from "../src/data/allyRecruit";
import { enemiesById } from "../src/data/enemies";
import { stages } from "../src/data/stages";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { measureTeam } from "./helpers/allyTeam";

// Ronda 2: costes por rango (almas + magículas + materiales tardíos) y poder de los aliados al final de la campaña.
const PRIMORDIALS = ["diablo", "testarossa", "ultima", "carrera"];
const chapterOf = (stageId: string) => stages.find((stage) => stage.id === stageId)!.chapter;
const soulsUpTo = (chapter: number) => stages.filter((stage) => stage.chapter <= chapter).reduce((sum, stage) => sum + stage.waves.reduce((acc, wave) => acc + enemiesById[wave.enemyId].rewards.souls * wave.count, 0), 0);
const materialChapters = (material: string) => stages.filter((stage) => stage.waves.some((wave) => enemiesById[wave.enemyId].rewards.materials.includes(material))).map((stage) => stage.chapter);
const prices = allyDefs.flatMap((def) => [
  ...(def.joinStageId ? [{ id: `${def.id} (nombrar)`, tier: def.tier, price: namingPrice(def), stageId: def.joinStageId }] : []),
  ...(def.evolvesTo ? [{ id: `${def.id} (evolucionar)`, tier: allyDefsById[def.evolvesTo.defId].tier, price: evolutionPrice(def.evolvesTo), stageId: def.evolvesTo.stageId! }] : []),
]);

describe("costes de aliados por rango", () => {
  it("los demonios primordiales cuestan >= 40 000 almas (Diablo 45 000), magículas y material tardío (cap. 10+), muy por encima de un goblin", () => {
    for (const id of PRIMORDIALS) {
      const price = namingPrice(allyDefsById[id]);
      expect(price.souls, id).toBeGreaterThanOrEqual(40000);
      expect(price.magicules, id).toBeGreaterThanOrEqual(5000);
      expect(Math.min(...Object.keys(price.materials).flatMap(materialChapters)), id).toBeGreaterThanOrEqual(10);
      expect(price.magicules / namingPrice(allyDefsById["goblin-clan"]).magicules, id).toBeGreaterThanOrEqual(40);
      expect(evolutionPrice(allyDefsById[id].evolvesTo!).souls, `${id} evolución`).toBeGreaterThanOrEqual(40000);
    }
    expect(namingPrice(allyDefsById.diablo).souls).toBeGreaterThanOrEqual(45000);
    expect(namingPrice(allyDefsById.hinata).souls).toBeGreaterThanOrEqual(30000);
  });

  it("el precio sube con el rango: especie < Kijin < Gran Oni < Lobo Divino < primordial (almas) y las magículas también", () => {
    const evo = (id: string) => evolutionPrice(allyDefsById[id].evolvesTo!);
    const chain = ["hobgoblin-clan", "benimaru", "benimaru-kijin", "ranga-star", "diablo"].map(evo);
    // hobgoblin->campeón 1500, benimaru->Kijin 2500, Kijin->Gran Oni 18000, Ranga estelar->divino 30000, Diablo->Noir 50000 (almas)
    chain.slice(1).forEach((price, i) => { expect(price.souls).toBeGreaterThan(chain[i].souls); expect(price.magicules).toBeGreaterThan(chain[i].magicules); });
    expect(evo("benimaru-kijin").souls).toBeGreaterThanOrEqual(5 * evo("benimaru").souls);
    expect(namingPrice(allyDefsById.diablo).souls).toBeGreaterThan(40 * namingPrice(allyDefsById.benimaru).souls);
  });

  it("todo precio sigue siendo alcanzable: materiales que caen en la campaña (<= cap. 15) y un único coste de almas <= 15 % de las almas base hasta el cap. 15", () => {
    const budget = 0.15 * soulsUpTo(15);
    for (const { id, price, stageId } of prices) {
      expect(price.souls, id).toBeLessThanOrEqual(budget);
      for (const material of Object.keys(price.materials)) {
        const chapters = materialChapters(material);
        expect(chapters.length, `${id} ${material}`).toBeGreaterThan(0);
        expect(Math.min(...chapters), `${id} ${material}`).toBeLessThanOrEqual(Math.max(15, chapterOf(stageId)));
      }
    }
  });

  it("reclutar enemigos de nivel alto cuesta más almas que escalar linealmente", () => {
    expect(recruitCost("goblin-scout")).toBeLessThan(100);
    const level = (id: string) => enemiesById[id].recommendedLevel;
    const strongest = allyDefs.flatMap((def) => def.recruitFrom ?? []).sort((a, b) => level(b) - level(a))[0];
    expect(recruitCost(strongest)).toBeGreaterThan(2 * (30 + 15 * level(strongest)));
  });
});

describe("pagar nombrar y evolucionar (magículas + almas + materiales)", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetPlayer();
    useCityStore.getState().resetCity();
    useAllyStore.getState().resetAllies();
    useGameStore.getState().resetProgress();
    useCityStore.setState({ buildingLevels: { "council-hall": 3 }, magicules: 6000 });
    useGameStore.setState({ clearedStageIds: ["walpurgis-clayman"] });
  });
  afterEach(cleanup);
  const give = (souls: number, materials: string[] = []) => usePlayerStore.getState().grantCombatRewards({ souls, experience: 0, materials, skillIds: [] });
  const owned = () => usePlayerStore.getState().player;

  it("Diablo exige las tres cosas y no gasta nada si falta una", () => {
    const needs = ["Corona de Clayman", "Corona de Clayman", "Corona de Clayman", "Corazón de Milim", "Corazón de Milim"];
    give(44999, needs.slice(1)); // falta 1 alma y 1 Corona
    expect(useAllyStore.getState().nameAlly("diablo", "")).toBe(false);
    give(1); // ya hay almas, sigue faltando la Corona
    expect(useAllyStore.getState().nameAlly("diablo", "")).toBe(false);
    expect(owned().souls.toNumber()).toBe(45000);
    expect(useCityStore.getState().magicules).toBe(6000);
    give(0, ["Corona de Clayman"]);
    expect(useAllyStore.getState().nameAlly("diablo", "")).toBe(true);
    expect(owned().souls.toNumber()).toBe(0);
    expect(useCityStore.getState().magicules).toBe(0);
    expect(owned().materials["Corona de Clayman"]).toBeUndefined();
  });

  it("la ficha de nombrar muestra los costes con ✓/✗ según lo que tienes", () => {
    render(<AlliesPanel />);
    const chips = screen.getByLabelText("Coste de nombrar");
    expect(chips).toHaveTextContent("✓ 6.000 magículas");
    expect(chips).toHaveTextContent(/✗ 45\.000 almas/);
    expect(chips).toHaveTextContent(/✗ 3 × Corona de Clayman/);
    cleanup();
    give(45000, ["Corona de Clayman", "Corona de Clayman", "Corona de Clayman", "Corazón de Milim", "Corazón de Milim"]);
    render(<AlliesPanel />);
    expect(screen.getByLabelText("Coste de nombrar")).not.toHaveTextContent("✗");
  });
});

describe("poder de los aliados al final de la campaña", () => {
  const level58 = (defId: string) => ({ defId, level: 58 });
  const solo = measureTeam({ stageId: "velzard-lair", race: "divine-slime", level: 58, allies: [] });

  it("el bono de habilidad sigue al líder y sube con el rango y el nivel; sin líder no hay bono", () => {
    const leader = createActor({ id: "player", side: "player", defId: "x", stats: { hp: 1, mp: 1, str: 100, mag: 5000, def: 1, spd: 1 } });
    const boost = (defId: string, level: number) => buildCompanions([{ id: "a", defId, name: "A", level, xp: 0, role: "companion", buildingId: null }], 0, leader)[0].perks.allyPower;
    expect(buildCompanions([{ id: "a", defId: "diablo-noir", name: "A", level: 58, xp: 0, role: "companion", buildingId: null }])[0].perks.allyPower).toBe(0);
    expect(boost("diablo-noir", 58)).toBeGreaterThan(boost("benimaru-oni", 58));
    expect(boost("benimaru-oni", 58)).toBeGreaterThan(boost("benimaru-kijin", 58));
    expect(boost("benimaru-kijin", 58)).toBeGreaterThan(boost("hobgoblin-clan", 58));
    expect(boost("diablo-noir", 58)).toBeGreaterThan(3 * boost("diablo-noir", 30));
    expect(allySkillBoost("diablo-noir", 58, 5000)).toBeCloseTo(boost("diablo-noir", 58));
    expect(boost("goblin-clan", 1)).toBe(0);
  });

  it("los stats de nivel 58 suben con el rango de la evolución", () => {
    const hp = (id: string) => allyStats(id, 58).hp;
    expect(hp("benimaru-oni")).toBeGreaterThan(1.8 * hp("benimaru-kijin"));
    expect(hp("ranga-divine")).toBeGreaterThan(2 * hp("ranga-star"));
    expect(hp("diablo-noir")).toBeGreaterThan(2.5 * hp("diablo"));
    expect(allyStats("benimaru-oni", 58).str).toBeGreaterThan(1500);
  });

  it("un evolucionado de nivel 58 hace 6-20 % del DPS del jugador y el rango ordena el daño (especie < Kijin < Gran Oni; Lobo Divino > Estelar; Noir > Diablo)", () => {
    const dps = (id: string) => measureTeam({ stageId: "velzard-lair", race: "divine-slime", level: 58, allies: [level58(id)] }).allyDps[0];
    const share = (id: string) => dps(id) / solo.dps;
    console.table(Object.fromEntries(["hobgoblin-clan", "benimaru-kijin", "benimaru-oni", "ranga-star", "ranga-divine", "diablo", "diablo-noir", "ultima-primal"].map((id) => [id, `${(100 * share(id)).toFixed(1)} %`])));
    for (const id of ["benimaru-oni", "ranga-divine", "diablo-noir", "ultima-primal"]) {
      expect(share(id), id).toBeGreaterThan(0.06);
      expect(share(id), id).toBeLessThan(0.2);
    }
    expect(share("hobgoblin-clan")).toBeLessThan(share("benimaru-kijin"));
    expect(share("benimaru-kijin")).toBeLessThan(share("benimaru-oni"));
    expect(share("ranga-star")).toBeLessThan(share("ranga-divine"));
    expect(share("diablo")).toBeLessThan(share("diablo-noir"));
  }, 60_000);

  it("con 5 aliados evolucionados el jefe final cae en >= 70 % del tiempo de antes (vida subida en FINAL_BOSS_TUNING) pero sin trivializarse", () => {
    const old: Record<string, number> = { velzard: 2610, "veldora-guardian": 97 };
    for (const [stageId, race, level, boss] of [["velzard-lair", "divine-slime", 58, "velzard"], ["labyrinth-veldora", "true-demon-lord", 50, "veldora-guardian"]] as const) {
      const alone = measureTeam({ stageId, race, level, allies: [] });
      const team = measureTeam({ stageId, race, level, allies: ["benimaru-oni", "ranga-divine", "diablo-noir", "ultima-primal", "testarossa-primal"].map((defId) => ({ defId, level: level + 2 })) });
      const oldTime = (alone.bossHp * old[boss]) / FINAL_BOSS_TUNING[boss].hp / (team.dps * 0.65);
      const aloneOld = (alone.bossHp * old[boss]) / FINAL_BOSS_TUNING[boss].hp / (alone.dps * 0.65);
      console.log(boss, "solo (vida antigua)", Math.round(aloneOld), "s; con 5 aliados (vida antigua)", Math.round(oldTime), "s; con 5 aliados (vida nueva)", Math.round(alone.bossHp / (team.dps * 0.65)), "s");
      expect(team.dps / alone.dps, boss).toBeGreaterThan(1.25); // los aliados importan
      expect(alone.dps / team.dps, boss).toBeGreaterThan(0.55);
      expect(old[boss] / FINAL_BOSS_TUNING[boss].hp, boss).toBeLessThan(0.95); // la vida del jefe subió
      expect((alone.bossHp / (team.dps * 0.65)) / aloneOld, boss).toBeGreaterThan(0.7); // no baja de ~70 % del tiempo en solitario de antes
    }
  }, 120_000);

  it("los evolucionados aguantan 90 s al jefe final sin curación y un goblin sin evolucionar no", () => {
    const r = measureTeam({ stageId: "velzard-lair", race: "divine-slime", level: 58, allies: ["benimaru-oni", "diablo-noir", "goblin-clan"].map((defId) => ({ defId, level: 56 })), healAllies: false, seconds: 90 });
    expect(r.deaths["ally-1"]).toBeUndefined();
    expect(r.deaths["ally-2"]).toBeUndefined();
    expect(r.deaths["ally-3"]).toBeDefined();
  }, 60_000);
});

describe("IA de compañero: no malgasta un área desde lejos", () => {
  it("con el enemigo fuera del radio de su única habilidad de área no la lanza y se acerca; dentro del radio sí", () => {
    const area = { id: "t-area", kind: "area" as const, cooldownMs: 5000, mpCost: 0, power: 10, element: "physical" as const, rangePx: 100 };
    const ally = createActor({ id: "a", side: "ally", defId: "x", stats: { hp: 100, mp: 1, str: 1, mag: 1, def: 1, spd: 1 }, x: 0, skills: [area] });
    const foe = (x: number) => createActor({ id: "e", side: "enemy", defId: "goblin-scout", stats: { hp: 100, mp: 1, str: 1, mag: 1, def: 1, spd: 1 }, x });
    const far = decideAlly(ally, { ...createArena({ width: 1800, floorY: 400, player: ally }), actors: [ally, foe(300)] });
    expect(far.skillSlot).toBeNull();
    expect(far.right).toBe(true);
    const near = decideAlly(ally, { ...createArena({ width: 1800, floorY: 400, player: ally }), actors: [ally, foe(80)] });
    expect(near.skillSlot).toBe(0);
  });
});
