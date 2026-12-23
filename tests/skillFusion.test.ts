import { beforeEach, describe, expect, it } from "vitest";
import { skillsById } from "../src/data/skills";
import { fusedId, fusionLimit, planFusion, registerFusedSkills } from "../src/utils/skillFusion";
import { usePlayerStore } from "../src/store/usePlayerStore";
import { deserializePlayer, serializePlayer } from "../src/utils/persistence";
import { decimal } from "../src/utils/decimal";
import type { FusedSkillRecord } from "../src/types/game";

const player = (patch: Record<string, unknown> = {}) => ({
  skillIds: ["degenerate", "black-ray", "reaper", "cloning"],
  intrinsicSkillIds: ["flame-breath", "fire-resistance", "regenerative-body"],
  souls: decimal(5000),
  fusedSkills: [] as FusedSkillRecord[],
  ...patch,
});

beforeEach(() => {
  for (const id of Object.keys(skillsById)) if (id.startsWith("fusion:")) delete skillsById[id];
});

describe("fusionLimit", () => {
  it("is generous and grows with the workshop", () => {
    expect([0, 1, 2, 3, 9].map(fusionLimit)).toEqual([0, 5, 10, 20, 20]);
  });
});

describe("planFusion · actives", () => {
  it("combines both skills into one hybrid with every effect, 80 % power and 80 % mp", () => {
    const plan = planFusion(player(), "black-ray", "flame-breath", 1);
    if (!plan.ok) throw new Error(plan.reason);
    expect(plan.def.id).toBe(fusedId("black-ray", "flame-breath"));
    expect(plan.def.name).toBe("Rayo Negro + Aliento de Llamas");
    expect(plan.def.actionType).toBe("active");
    expect(plan.def.mpCost.toNumber()).toBe(24); // 20 + 0.4 * 10
    expect(plan.def.combatEffect).toEqual({ kind: "fusion", parts: [
      { shape: "projectile", element: "dark", power: 48 },
      { shape: "projectile", element: "fire", power: 40 },
    ] });
    expect(plan.soulCost).toBe(330); // 3 * (60 + 50)
    expect(plan.affordable).toBe(true);
    expect(plan.record).toEqual({ id: plan.def.id, name: plan.def.name, parentIds: ["black-ray", "flame-breath"], generation: 1 });
  });

  it("merges parts of the same shape and element when fusing a hybrid again, at 1.5x cost per generation", () => {
    const first = planFusion(player(), "black-ray", "flame-breath", 1);
    if (!first.ok) throw new Error(first.reason);
    skillsById[first.def.id] = first.def;
    const owner = player({ skillIds: ["degenerate", "black-ray", first.def.id], fusedSkills: [first.record] });
    const second = planFusion(owner, first.def.id, "black-ray", 1);
    if (!second.ok) throw new Error(second.reason);
    const dark = (second.def.combatEffect as { parts: { element: string; power: number }[] }).parts.find((part) => part.element === "dark")!;
    expect(dark.power).toBeCloseTo((48 + 60) * 0.8);
    expect(second.record.generation).toBe(2);
    expect(second.soulCost).toBe(Math.round(3 * (88 + 60) * 1.5));
  });

  it("reports unaffordable instead of failing, so the preview can show the cost", () => {
    const plan = planFusion(player({ souls: decimal(10) }), "black-ray", "flame-breath", 1);
    expect(plan).toMatchObject({ ok: true, affordable: false, soulCost: 330 });
  });

  it("the third workshop level costs 20 % less", () => {
    const plan = planFusion(player(), "black-ray", "flame-breath", 3);
    expect(plan).toMatchObject({ ok: true, soulCost: Math.round(330 * 0.8) });
  });
});

describe("planFusion · passives", () => {
  it("needs workshop level 2, then keeps every effect", () => {
    expect(planFusion(player(), "fire-resistance", "regenerative-body", 1)).toMatchObject({ ok: false, reason: expect.stringMatching(/nivel 2/) });
    const plan = planFusion(player(), "fire-resistance", "regenerative-body", 2);
    if (!plan.ok) throw new Error(plan.reason);
    expect(plan.def.actionType).toBe("passive");
    expect(plan.def.combatEffect).toEqual({ kind: "multi", effects: [
      { kind: "resistance", element: "fire", percent: 0.35 },
      { kind: "regeneration", percentMaxHp: 0.05 },
    ] });
  });
});

