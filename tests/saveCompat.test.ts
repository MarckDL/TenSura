import { beforeEach, describe, expect, it } from "vitest";
import legacy from "./fixtures/legacySaveV2Early.json";
import { stages } from "../src/data/stages";
import { useAllyStore } from "../src/store/useAllyStore";
import { useCityStore } from "../src/store/useCityStore";
import { useGameStore } from "../src/store/useGameStore";
import { useMissionStore } from "../src/store/useMissionStore";
import { usePersistenceStore } from "../src/store/usePersistenceStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { impliedClearedStages, migrateEvolutionHistory, parseSnapshot, SAVE_STORAGE_KEY } from "../src/utils/persistence";

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const stageIds = stages.map((stage) => stage.id);

describe("compatibilidad de guardados antiguos", () => {
  beforeEach(() => {
    localStorage.clear();
    usePersistenceStore.getState().wipeAll();
  });

  it("carga un guardado antiguo sin excepciones y conserva lo válido", () => {
    usePersistenceStore.getState().importSave(JSON.stringify(legacy));
    expect(usePersistenceStore.getState().status).toBe("loaded");
    const player = usePlayerStore.getState().player;
    expect(player.raceId).toBe("kijin");
    expect(player.level).toBe(14);
    expect(player.souls.toString()).toBe("450");
    expect(player.skillIds).not.toContain("habilidad-borrada");
    expect(player.skillIds).toContain("fusion:black-ray+flame-breath");
    expect(player.intrinsicSkillIds).toEqual(["ifrit-summon", "wind-spirit"]);
    expect(player.inventory).toEqual({});
    expect(player.equippedItemIds.weapon).toBeNull();
    // campos añadidos después: valores por defecto
    expect(player.skillRanks).toEqual({});
    expect(useGameStore.getState().killCounts).toEqual({});
    expect(useCityStore.getState().workerProgress).toEqual({});
    expect(useGameStore.getState().unlockedEnemyIds).toEqual(["common-slime"]);
    expect(useCityStore.getState().buildingLevels).toEqual({});
    expect(useCityStore.getState().magicules).toBe(10);
  });

  it("sanea loadouts a 4 activas + 4 pasivas + 1 espíritu, solo con ids válidos", () => {
    const player = (() => { usePersistenceStore.getState().importSave(JSON.stringify(legacy)); return usePlayerStore.getState().player; })();
    expect(player.activeSkillLoadoutIds).toEqual(["absolute-severance", "berserker", "bewilder", "commander"]);
    expect(player.passiveSkillLoadoutIds).toEqual(["physical-resistance", "fire-resistance", "regenerative-body", "analyst"]);
    expect(player.spiritSkillLoadoutId).toBeNull();
  });

  it("aliados sin xp reciben xp 0; ids de aliado, misión y evolución desconocidos se descartan", () => {
    usePersistenceStore.getState().importSave(JSON.stringify(legacy));
    expect(useAllyStore.getState().allies).toEqual([{ id: "a1", defId: "goblin-clan", name: "Rimuru Jr", level: 7, xp: 0, role: "idle", buildingId: null }]);
    expect(useMissionStore.getState().completed).toEqual(["hunt-slimes"]);
    expect(useMissionStore.getState().accepted).toEqual({});
    expect(usePlayerStore.getState().player.evolutionHistory).toEqual(["ogre-to-oni", "oni-to-kijin"]);
  });

  it("etapa antigua jura-wolf-lair desbloquea la cadena previa (incl. jefes intercalados) y nada posterior", () => {
    usePersistenceStore.getState().importSave(JSON.stringify(legacy));
    const cleared = useGameStore.getState().clearedStageIds;
    const wolfIndex = stageIds.indexOf("jura-wolf-lair");
    expect(cleared).toEqual(stageIds.slice(0, wolfIndex + 1));
    for (const id of ["jura-spider-boss", "jura-goblin-village", "jura-wolf-pack"]) expect(cleared).toContain(id);
    expect(cleared).not.toContain("jura-ogre-village");
    // estado jugable: la siguiente etapa tiene su requisito cumplido
    const next = stages[wolfIndex + 1];
    expect(next.requiresStageId && cleared.includes(next.requiresStageId)).toBe(true);
  });

  it("impliedClearedStages es pura, ordena y descarta desconocidas", () => {
    expect(impliedClearedStages([])).toEqual([]);
    expect(impliedClearedStages(["jura-forest"])).toEqual(stageIds.slice(0, stageIds.indexOf("jura-forest") + 1));
    expect(impliedClearedStages(["nope"])).toEqual([]);
  });

  it("un guardado antiguo que había superado el Laberinto NO regala Walpurgis ni Hinata (ahora van antes) pero sí marca las etapas nuevas intercaladas", () => {
    const cleared = impliedClearedStages(["labyrinth-zegion"]);
    expect(cleared).toContain("labyrinth-zegion");
    expect(cleared).toContain("jura-snake-pit"); // etapa nueva entre dos antiguas superadas
    expect(cleared).toContain("falmuth-commander");
    expect(cleared).toContain("tournament-masayuki"); // el torneo precede al Laberinto
    for (const id of ["walpurgis-clayman", "crusade-hinata", "carrillon-plains"]) expect(cleared).not.toContain(id);
  });

  it("un guardado que superó etapas posteriores marca las etapas nuevas de los capítulos 3, 5, 8 y 17", () => {
    const cleared = impliedClearedStages(["jura-wolf-lair", "jura-orc-scouts", "blumund-children"]);
    for (const id of ["jura-wolf-tracks", "jura-wolf-night", "jura-ogre-shrine", "jura-orc-ambush", "blumund-guild", "blumund-kabal"]) expect(cleared, id).toContain(id);
    expect(impliedClearedStages(["milim-destroyer"])).not.toContain("worldtree-archers");
    expect(impliedClearedStages(["ivarage-awakening"])).toEqual(stageIds);
  });

  it("un guardado nuevo (con etapas nuevas) sigue la cadena actual", () => {
    expect(impliedClearedStages(["festival-prep"])).toEqual(stageIds.slice(0, stageIds.indexOf("festival-prep") + 1));
  });

  it("migra ogre-to-kijin solo si la raza actual es kijin", () => {
    expect(migrateEvolutionHistory(["ogre-to-kijin"], "kijin")).toEqual(["ogre-to-oni", "oni-to-kijin"]);
    expect(migrateEvolutionHistory(["ogre-to-kijin", "ogre-to-oni"], "kijin")).toEqual(["ogre-to-oni", "oni-to-kijin"]);
    expect(migrateEvolutionHistory(["ogre-to-kijin", "x"], "oni")).toEqual([]);
  });

  it("un id de habilidad/raza evolutiva desconocido no rechaza el guardado; una raza desconocida sí", () => {
    expect(parseSnapshot(JSON.stringify(legacy))).not.toBeNull();
    const badRace = clone(legacy) as { player: { raceId: string } };
    badRace.player.raceId = "raza-borrada";
    expect(parseSnapshot(JSON.stringify(badRace))).toBeNull();
  });

  it("guarda con loadSave desde localStorage (ruta real) y queda en formato actual", () => {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(legacy));
    usePersistenceStore.getState().loadSave();
    expect(usePersistenceStore.getState().status).toBe("loaded");
    const again = parseSnapshot(localStorage.getItem(SAVE_STORAGE_KEY) as string);
    expect(again?.player.evolutionHistory).toEqual(["ogre-to-oni", "oni-to-kijin"]);
  });
});

