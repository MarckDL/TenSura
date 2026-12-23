// VFX 3D: partículas, mallas de vida corta y la traducción de los descriptores por habilidad (arena/skillVisuals.ts).
import * as THREE from "three";
import type { SkillVisual } from "../arena/skillVisuals";
import { particlePool } from "./kit";

export const flat = (color: number, opacity: number, additive = true) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });

/** Geometría plana tumbada en el suelo; el ángulo 0 apunta a +x. */
export const lying = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, z: number, y = 0.08) => {
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  return mesh;
};

const SIDES: Record<string, number> = { ring: 32, star: 5, hex: 6, slash: 24, rune: 8, spiral: 24, pillar: 16, crescent: 24, bolt: 4, shield: 24, petals: 5, eye: 24, cross: 4, wave: 40, fang: 3, sigil: 7 };

/** `detail.k` escala el número de partículas (calidad). */
export const createFx = (scene: THREE.Scene, still: boolean, detail = { k: 1 }) => {
  const parts = particlePool(scene, 700);
  const live: { o: THREE.Mesh; t: number; life: number; opacity: number; grow: number; spin: number; rise: number }[] = [];
  const drop = (o: THREE.Mesh) => { scene.remove(o); o.geometry.dispose(); (o.material as THREE.Material).dispose(); };

  const mesh = (o: THREE.Mesh, life: number, extra: { grow?: number; spin?: number; rise?: number } = {}) => {
    scene.add(o);
    live.push({ o, t: life, life, opacity: (o.material as THREE.MeshBasicMaterial).opacity, grow: extra.grow ?? 0, spin: extra.spin ?? 0, rise: extra.rise ?? 0 });
  };

  const burst = (x: number, y: number, z: number, color: number, n: number, speed = 4, size = 1) => {
    for (let i = 0; i < Math.ceil((still ? n / 3 : n) * detail.k); i++) {
      const a = Math.random() * 6.283, s = speed * (0.4 + Math.random() * 0.6);
      parts.add(x, y, z, Math.cos(a) * s, Math.random() * speed, Math.sin(a) * s, color, 0.3 + Math.random() * 0.3, size);
    }
  };

  const beam = (from: THREE.Vector3, to: THREE.Vector3, color: number, width = 0.14, jag = 0.7, life = 0.3) => {
    let prev = from.clone();
    for (let k = 1; k <= 4; k++) {
      const next = from.clone().lerp(to, k / 4);
      if (k < 4) next.add(new THREE.Vector3((Math.random() - 0.5) * jag, (Math.random() - 0.5) * jag, (Math.random() - 0.5) * jag));
      const curve = new THREE.LineCurve3(prev, next);
      mesh(new THREE.Mesh(new THREE.TubeGeometry(curve, 1, width, 5), flat(color, 0.85)), life);
      mesh(new THREE.Mesh(new THREE.TubeGeometry(curve, 1, width * 0.35, 4), flat(0xffffff, 0.9)), life);
      prev = next;
    }
  };

  const ring = (x: number, z: number, radius: number, color: number, life = 0.45, opacity = 0.75, segments = 40, grow = 0.15) => {
    mesh(lying(new THREE.RingGeometry(Math.max(0.05, radius - 0.22), radius, segments), flat(color, opacity), x, z, 0.1), life, { grow });
    mesh(lying(new THREE.CircleGeometry(radius, segments), flat(color, opacity * 0.22), x, z, 0.07), life);
  };

  const sector = (x: number, z: number, radius: number, angle: number, arc: number, color: number, life = 0.4, y = 0.1, inner = 0.2) =>
    mesh(lying(new THREE.RingGeometry(inner, radius, 24, 1, angle - arc / 2, arc), flat(color, 0.6), x, z, y), life, { grow: 0.1 });

  const column = (x: number, z: number, radius: number, color: number, life = 0.6, height = 3) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 16, 1, true), flat(color, 0.45));
    o.position.set(x, height / 2, z);
    mesh(o, life, { rise: 0.6 });
  };

  /** La firma de la habilidad: su forma (símbolo en el suelo y en el aire), partículas según la trayectoria e impacto. */
  const signature = (v: SkillVisual, x: number, z: number, faceX: number, faceZ: number) => {
    const life = v.durationMs / 1000, size = Math.min(4.5, v.size / 45), [a, b] = v.colors, sides = SIDES[v.shape] ?? 24;
    ring(x, z, size, a, life, 0.55, sides, 0.35);
    const emblem = v.shape === "pillar" ? new THREE.CylinderGeometry(size * 0.3, size * 0.45, 3.5, 12, 1, true)
      : v.shape === "shield" ? new THREE.SphereGeometry(Math.min(2, size), 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)
      : v.shape === "slash" || v.shape === "crescent" || v.shape === "wave" ? new THREE.TorusGeometry(size * 0.6, 0.12, 6, 24, Math.PI * 1.2)
      : v.shape === "bolt" || v.shape === "fang" ? new THREE.ConeGeometry(size * 0.22, size * 1.3, 4, 1, true)
      : new THREE.RingGeometry(size * 0.3, size * 0.55, sides);
    const o = new THREE.Mesh(emblem, flat(b, 0.65));
    o.position.set(x + faceX * 0.6, v.shape === "shield" ? 0.2 : v.shape === "pillar" ? 1.75 : 2, z + faceZ * 0.6);
    mesh(o, life, { spin: still ? 0 : 5, grow: 0.3, rise: v.path === "rise" ? 1.2 : v.path === "fall" ? -1.2 : 0 });

    const count = Math.round(v.count * (still ? 1 : 3) * detail.k);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 6.283 + Math.random() * 0.4, r = size * (0.3 + Math.random() * 0.7), color = i % 2 ? a : b;
      const cx = Math.cos(angle), cz = Math.sin(angle), t = life * (0.6 + Math.random() * 0.4);
      const big = v.particles === "shards" || v.particles === "feathers" ? 1.6 : v.particles === "bubbles" || v.particles === "embers" ? 1.9 : 1.2;
      if (v.path === "burst") parts.add(x, 1, z, cx * r * 3, Math.random() * 4, cz * r * 3, color, t, big, 6);
      else if (v.path === "rise") parts.add(x + cx * r, 0.1, z + cz * r, 0, 2 + Math.random() * 3, 0, color, t, big, 0);
      else if (v.path === "fall") parts.add(x + cx * r, 4 + Math.random(), z + cz * r, 0, -5, 0, color, t, big, 2);
      else if (v.path === "converge") parts.add(x + cx * r * 1.6, 0.4 + Math.random() * 2, z + cz * r * 1.6, (-cx * r * 1.6) / t, 0, (-cz * r * 1.6) / t, color, t, big, 0);
      else if (v.path === "stream") parts.add(x + cx * 0.2, 1 + cz * 0.3, z + cz * 0.2, faceX * (6 + Math.random() * 7), (Math.random() - 0.5) * 2, faceZ * (6 + Math.random() * 7), color, t, big, 0);
      else parts.add(x + cx * r, 0.4 + (v.path === "spiral" ? (i / count) * 2.5 : 1), z + cz * r, -cz * r * 3, v.path === "spiral" ? 1.5 : 0, cx * r * 3, color, t, big, 0); // orbit, spiral
    }
    if (v.impact === "flash") burst(x + faceX, 1.2, z + faceZ, 0xffffff, 14, 5, 1.4);
    else if (v.impact === "ripple") ring(x, z, size * 1.4, b, life, 0.4, 40, 0.5);
    else if (v.impact === "crack") for (let i = 0; i < 7; i++) sector(x, z, size * 1.3, (i / 7) * 6.283 + i * 0.2, 0.07, b, life, 0.06, 0.1);
  };

  const tick = (dt: number) => {
    parts.tick(dt);
    for (let i = live.length - 1; i >= 0; i--) {
      const f = live[i];
      f.t -= dt;
      if (f.t <= 0) { drop(f.o); live.splice(i, 1); continue; }
      (f.o.material as THREE.MeshBasicMaterial).opacity = f.opacity * (f.t / f.life);
      if (f.grow) f.o.scale.setScalar(1 + f.grow * (1 - f.t / f.life));
      if (f.spin) f.o.rotation.y += f.spin * dt;
      if (f.rise) f.o.position.y += f.rise * dt;
    }
  };

  return { parts, mesh, burst, beam, ring, sector, column, signature, tick, dispose: () => { live.splice(0).forEach((f) => drop(f.o)); parts.clear(); } };
};
