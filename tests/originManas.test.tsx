import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveStage } from "../src/arena/outcome";
import { createActor, createArena } from "../src/arena/sim";
import { createEnemyActor } from "../src/data/arenaEnemies";
import { ORIGIN_LEVEL, ORIGIN_MANAS_ID, ORIGIN_SOULS, ORIGIN_TRIAL, SEED_PITY, SEED_STAGE_IDS, WILL_SEED, originManasRequirements, originManasRevealed, rollWillSeed, trialStatus } from "../src/data/originManas";
import { skillsById } from "../src/data/skills";
import { stages } from "../src/data/stages";
import { SkillLabPanel } from "../src/components/UI/SkillLabPanel";
import { SkillsScreen } from "../src/components/UI/SkillsScreen";
import { useGameStore } from "../src/store/useGameStore";
import { useMissionStore } from "../src/store/useMissionStore";
import { usePersistenceStore } from "../src/store/usePersistenceStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";
import legacy from "./fixtures/legacySaveV2Early.json";
import { deserializePlayer, serializePlayer } from "../src/utils/persistence";
import type { ArenaActor } from "../src/arena/types";

const give = (extra: Record<string, unknown>) => usePlayerStore.setState((s) => ({ player: { ...s.player, ...extra } }));
const chapterOf = (id: string) => stages.find((s) => s.id === id)!.chapter;
const ready = () => {
  give({ level: 99, souls: decimal(2e6), skillIds: ["raphael"], skillRanks: { raphael: 3 }, intrinsicSkillIds: [], materials: { [WILL_SEED]: decimal(1) } });
  useGameStore.setState({ clearedStageIds: ORIGIN_TRIAL.map((t) => t.stageId) });
  useMissionStore.setState({ runs: Object.fromEntries(ORIGIN_TRIAL.map((t) => [t.stageId, { bestMs: (t.seconds ?? 1000) * 1000, potionless: true }])) });
};
beforeEach(() => { usePlayerStore.getState().resetPlayer(); useGameStore.getState().resetProgress(); useMissionStore.getState().resetMissions(); });
afterEach(cleanup);

describe("Manas del Origen: requisitos", () => {
  it("todo requisito es de capítulo <= 14, nivel >= 56 y almas >= 900 000; la prueba son 3 jefes de caps. 11-14", () => {
    expect(ORIGIN_LEVEL).toBeGreaterThanOrEqual(56);
    expect(ORIGIN_SOULS).toBeGreaterThanOrEqual(900000);
    expect(ORIGIN_TRIAL).toHaveLength(3);
    for (const { stageId } of ORIGIN_TRIAL) { expect(chapterOf(stageId)).toBeGreaterThanOrEqual(11); expect(chapterOf(stageId)).toBeLessThanOrEqual(14); }
    for (const id of SEED_STAGE_IDS) expect([13, 14]).toContain(chapterOf(id));
  });

  it("prueba de desafíos: exige sin pociones y el tiempo límite de cada jefe", () => {
    const all = ORIGIN_TRIAL.map((t) => t.stageId);
    const run = (potionless: boolean, bestMs: number) => Object.fromEntries(all.map((id) => [id, { bestMs, potionless }]));
    expect(trialStatus(all, run(true, 1000)).every((s) => s.ok)).toBe(true);
    expect(trialStatus(all, run(false, 1000)).some((s) => s.ok)).toBe(false); // con pociones no vale
    expect(trialStatus(all, run(true, 999999)).map((s) => s.ok)).toEqual([true, false, false]); // demasiado lento (solo Hinata no tiene tope)
    expect(trialStatus([], run(true, 1000)).some((s) => s.ok)).toBe(false); // sin ganar la etapa
  });

  it("solo aparece con una definitiva Trascendida", () => {
    give({ skillIds: ["raphael"], skillRanks: { raphael: 2 } });
    expect(originManasRevealed(usePlayerStore.getState().player)).toBe(false);
    give({ skillIds: ["raphael"], skillRanks: { raphael: 3 } });
    expect(originManasRevealed(usePlayerStore.getState().player)).toBe(true);
    give({ skillIds: ["fighter"], skillRanks: { fighter: 3 } }); // Trascendida pero no definitiva
    expect(originManasRevealed(usePlayerStore.getState().player)).toBe(false);
  });

  it("despertar consume almas y semilla, conserva la definitiva y falla sin la prueba", () => {
    ready();
    useMissionStore.setState({ runs: {} });
    expect(usePlayerStore.getState().awakenOriginManas()).toBe(false);
    ready();
    expect(usePlayerStore.getState().awakenOriginManas()).toBe(true);
    const p = usePlayerStore.getState().player;
    expect(p.skillIds).toEqual(expect.arrayContaining(["raphael", ORIGIN_MANAS_ID]));
    expect(p.materials[WILL_SEED]).toBeUndefined();
    expect(p.souls.toNumber()).toBe(2e6 - ORIGIN_SOULS);
    expect(usePlayerStore.getState().awakenOriginManas()).toBe(false);
  });

  it("sin la semilla o sin nivel no se despierta", () => {
    ready(); give({ materials: {} });
    expect(usePlayerStore.getState().awakenOriginManas()).toBe(false);
    ready(); give({ level: ORIGIN_LEVEL - 1 });
    expect(usePlayerStore.getState().awakenOriginManas()).toBe(false);
    ready();
    expect(originManasRequirements(usePlayerStore.getState().player, useGameStore.getState().clearedStageIds, useMissionStore.getState().runs).every((r) => r.ok)).toBe(true);
  });
});

