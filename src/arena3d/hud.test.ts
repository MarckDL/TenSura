// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { createHud } from "./hud";

describe("HUD 3D", () => {
  it("agrupa los botones, aplica la escala de Ajustes y conserva los controles", () => {
    const press = vi.fn(), release = vi.fn();
    const hud = createHud(document.body, "Etapa", { press, release, pause() {}, exit() {} }, undefined, true, 1.15);
    const ids = (group: string) => [...hud.el.querySelectorAll<HTMLElement>(`.a3-${group} .d3-btn`)].map((b) => b.dataset.b);
    expect(ids("items")).toEqual(["hp", "mp", "cure", "devour"]);
    expect(ids("skills")).toEqual(["s1", "s2", "s3", "s4"]);
    expect(ids("moves")).toEqual(["jump", "dodge", "attack"]);
    expect(hud.el.style.getPropertyValue("--k")).toBe("1.15");
    hud.el.querySelector<HTMLButtonElement>(".a-attack")!.click(); // activación por teclado
    expect(press).toHaveBeenCalledWith("attack");
    expect(release).toHaveBeenCalledWith("attack");
    hud.el.remove();
  });
});
