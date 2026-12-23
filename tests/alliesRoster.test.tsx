import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildCompanions } from "../src/arena/companions";
import { bossBar, dangerWarnings, eventLines, minimapMarkers, popupColor } from "../src/arena/hud";
import { clearRecruitCandidates, setRecruitCandidates } from "../src/arena/recruits";
import { createActor, createArena } from "../src/arena/sim";
import { createEnemyActor } from "../src/data/arenaEnemies";
import { allyDefs, allyDefsById, allyDefForEnemy, knownAllySkills } from "../src/data/allies";
import { allyPowerFactor, allyStats, allyXpToNext, addAllyXp, ALLY_MAX_LEVEL } from "../src/data/allyGrowth";
import { recruitChance, recruitCost } from "../src/data/allyRecruit";
import { enemiesById } from "../src/data/enemies";
import { stages } from "../src/data/stages";
import { AlliesPanel } from "../src/components/City/AlliesPanel";
import { RecruitSection } from "../src/components/City/RecruitSection";
import { SettingsScreen } from "../src/components/Game/SettingsScreen";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { useHudSettings, sanitizeHud } from "../src/store/useHudSettings";
import { useMissionStore } from "../src/store/useMissionStore";
import { usePersistenceStore } from "../src/store/usePersistenceStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";
import { parseSnapshot } from "../src/utils/persistence";

const ally = () => useAllyStore.getState();
beforeEach(() => {
  usePlayerStore.getState().resetPlayer();
  useCityStore.getState().resetCity();
  useCityStore.setState({ buildingLevels: { "council-hall": 3 }, magicules: 5000 });
  useAllyStore.getState().resetAllies();
  useGameStore.getState().resetProgress();
  useMissionStore.getState().resetMissions();
  clearRecruitCandidates();
});
afterEach(cleanup);

describe("roster and growth", () => {
  it("max level 60, xp curve rises, power slows after 20", () => {
    expect(ALLY_MAX_LEVEL).toBe(60);
    expect(allyXpToNext(20)).toBe(1050);
    expect(allyXpToNext(21)).toBe(1200);
    expect(allyPowerFactor(20)).toBeCloseTo(2.52);
    expect(allyPowerFactor(60)).toBeCloseTo(2.52 + 0.08 * 40);
    expect(addAllyXp({ level: 59, xp: 0 }, 1e9)).toEqual({ level: 60, xp: 0 });
  });
  it("every def is coherent: stats, <=4 skills, valid join/evolution/materials, canon unique", () => {
    const stageIds = new Set(stages.map((stage) => stage.id));
    const materials = new Set(Object.values(enemiesById).flatMap((enemy) => enemy.rewards.materials));
    for (const def of allyDefs) {
      expect(allyStats(def.id, 1).hp, def.id).toBeGreaterThan(0);
      expect(def.skills.length, def.id).toBeLessThanOrEqual(4);
      expect(def.skills.some((skill) => skill.level === 1), def.id).toBe(true);
      if (def.joinStageId) expect(stageIds.has(def.joinStageId), def.id).toBe(true);
      if (def.evolvesTo) expect(allyDefsById[def.evolvesTo.defId]?.evolvedOnly ?? true, def.id).toBeTruthy();
      expect(materials.has(def.workerMaterial), `${def.id} ${def.workerMaterial}`).toBe(true);
      expect(allyDefsById[def.id].shape.w).toBeGreaterThan(0);
    }
    for (const id of ["benimaru", "shuna", "shion", "souei", "hakurou", "kurobe", "rigur", "gabil", "gobta", "ranga", "diablo", "testarossa", "ultima", "carrera", "hinata"]) expect(allyDefsById[id]?.canonName, id).toBeTruthy();
    expect(allyDefsById["tempest-star-wolf"].name).toBe("Tempest Star Wolf");
  });
  it("skills are learned by level", () => {
    const def = allyDefsById["storm-wolf"];
    expect(knownAllySkills(def, 1)).toHaveLength(1);
    expect(knownAllySkills(def, 15)).toHaveLength(2);
    expect(knownAllySkills(def, 40)).toHaveLength(3);
  });
});

