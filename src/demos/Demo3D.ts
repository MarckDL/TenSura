// Render de la etapa 3D (three.js). La simulación vive en logic.ts; aquí solo cámara, escena, efectos y entrada.
import * as THREE from "three";
import { enemiesById } from "../data/enemies";
import { createHud, type Button } from "./hud";
import { createBarriers, particlePool, rnd } from "../arena3d/kit";
import { animate, buildEnemy, buildHero, merge, type Part, type Rig } from "./models";
import { ENEMY, ROAD_X, SEGMENT, SLAM_RADIUS, WAVES, barrierZ, createWorld, step, type EnemyKind, type Ev, type SkillId, type World } from "./logic";

const DATA_ID: Record<EnemyKind, string> = { wolf: "forest-wolf", goblin: "goblin-scout", orc: "orc-soldier", boss: "orc-general" };
const LENGTH = WAVES.length * SEGMENT;
const SKY = 0x9fd8d0;

const buildScenery = (scene: THREE.Scene) => {
  const lambert = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  // suelo: un solo plano con hierba y camino pintados por vértice
  const len = LENGTH + 70, g = new THREE.PlaneGeometry(64, len, 64, len);
  g.rotateX(-Math.PI / 2); g.translate(0, 0, -len / 2 + 22);
  const pos = g.attributes.position, colors = new Float32Array(pos.count * 3);
  const grass = new THREE.Color(0x3f8f3a), grass2 = new THREE.Color(0x58a83f), dirt = new THREE.Color(0xb98a4e), dirt2 = new THREE.Color(0xa17440), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const n = 0.5 + 0.25 * Math.sin(x * 0.7 + z * 0.23) * Math.cos(z * 0.41) + 0.25 * (rnd(i) - 0.5);
    const road = THREE.MathUtils.clamp((5.2 + Math.sin(z * 0.19) * 0.7 - Math.abs(x)) / 1.6, 0, 1);
    c.copy(grass).lerp(grass2, n).lerp(dirt.clone().lerp(dirt2, n), road);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.deleteAttribute("uv");
  scene.add(new THREE.Mesh(g, lambert));

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const scatter = (parts: Part[], count: number, seed: number, minX: number, maxX: number, smin: number, smax: number) => {
    const inst = new THREE.InstancedMesh(merge(parts), lambert, count);
    for (let i = 0; i < count; i++) {
      const k = seed + i, side = i % 2 ? 1 : -1, s = smin + rnd(k + 0.3) * (smax - smin);
      const z = 14 - ((i + rnd(k + 0.7)) / count) * (LENGTH + 40);
      m.compose(new THREE.Vector3(side * (minX + rnd(k) * (maxX - minX)), 0, z), q.setFromAxisAngle(up, rnd(k + 0.5) * 6.28), new THREE.Vector3(s, s, s));
      inst.setMatrixAt(i, m);
    }
    scene.add(inst);
  };
  const cone = (r: number, h: number) => new THREE.ConeGeometry(r, h, 7);
  scatter([[new THREE.CylinderGeometry(0.22, 0.32, 1.2, 6), 0x6b4a2b, 0, 0.6], [cone(1.5, 1.8), 0x1f6b3a, 0, 1.9], [cone(1.2, 1.7), 0x2a8044, 0, 2.8], [cone(0.8, 1.4), 0x379550, 0, 3.6]], 220, 10, 9.2, 24, 0.7, 1.35);
  scatter([[new THREE.IcosahedronGeometry(0.6, 0), 0x6f7580, 0, 0.25]], 40, 500, 7.4, 9, 0.5, 1.2);
  scatter([0, 1, 2, 3, 4].map((i): Part => [cone(0.09, 0.6), 0x74bd45, Math.cos(i * 1.3) * 0.18, 0.25, Math.sin(i * 1.3) * 0.18, Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4]), 360, 900, 5.6, 11, 0.6, 1.3);
  scatter([[new THREE.CylinderGeometry(0.06, 0.08, 0.3, 5), 0xf1e7d0, 0, 0.15], [cone(0.24, 0.22), 0x8b5cf6, 0, 0.4]], 40, 1400, 6.2, 10, 0.7, 1.4);
  scatter([[new THREE.CylinderGeometry(0.45, 0.55, 0.55, 8), 0x7a5230, 0, 0.27], [new THREE.CylinderGeometry(0.44, 0.44, 0.04, 8), 0xd9b47c, 0, 0.56]], 18, 1700, 7, 9, 0.7, 1.1);

  const { meshes: barriers, fade } = createBarriers(scene, lambert, WAVES.map((_, i) => barrierZ(i)), ROAD_X);
  return { barriers, fade };
};

