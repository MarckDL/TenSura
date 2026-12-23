// Animación procedural genérica: cada parte se mueve según su rol y el estilo de locomoción del modelo.
import type * as THREE from "three";
import type { Part, Style } from "./kit";

export type ModelState = "idle" | "walk" | "attack" | "cast" | "hurt" | "die" | "dodge";
/** t = segundos transcurridos desde que empezó el estado (idle/walk en bucle; el resto se reproduce una vez y vuelve al reposo, die se queda). */
export type ModelPose = { state: ModelState; t: number };

export const DURATION = { attack: 0.5, cast: 0.8, hurt: 0.3, die: 1, dodge: 0.45 } as const;

export type Joint = { mesh: THREE.Object3D; def: Part };

/** Interpola entre claves [k, valor]. */
const keys = (k: number, ...p: [number, number][]) => {
  for (let i = 1; i < p.length; i++) if (k <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * ((k - p[i - 1][0]) / (p[i][0] - p[i - 1][0]));
  return p[p.length - 1][1];
};

export const pose = (body: THREE.Object3D, joints: Joint[], style: Style, halfWidth: number, { state, t }: ModelPose): void => {
  const time = Number.isFinite(t) ? Math.max(0, t) : 0;
  const walking = state === "walk", w = time * 9;
  const k = state in DURATION ? Math.min(1, time / DURATION[state as keyof typeof DURATION]) : 0;
  const once = (s: ModelState) => (state === s && k < 1 ? Math.sin(k * Math.PI) : 0);
  const atk = state === "attack" && k < 1 ? k : 0;
  const cast = once("cast"), hurt = once("hurt"), dodge = once("dodge"), die = state === "die" ? k : 0;
  const hovering = style === "fly" || style === "float";

  body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
  const alt = joints.some((j) => j.def.role === "alt");

  for (const { mesh, def } of joints) {
    const { role, at, ph } = def;
    const side = Math.sign(at[0]) || 1;
    mesh.position.set(at[0], at[1], at[2]); mesh.rotation.set(0, 0, 0);
    mesh.visible = role === "alt" ? dodge > 0 : !(alt && dodge > 0);
    if (role === "leg") {
      if (style === "spider") {
        mesh.rotation.y = walking ? Math.sin(w * 1.6 + ph * Math.PI) * 0.3 : 0;
        mesh.rotation.z = side * ((walking ? Math.max(0, Math.cos(w * 1.6 + ph * Math.PI)) * 0.2 : 0) + cast * 0.3 - die * 0.7);
      } else if (walking) mesh.rotation.x = Math.sin(w + ph * Math.PI) * 0.75;
    } else if (role === "arm") {
      mesh.rotation.z = side * (0.1 + Math.sin(time * 2) * 0.03);
      if (walking) mesh.rotation.x = -Math.sin(w + ph * Math.PI) * 0.5;
      if (atk && ph === 1) mesh.rotation.x = keys(atk, [0, 0], [0.4, -2.7], [0.62, -0.4], [0.75, -0.3], [1, 0]);
      if (atk && ph === 0) mesh.rotation.x = keys(atk, [0, 0], [0.4, 0.5], [0.65, -0.6], [1, 0]);
      mesh.rotation.x -= cast * 2.4;
      mesh.rotation.z += side * (cast * 0.35 + die * 0.8);
    } else if (role === "head") {
      mesh.rotation.x = Math.sin(time * 2.2) * 0.04 - cast * 0.3 + hurt * -0.35;
      if (atk && style === "quad") mesh.rotation.x = keys(atk, [0, 0], [0.35, -0.4], [0.6, 0.35], [1, 0]);
      if (atk && style === "snake") {
        const s = keys(atk, [0, 0], [0.35, -0.4], [0.6, 1], [1, 0]);
        mesh.position.z += s * 0.22; mesh.position.y -= Math.max(0, s) * 0.12;
      }
      if (style === "snake") mesh.position.x += Math.sin(time * 3 + 1) * 0.08;
    } else if (role === "tail") {
      mesh.rotation.y = Math.sin(time * (walking ? 9 : 2.5) + ph) * (walking ? 0.4 : 0.25);
    } else if (role === "wing") {
      const f = Math.sin(time * (hovering ? 13 : walking ? 8 : 2.5));
      mesh.rotation.z = side * (f * (hovering ? 0.65 : 0.2) + cast * 0.6 - die * 0.9);
      mesh.rotation.y = side * atk * 0.6;
    } else if (role === "seg") {
      mesh.position.x += Math.sin((walking ? w : time * 2.5) + ph) * (walking ? 0.16 : 0.05);
    } else if (role === "spin") {
      mesh.rotation.y = time * (1.5 + cast * 3) + ph;
      mesh.position.y += Math.sin(time * 3 + ph) * 0.06 + cast * 0.3;
    }
  }

  // cuerpo entero
  if (hovering) body.position.y = Math.sin(time * 3) * 0.12;
  else if (walking) body.position.y = Math.abs(Math.sin(w)) * (style === "blob" ? 0.35 : 0.07);
  if (style === "blob") {
    const sq = walking ? Math.abs(Math.sin(w)) * 0.3 - 0.15 : Math.sin(time * 3) * 0.05;
    body.scale.set(1 - sq / 2, 1 + sq, 1 - sq / 2);
  } else body.scale.y = 1 + Math.sin(time * 2.5) * 0.012;

  if (atk) {
    const lunge = keys(atk, [0, 0], [0.4, -0.15], [0.62, 0.55], [1, 0]);
    body.position.z += lunge * (style === "biped" ? 0.5 : 1.2);
    if (style === "biped") {
      body.rotation.x = keys(atk, [0, 0], [0.4, -0.18], [0.62, 0.35], [1, 0]);
      body.rotation.y = keys(atk, [0, 0], [0.4, -0.5], [0.65, 0.45], [1, 0]);
    } else if (style === "blob") {
      body.scale.set(1 - lunge * 0.3, 1 - lunge * 0.3, 1 + lunge * 0.8);
      body.position.y += Math.sin(atk * Math.PI) * 0.35;
    } else {
      body.rotation.x = keys(atk, [0, 0], [0.4, -0.3], [0.62, 0.2], [1, 0]);
      body.position.y += Math.sin(atk * Math.PI) * (hovering ? -0.4 : 0.2);
    }
  }
  if (cast) {
    body.rotation.x = -0.15 * cast;
    body.position.y += cast * (hovering || style === "blob" ? 0.4 : 0.1);
    body.scale.multiplyScalar(1 + cast * 0.06 + Math.sin(time * 30) * cast * 0.02);
  }
  if (hurt) { body.position.z -= hurt * 0.25; body.position.x += Math.sin(time * 70) * 0.05 * hurt; body.rotation.x = -0.22 * hurt; }
  if (dodge) {
    body.position.z -= dodge * 0.8; body.position.y += dodge * 0.35;
    if (!alt) { body.rotation.x = -0.45 * dodge; body.rotation.z = 0.35 * dodge; }
  }
  if (die) {
    const fall = Math.min(1, die * 1.6), sink = Math.max(0, die - 0.65) / 0.35;
    if (style === "blob") {
      body.scale.set(1 + fall * 0.6, 1 - fall * 0.85, 1 + fall * 0.6);
      body.position.y = 0;
    } else {
      body.rotation.z = fall * fall * 1.5;
      body.position.y = (hovering ? body.position.y * (1 - fall) : 0) + fall * halfWidth * 0.7;
    }
    body.position.y -= sink * 0.3;
    body.scale.multiplyScalar(1 - sink * 0.25);
  }
};
