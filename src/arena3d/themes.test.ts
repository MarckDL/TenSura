import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { stages } from "../data/stages";
import { buildScenery, THEMES } from "./themes";

describe("escenarios 3D", () => {
  it("cada etapa tiene el suyo", () => {
    expect(stages.filter((stage) => !THEMES[stage.id]).map((stage) => stage.id)).toEqual([]);
  });

  // Presupuesto para una laptop modesta: pocas draw calls y geometría acotada, también en las etapas de huida (las más largas).
  it.each(stages.map((stage) => stage.id))("%s: dentro del presupuesto", (id) => {
    const scene = new THREE.Scene();
    const long = stages.find((stage) => stage.id === id)!.objective?.type === "escape";
    const scenery = buildScenery(scene, id, long ? 210 : 100, 12.6, new THREE.MeshLambertMaterial());
    const count = () => {
      let calls = 0, triangles = 0;
      scene.traverseVisible((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.geometry) return;
        calls++;
        const g = mesh.geometry;
        if (!(object instanceof THREE.Points)) triangles += ((g.index?.count ?? g.attributes.position.count) / 3) * ((object as THREE.InstancedMesh).count ?? 1);
      });
      return { calls, triangles };
    };
    const high = count();
    expect(high.calls).toBeLessThanOrEqual(16);
    expect(high.triangles).toBeLessThan(long ? 130_000 : 80_000);
    scenery.setLow(true);
    expect(count().triangles).toBeLessThanOrEqual(high.triangles);
    scenery.tick(1.5, -20);
  });
});