describe("planFusion · rejections explain why", () => {
  const reason = (plan: ReturnType<typeof planFusion>) => (plan.ok ? "OK" : plan.reason);
  it.each([
    ["no workshop", () => planFusion(player(), "black-ray", "reaper", 0), /Taller/],
    ["no Degenerate or Fusionist", () => planFusion(player({ skillIds: ["black-ray", "reaper"] }), "black-ray", "reaper", 1), /Degenerate o Fusionist/],
    ["same skill twice", () => planFusion(player(), "black-ray", "black-ray", 1), /distintas/],
    ["skill not owned", () => planFusion(player(), "black-ray", "predator", 1), /No posees/],
    ["active with passive", () => planFusion(player(), "black-ray", "fire-resistance", 2), /dos activas o dos pasivas/],
    ["summon skills", () => planFusion(player(), "black-ray", "cloning", 1), /cloning|Clonación/i],
    ["already fused", () => planFusion(player({ skillIds: ["degenerate", "black-ray", "reaper", fusedId("black-ray", "reaper")] }), "black-ray", "reaper", 1), /Ya tienes/],
    ["limit reached", () => planFusion(player({ fusedSkills: Array.from({ length: 5 }, (_, i) => ({ id: `fusion:x${i}`, name: "x", parentIds: ["a", "b"], generation: 1 })) }), "black-ray", "reaper", 1), /Límite/],
  ])("%s", (_name, run, expected) => {
    expect(reason(run())).toMatch(expected);
  });

  it("Fusionist also enables fusion", () => {
    expect(planFusion(player({ skillIds: ["fusionist", "black-ray", "reaper"] }), "black-ray", "reaper", 1).ok).toBe(true);
  });
});

describe("registerFusedSkills", () => {
  it("rebuilds saved hybrids in order and ignores corrupt or orphan records", () => {
    const first = planFusion(player(), "black-ray", "flame-breath", 1);
    if (!first.ok) throw new Error(first.reason);
    const registered = registerFusedSkills([
      first.record,
      { id: "fusion:ghost", name: "Fantasma", parentIds: ["nope", "nada"], generation: 1 },
      { nonsense: true } as never,
      null as never,
    ]);
    expect(registered.map((record) => record.id)).toEqual([first.record.id]);
    expect(skillsById[first.record.id].name).toBe("Rayo Negro + Aliento de Llamas");
    expect(skillsById["fusion:ghost"]).toBeUndefined();
  });
});

describe("store: fuseSkills and decomposeSkill", () => {
  const setup = () => {
    usePlayerStore.getState().resetPlayer();
    usePlayerStore.setState((state) => ({ player: { ...state.player, souls: decimal(1000), skillIds: ["degenerate", "black-ray"], intrinsicSkillIds: ["flame-breath"], activeSkillLoadoutIds: ["black-ray", "flame-breath"], fusedSkills: [] } }));
  };
  beforeEach(setup);

  it("a successful fusion pays the souls, adds the hybrid and keeps both originals", () => {
    const result = usePlayerStore.getState().fuseSkills("black-ray", "flame-breath", 1);
    expect(result.ok).toBe(true);
    const { player } = usePlayerStore.getState();
    expect(player.souls.toNumber()).toBe(1000 - 330);
    expect(player.skillIds).toEqual(["degenerate", "black-ray", "fusion:black-ray+flame-breath"]);
    expect(player.fusedSkills).toHaveLength(1);
    expect(skillsById["fusion:black-ray+flame-breath"]).toBeDefined();
  });

  it("not enough souls changes nothing and says how many are missing", () => {
    usePlayerStore.setState((state) => ({ player: { ...state.player, souls: decimal(100) } }));
    const result = usePlayerStore.getState().fuseSkills("black-ray", "flame-breath", 1);
    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining("330") });
    expect(usePlayerStore.getState().player.souls.toNumber()).toBe(100);
    expect(usePlayerStore.getState().player.fusedSkills).toEqual([]);
  });

  it("decomposing a hybrid removes it from the loadout and returns one fragment of each parent", () => {
    usePlayerStore.getState().fuseSkills("black-ray", "flame-breath", 1);
    const id = "fusion:black-ray+flame-breath";
    usePlayerStore.getState().setActiveSkillLoadout(["black-ray", id]);
    usePlayerStore.getState().decomposeSkill(id);
    const { player } = usePlayerStore.getState();
    expect(player.skillIds).not.toContain(id);
    expect(player.fusedSkills).toEqual([]);
    expect(player.activeSkillLoadoutIds).toEqual(["black-ray"]);
    expect(player.skillFragments["black-ray"]).toBe(1);
    expect(player.skillFragments["flame-breath"]).toBe(1);
  });
});