interface View { rig: Rig; shadow: THREE.Mesh; bar?: HTMLDivElement; walk: number; swing: number; flash: number; die: number; px: number; pz: number; yaw: number }

export interface Demo3DOptions { onExit: (to: "game" | "25d") => void }

export const createDemo3D = (parent: HTMLElement, opts: Demo3DOptions): (() => void) => {
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  parent.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 26, 52);
  const cam = new THREE.PerspectiveCamera(46, 1, 0.5, 80);
  scene.add(new THREE.HemisphereLight(0xfff8e8, 0x39603a, 1.9));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.4);
  sun.position.set(6, 12, 5);
  scene.add(sun);
  const { barriers, fade } = buildScenery(scene);
  const parts = particlePool(scene);

  const flat = (color: number, opacity: number, additive = false) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const ground = (geo: THREE.BufferGeometry, mat: THREE.Material, y = 0.04) => { geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.position.y = y; return m; };
  const discGeo = new THREE.CircleGeometry(1, 16); discGeo.rotateX(-Math.PI / 2);
  const discMat = flat(0x000000, 0.3);

  // efectos de vida corta: cada uno se libera al expirar
  const fxs: { m: THREE.Mesh; t: number; life: number; o: number; grow: number }[] = [];
  const effect = (m: THREE.Mesh, life: number, grow = 0) => { scene.add(m); fxs.push({ m, t: life, life, o: (m.material as THREE.MeshBasicMaterial).opacity, grow }); };
  const drop = (m: THREE.Mesh) => { scene.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); };
  const telegraphs = new Map<number, THREE.Mesh>();
  const untell = (id: number) => { const t = telegraphs.get(id); if (t) { drop(t); telegraphs.delete(id); } };

  let world: World = createWorld();
  let mode: "menu" | "play" | "paused" | "over" = "menu";
  const views = new Map<number, View>();
  let dying: View[] = [];
  let shake = 0, freeze = 0, combo = 0, comboT = 0, bestCombo = 0, overT = 0, flameFx = 0;
  const attacker = { id: -1, t: 0 };

  const held = new Set<Button>();
  const tapped = new Set<Button>();
  const hud = createHud(parent, {
    press: (b) => { held.add(b); tapped.add(b); },
    release: (b) => held.delete(b),
    start: () => reset("play"),
    menu: () => reset("menu"),
    pause: (on) => {
      if (on && mode === "play") { mode = "paused"; hud.paused(); clearInput(); }
      else if (!on && mode === "paused") { mode = "play"; hud.hide(); }
    },
    exit: opts.onExit,
  });
  const arrow = document.createElement("div");
  arrow.style.cssText = "position:absolute;width:0;height:0;border-left:10px solid transparent;border-right:10px solid transparent;border-bottom:18px solid #ff4d5e;display:none";
  hud.fx.appendChild(arrow);

  const makeView = (rig: Rig, radius: number, hpBar: boolean): View => {
    const shadow = new THREE.Mesh(discGeo, discMat);
    shadow.scale.setScalar(radius * 1.25);
    scene.add(rig.root, shadow);
    let bar: HTMLDivElement | undefined;
    if (hpBar) {
      bar = document.createElement("div");
      bar.style.cssText = "position:absolute;width:48px;height:5px;margin-left:-24px;background:#000b;border:1px solid #fff6";
      bar.innerHTML = '<i style="display:block;height:100%;background:#ef4444"></i>';
      hud.fx.appendChild(bar);
    }
    return { rig, shadow, bar, walk: 0, swing: 0, flash: 0, die: 0, px: NaN, pz: NaN, yaw: 0 };
  };
  const removeView = (v: View) => {
    scene.remove(v.rig.root, v.shadow); v.bar?.remove();
    v.rig.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    v.rig.mat.dispose();
  };
  const hv = makeView(buildHero(), 0.5, false);
  const nums: { el: HTMLDivElement; p: THREE.Vector3; t: number }[] = [];
  const number = (x: number, y: number, z: number, text: string, color: string, size: number) => {
    const el = document.createElement("div");
    el.textContent = text;
    el.style.cssText = `position:absolute;transform:translate(-50%,-50%);white-space:nowrap;color:${color};font-size:${size}px;font-style:italic;font-weight:900;-webkit-text-stroke:1px #3b0a00`;
    hud.fx.appendChild(el);
    nums.push({ el, p: new THREE.Vector3(x + (Math.random() - 0.5) * 0.8, y, z), t: 0.8 });
  };
  const burst = (x: number, y: number, z: number, color: number, n: number, speed = 4, size = 1) => {
    for (let i = 0; i < (still ? Math.ceil(n / 3) : n); i++) {
      const a = Math.random() * 6.283, s = speed * (0.4 + Math.random() * 0.6);
      parts.add(x, y, z, Math.cos(a) * s, Math.random() * speed, Math.sin(a) * s, color, 0.3 + Math.random() * 0.3, size);
    }
  };

  const reset = (to: "menu" | "play") => {
    for (const v of [...views.values(), ...dying]) removeView(v);
    views.clear(); dying = [];
    for (const id of [...telegraphs.keys()]) untell(id);
    fxs.splice(0).forEach((f) => drop(f.m));
    nums.splice(0).forEach((n) => n.el.remove());
    parts.clear(); clearInput();
    world = createWorld();
    mode = to; shake = freeze = combo = comboT = bestCombo = flameFx = 0; attacker.t = 0;
    hv.die = 0; hv.swing = hv.flash = 0; hv.px = NaN; hv.yaw = Math.PI; hv.rig.body.rotation.set(0, 0, 0);
    barriers.forEach((b) => { b.visible = true; b.scale.y = 1; b.position.y = 1.3; });
    camPos.set(0, 9, 3 + 9);
    if (to === "menu") hud.menu(); else hud.hide();
    // dev: permite inspeccionar la partida desde la consola
    if (import.meta.env.DEV) (window as unknown as { __etapa?: World }).__etapa = world;
  };

  const on = (e: Ev) => {
    const h = world.hero;
    if (e.t === "hit") {
      if (e.hero) {
        number(e.x, 2.4, e.z, `-${e.dmg}`, "#ff6b6b", 20);
        hv.flash = 0.12; shake = 0.25; combo = 0;
        attacker.id = e.by!; attacker.t = 1.4;
        burst(e.x, 1.1, e.z, 0xff5566, 8);
      } else {
        const v = views.get(e.id);
        if (v) v.flash = 0.07;
        number(e.x, 1.9, e.z, e.crit ? `¡CRÍTICO ${e.dmg}!` : String(e.dmg), e.crit ? "#ff8a1f" : "#ffe45c", e.crit ? 28 : 20);
        burst(e.x, 1, e.z, e.crit ? 0xff9a2e : 0xfff0a0, e.crit ? 14 : 6);
        combo++; comboT = 2.5; bestCombo = Math.max(bestCombo, combo);
        if (e.crit) { shake = Math.max(shake, 0.15); freeze = 0.05; }
      }
    } else if (e.t === "swing") {
      hv.swing = 1;
      const big = e.step === 2, arc = THREE.MathUtils.degToRad(big ? 180 : 130);
      const slash = ground(new THREE.RingGeometry(0.9, h.range + 0.2, 20, 1, -arc / 2, arc), flat(big ? 0x7ff3e8 : 0xd6fbff, big ? 0.85 : 0.6, true), 0.9);
      slash.position.set(h.x, 0.9, h.z); slash.rotation.y = Math.atan2(-h.faceZ, h.faceX);
      effect(slash, big ? 0.22 : 0.14, 0.6);
    } else if (e.t === "shot") {
      hv.swing = 1;
      const dx = e.tx - e.x, dz = e.tz - e.z;
      for (let i = 0; i < 18; i++) parts.add(e.x + dx * (i / 18), 1.1, e.z + dz * (i / 18), dx * 0.6, 0, dz * 0.6, i % 3 ? 0x67e8f9 : 0xffffff, 0.12 + i * 0.006, 1.6, 0);
    } else if (e.t === "ray") {
      hv.swing = 1; shake = 0.3;
      for (let s = 1; s < e.pts.length; s++) {
        let from = new THREE.Vector3(e.pts[s - 1].x, 1.2, e.pts[s - 1].z);
        const end = new THREE.Vector3(e.pts[s].x, 1.2, e.pts[s].z);
        for (let k = 1; k <= 5; k++) {
          const to = new THREE.Vector3(e.pts[s - 1].x, 1.2, e.pts[s - 1].z).lerp(end, k / 5);
          if (k < 5) to.add(new THREE.Vector3((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9));
          const curve = new THREE.LineCurve3(from, to);
          effect(new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.2, 5), flat(0x7c3aed, 0.9)), 0.32);
          effect(new THREE.Mesh(new THREE.TubeGeometry(curve, 1, 0.07, 4), flat(0x0b0014, 1)), 0.32);
          from = to;
        }
        burst(end.x, 1.2, end.z, 0xc084fc, 16, 6);
      }
    } else if (e.t === "flame") {
      flameFx = 0.9;
      const half = THREE.MathUtils.degToRad(35);
      for (const [r, color] of [[6, 0xff4d0a], [4, 0xff9a1f], [2.2, 0xffd75a]]) {
        const cone = ground(new THREE.CircleGeometry(r, 16, -half, half * 2), flat(color, 0.55, true), 0.1);
        cone.position.set(h.x, 0.1, h.z); cone.rotation.y = Math.atan2(-h.faceZ, h.faceX);
        effect(cone, 0.9);
      }
    }
    else if (e.t === "dodge") burst(h.x, 0.4, h.z, 0x7ff3e8, 10, 3);
    else if (e.t === "devour") {
      for (let i = 0; i < (still ? 14 : 40); i++) {
        const life = 0.35 + Math.random() * 0.2, x = e.x + Math.random() - 0.5, z = e.z + Math.random() - 0.5;
        parts.add(x, 0.3 + Math.random() * 1.4, z, (h.x - x) / life, 0, (h.z - z) / life, i % 2 ? 0x4fe3d6 : 0x8b5cf6, life, 2.2, 0);
      }
      const ring = ground(new THREE.RingGeometry(0.5, 1.5, 24), flat(0x4fe3d6, 0.9, true), 0.1);
      ring.position.set(e.x, 0.1, e.z); effect(ring, 0.5, -0.6);
      number(e.x, 2.2, e.z, "¡Devorado!", "#7ff3e8", 22);
    } else if (e.t === "die") {
      untell(e.id);
      const v = views.get(e.id);
      if (v) { v.bar?.remove(); v.die = 0.001; dying.push(v); views.delete(e.id); }
    } else if (e.t === "slam") {
      const ring = ground(new THREE.RingGeometry(SLAM_RADIUS - 0.6, SLAM_RADIUS, 40), flat(0xffb020, 0.95, true), 0.12);
      ring.position.set(e.x, 0.12, e.z); effect(ring, 0.4, 0.2);
      burst(e.x, 0.3, e.z, 0xd6a25c, 40, 8, 1.6); shake = 0.45;
    } else if (e.t === "wave") hud.banner(e.n === WAVES.length - 1 ? `¡${enemiesById[DATA_ID.boss].name}!` : `Oleada ${e.n + 1}: ${[...new Set(WAVES[e.n])].map((k) => enemiesById[DATA_ID[k]].name).join(" y ")}`);
    else if (e.t === "clear" && e.n < WAVES.length - 1) hud.banner("¡Camino abierto! Avanza", 2.2);
    else if (e.t === "msg") hud.banner(e.text, 1.6);
    else if (e.t === "end") { mode = "over"; overT = 1.2; clearInput(); for (const id of [...telegraphs.keys()]) untell(id); }
  };

  const keys = new Set<string>();
  const KEYMAP: Record<string, Button> = { j: "attack", " ": "dodge", shift: "dodge", k: "ray", l: "flame", u: "devour", "1": "ray", "2": "flame", "3": "devour" };
  function clearInput() { keys.clear(); held.clear(); tapped.clear(); }
  const kd = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "escape" || k === "p") {
      if (mode === "play") { mode = "paused"; hud.paused(); clearInput(); } else if (mode === "paused") { mode = "play"; hud.hide(); }
      return;
    }
    if (mode !== "play") return; // en los menús el teclado sigue siendo de los botones
    if (KEYMAP[k] || k.startsWith("arrow") || "wasd".includes(k)) e.preventDefault();
    keys.add(k);
    if (KEYMAP[k] && !e.repeat) tapped.add(KEYMAP[k]);
  };
  const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const away = () => { if (mode === "play") { mode = "paused"; hud.paused(); } clearInput(); };
  const hidden = () => { if (document.hidden) away(); };
  addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", away);
  document.addEventListener("visibilitychange", hidden);

  const resize = () => {
    const w = parent.clientWidth || 960, h = parent.clientHeight || 540;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = w < h ? 68 : 46;
    cam.updateProjectionMatrix();
  };
  const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
  ro?.observe(parent); resize();

  const camPos = new THREE.Vector3(), look = new THREE.Vector3(), v3 = new THREE.Vector3();
  const project = (x: number, y: number, z: number) => {
    v3.set(x, y, z).project(cam);
    return { x: (v3.x * 0.5 + 0.5) * parent.clientWidth, y: (-v3.y * 0.5 + 0.5) * parent.clientHeight, front: v3.z < 1 };
  };
  const place = (v: View, x: number, z: number, faceX: number, faceZ: number, dt: number) => {
    const moved = Number.isNaN(v.px) ? 0 : Math.hypot(x - v.px, z - v.pz);
    v.px = x; v.pz = z;
    v.walk += moved > 0.005 ? moved * 3.2 : dt * 3;
    let d = Math.atan2(faceX, faceZ) - v.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    v.yaw += d * Math.min(1, dt * 18);
    v.rig.root.position.set(x, 0, z); v.rig.root.rotation.y = v.yaw;
    v.shadow.position.set(x, 0.03, z);
    return moved > 0.005;
  };
  const tint = (v: View, dt: number, windup: number) => {
    v.flash = Math.max(0, v.flash - dt);
    v.swing = Math.max(0, v.swing - dt * 4.5);
    const f = v.flash > 0 && !still ? 1 : 0;
    v.rig.mat.emissive.setRGB(f || windup * 0.55 + (v.flash > 0 ? 0.35 : 0), f, f);
  };

  let raf = 0, last = performance.now(), clockT = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const real = Math.min((now - last) / 1000, 0.05);
    last = now;
    const dt = mode === "paused" ? 0 : freeze > 0 && !still ? 0 : real;
    freeze -= real; clockT += dt;

    if (mode === "play" && dt > 0) {
      const axis = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
      const dx = hud.stick.x || axis("d", "arrowright") - axis("a", "arrowleft");
      const dz = hud.stick.z || axis("s", "arrowdown") - axis("w", "arrowup");
      const skill = (["devour", "ray", "flame"] as SkillId[]).find((s) => tapped.has(s));
      const attack = tapped.has("attack") || held.has("attack") || keys.has("j");
      step(world, { dx, dz, skill, attack, dodge: tapped.has("dodge") }, dt).forEach(on);
      tapped.clear();
    }
    const h = world.hero;

    // héroe
    const moving = place(hv, h.x, h.z, h.faceX, h.faceZ, dt);
    if (h.hp <= 0) hv.die += dt;
    tint(hv, dt, 0);
    animate(hv.rig, "hero", { walk: hv.walk, moving, swing: hv.swing, step: world.comboStep, windup: 0, dodge: h.dodgeT > 0, die: hv.die });

    // enemigos
    for (const e of world.enemies) {
      let v = views.get(e.id);
      if (!v) {
        v = makeView(buildEnemy(e.kind), ENEMY[e.kind].r, e.kind !== "boss");
        v.yaw = 0; views.set(e.id, v);
        burst(e.x, 0.5, e.z, 0xa78bfa, 12, 3);
      }
      const walking = place(v, e.x, e.z, e.faceX, e.faceZ, dt);
      const total = e.slam ? 1.3 : ENEMY[e.kind].windup;
      const wind = e.windup > 0 ? 1 - e.windup / total : 0;
      let tell = telegraphs.get(e.id);
      if (wind > 0 && !tell) {
        const arc = THREE.MathUtils.degToRad(120);
        tell = ground(e.slam ? new THREE.CircleGeometry(SLAM_RADIUS, 40) : new THREE.CircleGeometry(e.range + 0.3, 16, -arc / 2, arc), flat(0xff2d2d, 0.3));
        telegraphs.set(e.id, tell); scene.add(tell);
      }
      if (tell) {
        if (wind <= 0) { untell(e.id); v.swing = 1; }
        else {
          tell.position.set(e.x, 0.05, e.z); tell.rotation.y = Math.atan2(-e.faceZ, e.faceX);
          (tell.material as THREE.MeshBasicMaterial).opacity = 0.15 + wind * 0.35;
        }
      }
      tint(v, dt, wind);
      animate(v.rig, e.kind, { walk: v.walk, moving: walking, swing: v.swing, step: 0, windup: wind, dodge: false, die: 0 });
      if (v.bar) {
        const p = project(e.x, v.rig.height + 0.35, e.z);
        v.bar.style.display = p.front ? "" : "none";
        v.bar.style.transform = `translate(${p.x}px,${p.y}px)`;
        v.bar.style.left = v.bar.style.top = "0";
        (v.bar.firstElementChild as HTMLElement).style.width = `${(e.hp / e.maxHp) * 100}%`;
      }
    }
    for (const v of dying) {
      v.die += dt;
      v.rig.root.position.y = 0;
      tint(v, dt, 0);
      animate(v.rig, "goblin", { walk: v.walk, moving: false, swing: 0, step: 0, windup: 0, dodge: false, die: v.die });
      v.shadow.visible = v.die < 0.6;
    }
    dying = dying.filter((v) => { if (v.die < 1.3) return true; removeView(v); return false; });

    // aliento de llamas
    if (flameFx > 0 && world.flameT > 0 && dt > 0) {
      const base = Math.atan2(h.faceZ, h.faceX);
      for (let i = 0; i < (still ? 3 : 9); i++) {
        const a = base + (Math.random() - 0.5) * 1.15, s = 9 + Math.random() * 6;
        parts.add(h.x + h.faceX * 0.5, 1.1, h.z + h.faceZ * 0.5, Math.cos(a) * s, Math.random() * 1.5, Math.sin(a) * s, [0xffc93c, 0xff7a12, 0xe0260b][i % 3], 0.42, 2.2, -2);
      }
    }
    flameFx -= dt;
    parts.tick(dt);
    for (let i = fxs.length - 1; i >= 0; i--) {
      const f = fxs[i];
      f.t -= dt;
      if (f.t <= 0) { drop(f.m); fxs.splice(i, 1); continue; }
      (f.m.material as THREE.MeshBasicMaterial).opacity = f.o * (f.t / f.life);
      if (f.grow) f.m.scale.setScalar(1 + f.grow * (1 - f.t / f.life));
    }

    barriers.forEach((b, i) => {
      if (i < world.wave || world.phase === "victory") { // se abre: se hunde
        b.scale.y = Math.max(0, b.scale.y - real * (still ? 100 : 1.5));
        b.position.y = 1.3 * b.scale.y;
        b.visible = b.scale.y > 0;
      } else (b.material as THREE.MeshBasicMaterial).opacity = still ? 0.9 : 0.8 + Math.sin(clockT * 3 + i) * 0.2;
    });

    // cámara en tercera persona, desde atrás y arriba
    v3.set(h.x * 0.6, 9, h.z + 8.6);
    camPos.lerp(v3, still ? 1 : Math.min(1, real * 6));
    shake = Math.max(0, shake - real * 1.6);
    const j = still || mode === "paused" ? 0 : shake * 0.5;
    cam.position.set(camPos.x + (Math.random() - 0.5) * j, camPos.y + (Math.random() - 0.5) * j, camPos.z);
    cam.lookAt(look.set(camPos.x, 0.4, camPos.z - 11.2));
    cam.updateMatrixWorld();

    for (let i = nums.length - 1; i >= 0; i--) {
      const n = nums[i];
      n.t -= dt;
      if (n.t <= 0) { n.el.remove(); nums.splice(i, 1); continue; }
      if (!still) n.p.y += dt * 1.6;
      const p = project(n.p.x, n.p.y, n.p.z);
      n.el.style.left = `${p.x}px`; n.el.style.top = `${p.y}px`; n.el.style.opacity = String(Math.min(1, n.t * 3));
    }

    // marcador rojo hacia un atacante fuera de la vista
    attacker.t -= dt;
    const foe = world.enemies.find((e) => e.windup > 0 && offscreen(e.x, e.z)) ?? (attacker.t > 0 ? world.enemies.find((e) => e.id === attacker.id && offscreen(e.x, e.z)) : undefined);
    arrow.style.display = foe && mode === "play" ? "block" : "none";
    if (foe) {
      const a = Math.atan2(foe.x - h.x, -(foe.z - h.z)), c = project(h.x, 1, h.z), R = Math.min(parent.clientWidth, parent.clientHeight) * 0.22;
      arrow.style.left = `${c.x + Math.sin(a) * R - 10}px`; arrow.style.top = `${c.y - Math.cos(a) * R - 9}px`;
      arrow.style.transform = `rotate(${a}rad)`;
    }

    comboT -= dt;
    if (comboT <= 0) combo = 0;
    if (combo >= 3) comboEl.textContent = `${combo} golpes`;
    comboEl.style.display = combo >= 3 && mode === "play" ? "" : "none";
    hud.update(world, dt, enemiesById[DATA_ID.boss].name);
    if (mode === "over" && overT > 0 && (overT -= real) <= 0) hud.result(world, bestCombo);
    renderer.render(scene, cam);
  };
  const offscreen = (x: number, z: number) => { const p = project(x, 1, z); return !p.front || p.x < 0 || p.y < 0 || p.x > parent.clientWidth || p.y > parent.clientHeight; };
  const comboEl = document.createElement("div");
  comboEl.style.cssText = "position:absolute;right:4%;top:28%;font-size:max(18px,5vmin);font-style:italic;color:#7ff3e8;display:none";
  hud.fx.appendChild(comboEl);

  reset("menu");
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf); ro?.disconnect();
    removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", away);
    document.removeEventListener("visibilitychange", hidden);
    reset("menu");
    removeView(hv);
    scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); });
    discGeo.dispose(); discMat.dispose(); fade.dispose();
    renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); hud.el.remove();
    if (import.meta.env.DEV) delete (window as unknown as { __etapa?: World }).__etapa;
  };
};