describe("exportar e importar", () => {
  beforeEach(() => {
    localStorage.clear();
    usePersistenceStore.getState().wipeAll();
  });

  it("exportar -> importar -> exportar es idempotente con todos los campos", () => {
    usePersistenceStore.getState().importSave(JSON.stringify(legacy));
    useGameStore.setState({ killCounts: { "common-slime": 12 } });
    useCityStore.setState({ workerProgress: { a1: 0.5 } });
    usePlayerStore.setState((s) => ({ player: { ...s.player, skillRanks: { "absolute-severance": 2 } } }));
    useAllyStore.setState({ allies: [{ id: "a1", defId: "goblin-clan", name: "G", level: 7, xp: 15, role: "idle", buildingId: null }] });
    useMissionStore.setState({ accepted: { "hunt-bats": 4 }, completed: ["hunt-slimes"] });
    const first = usePersistenceStore.getState().exportSave();
    const strip = (json: string) => { const o = JSON.parse(json); delete o.savedAt; return o; };
    usePersistenceStore.getState().wipeAll();
    usePersistenceStore.getState().importSave(first);
    expect(usePersistenceStore.getState().status).toBe("loaded");
    expect(strip(usePersistenceStore.getState().exportSave())).toEqual(strip(first));
    const parsed = JSON.parse(first);
    expect(parsed.player.skillRanks).toEqual({ "absolute-severance": 2 });
    expect(parsed.stages.killCounts).toEqual({ "common-slime": 12 });
    expect(parsed.city.workerProgress).toEqual({ a1: 0.5 });
    expect(parsed.allies.allies[0].xp).toBe(15);
    expect(parsed.missions.accepted).toEqual({ "hunt-bats": 4 });
  });

  it("JSON malicioso no rompe la app ni envenena el prototipo", () => {
    const evil = clone(legacy) as Record<string, any>;
    const evilText = JSON.stringify(evil)
      .replace('"completed":["hunt-slimes","mision-borrada"]', '"completed":["constructor","__proto__","toString","hunt-slimes"]')
      .replace('"skillPractice":{}', '"skillPractice":{"__proto__":{"polluted":true},"a":1e300}')
      .replace('"killCounts"', '"killCounts"');
    const text = evilText.replace(/"stages":\{/, '"stages":{"killCounts":{"__proto__":5,"x":1e300,"ok":3},');
    expect(() => usePersistenceStore.getState().importSave(text)).not.toThrow();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(useMissionStore.getState().completed).toEqual(["hunt-slimes"]);
    expect(useGameStore.getState().killCounts).toEqual({ ok: 3 });
  });

  it("rechaza tipos incorrectos, NaN, negativos, números enormes y arrays gigantes sin romper", () => {
    const mutate = (fn: (o: any) => void) => { const o = clone(legacy) as any; fn(o); return JSON.stringify(o); };
    expect(parseSnapshot(mutate((o) => { o.player.level = -1; }))).toBeNull();
    expect(parseSnapshot(mutate((o) => { o.player.level = 1e300; }))).toBeNull();
    expect(parseSnapshot(mutate((o) => { o.player.souls = "NaN"; }))).toBeNull();
    expect(parseSnapshot(mutate((o) => { o.player = "hola"; }))).toBeNull();
    expect(parseSnapshot(mutate((o) => { o.savedAt = 1e300; }))).toBeNull();
    expect(parseSnapshot("null")).toBeNull();
    expect(parseSnapshot("[]")).toBeNull();
    const big = parseSnapshot(mutate((o) => { o.stages.clearedStageIds = Array(200000).fill("jura-cave"); o.player.skillIds = Array(200000).fill("berserk"); o.allies.allies = Array(5000).fill(o.allies.allies[0]); o.player.fusedSkills = Array(5000).fill({}); }));
    expect(big?.stages.clearedStageIds).toEqual(["jura-cave"]);
    expect(big?.allies.allies.length).toBeLessThanOrEqual(500);
    const mixed = parseSnapshot(mutate((o) => { o.city.buildingLevels = { "__proto__": 1 }; o.city.workerProgress = { a: -1, b: "x", c: 5 }; o.allies.allies = [null, 3, o.allies.allies[0]]; o.missions = "x"; o.game = 7; o.offline = "x"; }));
    expect(mixed?.city.workerProgress).toEqual({ c: 5 });
    expect(mixed?.allies.allies).toHaveLength(1);
    expect(mixed?.missions).toEqual({ accepted: {}, completed: [] });
    expect(mixed).not.toHaveProperty("offline");
  });
});
