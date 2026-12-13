import { beforeEach, describe, expect, it } from "vitest";
import { buildPlayerActor } from "../src/arena/fromPlayer";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import type { ArenaActor, ArenaState } from "../src/arena/types";
import { skillsById } from "../src/data/skills";
import { damageComparison } from "../src/data/skillHelp";
import { RANK_NAMES, rankLabel } from "../src/data/skillRanks";
import { categoryLabels } from "../src/components/UI/SkillCard";
import { deserializePlayer, serializePlayer } from "../src/utils/persistence";
import { expectedTotalDamage, toArenaSkill } from "../src/arena/skills";
import { REFERENCE_STATS } from "../src/utils/loadoutRecommendation";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { statsForLevel } from "../src/utils/progression";

const none = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false } as const;

// Daño real infligido por la habilidad (única equipada) del jugador de nivel 56 a un dummy: motor real, jugador real, rango real.
const measure = (skillId: string, rank: number, def = 0, runMs = 12000): number => {
  usePlayerStore.getState().resetPlayer();
  usePlayerStore.setState((s) => ({ player: { ...s.player, level: 56, stats: statsForLevel(s.player.raceId, 56, s.player.attributeBonuses), skillIds: [skillId], activeSkillLoadoutIds: [skillId], passiveSkillLoadoutIds: [], spiritSkillLoadoutId: null, skillRanks: rank ? { [skillId]: rank } : {} } }));
  const player = usePlayerStore.getState().player;
  const caster: ArenaActor = { ...buildPlayerActor(player), mp: 1e9, maxMp: 1e9 };
  const big = { hp: 1e12, mp: 0, str: 0, mag: 0, def, spd: 0 };
  const foe = createActor({ id: "e", side: "enemy", defId: "x", stats: big, x: 260 });
  let state: ArenaState = { ...createArena({ width: 3000, floorY: 400, player: caster }), actors: [caster, foe] };
  state = stepArena(state, { player: { ...none, skillSlot: 0 } }, 16);
  for (let t = 0; t < runMs; t += 100) state = stepArena(state, { player: none }, 100);
  return 1e12 - state.actors.find((a) => a.id === "e")!.hp;
};

// Una sola definitiva o Manas por prueba: el rango 3 debe notarse en el daño REAL del motor (no sólo en el texto).
const ids = ["beelzebuth", "satan", "belphegor", "asmodeus", "absolute-inversion", "final-symphony", "celestial-shot", "veldora-storm", "ciel-manas", "michael-manas", "lucifer-manas", "logos-manas"];

describe("el rango sube el daño real (motor, jugador nivel 56)", () => {
  beforeEach(() => usePlayerStore.getState().resetPlayer());
  it("Beelzebuth: daño real crece en cada rango y r3 >= 7x r0, también contra defensa alta", () => {
    for (const def of [0, 400]) {
      const dmg = [0, 1, 2, 3].map((r) => measure("beelzebuth", r, def, 7000));
      console.log(`beelzebuth def${def}`, dmg.map(Math.round).join(" / "));
      for (let r = 1; r <= 3; r += 1) expect(dmg[r], `rango ${r}`).toBeGreaterThan(dmg[r - 1] * 1.8);
      expect(dmg[3]).toBeGreaterThanOrEqual(7 * dmg[0]);
    }
  });
  it("definitivas, Manas y habilidades de daño: r3 >= 7x r0 (daño real)", () => {
    for (const id of ids) {
      const r0 = measure(id, 0, 0, 7000);
      expect(measure(id, 3, 0, 7000), id).toBeGreaterThanOrEqual(7 * r0);
    }
  });
  it("daño total esperado de CUALQUIER activa con daño: r3 >= 7x r0 (el 2x de la stat plana sólo comprime las de poder bajo en el motor)", () => {
    for (const sk of Object.values(skillsById)) {
      const at = (r: number) => { const spec = toArenaSkill(sk, r); return spec ? expectedTotalDamage(spec, REFERENCE_STATS) : 0; };
      if (at(0) > 0) expect(at(3), sk.id).toBeGreaterThanOrEqual((toArenaSkill(sk)!.kind === "summon" ? 3 : 7) * at(0)); // invocaciones: más copias y duración, no ×8 de poder
    }
  });
  it("Beelzebuth: el pulso del campo, el golpe y la curación escalan x2 por rango en el spec", () => {
    const spec = (r: number) => toArenaSkill(skillsById.beelzebuth, r)!;
    for (let r = 1; r <= 3; r += 1) {
      expect(spec(r).power).toBe(spec(0).power * 2 ** r);
      const field = spec(r).extra!.find((p) => p.field)!;
      expect(field.power).toBe(spec(0).extra!.find((p) => p.field)!.power * 2 ** r);
      expect(spec(r).extra!.find((p) => p.kind === "heal")!.power).toBeGreaterThan(spec(0).extra!.find((p) => p.kind === "heal")!.power);
    }
  });
  it("el rango se guarda como número (no como nombre): renombrar el rango no rompe guardados", () => {
    usePlayerStore.setState((s) => ({ player: { ...s.player, skillIds: ["beelzebuth"], skillRanks: { beelzebuth: 3 } } }));
    const json = JSON.parse(JSON.stringify(serializePlayer(usePlayerStore.getState().player)));
    expect(json.skillRanks).toEqual({ beelzebuth: 3 });
    expect(deserializePlayer(json)!.skillRanks.beelzebuth).toBe(3);
  });
});

describe("rango máximo «Trascendida» (la categoría «Definitiva» no cambia)", () => {
  it("nombre del rango 3 y etiquetas", () => {
    expect(RANK_NAMES[3]).toBe("Trascendida");
    expect(rankLabel("Beelzebuth", 3)).toBe("Beelzebuth · Trascendida");
    expect(categoryLabels.ultimate).toBe("Definitiva");
  });
  it("daño esperado: «Daño total esperado: X (rango actual) → Y (siguiente rango)»", () => {
    const stats = { str: 100, mag: 600 };
    const text = damageComparison(skillsById.beelzebuth, 2, stats)!;
    expect(text).toMatch(/^Daño total esperado: [\d.,]+ \(Superior\) → [\d.,]+ \(Trascendida\)$/);
    expect(damageComparison(skillsById.beelzebuth, 3, stats)).toMatch(/^Daño total esperado: [\d.,]+ \(Trascendida\)$/);
    expect(damageComparison(skillsById["great-sage"], 0, stats)).toBeNull();
  });
});
