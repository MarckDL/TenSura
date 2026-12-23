import { describe, expect, it } from "vitest";
import { toArenaSkill } from "../src/arena/skills";
import { skillVisuals, visualOfProjectile } from "../src/arena/skillVisuals";
import { CONTOURS, RHYTHMS, SKILL_SFX, motifOf } from "../src/audio/skillSfx";
import { SFX } from "../src/audio/sfx";
import { skills } from "../src/data/skills";

const castable = skills.filter((skill) => toArenaSkill(skill));

describe("animación propia por habilidad", () => {
  it("toda habilidad que se lanza tiene descriptor y ninguno se repite (ni siquiera la silueta)", () => {
    for (const skill of castable) expect(skillVisuals[skill.id], skill.id).toBeDefined();
    const all = Object.values(skillVisuals);
    expect(new Set(all.map((v) => `${v.shape}|${v.particles}|${v.path}`)).size).toBe(all.length);
  });
  it("definitivas claramente más grandes que las normales, y Manas más que las definitivas", () => {
    const sizes = (filter: (id: string, ultimate: boolean) => boolean) => castable.filter((s) => filter(s.id, s.category === "ultimate")).map((s) => skillVisuals[s.id].size);
    const normal = Math.max(...sizes((_, ultimate) => !ultimate));
    const ultimate = sizes((id, isUltimate) => isUltimate && !id.includes("manas"));
    expect(Math.min(...ultimate)).toBeGreaterThanOrEqual(1.8 * normal);
    expect(Math.min(...sizes((id) => id.includes("manas")))).toBeGreaterThan(Math.max(...ultimate));
  });
  it("la estela se reconoce por el id del proyectil", () => {
    expect(visualOfProjectile("player-black-ray-0-1200")).toBe(skillVisuals["black-ray"]);
    expect(visualOfProjectile("player-bolt-1200")).toBeUndefined();
  });
});

describe("sonido propio por habilidad", () => {
  it("dos habilidades cualesquiera difieren en al menos dos de ritmo, melodía y ruido", () => {
    expect(new Set(RHYTHMS.map(String)).size).toBe(RHYTHMS.length);
    expect(new Set(CONTOURS.map(String)).size).toBe(CONTOURS.length);
    const ids = Object.keys(SKILL_SFX);
    expect(ids.length).toBeLessThanOrEqual(RHYTHMS.length * CONTOURS.length);
    for (const [index, id] of ids.entries()) for (const other of ids.slice(index + 1)) {
      const [a, b] = [motifOf(id), motifOf(other)];
      expect(Number(a.rhythm !== b.rhythm) + Number(a.contour !== b.contour) + Number(a.noise !== b.noise), `${id} / ${other}`).toBeGreaterThanOrEqual(2);
    }
  });
  it("y sus capas (onsets y frecuencias) no coinciden", () => {
    const keys = Object.keys(SKILL_SFX).map((id) => JSON.stringify(SFX[`skill-${id}` as keyof typeof SFX].layers.map((l) => [l.at, Math.round(l.f), l.w ?? l.n])));
    expect(new Set(keys).size).toBe(keys.length);
  });
});