describe("naming canon allies and slots", () => {
  it("a canon ally unlocks with its stage, has a fixed name and is unique", () => {
    expect(ally().nameAlly("benimaru", "x")).toBe(false);
    useGameStore.setState({ clearedStageIds: ["jura-ogre-village"] });
    expect(ally().nameAlly("benimaru", "Otro")).toBe(false); // ahora también cuesta almas (600)
    usePlayerStore.getState().grantCombatRewards({ souls: 600, experience: 0, materials: [], skillIds: [] });
    expect(ally().nameAlly("benimaru", "Otro")).toBe(true);
    expect(ally().allies[0].name).toBe("Benimaru");
    expect(ally().nameAlly("benimaru", "Otro")).toBe(false);
    expect(ally().renameAlly(ally().allies[0].id, "Zed")).toBe(false);
  });
  it("evolved-only species cannot be named directly; names are cleaned to 24 chars", () => {
    useMissionStore.setState({ completed: ["recruit-goblin"] });
    expect(ally().nameAlly("goblin-clan", "x".repeat(25))).toBe(false);
    expect(ally().nameAlly("goblin-clan", "a".repeat(24))).toBe(true);
    expect(ally().nameAlly("tempest-star-wolf", "Ranga2")).toBe(false);
  });
  it("slots 4 and 5 come from player level 30 / 50 and combat supports five companions", () => {
    expect(ally().companionSlots()).toBe(3);
    usePlayerStore.setState({ player: { ...usePlayerStore.getState().player, level: 30 } });
    expect(ally().companionSlots()).toBe(4);
    usePlayerStore.setState({ player: { ...usePlayerStore.getState().player, level: 50 } });
    expect(ally().companionSlots()).toBe(5);
    const members = Array.from({ length: 7 }, (_, i) => ({ id: `ally-${i + 1}`, defId: "goblin-clan", name: `G${i}`, level: 5, xp: 0, role: "companion" as const, buildingId: null }));
    const actors = buildCompanions(members);
    expect(actors).toHaveLength(5);
    expect(actors[0].skills.length).toBeGreaterThan(0);
  });
  it("ids stay unique after dismissing", () => {
    useMissionStore.setState({ completed: ["recruit-goblin"] });
    ally().nameAlly("goblin-clan", "A");
    ally().nameAlly("goblin-clan", "B");
    ally().dismissAlly("ally-1");
    ally().nameAlly("goblin-clan", "C");
    expect(new Set(ally().allies.map((m) => m.id)).size).toBe(2);
  });
});

