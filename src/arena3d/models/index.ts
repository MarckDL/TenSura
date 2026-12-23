// Contrato de modelos 3D: buildModel(id) devuelve un modelo animable con los pies en el origen, mirando a +Z.
import * as THREE from "three";
import { allyDesign, summonDesigns } from "./allies";
import { pose, type Joint, type ModelPose } from "./animate";
import { campaignDesigns } from "./campaign";
import { generic } from "./creatures";
import { enemyDesigns } from "./enemies";
import { heroDesign } from "./heroes";
import { compact, merge, type Design, type Part } from "./kit";

export type { ModelPose, ModelState } from "./animate";
export type Model = { group: THREE.Group; animate(pose: ModelPose): void; height: number; dispose(): void };

const materials = {
  body: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  hurt: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x99222a }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};

type Built = { design: Design; meshes: { def: Part; geo: THREE.BufferGeometry }[]; height: number; halfWidth: number; refs: number };
const cache = new Map<string, Built>();
/** Para tests: modelos distintos con geometría viva. */
export const cacheSize = (): number => cache.size;

const ELITE = 0xffd166;
const designs: Record<string, () => Design> = { ...enemyDesigns, ...campaignDesigns };

const designFor = (id: string): Design | undefined => {
  const [kind, rest] = id.includes(":") ? [id.slice(0, id.indexOf(":")), id.slice(id.indexOf(":") + 1)] : ["", id];
  if (kind === "hero") return heroDesign(rest);
  if (kind === "ally") return allyDesign(rest);
  if (kind === "summon") return Object.hasOwn(summonDesigns, rest) ? summonDesigns[rest]() : undefined;
  if (kind) return undefined;
  if (Object.hasOwn(designs, id)) return designs[id]();
  const base = id.replace(/-elite$/, "");
  if (base !== id && Object.hasOwn(designs, base)) {
    // Élite sin diseño propio: el de su especie, más grande y con estrellas doradas girando.
    const d = designs[base]();
    const stars: Part = { role: "spin", at: [0, 2.6, 0], ph: 0, glow: true, pieces: [0, 1, 2].map((i) => [new THREE.OctahedronGeometry(0.11), ELITE, Math.cos(i * 2.094) * 0.55, 0, Math.sin(i * 2.094) * 0.55]) };
    return { ...d, scale: d.scale * 1.18, parts: [...d.parts, stars] };
  }
  return undefined;
};

/** ¿Tiene diseño propio (no el genérico)? */
export const hasModel = (id: string): boolean => {
  const d = designFor(id);
  d?.parts.forEach((p) => p.pieces.forEach(([g]) => g.dispose()));
  return d !== undefined;
};

const build = (id: string, color?: number): Built => {
  const design = designFor(id) ?? generic(color ?? 0x8d8fa3);
  const meshes = compact(design).map((def) => ({ def, geo: merge(def.pieces) }));
  const bounds = new THREE.Box3();
  for (const { def, geo } of meshes) {
    if (def.role === "alt") continue;
    geo.computeBoundingBox();
    bounds.union(geo.boundingBox!.clone().translate(new THREE.Vector3(...def.at)));
  }
  return { design, meshes, height: bounds.max.y * design.scale, halfWidth: Math.min(0.6, (bounds.max.x - bounds.min.x) / 2), refs: 0 };
};

/** opts.color solo tiñe el modelo genérico de reserva (los diseños propios conservan su paleta). */
export function buildModel(id: string, opts: { color?: number; scale?: number } = {}): Model {
  const key = `${id}|${opts.color ?? ""}`;
  const built = cache.get(key) ?? build(id, opts.color);
  cache.set(key, built);
  built.refs++;

  const scale = opts.scale ?? 1;
  const group = new THREE.Group(), inner = new THREE.Group(), body = new THREE.Group();
  group.name = id;
  inner.scale.setScalar(built.design.scale * scale);
  inner.add(body);
  group.add(inner);
  const joints: Joint[] = built.meshes.map(({ def, geo }) => {
    const mesh = new THREE.Mesh(geo, def.glow ? materials.glow : materials.body);
    body.add(mesh);
    return { mesh, def };
  });

  let alive = true;
  const animate = (p: ModelPose) => {
    pose(body, joints, built.design.style, built.halfWidth, p);
    const material = p.state === "hurt" && p.t < 0.15 ? materials.hurt : materials.body;
    for (const { mesh, def } of joints) if (!def.glow) (mesh as THREE.Mesh).material = material;
  };
  animate({ state: "idle", t: 0 });

  return {
    group,
    animate,
    height: built.height * scale,
    dispose: () => {
      if (!alive) return;
      alive = false;
      group.removeFromParent();
      group.clear();
      if (--built.refs === 0) {
        built.meshes.forEach(({ geo }) => geo.dispose());
        cache.delete(key);
      }
    },
  };
}
