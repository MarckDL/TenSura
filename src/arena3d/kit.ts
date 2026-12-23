// Piezas compartidas por el combate 3D y la demo (#demos): fusión de geometrías, partículas y barreras de oleada.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Part = [geo: THREE.BufferGeometry, color: number, x?: number, y?: number, z?: number, rx?: number, ry?: number, rz?: number];

/** Fusiona piezas en una sola geometría con color por vértice: una draw call por grupo móvil. */
export const merge = (parts: Part[]): THREE.BufferGeometry => {
  const list = parts.map(([g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0]) => {
    const n = g.index ? g.toNonIndexed() : g.clone();
    g.dispose();
    n.deleteAttribute("uv");
    n.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    const c = new THREE.Color(color), a = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
    n.setAttribute("color", new THREE.BufferAttribute(a, 3));
    return n;
  });
  const out = mergeGeometries(list);
  list.forEach((g) => g.dispose());
  out.computeVertexNormals();
  return out;
};

/** Ruido determinista barato para repartir el decorado y manchar el suelo. */
export const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Partículas en una sola draw call. */
export const particlePool = (scene: THREE.Scene, max = 400) => {
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }), max);
  mesh.frustumCulled = false;
  type P = { p: THREE.Vector3; v: THREE.Vector3; t: number; life: number; s: number; g: number; c: THREE.Color };
  const live: P[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  mesh.count = 0;
  scene.add(mesh);
  return {
    add: (x: number, y: number, z: number, vx: number, vy: number, vz: number, color: number, life = 0.45, size = 1, g = 8) => {
      if (live.length < max) live.push({ p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(vx, vy, vz), t: life, life, s: size, g, c: new THREE.Color(color) });
    },
    clear: () => { live.length = 0; },
    tick: (dt: number) => {
      let n = 0;
      for (let i = live.length - 1; i >= 0; i--) {
        const o = live[i];
        o.t -= dt;
        if (o.t <= 0) { live.splice(i, 1); continue; }
        o.v.y -= o.g * dt; o.p.addScaledVector(o.v, dt);
        mesh.setMatrixAt(n, m.compose(o.p, q, s.setScalar(o.s * (0.3 + 0.7 * (o.t / o.life)))));
        mesh.setColorAt(n++, o.c);
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
};

/** Barreras luminosas con cercas a los lados, una por cada z. */
export const createBarriers = (scene: THREE.Scene, lambert: THREE.Material, zs: number[], halfWidth: number) => {
  const fence = merge([
    ...[0, 1, 2, 3].map((i): Part => [new THREE.BoxGeometry(0.22, 1.2, 0.22), 0x6b4423, i * 1.2, 0.6, 0, 0, 0, (rnd(i) - 0.5) * 0.2]),
    [new THREE.BoxGeometry(4, 0.14, 0.1), 0x8a5a30, 1.8, 0.9], [new THREE.BoxGeometry(4, 0.14, 0.1), 0x8a5a30, 1.8, 0.5],
  ]);
  const fences = new THREE.InstancedMesh(fence, lambert, zs.length * 2);
  const data = new Uint8Array(64 * 4);
  for (let i = 0; i < 64; i++) data.set([210, 255, 235, Math.round(235 * Math.pow(1 - i / 63, 1.6))], i * 4);
  const fade = new THREE.DataTexture(data, 1, 64);
  fade.magFilter = THREE.LinearFilter; fade.needsUpdate = true;
  const m = new THREE.Matrix4();
  const meshes = zs.map((z, i) => {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(halfWidth * 2 + 1.6, 2.6), new THREE.MeshBasicMaterial({ map: fade, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    b.position.set(0, 1.3, z); scene.add(b);
    fences.setMatrixAt(i * 2, m.makeTranslation(halfWidth + 0.8, 0, z));
    fences.setMatrixAt(i * 2 + 1, m.makeTranslation(-halfWidth - 0.8 - 3.6, 0, z));
    return b;
  });
  scene.add(fences);
  return { meshes, fade };
};
