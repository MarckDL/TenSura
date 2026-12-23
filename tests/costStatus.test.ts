import { describe, expect, it } from "vitest";
import { costStatus } from "../src/utils/costStatus";
import { decimal } from "../src/utils/decimal";

const cost = { souls: 100, materials: { "Gel de Slime": 5 } };

describe("costStatus", () => {
  it("says which part of the cost is missing", () => {
    const result = costStatus(cost, { souls: decimal(50), materials: { "Gel de Slime": decimal(5) } });
    expect(result.affordable).toBe(false);
    expect(result.lines).toEqual([
      { label: "Almas", have: 50, need: 100, ok: false },
      { label: "Gel de Slime", have: 5, need: 5, ok: true, material: "Gel de Slime" },
    ]);
  });

  it("a material the player never owned counts as 0, not an error", () => {
    const result = costStatus(cost, { souls: decimal(500), materials: {} });
    expect(result.lines[1]).toEqual({ label: "Gel de Slime", have: 0, need: 5, ok: false, material: "Gel de Slime" });
  });

  it("is affordable when everything is covered", () => {
    expect(costStatus(cost, { souls: decimal(100), materials: { "Gel de Slime": decimal(9) } }).affordable).toBe(true);
  });
});
