import { beforeEach, describe, expect, it } from "vitest";
import { skills, skillsById } from "../src/data/skills";
import { MAX_RANK, rankCost, rankLabel } from "../src/data/skillRanks";
import { combatSummary } from "../src/data/skillHelp";
import { applyPassives, toArenaSkill } from "../src/arena/skills";
import { createActor, createArena, stepArena } from "../src/arena/sim";
import { buildPlayerActor } from "../src/arena/fromPlayer";
import { MAX_RESISTANCE } from "../src/arena/constants";
import { useGameStore } from "../src/store/useGameStore";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { deserializePlayer, serializePlayer } from "../src/utils/persistence";
import { decimal } from "../src/utils/decimal";
import type { ArenaSkillSpec } from "../src/arena/types";

const stats = { hp: 100, mp: 50, str: 20, mag: 30, def: 5, spd: 40 };
const richPlayer = (skillIds: string[]) => {
  const store = usePlayerStore.getState();
  store.resetPlayer();
  const materials = Object.fromEntries(["Gel de Slime", "Colmillo de Lobo", "Núcleo Ígneo", "Núcleo de Orc Lord", "Sello del Comandante", "Corona de Clayman", "Esencia de Luna Sagrada"].map((m) => [m, decimal(999)]));
  usePlayerStore.setState((s) => ({ player: { ...s.player, souls: decimal(1e12), level: 40, materials, skillIds } }));
};