describe("recruiting defeated enemies", () => {
  it("maps enemies (and elites) to species; bosses are not recruitable", () => {
    expect(allyDefForEnemy("forest-wolf")?.id).toBe("wolf-pack");
    expect(allyDefForEnemy("ogre-elite")?.id).toBe("ogre-kin");
    expect(allyDefForEnemy("leader-wolf")).toBeUndefined();
    expect(recruitCost("forest-wolf")).toBeGreaterThan(0);
    expect(recruitChance("forest-wolf", 99)).toBe(0.9);
    expect(recruitChance("ogre-elite", -50)).toBe(0.25);
  });
  it("costs souls even on failure, needs a valid unique name and souls; success creates the ally with origin", () => {
    usePlayerStore.setState({ player: { ...usePlayerStore.getState().player, level: 99, souls: decimal(10000) } });
    expect(ally().recruitEnemy("forest-wolf", "   ")).toMatchObject({ ok: false, reason: "name" });
    let ok = false;
    for (let i = 0; i < 20 && !ok; i++) ok = ally().recruitEnemy("forest-wolf", `Lobo${i}`).ok;
    expect(ok).toBe(true);
    expect(ally().allies.at(-1)).toMatchObject({ defId: "wolf-pack", level: 1, origin: "forest-wolf" });
    expect(usePlayerStore.getState().player.souls.toNumber()).toBeLessThan(10000);
    usePlayerStore.setState({ player: { ...usePlayerStore.getState().player, souls: decimal(0) } });
    expect(ally().recruitEnemy("forest-wolf", "Nuevo")).toMatchObject({ ok: false, reason: "souls" });
  });
  it("is deterministic for the same name and history", () => {
    const run = () => {
      useAllyStore.getState().resetAllies();
      usePlayerStore.setState({ player: { ...usePlayerStore.getState().player, level: 1, souls: decimal(10000) } });
      return ally().recruitEnemy("ogre", "Ogro1").ok;
    };
    expect(run()).toBe(run());
  });
  it("evolves keeping name, level and xp; needs level and magicules", () => {
    useAllyStore.setState({ allies: [{ id: "ally-1", defId: "wolf-pack", name: "Lobito", level: 10, xp: 7, role: "idle", buildingId: null }] });
    expect(ally().evolveAlly("ally-1")).toBe(false);
    useAllyStore.setState({ allies: [{ id: "ally-1", defId: "wolf-pack", name: "Lobito", level: 15, xp: 7, role: "idle", buildingId: null }] });
    expect(ally().evolveAlly("ally-1")).toBe(true);
    expect(ally().allies[0]).toMatchObject({ defId: "storm-wolf", name: "Lobito", level: 15, xp: 7 });
    expect(useCityStore.getState().magicules).toBe(4750);
  });
  it("dialog recruits with a custom name", () => {
    usePlayerStore.setState({ player: { ...usePlayerStore.getState().player, level: 99, souls: decimal(10000) } });
    const state = { ...createArena({ width: 1000, floorY: 400, player: createActor({ id: "player", side: "player", defId: "h", stats: { hp: 1, mp: 1, str: 1, mag: 1, def: 1, spd: 1 } }) }), status: "won" as const };
    setRecruitCandidates({ ...state, actors: [...state.actors, { ...createEnemyActor("forest-wolf", "w1", 300), hp: 0, state: "dead" }, { ...createEnemyActor("leader-wolf", "b", 300), hp: 0, state: "dead" }] });
    render(<RecruitSection />);
    expect(screen.getAllByRole("button", { name: "Nombrar y reclutar" })).toHaveLength(1);
    for (let i = 0; i < 20 && ally().allies.length === 0; i++) {
      fireEvent.change(screen.getByLabelText(/Nombre para/), { target: { value: `Fenrir${i}` } });
      fireEvent.click(screen.getByRole("button", { name: "Nombrar y reclutar" }));
    }
    expect(ally().allies[0].name).toMatch(/^Fenrir/);
  });
});

describe("panel", () => {
  it("renames, evolves and dismisses from the management panel", () => {
    useAllyStore.setState({ allies: [{ id: "ally-1", defId: "wolf-pack", name: "Lobito", level: 15, xp: 0, role: "idle", buildingId: null }] });
    render(<AlliesPanel />);
    expect(screen.getByLabelText("Habilidades de Lobito")).toHaveTextContent("Mordisco");
    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Fenrir" } });
    fireEvent.click(screen.getByRole("button", { name: "Renombrar" }));
    expect(ally().allies[0].name).toBe("Fenrir");
    fireEvent.click(screen.getByRole("button", { name: /Evolucionar a Lobo Tormenta/ }));
    expect(ally().allies[0].defId).toBe("storm-wolf");
    window.confirm = () => true;
    fireEvent.click(screen.getByRole("button", { name: "Despedir" }));
    expect(ally().allies).toHaveLength(0);
  });
});