describe("Semilla de Voluntad: suerte acumulada", () => {
  it("determinista: la derrota 15 sin semilla la suelta siempre y reinicia el contador", () => {
    let pity = 0; let drops = 0;
    for (let i = 1; i <= SEED_PITY; i++) { const r = rollWillSeed(pity, 0.99); pity = r.pity; if (r.drop) { drops++; expect(i).toBe(SEED_PITY); } }
    expect(drops).toBe(1);
    expect(pity).toBe(0);
    expect(rollWillSeed(0, 0.01).drop).toBe(true); // la tirada afortunada también cuenta
    expect(rollWillSeed(0, 0.99)).toEqual({ drop: false, pity: 1 });
  });

  const actors = (stageId: string): ArenaActor[] => {
    const boss = stages.find((s) => s.id === stageId)!.waves[0].enemyId;
    return [createActor({ id: "player", side: "player", defId: "slime", stats: { hp: 100, mp: 20, str: 20, mag: 5, def: 5, spd: 40 }, x: 100 }), { ...createEnemyActor(boss, "boss", 400), hp: 0, state: "dead" as const }];
  };
  const win = (stageId: string, timeMs: number) => {
    const list = actors(stageId);
    return resolveStage({ ...createArena({ width: 1800, floorY: 400, player: list[0] }), actors: list, status: "won", timeMs }, stages.find((s) => s.id === stageId)!).rewards!;
  };

  it("al ganar al jefe final con 14 fallos acumulados la semilla cae segura (cap. 13 y 14) y el contador vuelve a 0", () => {
    for (const id of SEED_STAGE_IDS) {
      give({ willSeedPity: SEED_PITY - 1, materials: {} });
      expect(win(id, 5000).materials).toContain(WILL_SEED);
      expect(usePlayerStore.getState().player.materials[WILL_SEED]?.toNumber()).toBe(1);
      expect(usePlayerStore.getState().player.willSeedPity ?? 0).toBe(0);
    }
  });

  it("un fallo suma 1 al contador persistido y otros jefes no cuentan", () => {
    give({ willSeedPity: 0 });
    let t = 0; let rewards = win("labyrinth-veldora", t);
    while (rewards.materials.includes(WILL_SEED)) { give({ willSeedPity: 0 }); rewards = win("labyrinth-veldora", ++t); }
    expect(usePlayerStore.getState().player.willSeedPity).toBe(1);
    win("crusade-hinata", 100);
    expect(usePlayerStore.getState().player.willSeedPity).toBe(1);
  });
});

describe("guardado", () => {
  it("un guardado antiguo (sin el campo) carga y el contador vale 0", () => {
    usePersistenceStore.getState().importSave(JSON.stringify(legacy));
    expect(usePersistenceStore.getState().status).toBe("loaded");
    expect(usePlayerStore.getState().player.willSeedPity ?? 0).toBe(0);
  });
  it("el contador se guarda y se valida (valores corruptos se descartan)", () => {
    const base = serializePlayer(usePlayerStore.getState().player);
    expect(deserializePlayer({ ...base, willSeedPity: 9 })!.willSeedPity).toBe(9);
    for (const bad of [-3, 2.5, "7", null, 1e9]) expect(deserializePlayer({ ...base, willSeedPity: bad as never })!.willSeedPity).toBeUndefined();
  });
});

describe("Taller y Aprendiendo", () => {
  const open = () => { render(<SkillLabPanel />); fireEvent.click(screen.getByRole("tab", { name: "Evoluciones lineales" })); };
  it("oculta como «???» hasta tener una definitiva Trascendida y luego muestra la prueba", () => {
    give({ skillIds: ["raphael"], skillRanks: { raphael: 2 } });
    open();
    expect(screen.queryByText("Manas del Origen")).toBeNull();
    expect(screen.getAllByText(/\?\?\? · Línea secreta/).length).toBe(2); // Ciel (por Raphael) + la universal
    cleanup();
    give({ skillIds: ["raphael"], skillRanks: { raphael: 3 } });
    open();
    expect(screen.getByText("Manas del Origen")).toBeInTheDocument();
    expect(screen.getByLabelText("Requisitos de Manas del Origen")).toHaveTextContent(/Prueba: Hinata/);
    expect(screen.getByRole("button", { name: "Despertar Manas del Origen" })).toBeDisabled();
  });
  it("despierta desde el panel cuando se cumple todo", () => {
    ready();
    open();
    fireEvent.click(screen.getByRole("button", { name: "Despertar Manas del Origen" }));
    expect(usePlayerStore.getState().player.skillIds).toContain(ORIGIN_MANAS_ID);
  });
  it("las rutas ocultas dicen dónde se aprende la base y Aprendiendo/Códice muestran la fuente", () => {
    render(<SkillLabPanel />);
    fireEvent.click(screen.getByRole("tab", { name: "Rutas definitivas" }));
    expect(screen.getByLabelText("Cómo conseguir las habilidades base")).toHaveTextContent(/Aún no posees Depredador: se aprende devorando Arquero Orco en Cap\. 5/);
    cleanup();
    give({ skillPractice: { predator: 3 } });
    render(<SkillsScreen />);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Se aprende devorando: Arquero Orco, Cap. 5");
  });
  it("el Manas es una definitiva con descripción", () => { expect(skillsById[ORIGIN_MANAS_ID].category).toBe("ultimate"); });
});
