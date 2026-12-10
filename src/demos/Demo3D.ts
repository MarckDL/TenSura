import * as THREE from "three";
import { aoe, enemyAI, enemyStrike, makeActor, meleeArc, moveActor, separate, startDodge, tickTimers, type Actor, type Bounds } from "./logic";

const B: Bounds = { minX: -18, maxX: 18, minZ: -18, maxZ: 18 };
export type Action = "atk" | "dodge" | "s1" | "s2";
export interface Demo3DApi { destroy: () => void; press: (a: Action) => void }

const ground = (x: number, z: number) => 0.35 * Math.sin(x * 0.4) * Math.cos(z * 0.35) + 0.15 * Math.sin(x * 1.1 + z * 0.9);
const mat = (c: number) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.8 });
const mesh = (g: THREE.BufferGeometry, c: number) => { const m = new THREE.Mesh(g, mat(c)); m.castShadow = true; return m; };

const build = (kind: string): THREE.Group => {
  const grp = new THREE.Group();
  if (kind === "slime") {
    const b = mesh(new THREE.CapsuleGeometry(0.45, 0.5, 4, 8), 0x38bdf8); b.position.y = 0.7; grp.add(b);
    for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.08, 6, 6), 0x0f172a); e.position.set(s * 0.17, 0.85, 0.4); grp.add(e); }
  } else if (kind === "goblin") {
    const b = mesh(new THREE.ConeGeometry(0.45, 1.0, 6), 0x65a30d); b.position.y = 0.5; grp.add(b);
    const h = mesh(new THREE.IcosahedronGeometry(0.28, 0), 0x84cc16); h.position.y = 1.15; grp.add(h);
  } else if (kind === "wolf") {
    const b = mesh(new THREE.BoxGeometry(0.6, 0.55, 1.3), 0x94a3b8); b.position.y = 0.55; grp.add(b);
    const h = mesh(new THREE.ConeGeometry(0.28, 0.5, 5), 0xcbd5e1); h.rotation.x = Math.PI / 2; h.position.set(0, 0.7, 0.85); grp.add(h);
  } else {
    const b = mesh(new THREE.DodecahedronGeometry(1.0, 0), 0x9a3412); b.position.y = 1.2; grp.add(b);
    const h = mesh(new THREE.IcosahedronGeometry(0.5, 0), 0xc2410c); h.position.y = 2.4; grp.add(h);
  }
  return grp;
};

