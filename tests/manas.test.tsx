import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { expectedDamage, toArenaSkill } from "../src/arena/skills";
import { enemiesById } from "../src/data/enemies";
import { skillEvolutionDefinitions } from "../src/data/skillProgression";
import { skills, skillsById } from "../src/data/skills";
import { stages } from "../src/data/stages";
import { SkillLabPanel } from "../src/components/UI/SkillLabPanel";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { decimal } from "../src/utils/decimal";

// Si otro ajuste sube las definitivas, este ratio avisa: los Manas deben seguir >= 1,5x la mejor definitiva (no Manas).
const MANAS_MIN_RATIO = 2.2; // ×1,5 pedido por el usuario sobre el 1,5 original (Ciel parecía poca cosa por su recarga de 21 s)
const manasLines = skillEvolutionDefinitions.filter((e) => e.secret);
const chapterOf = (id: string) => stages.find((s) => s.id === id)!.chapter;
const dmg = (id: string) => expectedDamage(toArenaSkill(skillsById[id])!, { str: 40, mag: 40 });
const bestUltimate = () => Math.max(...skills.filter((s) => s.category === "ultimate" && !/-manas$/.test(s.id) && s.actionType === "active").map((s) => { const spec = toArenaSkill(s); return spec ? expectedDamage(spec, { str: 40, mag: 40 }) : 0; }));
const firstDrop: Record<string, number> = {};
for (const stage of stages) for (const w of stage.waves) for (const m of enemiesById[w.enemyId].rewards.materials) firstDrop[m] = Math.min(firstDrop[m] ?? 99, stage.chapter);

describe("Manas (línea secreta)", () => {
  it("hay 4 líneas: Ciel + Michael + Lucifer + Logos, cada una desde una definitiva distinta", () => {
    expect(manasLines.map((e) => e.toSkillId).sort()).toEqual(["ciel-manas", "logos-manas", "lucifer-manas", "michael-manas"]);
    expect(new Set(manasLines.map((e) => e.fromSkillId)).size).toBe(4);
  });

  it("requisitos: poseer la definitiva, jefe y revelación de cap. <= 14, material tardío, nivel y almas altos", () => {
    for (const e of manasLines) {
      expect(skillsById[e.fromSkillId].category, e.id).toBe("ultimate");
      expect(e.requiredSkillIds!.length, e.id).toBeGreaterThan(0);
      expect(Math.max(...e.requiredStageIds!.map(chapterOf)), e.id).toBeLessThanOrEqual(14);
      expect(chapterOf(e.secret!.revealStageId), e.id).toBeLessThanOrEqual(14);
      expect(Object.keys(e.materialCosts).some((m) => (firstDrop[m] ?? 0) >= 13), e.id).toBe(true);
      for (const m of Object.keys(e.materialCosts)) expect(firstDrop[m], `${e.id}:${m}`).toBeLessThanOrEqual(14);
      expect(e.requiredLevel, e.id).toBeGreaterThanOrEqual(50);
      expect(e.requiredLevel, e.id).toBeLessThanOrEqual(58);
      expect(e.soulCost.toNumber(), e.id).toBeGreaterThanOrEqual(600000);
    }
  });

  it("ningún Manas consume una definitiva que otro Manas exige (no se bloquean entre sí)", () => {
    const consumed = new Set(manasLines.map((e) => e.fromSkillId));
    for (const e of manasLines) for (const r of e.requiredSkillIds!) expect(consumed.has(r), `${e.id} exige ${r}`).toBe(false);
  });

  it("cada Manas hace >= 1,5x la mejor definitiva y tiene una mecánica distinta", () => {
    const best = bestUltimate();
    for (const e of manasLines) expect(dmg(e.toSkillId), e.toSkillId).toBeGreaterThanOrEqual(MANAS_MIN_RATIO * best);
    const sig = (id: string) => { const s = toArenaSkill(skillsById[id])!; return JSON.stringify([s.kind, s.pierce, s.chain, s.dashPx, s.drain, s.extra?.map((x) => [x.field?.follow ?? false, !!x.field])]); };
    expect(new Set(manasLines.map((e) => sig(e.toSkillId))).size).toBe(4);
  });

  it("Manas del Origen (universal) hace >= MANAS_MIN_RATIO x la mejor definitiva, mejor que cada Manas ligado, y con mecánica propia", () => {
    const best = bestUltimate();
    expect(dmg("origin-manas")).toBeGreaterThanOrEqual(MANAS_MIN_RATIO * best);
    for (const e of manasLines) expect(dmg("origin-manas"), e.toSkillId).toBeGreaterThan(dmg(e.toSkillId));
    const sig = (id: string) => { const s = toArenaSkill(skillsById[id])!; return JSON.stringify([s.kind, s.pierce, s.chain, s.dashPx, s.drain, s.extra?.map((x) => [x.field?.follow ?? false, !!x.field])]); };
    expect(new Set([...manasLines.map((e) => e.toSkillId), "origin-manas"].map(sig)).size).toBe(5);
  });

  describe("en el Taller", () => {
    beforeEach(() => {
      useGameStore.getState().resetProgress();
      usePlayerStore.getState().resetPlayer();
      usePlayerStore.setState((s) => ({ player: { ...s.player, level: 99, souls: decimal(1e9), skillIds: ["raguel"], intrinsicSkillIds: [] } }));
    });
    afterEach(cleanup);
    const open = () => { render(<SkillLabPanel />); fireEvent.click(screen.getByRole("tab", { name: "Evoluciones lineales" })); };

    it("Michael: «???» hasta el hito y luego aparece con su nombre", () => {
      open();
      expect(screen.queryByText(/Michael/)).toBeNull();
      expect(screen.getAllByText(/\?\?\? · Línea secreta/).length).toBe(2); // Michael + la universal (Manas del Origen)
      cleanup();
      useGameStore.setState({ clearedStageIds: ["leon-throne"] });
      open();
      expect(screen.getAllByText(/Michael/).length).toBeGreaterThan(0);
    });
  });
});