describe("persistence of recruits", () => {
  it("round-trips origin and sanitizes ids, names and levels", () => {
    useAllyStore.setState({ allies: [{ id: "ally-1", defId: "wolf-pack", name: "Lobito", level: 5, xp: 3, role: "idle", buildingId: null, origin: "forest-wolf" }] });
    const payload = JSON.parse(usePersistenceStore.getState().exportSave());
    payload.allies.allies.push({ id: "ally-1", defId: "wolf-pack", name: "Dup", level: 1 }, { id: "bad id!", defId: "wolf-pack", name: "X", level: 1 }, { id: "ally-9", defId: "wolf-pack", name: "n".repeat(80), level: 9999, origin: "nope" });
    const parsed = parseSnapshot(JSON.stringify(payload))!;
    expect(parsed.allies.allies).toHaveLength(2);
    expect(parsed.allies.allies[0].origin).toBe("forest-wolf");
    expect(parsed.allies.allies[1]).toMatchObject({ id: "ally-9", level: 60 });
    expect(parsed.allies.allies[1].name).toHaveLength(24);
    expect(parsed.allies.allies[1].origin).toBeUndefined();
  });
});

describe("combat HUD helpers", () => {
  const player = createActor({ id: "player", side: "player", defId: "h", stats: { hp: 100, mp: 1, str: 1, mag: 1, def: 1, spd: 1 }, x: 100 });
  const base = createArena({ width: 2000, floorY: 400, player });
  it("minimap marks player, enemies, boss and exit; boss bar has phase marks", () => {
    const state = { ...base, actors: [player, createEnemyActor("goblin-scout", "g", 1000), createEnemyActor("leader-wolf", "boss", 1500)] };
    const kinds = minimapMarkers(state, 1900).map((m) => m.kind).sort();
    expect(kinds).toEqual(["boss", "enemy", "exit", "player"]);
    const bar = bossBar(state)!;
    expect(bar.name).toBe(enemiesById["leader-wolf"].name);
    expect(bar.marks.length).toBeGreaterThan(0);
    expect(bar.phases).toBe(bar.marks.length + 1);
    expect(bossBar({ ...base, actors: [player] })).toBeNull();
  });
  it("danger warnings report zones, whether they hit you and the offscreen side", () => {
    const foe = { ...createEnemyActor("goblin-scout", "g", 900), flags: { gWinding: true }, perks: { gx0: 80, gx1: 140 }, cooldownsMs: { gWind: 500 } };
    const [warning] = dangerWarnings({ ...base, actors: [player, foe] }, 0, 960);
    expect(warning).toMatchObject({ onPlayer: true, offscreen: null, msLeft: 500 });
    expect(dangerWarnings({ ...base, actors: [player, foe] }, 600, 960)[0].offscreen).toBe("left");
  });
  it("popups use element colors and event log names absorptions", () => {
    expect(popupColor({ kind: "damage", element: "fire" })).not.toBe(popupColor({ kind: "damage" }));
    expect(popupColor({ kind: "hurt" })).toBe("#f87171");
    const lines = eventLines(base, [{ type: "devour", actorId: "player", targetId: "c1" }, { type: "potion", actorId: "player" }], {}, { c1: "goblin-scout" });
    expect(lines).toEqual([`Absorbiste: ${enemiesById["goblin-scout"].name}`, "Usaste una poción"]);
  });
  it("hud settings are sanitized and shown in settings", () => {
    expect(sanitizeHud({ scale: 9, showHelp: "x" })).toEqual({ scale: 1, showHelp: true, combat3d: true, quality: "auto" });
    render(<SettingsScreen />);
    fireEvent.change(screen.getByLabelText(/Escala del HUD/), { target: { value: "1.3" } });
    fireEvent.click(screen.getByLabelText(/Ocultar la ayuda/));
    expect(useHudSettings.getState()).toMatchObject({ scale: 1.3, showHelp: false, combat3d: true });
    fireEvent.click(screen.getByLabelText(/Combate 3D/));
    expect(useHudSettings.getState().combat3d).toBe(false);
  });
});

