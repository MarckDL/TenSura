import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { allyDefs } from "../../data/allies";
import { allRaces } from "../../data/allRaces";
import { stages } from "../../data/stages";
import { summonDefs } from "../../arena/summons";
import { buildModel, cacheSize, hasModel, type ModelState } from "./index";

const STATES: ModelState[] = ["idle", "walk", "attack", "cast", "hurt", "die", "dodge"];
const enemyIds = [...new Set(stages.filter((s) => s.chapter <= 5).flatMap((s) => s.waves.map((w) => w.enemyId)))];
const allIds = [
  ...enemyIds,
  ...allRaces.map((r) => `hero:${r.id}`),
  ...allyDefs.map((a) => `ally:${a.id}`),
  ...Object.entries(summonDefs).flatMap(([id, s]) => [`summon:${id}`, `summon:${s.defId}`]),
];
const meshes = (group: THREE.Group) => { const out: THREE.Mesh[] = []; group.traverse((o) => { if (o instanceof THREE.Mesh) out.push(o); }); return out; };

describe("modelos 3D", () => {
  it("cada enemigo y jefe de los capítulos 1-5 tiene diseño propio", () => {
    expect(enemyIds.length).toBeGreaterThan(20);
    expect(enemyIds.filter((id) => !hasModel(id))).toEqual([]);
  });

  it("héroes, aliados e invocaciones tienen diseño propio", () => {
    expect(allIds.filter((id) => !hasModel(id))).toEqual([]);
  });

  it("animate no lanza ni produce NaN y los pies quedan en el suelo", () => {
    for (const id of [...allIds, "no-existe", "hero:nada", "ally:toString", "summon:constructor"]) {
      const model = buildModel(id);
      for (const state of STATES) for (const t of [0, 0.1, 0.3, 0.7, 5, -1, NaN]) {
        model.animate({ state, t });
        model.group.updateMatrixWorld(true);
        for (const m of meshes(model.group)) expect(m.matrixWorld.elements.every(Number.isFinite), `${id} ${state} ${t}`).toBe(true);
      }
      model.animate({ state: "idle", t: 0 });
      const box = new THREE.Box3();
      model.group.updateMatrixWorld(true);
      for (const m of meshes(model.group)) if (m.visible) box.expandByObject(m, true);
      expect(box.min.y, id).toBeGreaterThan(-0.2);
      expect(model.height, id).toBeGreaterThan(0.5);
      expect(meshes(model.group).length, id).toBeLessThanOrEqual(20);
      model.dispose();
    }
    expect(cacheSize()).toBe(0);
  });

  it("los jefes son notablemente más grandes que los enemigos corrientes", () => {
    const h = (id: string) => { const m = buildModel(id); const { height } = m; m.dispose(); return height; };
    for (const [boss, common] of [["giant-black-spider", "black-spider"], ["leader-wolf", "forest-wolf"], ["ifrit", "flame-wisp"]]) expect(h(boss)).toBeGreaterThan(h(common) * 1.6);
  });

  it("comparte geometría y dispose la libera solo con la última instancia", () => {
    const a = buildModel("ogre"), b = buildModel("ogre");
    const geo = meshes(a.group)[0].geometry;
    expect(meshes(b.group)[0].geometry).toBe(geo);
    let freed = 0;
    geo.addEventListener("dispose", () => freed++);
    a.dispose();
    a.dispose();
    expect(freed).toBe(0);
    b.dispose();
    expect(freed).toBe(1);
    expect(cacheSize()).toBe(0);
  });
});