describe("rangos de habilidad", () => {
  beforeEach(() => {
    useGameStore.getState().resetProgress();
    usePlayerStore.getState().resetPlayer();
  });

  it("nombra el rango y encarece cada paso; el rango 3 exige derrotar al Orc Lord", () => {
    expect(rankLabel("Rayo Negro", 3)).toBe("Rayo Negro · Trascendida");
    const sk = skillsById["black-ray"];
    const [a, b, c] = [1, 2, 3].map((r) => rankCost(sk, r));
    expect(b.souls).toBeGreaterThan(a.souls);
    expect(c.souls).toBeGreaterThan(b.souls);
    expect(c.requiresStageId).toBe("jura-orc-lord");
  });

  it("rankUpSkill falla con razón clara y descuenta recursos al subir", () => {
    richPlayer(["black-ray"]);
    const { rankUpSkill } = usePlayerStore.getState();
    expect(rankUpSkill("no-existe").ok).toBe(false);
    expect(rankUpSkill("fighter").ok).toBe(false); // no la posee
    const before = usePlayerStore.getState().player.souls;
    expect(rankUpSkill("black-ray").ok).toBe(true);
    expect(usePlayerStore.getState().player.skillRanks["black-ray"]).toBe(1);
    expect(usePlayerStore.getState().player.souls.lt(before)).toBe(true);
    expect(rankUpSkill("black-ray").ok).toBe(true);
    const blocked = rankUpSkill("black-ray");
    expect(blocked.ok).toBe(false);
    expect(blocked.ok === false && blocked.reason).toMatch(/Orc Lord|Jura/i);
    useGameStore.getState().recordStageClear("jura-orc-lord");
    expect(rankUpSkill("black-ray").ok).toBe(true);
    const capped = rankUpSkill("black-ray");
    expect(capped.ok).toBe(false);
  });

  it("falla sin recursos", () => {
    usePlayerStore.setState((s) => ({ player: { ...s.player, skillIds: ["black-ray"] } }));
    const r = usePlayerStore.getState().rankUpSkill("black-ray");
    expect(r.ok).toBe(false);
    expect(usePlayerStore.getState().player.skillRanks["black-ray"] ?? 0).toBe(0);
  });

  it("todas las habilidades llegan a Trascendida y su efecto cambia de verdad", () => {
    for (const id of ["jura-orc-lord", "falmuth-commander", "crusade-hinata"]) useGameStore.getState().recordStageClear(id);
    const kinds = new Set<string>();
    const actor = () => createActor({ id: "p", side: "player", defId: "x", stats, x: 0 });
    for (const skill of skills) {
      richPlayer([skill.id]);
      for (let r = 1; r <= MAX_RANK; r += 1) expect(usePlayerStore.getState().rankUpSkill(skill.id).ok, `${skill.id} rango ${r}`).toBe(true);
      expect(usePlayerStore.getState().player.skillRanks[skill.id]).toBe(MAX_RANK);
      expect(usePlayerStore.getState().rankUpSkill(skill.id).ok).toBe(false);
      const effect = skill.combatEffect;
      kinds.add(effect?.kind ?? "none");
      const lo = toArenaSkill(skill, 0);
      const hi = toArenaSkill(skill, MAX_RANK);
      if (lo && hi) {
        expect(hi.cooldownMs, skill.id).toBeLessThan(lo.cooldownMs);
        if (hi.kind === "buff" || hi.kind === "summon") expect(hi.durationMs, skill.id).toBeGreaterThan(lo.durationMs ?? 0);
        else expect(hi.power, skill.id).toBeGreaterThan(lo.power);
      } else if (skill.actionType === "passive") {
        const a0 = applyPassives(actor(), [skill.id]);
        const a3 = applyPassives(actor(), [skill.id], { [skill.id]: MAX_RANK });
        const singles = effect?.kind === "multi" ? effect.effects : effect ? [effect] : [];
        const capped = singles.every((e) => e.kind === "resistance" && e.percent >= MAX_RESISTANCE); // ya en el tope
        if (!capped && singles.some((e) => ["resistance", "regeneration", "lifesteal", "reflect", "damage-modifier", "stat-buff"].includes(e.kind))) {
          const changed = JSON.stringify([a3.resistances, a3.regenPctPerSec, a3.perks, a3.stats]) !== JSON.stringify([a0.resistances, a0.regenPctPerSec, a0.perks, a0.stats]);
          expect(changed, skill.id).toBe(true);
        }
      }
    }
    for (const kind of ["damage", "fusion", "heal", "buffs", "summon", "resistance", "regeneration", "stat-buff", "damage-modifier", "lifesteal", "reflect"]) expect(kinds.has(kind), kind).toBe(true);
  });

  it("una híbrida también sube de rango", () => {
    richPlayer(["degenerate", "black-ray", "flame-breath"]);
    usePlayerStore.setState((s) => ({ player: { ...s.player, intrinsicSkillIds: [] } }));
    const res = usePlayerStore.getState().fuseSkills("black-ray", "flame-breath", 3);
    if (!res.ok) throw new Error(res.reason);
    const id = usePlayerStore.getState().player.fusedSkills[0].id;
    expect(usePlayerStore.getState().rankUpSkill(id).ok).toBe(true);
    const lo = toArenaSkill(skillsById[id], 0)!;
    const hi = toArenaSkill(skillsById[id], 1)!;
    expect(hi.power).toBeGreaterThan(lo.power);
  });

  it("activas: poder ×2 por rango, +20 % MP, -12 % recarga y +25 % área por rango; el rango 3 añade un eco a las simples; las pasivas respetan el tope", () => {
    const sk = { ...skillsById["black-ray"], id: "plain-test" }; // sin mecánica propia (black-ray perfora)
    const lo = toArenaSkill(sk, 0)!;
    const r2 = toArenaSkill(sk, 2)!;
    expect(r2.power).toBeCloseTo(lo.power * 4);
    expect(r2.mpCost).toBe(Math.round(lo.mpCost * 1.4));
    expect(r2.cooldownMs).toBeCloseTo(lo.cooldownMs * 0.76, 0);
    expect((toArenaSkill(sk, 3)!.extra ?? []).length).toBe((lo.extra ?? []).length + 1);
    const wide = skillsById["flame-breath"];
    expect(toArenaSkill(wide, 2)!.rangePx).toBeCloseTo(toArenaSkill(wide, 0)!.rangePx * 1.5);
    expect(toArenaSkill(wide, 3)!.cooldownMs).toBeCloseTo(toArenaSkill(wide, 0)!.cooldownMs * 0.64, 0);
    const res = skills.find((s) => s.combatEffect?.kind === "resistance")!;
    const a = applyPassives(createActor({ id: "p", side: "player", defId: "x", stats, x: 0 }), [res.id], { [res.id]: 3 });
    for (const v of Object.values(a.resistances)) expect(v).toBeLessThanOrEqual(MAX_RESISTANCE);
  });

  it("fromPlayer aplica el rango", () => {
    richPlayer(["black-ray"]);
    usePlayerStore.setState((s) => ({ player: { ...s.player, activeSkillLoadoutIds: ["black-ray"] } }));
    const p0 = buildPlayerActor(usePlayerStore.getState().player).skills[0].power;
    usePlayerStore.setState((s) => ({ player: { ...s.player, skillRanks: { "black-ray": 2 } } }));
    expect(buildPlayerActor(usePlayerStore.getState().player).skills[0].power).toBeGreaterThan(p0);
  });

  it("persistencia: guarda, valida y rechaza ids desconocidos o sin poseer", () => {
    richPlayer(["black-ray"]);
    usePlayerStore.setState((s) => ({ player: { ...s.player, skillRanks: { "black-ray": 2, fighter: 1, fantasma: 2, "fusion:huerfana": 1 } } }));
    const back = deserializePlayer(JSON.parse(JSON.stringify(serializePlayer(usePlayerStore.getState().player))));
    expect(back?.skillRanks).toEqual({ "black-ray": 2 });
    const raw = JSON.parse(JSON.stringify(serializePlayer(usePlayerStore.getState().player)));
    raw.skillRanks = { "black-ray": 99 };
    expect(deserializePlayer(raw)?.skillRanks).toEqual({ "black-ray": MAX_RANK });
    delete raw.skillRanks;
    expect(deserializePlayer(raw)?.skillRanks).toEqual({});
    usePlayerStore.getState().resetPlayer();
    expect(usePlayerStore.getState().player.skillRanks).toEqual({});
  });

  it("evolucionar reinicia el rango de la nueva habilidad", () => {
    richPlayer(["predator"]);
    useGameStore.setState({ evolutionUnlockIds: ["base-evolution-route"] });
    usePlayerStore.setState((s) => ({ player: { ...s.player, level: 30, skillRanks: { predator: 2 } } }));
    usePlayerStore.getState().evolveSkill("evolve-predator-gluttony");
    expect(usePlayerStore.getState().player.skillRanks.gluttony ?? 0).toBe(0);
  });

  it("combatSummary muestra el rango y los números mejorados", () => {
    const sk = skillsById["black-ray"];
    expect(combatSummary(sk, 3)).toContain("Trascendida");
    expect(combatSummary(sk, 3)).not.toBe(combatSummary(sk, 0));
  });
});