export const createDemo3D = (parent: HTMLElement): Demo3DApi => {
  const w = () => parent.clientWidth || 960, h = () => parent.clientHeight || 540;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(w(), h()); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true;
  parent.appendChild(renderer.domElement);
  const overlay = document.createElement("div");
  overlay.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:hidden;font:bold 14px monospace;color:#fff";
  parent.appendChild(overlay);

  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x93c5fd); scene.fog = new THREE.Fog(0x93c5fd, 25, 55);
  const cam = new THREE.PerspectiveCamera(50, w() / h(), 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4d7c0f, 0.8));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(10, 20, 8); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 }); sun.shadow.mapSize.set(2048, 2048); scene.add(sun);

  const tg = new THREE.PlaneGeometry(44, 44, 44, 44); tg.rotateX(-Math.PI / 2);
  const pos = tg.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, ground(pos.getX(i), pos.getZ(i)));
  tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, mat(0x4d7c0f)); terrain.receiveShadow = true; scene.add(terrain);
  for (let i = 0; i < 25; i++) { // árboles low-poly decorativos
    const a = i * 2.4, r = 10 + (i % 7) * 1.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const t = mesh(new THREE.ConeGeometry(1, 3, 6), 0x166534); t.position.set(x, ground(x, z) + 1.8, z); scene.add(t);
  }

  const player = makeActor(0, "slime", 0, 0, { hp: 150, maxHp: 150, speed: 5, dmg: 14, range: 2.0 });
  let enemies: Actor[] = [];
  const views = new Map<number, { grp: THREE.Group; bar: HTMLDivElement; fill: HTMLDivElement }>();
  const pv = build("slime"); scene.add(pv);
  const addView = (a: Actor) => {
    const grp = build(a.kind); scene.add(grp);
    const bar = document.createElement("div"), fill = document.createElement("div");
    bar.style.cssText = "position:absolute;width:44px;height:6px;background:#000a"; fill.style.cssText = "height:100%;background:#ef4444"; bar.appendChild(fill); overlay.appendChild(bar);
    views.set(a.id, { grp, bar, fill });
  };
  const spawn = () => {
    for (const v of views.values()) { scene.remove(v.grp); v.bar.remove(); } views.clear();
    Object.assign(player, makeActor(0, "slime", 0, 0, { hp: 150, maxHp: 150, speed: 5, dmg: 14, range: 2.0 }));
    enemies = [
      makeActor(1, "goblin", 8, -4, { hp: 45, maxHp: 45, speed: 2.6, dmg: 9, range: 1.4 }), makeActor(2, "goblin", -9, -6, { hp: 45, maxHp: 45, speed: 2.6, dmg: 9, range: 1.4 }),
      makeActor(3, "wolf", 12, 8, { hp: 60, maxHp: 60, speed: 4, dmg: 11, range: 1.5 }), makeActor(4, "wolf", -12, 9, { hp: 60, maxHp: 60, speed: 4, dmg: 11, range: 1.5 }),
      makeActor(5, "boss", 0, -14, { hp: 260, maxHp: 260, speed: 1.6, dmg: 24, r: 1.1, range: 2.6 }),
    ];
    enemies.forEach(addView);
  };
  spawn();

  const keys = new Set<string>(); const queue: Action[] = [];
  const mouse = new THREE.Vector2(); let pointerDown = false, touchMove = false;
  const rc = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const aim = () => { rc.setFromCamera(mouse, cam); const p = new THREE.Vector3(); return rc.ray.intersectPlane(plane, p) ? p : null; };
  const kd = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (!keys.has(k)) { if (k === " ") queue.push("atk"); if (k === "shift") queue.push("dodge"); if (k === "1") queue.push("s1"); if (k === "2") queue.push("s2"); if (k === "r" && (player.hp <= 0 || !enemies.length)) spawn(); } keys.add(k); if (k === " ") e.preventDefault(); };
  const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const setMouse = (e: PointerEvent) => { const r = renderer.domElement.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
  const pd = (e: PointerEvent) => { setMouse(e); pointerDown = true; touchMove = e.pointerType === "touch"; if (!touchMove) queue.push("atk"); };
  const pm = (e: PointerEvent) => setMouse(e);
  const pu = () => { pointerDown = false; };
  addEventListener("keydown", kd); addEventListener("keyup", ku); renderer.domElement.addEventListener("pointerdown", pd); renderer.domElement.addEventListener("pointermove", pm); addEventListener("pointerup", pu);

  type P = { m: THREE.Mesh; v: THREE.Vector3; t: number };
  let parts: P[] = []; const pgeo = new THREE.SphereGeometry(0.1, 5, 5);
  const burst = (x: number, z: number, color: number, n: number, arc?: { fx: number; fz: number; deg: number; r: number }) => {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(pgeo, new THREE.MeshBasicMaterial({ color, transparent: true })); let dx: number, dz: number;
      if (arc) { const a = Math.atan2(arc.fz, arc.fx) + ((i / (n - 1)) - 0.5) * arc.deg * Math.PI / 180; dx = Math.cos(a); dz = Math.sin(a); m.position.set(x + dx * arc.r, ground(x, z) + 1, z + dz * arc.r); }
      else { const a = Math.random() * 6.28; dx = Math.cos(a); dz = Math.sin(a); m.position.set(x, ground(x, z) + 0.5, z); }
      scene.add(m); parts.push({ m, v: new THREE.Vector3(dx * 3, 1 + Math.random() * 2, dz * 3), t: 0.45 });
    }
  };
  const pops: { el: HTMLDivElement; p: THREE.Vector3; t: number }[] = [];
  const pop = (x: number, z: number, txt: string, c: string) => { const el = document.createElement("div"); el.textContent = txt; el.style.cssText = `position:absolute;color:${c};text-shadow:0 0 3px #000,0 0 3px #000;font-size:18px`; overlay.appendChild(el); pops.push({ el, p: new THREE.Vector3(x, ground(x, z) + 2.3, z), t: 0.9 }); };
  const hit = (hs: { id: number; dmg: number }[]) => { for (const q of hs) { const e = enemies.find((a) => a.id === q.id); if (e) { pop(e.x, e.z, String(q.dmg), "#fde047"); burst(e.x, e.z, 0xfde047, 6); } } };
  const sweep = () => { for (const e of enemies) if (e.hp <= 0) { const v = views.get(e.id); if (v) { scene.remove(v.grp); v.bar.remove(); views.delete(e.id); } } enemies = enemies.filter((e) => e.hp > 0); };

  const cd = [0, 0]; let raf = 0, last = performance.now(); const v3 = new THREE.Vector3();
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    tickTimers(player, dt); cd[0] = Math.max(0, cd[0] - dt); cd[1] = Math.max(0, cd[1] - dt);
    // movimiento relativo a la cámara (cámara mira hacia -z)
    let dx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    let dz = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
    if (touchMove && pointerDown) { const t = aim(); if (t && Math.hypot(t.x - player.x, t.z - player.z) > 0.6) { dx = t.x - player.x; dz = t.z - player.z; } }
    for (const act of queue.splice(0)) if (player.hp > 0) {
      if (act === "dodge") startDodge(player, dx, dz);
      if (act === "atk") { const t = aim(); if (t && !touchMove) { player.faceX = t.x - player.x; player.faceZ = t.z - player.z; const l = Math.hypot(player.faceX, player.faceZ) || 1; player.faceX /= l; player.faceZ /= l; }
        const hs = meleeArc(player, enemies, 140); burst(player.x, player.z, 0xffffff, 14, { fx: player.faceX, fz: player.faceZ, deg: 140, r: player.range * 0.9 }); hit(hs); }
      if (act === "s1" && cd[0] <= 0) { cd[0] = 4; burst(player.x, player.z, 0x38bdf8, 30); hit(aoe(player.x, player.z, 4, player.dmg * 2, enemies)); }
      if (act === "s2" && cd[1] <= 0) { cd[1] = 6; player.x = Math.max(B.minX, Math.min(B.maxX, player.x + player.faceX * 4)); player.z = Math.max(B.minZ, Math.min(B.maxZ, player.z + player.faceZ * 4)); burst(player.x, player.z, 0xf97316, 30); hit(aoe(player.x, player.z, 2.5, player.dmg * 3, enemies)); }
    }
    if (player.hp > 0) moveActor(player, player.dodgeT > 0 ? player.faceX : dx, player.dodgeT > 0 ? player.faceZ : dz, dt, B, player.dodgeT > 0 ? 2.8 : 1);
    for (const e of enemies) {
      tickTimers(e, dt); const ai = enemyAI(e, player); moveActor(e, ai.dx, ai.dz, dt, B);
      if (ai.attack) { const d = enemyStrike(e, player); if (d) { pop(player.x, player.z, String(d), "#f87171"); burst(player.x, player.z, 0xef4444, 8); } }
      for (const o of enemies) if (o !== e) separate(e, o); separate(e, player);
    }
    sweep();
    const place = (grp: THREE.Object3D, a: Actor) => { grp.position.set(a.x, ground(a.x, a.z), a.z); grp.rotation.y = Math.atan2(a.faceX, a.faceZ); };
    place(pv, player); pv.scale.set(1, player.dodgeT > 0 ? 0.5 : 1 + 0.05 * Math.sin(now / 150), 1); pv.visible = player.hp > 0;
    for (const e of enemies) { const v = views.get(e.id)!; place(v.grp, e); v.grp.scale.setScalar(e.hurtT > 0 ? 1.12 : 1); v3.set(e.x, ground(e.x, e.z) + (e.kind === "boss" ? 3.4 : 1.7), e.z).project(cam); v.bar.style.left = `${(v3.x * 0.5 + 0.5) * w() - 22}px`; v.bar.style.top = `${(-v3.y * 0.5 + 0.5) * h()}px`; v.fill.style.width = `${(e.hp / e.maxHp) * 100}%`; }
    for (const q of parts) { q.t -= dt; q.m.position.addScaledVector(q.v, dt); q.v.y -= 6 * dt; (q.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, q.t * 2.2); if (q.t <= 0) { scene.remove(q.m); (q.m.material as THREE.Material).dispose(); } }
    parts = parts.filter((q) => q.t > 0);
    for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.t -= dt; q.p.y += dt * 1.5; v3.copy(q.p).project(cam); q.el.style.left = `${(v3.x * 0.5 + 0.5) * w()}px`; q.el.style.top = `${(-v3.y * 0.5 + 0.5) * h()}px`; q.el.style.opacity = String(Math.min(1, q.t * 2)); if (q.t <= 0) { q.el.remove(); pops.splice(i, 1); } }
    // cámara tercera persona ~45°, seguimiento suave
    v3.set(player.x, ground(player.x, player.z) + 11, player.z + 11); cam.position.lerp(v3, Math.min(1, dt * 4));
    cam.lookAt(player.x, ground(player.x, player.z) + 0.5, player.z);
    hud.textContent = player.hp <= 0 ? "Derrotado - R reinicia" : !enemies.length ? "Victoria - R reinicia" : `HP ${player.hp}/${player.maxHp}  [1] Onda ${cd[0] > 0 ? cd[0].toFixed(1) : "OK"}  [2] Salto ${cd[1] > 0 ? cd[1].toFixed(1) : "OK"}`;
    renderer.render(scene, cam);
  };
  const hud = document.createElement("div"); hud.style.cssText = "position:absolute;left:10px;top:8px;text-shadow:0 0 3px #000"; overlay.appendChild(hud);
  const onResize = () => { renderer.setSize(w(), h()); cam.aspect = w() / h(); cam.updateProjectionMatrix(); };
  addEventListener("resize", onResize);
  raf = requestAnimationFrame(loop);

  return {
    press: (a) => queue.push(a),
    destroy: () => {
      cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("pointerup", pu); removeEventListener("resize", onResize);
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); });
      renderer.dispose(); renderer.domElement.remove(); overlay.remove();
    },
  };
};