describe("persistence of hybrids", () => {
  it("a saved hybrid survives a reload and stays equipped", () => {
    usePlayerStore.getState().resetPlayer();
    usePlayerStore.setState((state) => ({ player: { ...state.player, souls: decimal(1000), skillIds: ["degenerate", "black-ray"], intrinsicSkillIds: ["flame-breath"], activeSkillLoadoutIds: ["black-ray"], fusedSkills: [] } }));
    usePlayerStore.getState().fuseSkills("black-ray", "flame-breath", 1);
    const id = "fusion:black-ray+flame-breath";
    usePlayerStore.getState().setActiveSkillLoadout(["black-ray", id]);
    const saved = JSON.parse(JSON.stringify(serializePlayer(usePlayerStore.getState().player)));
    delete skillsById[id]; // simula un navegador recién abierto

    const loaded = deserializePlayer(saved)!;
    expect(loaded.skillIds).toContain(id);
    expect(loaded.activeSkillLoadoutIds).toEqual(["black-ray", id]);
    expect(skillsById[id].name).toBe("Rayo Negro + Aliento de Llamas");
  });

  it("a save with corrupt fusedSkills still loads, just without hybrids", () => {
    usePlayerStore.getState().resetPlayer();
    const saved = JSON.parse(JSON.stringify(serializePlayer(usePlayerStore.getState().player)));
    saved.fusedSkills = "garbage";
    expect(deserializePlayer(saved)?.fusedSkills).toEqual([]);
    delete saved.fusedSkills; // guardados anteriores a esta función
    expect(deserializePlayer(saved)?.fusedSkills).toEqual([]);
  });
});

describe("fusion cooldown balance", () => {
  it("uses the rounded-up average of both parents, not the longest", () => {
    const player = { skillIds: ["degenerate", "black-ray"], intrinsicSkillIds: ["flame-breath"], souls: decimal(5000), fusedSkills: [] };
    const plan = planFusion(player, "black-ray", "flame-breath", 1);
    if (!plan.ok) throw new Error("fusion failed");
    const [a, b] = [skillsById["black-ray"].cooldownTurns, skillsById["flame-breath"].cooldownTurns];
    expect(plan.def.cooldownTurns).toBe(Math.ceil((a + b) / 2));
    const slow = { ...skillsById["flame-breath"], cooldownTurns: 6 };
    const saved = skillsById["flame-breath"];
    skillsById["flame-breath"] = slow;
    const mixed = planFusion(player, "black-ray", "flame-breath", 1);
    skillsById["flame-breath"] = saved;
    if (!mixed.ok) throw new Error("fusion failed");
    expect(mixed.def.cooldownTurns).toBe(4); // (2 + 6) / 2, no 6
  });
});

describe("planFusion · mp growth", () => {
  it("chained fusions raise power but keep mp near the strongest parent", () => {
    let fused: FusedSkillRecord[] = [];
    let current = "black-ray";
    const base = skillsById["black-ray"].mpCost.toNumber();
    for (const other of ["flame-breath", "reaper", "thrower"]) {
      const p = player({ fusedSkills: fused, skillIds: ["degenerate", "black-ray", "reaper", "thrower", ...fused.map((f) => f.id)], intrinsicSkillIds: ["flame-breath"] });
      const plan = planFusion(p, current, other, 3);
      if (!plan.ok) throw new Error(plan.reason);
      registerFusedSkills([plan.record]);
      fused = [...fused, plan.record];
      current = plan.record.id;
    }
    expect(skillsById[current].mpCost.toNumber()).toBeLessThanOrEqual(base * 2.5);
  });
});