describe("evoluciones de aliados canon", () => {
  const chains: Record<string, string[]> = { benimaru: ["benimaru-kijin", "benimaru-oni"], shion: ["shion-kijin", "shion-oni"], shuna: ["shuna-kijin", "shuna-oni"], souei: ["souei-kijin", "souei-oni"], hakurou: ["hakurou-kijin", "hakurou-oni"], kurobe: ["kurobe-kijin", "kurobe-oni"], gobta: ["gobta-hobgoblin", "gobta-champion"], ranga: ["ranga-star", "ranga-divine"], rigur: ["rigur-dragonewt"], gabil: ["gabil-dragonoid"], diablo: ["diablo-noir"], testarossa: ["testarossa-primal"], ultima: ["ultima-primal"], carrera: ["carrera-primal"], hinata: ["hinata-ascended"] };
  it("todo personaje canon tiene cadena de evolución con etapa real (cap. 5-15) y salto x1,6-x2,7 por paso", () => {
    const stageById = Object.fromEntries(stages.map((stage) => [stage.id, stage]));
    for (const [base, ids] of Object.entries(chains)) {
      let prev = allyDefsById[base];
      for (const id of ids) {
        const evo = prev.evolvesTo!;
        expect(evo.defId, base).toBe(id);
        const chapter = stageById[evo.stageId!].chapter;
        expect(chapter, id).toBeGreaterThanOrEqual(5);
        expect(chapter, id).toBeLessThanOrEqual(15);
        const next = allyDefsById[id];
        expect(next.evolvedOnly && next.canonName === prev.canonName).toBe(true);
        for (const key of ["hp", "str", "mag", "def"] as const) {
          const ratio = allyStats(id, 30)[key] / allyStats(prev.id, 30)[key];
          expect(ratio, `${id} ${key}`).toBeGreaterThanOrEqual(1.6);
          expect(ratio, `${id} ${key}`).toBeLessThanOrEqual(2.7);
        }
        prev = next;
      }
      expect(prev.evolvesTo).toBeUndefined();
    }
  });
  it("evoluciona solo con etapa ganada, escala en combate y no permite renombrar de nuevo al canon", () => {
    useAllyStore.setState({ allies: [{ id: "ally-1", defId: "benimaru", name: "Benimaru", level: 20, xp: 0, role: "companion", buildingId: null }] });
    const before = buildCompanions(ally().allies)[0].maxHp;
    expect(ally().evolveAlly("ally-1")).toBe(false);
    useGameStore.setState({ clearedStageIds: ["jura-orc-lord"] });
    expect(ally().evolveAlly("ally-1")).toBe(false); // faltan almas y materiales
    usePlayerStore.getState().grantCombatRewards({ souls: 2500, experience: 0, materials: ["Núcleo de Orc Lord", "Núcleo de Orc Lord", "Núcleo de Orc Lord"], skillIds: [] });
    expect(ally().evolveAlly("ally-1")).toBe(true);
    expect(useCityStore.getState().magicules).toBe(2500);
    expect(usePlayerStore.getState().player.souls.toNumber()).toBe(0);
    expect(usePlayerStore.getState().player.materials["Núcleo de Orc Lord"]).toBeUndefined();
    expect(ally().allies[0].defId).toBe("benimaru-kijin");
    expect(buildCompanions(ally().allies)[0].maxHp / before).toBeCloseTo(2.3, 1);
    expect(ally().unlockedDefIds()).not.toContain("benimaru-kijin");
    expect(ally().nameAlly("benimaru", "")).toBe(false);
  });
  it("la ficha muestra siempre Evolucionar con requisitos ✓/✗ y el evento de la historia", () => {
    useAllyStore.setState({ allies: [{ id: "ally-1", defId: "shion", name: "Shion", level: 5, xp: 0, role: "idle", buildingId: null }] });
    render(<AlliesPanel />);
    expect(screen.getByRole("button", { name: /Evolucionar a Shion, Kijin/ })).toBeDisabled();
    const list = screen.getByLabelText("Requisitos de evolución");
    expect(list).toHaveTextContent("✗ Nivel 20");
    expect(list).toHaveTextContent("Se desbloquea tras: ganar «Campamento del Orc Lord»");
  });
});