describe("escalado con estadísticas", () => {
  const dmg = (spec: ArenaSkillSpec, caster: Partial<typeof stats>) => {
    const p = createActor({ id: "p", side: "player", defId: "x", stats: { ...stats, ...caster }, x: 100, skills: [spec] });
    const e = createActor({ id: "e", side: "enemy", defId: "s", stats: { ...stats, hp: 100000, def: 0 }, x: 150 });
    let st = { ...createArena({ width: 2000, floorY: 400, player: p }), actors: [p, e] };
    st = stepArena(st, { p: { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: 0, devour: false } }, 16);
    for (let i = 0; i < 40; i += 1) st = stepArena(st, {}, 50);
    return 100000 - st.actors.find((a) => a.id === "e")!.hp;
  };
  const base = { id: "s", cooldownMs: 1500, mpCost: 1, power: 20, rangePx: 140 };
  it.each([["physical", "str"], ["fire", "mag"], ["magic", "mag"], ["dark", "mag"]] as const)("%s escala con %s", (element, stat) => {
    const spec: ArenaSkillSpec = { ...base, kind: "area", element };
    expect(dmg(spec, { [stat]: 80 })).toBeGreaterThan(dmg(spec, { [stat]: 20 }));
  });
  it("la sanación escala con mag", () => {
    const heal = (mag: number) => {
      const spec: ArenaSkillSpec = { ...base, kind: "heal", element: "magic", power: 0.2 };
      const p = createActor({ id: "p", side: "player", defId: "x", stats: { ...stats, hp: 1000, mag }, x: 100, skills: [spec] });
      p.hp = 100;
      let st = { ...createArena({ width: 2000, floorY: 400, player: p }), actors: [p] };
      st = stepArena(st, { p: { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: 0, devour: false } }, 16);
      return st.actors[0].hp;
    };
    expect(heal(200)).toBeGreaterThan(heal(0));
  });
});

describe("rangos: requisito de nivel", () => {
  it("exige nivel 5, 15 y 25 y lo dice", () => {
    richPlayer(["black-ray"]);
    usePlayerStore.setState((s) => ({ player: { ...s.player, level: 4 } }));
    const res = usePlayerStore.getState().rankUpSkill("black-ray");
    expect(res.ok).toBe(false);
    expect(!res.ok && res.reason).toMatch(/nivel 5/);
  });
});

describe("daño de habilidades por rango (nivel 31, mag ~100)", () => {
  const lvl31 = { hp: 400, mp: 500, str: 60, mag: 100, def: 0, spd: 40 };
  const none = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
  // Daño total que un lanzamiento de la habilidad de proyectil (poder 50) hace a un muñeco sin defensa.
  const damageAt = (rank: number): number => {
    const spec = toArenaSkill({ ...skillsById["black-ray"], id: "plain-test", power: decimal(50) } as never, rank)!;
    const caster = createActor({ id: "p", side: "player", defId: "hero", stats: lvl31, x: 100, skills: [spec] });
    const dummy = createActor({ id: "e", side: "enemy", defId: "dummy", stats: { ...lvl31, hp: 1e7, def: 0 }, x: 200 });
    let state = { ...createArena({ width: 2000, floorY: 400, player: caster }), actors: [caster, dummy] };
    state = stepArena(state, { p: { ...none, skillSlot: 0 } }, 16);
    for (let i = 0; i < 20; i += 1) state = stepArena(state, {}, 50);
    return 1e7 - state.actors[1].hp;
  };

  it("el rango Trascendida hace al menos 6x el daño de la base y cada rango sube al menos un 40 %", () => {
    const d = [0, 1, 2, 3].map(damageAt);
    console.log("daño por rango (poder 50, mag 100):", d);
    expect(d[3]).toBeGreaterThanOrEqual(6 * d[0]);
    for (let r = 1; r <= 3; r += 1) expect(d[r]).toBeGreaterThanOrEqual(1.4 * d[r - 1]);
  });
});

