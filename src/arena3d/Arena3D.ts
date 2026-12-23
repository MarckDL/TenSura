// Render 3D del combate (capítulos 1-5). La única verdad es la simulación de src/arena (vía ArenaRunner):
// aquí solo se dibuja el estado, se traducen sus eventos a VFX/sonido y se lee la entrada.
import * as THREE from "three";
import { ArenaAudio } from "../audio/arenaAudio";
import { analysisLabels, allyRows, bossBar, eventLines, hitPopups, popupColor, rechargedSkills } from "../arena/hud";
import { zoneOf } from "../arena/aiExtras";
import { dist, heading, inZone, zOf, type Zone } from "../arena/plane";
import type { ArenaRunner } from "../arena/runner";
import { skillVisuals, visualOfProjectile } from "../arena/skillVisuals";
import { objectiveLabel, SEGMENT_PX } from "../arena/stage";
import { summonDefs } from "../arena/summons";
import type { ArenaActor, ArenaEvent, ArenaInput, ArenaPart, ArenaState } from "../arena/types";
import { BUFF_COLOR, elementColor, HEAL_COLOR, POTION_HP_COLOR, POTION_MP_COLOR, SUMMON_COLOR } from "../arena/vfx";
import { arenaEnemyDefs } from "../data/arenaEnemies";
import { enemiesById } from "../data/enemies";
import { potionsById } from "../data/potions";
import { useHudSettings } from "../store/useHudSettings";
import type { BasicAttackMode } from "../types/game";
import { createFx, flat, lying } from "./fx";
import { createHud, KEYS, type Button } from "./hud";
import { createBarriers } from "./kit";
import { buildModel, type Model, type ModelState } from "./models";
import { buildScenery } from "./themes";

const U = 40; // px de la simulación por unidad 3D. La x de la etapa avanza hacia -z; la profundidad es la x de pantalla.
const wx = (z: number) => z / U;
const wz = (x: number) => -x / U;

type View = { model: Model; shadow: THREE.Mesh; bar?: HTMLDivElement; state: ModelState; t: number; px: number; pz: number; yaw: number; castT: number; hurtT: number; dead: number };
export type Arena3DOptions = { basicMode?: BasicAttackMode; allyNames?: Record<string, string>; onExit: () => void };

const summonIds = new Set(Object.values(summonDefs).map((summon) => summon.defId));
const modelId = (actor: ArenaActor): string =>
  actor.side === "player" ? `hero:${actor.defId}` : summonIds.has(actor.defId) ? `summon:${actor.defId}` : actor.side === "ally" ? `ally:${actor.defId}` : actor.defId;
const alive = (actor: ArenaActor) => actor.hp > 0 && actor.state !== "dead";

export const createArena3D = (parent: HTMLElement, runner: ArenaRunner, options: Arena3DOptions): (() => void) => {
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); // lanza si no hay WebGL: se vuelve al 2D
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  parent.appendChild(renderer.domElement);

  const stage = runner.run.stage;
  const first = runner.state;
  const half = (first.depth ?? 0) / U;
  const length = first.width / U;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(46, 1, 0.5, 120);
  const lit = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const theme = buildScenery(scene, stage.id, length, half + 0.6, lit);
  scene.background = new THREE.Color(theme.sky);
  scene.fog = new THREE.Fog(theme.sky, 34, 68);
  scene.add(new THREE.HemisphereLight(theme.light[0], theme.light[1], theme.light[2]));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.2);
  sun.position.set(6, 12, 5);
  scene.add(sun);

  // barreras entre tramos de oleada (no en huidas ni en etapas de una sola oleada)
  const gates = stage.objective?.type === "escape" || stage.waves.length < 2 ? [] : stage.waves.slice(1).map((_, i) => wz((i + 1) * SEGMENT_PX));
  const barriers = createBarriers(scene, lit, gates, half);
  let exitGate: THREE.Mesh | undefined;
  if (stage.objective?.type === "escape") {
    exitGate = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 5, 0.4), flat(0x4ade80, 0.45));
    exitGate.position.set(0, 2.5, wz(stage.objective.exitX));
    scene.add(exitGate);
  }

  const fx = createFx(scene, still);
  const audio = new ArenaAudio();

  // --- entrada ---
  const held = new Set<Button>(), tapped = new Set<Button>(), keys = new Set<string>();
  let paused = false;
  const clearInput = () => { held.clear(); tapped.clear(); keys.clear(); };
  const setPaused = (on: boolean) => {
    if (runner.state.status !== "running" || paused === on) return;
    paused = on; clearInput();
    if (on) hud.paused(); else hud.hide();
  };
  const settings = useHudSettings.getState();
  const hud = createHud(parent, stage.name, {
    press: (b) => { held.add(b); tapped.add(b); },
    release: (b) => held.delete(b),
    pause: setPaused,
    exit: options.onExit,
  }, options.basicMode, settings.showHelp, settings.scale);

  const kd = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "escape" || k === "p") { e.preventDefault(); setPaused(!paused); return; }
    if (paused) return;
    if (KEYS[k] || k.startsWith("arrow") || "wasd".includes(k)) e.preventDefault();
    keys.add(k);
    if (KEYS[k] && !e.repeat) tapped.add(KEYS[k]);
  };
  const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const away = () => { setPaused(true); clearInput(); };
  const hidden = () => { if (document.hidden) away(); };
  addEventListener("keydown", kd); addEventListener("keyup", ku); addEventListener("blur", away);
  document.addEventListener("visibilitychange", hidden);

  const readInput = (): ArenaInput => {
    const axis = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
    const down = (b: Button) => held.has(b) || tapped.has(b) || [...keys].some((k) => KEYS[k] === b);
    const forward = hud.stick.x || hud.stick.z ? -hud.stick.z : axis("w", "arrowup") - axis("s", "arrowdown");
    const side = hud.stick.x || hud.stick.z ? hud.stick.x : axis("d", "arrowright") - axis("a", "arrowleft");
    const slot = (["s1", "s2", "s3", "s4"] as const).findIndex(down);
    return {
      left: forward < 0, right: forward > 0, moveX: forward, moveZ: side,
      jump: down("jump"), attack: down("attack"), dodge: down("dodge"), skillSlot: slot < 0 ? null : (slot as 0 | 1 | 2 | 3),
      devour: down("devour"), potionHp: down("hp"), potionMp: down("mp"), potionCure: down("cure"),
    };
  };

  // --- actores ---
  const discGeo = new THREE.CircleGeometry(1, 16); discGeo.rotateX(-Math.PI / 2);
  const discMat = flat(0x000000, 0.32, false);
  const allyRing = flat(0x4ade80, 0.7), heroRing = flat(0x38bdf8, 0.8);
  heroRing.depthTest = false; // tu aro se ve aunque te rodeen enemigos grandes
  const ringGeo = new THREE.RingGeometry(1.15, 1.35, 24); ringGeo.rotateX(-Math.PI / 2);
  const views = new Map<string, View>();
  const removeView = (view: View) => { scene.remove(view.shadow); view.model.dispose(); view.bar?.remove(); };
  const makeView = (actor: ArenaActor): View => {
    const model = buildModel(modelId(actor));
    scene.add(model.group);
    const radius = enemiesById[actor.defId]?.kind === "boss" ? 1.3 : 0.55;
    const shadow = new THREE.Mesh(discGeo, discMat);
    shadow.scale.setScalar(radius);
    if (actor.side !== "enemy") shadow.add(new THREE.Mesh(ringGeo, actor.side === "player" ? heroRing : allyRing));
    scene.add(shadow);
    let bar: HTMLDivElement | undefined;
    if (actor.side !== "player") {
      bar = document.createElement("div");
      bar.style.cssText = "position:absolute;left:0;top:0;width:46px;height:5px;background:#000b;border:1px solid #fff6";
      bar.innerHTML = `<i style="display:block;height:100%;background:${actor.side === "enemy" ? "#ef4444" : "#4ade80"}"></i>`;
      hud.fx.appendChild(bar);
    }
    return { model, shadow, bar, state: "idle", t: 0, px: actor.x, pz: zOf(actor), yaw: Math.PI, castT: 0, hurtT: 0, dead: 0 };
  };

  // --- avisos en el suelo, campos, proyectiles y restos ---
  const marks = new Map<string, { mesh: THREE.Object3D; seen: boolean }>();
  const dropMark = (object: THREE.Object3D) => {
    scene.remove(object);
    object.traverse((child) => { const mesh = child as THREE.Mesh; mesh.geometry?.dispose(); (mesh.material as THREE.Material | undefined)?.dispose(); });
  };
  // Devuelve la marca persistente `key` (creándola); las no vistas en un fotograma se eliminan.
  const mark = (key: string, make: () => THREE.Object3D) => {
    let entry = marks.get(key);
    if (!entry) { entry = { mesh: make(), seen: true }; marks.set(key, entry); scene.add(entry.mesh); }
    entry.seen = true;
    return entry.mesh as THREE.Mesh;
  };
  // Cápsula (línea con extremos redondos) o círculo en el suelo.
  const zoneMesh = (zone: Zone, material: THREE.Material) => {
    const dx = wx(zone.bz - zone.az), dz = wz(zone.bx - zone.ax), len = Math.hypot(dx, dz), r = zone.r / U;
    const group = new THREE.Mesh(lying(new THREE.CircleGeometry(r, 32), material, 0, 0).geometry, material);
    group.position.set(wx(zone.az), 0.09, wz(zone.ax));
    if (len > 0.01) {
      const end = new THREE.Mesh(group.geometry, material);
      end.position.set(dx, 0, dz);
      const body = lying(new THREE.PlaneGeometry(len, r * 2), material, dx / 2, dz / 2, 0);
      body.rotation.y = Math.atan2(-dz, dx);
      group.add(end, body);
    }
    return group;
  };
  const shotGeo = new THREE.IcosahedronGeometry(0.22, 1);
  const shots = new THREE.InstancedMesh(shotGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), 96);
  const corpseGeo = new THREE.TorusGeometry(0.45, 0.09, 5, 16); corpseGeo.rotateX(Math.PI / 2);
  const corpses = new THREE.InstancedMesh(corpseGeo, flat(0x9d7bff, 0.75), 64);
  for (const inst of [shots, corpses]) { inst.count = 0; inst.frustumCulled = false; scene.add(inst); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), color = new THREE.Color();

  // --- texto flotante y cámara ---
  const nums: { el: HTMLDivElement; p: THREE.Vector3; t: number }[] = [];
  const float = (x: number, y: number, z: number, text: string, css: string, size: number) => {
    const el = document.createElement("div");
    el.textContent = text;
    el.style.cssText = `position:absolute;transform:translate(-50%,-50%);white-space:nowrap;color:${css};font-size:${size}px;font-style:italic;font-weight:900;-webkit-text-stroke:1px #1a0b00`;
    hud.fx.appendChild(el);
    nums.push({ el, p: new THREE.Vector3(x + (Math.random() - 0.5) * 0.7, y, z), t: 0.8 });
  };
  const labels: HTMLDivElement[] = [];
  const arrow = document.createElement("div");
  arrow.style.cssText = "position:absolute;width:0;height:0;border-left:11px solid transparent;border-right:11px solid transparent;border-bottom:19px solid #ff4d5e;display:none";
  hud.fx.appendChild(arrow);

  const camPos = new THREE.Vector3(), look = new THREE.Vector3(), v3 = new THREE.Vector3();
  const project = (x: number, y: number, z: number) => {
    v3.set(x, y, z).project(cam);
    return { x: (v3.x * 0.5 + 0.5) * parent.clientWidth, y: (-v3.y * 0.5 + 0.5) * parent.clientHeight, front: v3.z < 1 };
  };
  const resize = () => {
    const w = parent.clientWidth || 960, h = parent.clientHeight || 540;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = w < h ? 72 : 46;
    cam.updateProjectionMatrix();
  };
  const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
  ro?.observe(parent); resize();

  let shake = 0, clockT = 0, wave = -1;
  let cooldowns: Record<string, number> = {};
  let corpseDefs: Record<string, string> = {};

  // Lanzamiento: firma de la habilidad + lo que hace cada parte (radio real del descriptor de combate).
  const onCast = (state: ArenaState, event: ArenaEvent, events: ArenaEvent[]) => {
    const actor = state.actors.find((candidate) => candidate.id === event.actorId);
    if (!actor) return;
    const x = wx(zOf(actor)), z = wz(actor.x), dir = heading(actor), fxx = dir.z, fzz = -dir.x, angle = Math.atan2(-fzz, fxx);
    const view = views.get(actor.id);
    if (view) view.castT = 0.8;
    if (event.skillId === "basic-bolt") { fx.burst(x + fxx, 1.1, z + fzz, 0x67e8f9, 6, 2.5); return; }
    if (event.skillId === "rally") { fx.ring(x, z, 4, BUFF_COLOR, 0.5, 0.5); return; }
    const visual = skillVisuals[event.skillId ?? ""];
    if (visual) {
      fx.signature(visual, x, z, fxx, fzz);
      if (!still && actor.side === "player") shake = Math.max(shake, visual.shake * 45);
    }
    const spec = actor.skills.find((skill) => skill.id === event.skillId);
    if (!spec) return;
    if (spec.kind === "buff") {
      for (const friend of spec.buffAllies ? state.actors.filter((other) => other.side !== "enemy" && alive(other)) : [actor]) fx.column(wx(zOf(friend)), wz(friend.x), 0.8, visual?.colors[0] ?? BUFF_COLOR, 0.7, 2.2);
    } else if (spec.kind === "summon") fx.column(x - fxx, z - fzz, 1, visual?.colors[0] ?? SUMMON_COLOR, 0.8, 3.5);
    for (const part of [spec as ArenaPart, ...(spec.extra ?? [])]) {
      const paint = visual?.colors[0] ?? elementColor(part.element);
      if (part.kind === "heal") {
        fx.column(x, z, 0.8, HEAL_COLOR, 0.8, 3);
        if (part.healAllies) fx.ring(x, z, (part.healRangePx ?? 300) / U, HEAL_COLOR, 0.6, 0.35);
      } else if (part.kind === "area" && !part.field) {
        const radius = part.rangePx / U;
        if (part.chain !== undefined) {
          let from = new THREE.Vector3(x, 1.2, z);
          for (const hit of events.filter((e) => e.type === "hit" && e.actorId === actor.id)) {
            const target = state.actors.find((candidate) => candidate.id === hit.targetId);
            if (!target) continue;
            const to = new THREE.Vector3(wx(zOf(target)), 1.2, wz(target.x));
            fx.beam(from, to, paint);
            from = to;
          }
        } else if (part.dashPx) {
          const back = new THREE.Vector3(x - fxx * part.dashPx / U, 1, z - fzz * part.dashPx / U);
          fx.beam(back, new THREE.Vector3(x, 1, z), paint, 0.45, 0.1, 0.35);
          fx.ring(x, z, radius, paint, 0.35, 0.6);
        } else if (part.arc === "front") fx.sector(x, z, radius, angle, Math.PI * 0.67, paint, 0.45);
        else fx.ring(x, z, radius, paint, 0.45, 0.65);
      }
    }
  };

  const onEvents = (state: ArenaState, events: ArenaEvent[]) => {
    for (const event of events) {
      const actor = state.actors.find((candidate) => candidate.id === event.actorId);
      if (event.type === "cast") onCast(state, event, events);
      else if (event.type === "summon" && actor) fx.ring(wx(zOf(actor)), wz(actor.x), 2.5, 0xa78bfa, 0.6, 0.6);
      else if (event.type === "howl" && actor) { for (const r of [3, 6, 9]) fx.ring(wx(zOf(actor)), wz(actor.x), r, 0x93c5fd, 0.3 + r * 0.06, 0.45); shake = Math.max(shake, 0.3); }
      else if (event.type === "potion" && actor) fx.column(wx(zOf(actor)), wz(actor.x), 0.7, potionsById[event.skillId ?? ""]?.kind === "mp" ? POTION_MP_COLOR : POTION_HP_COLOR, 0.8, 2.4);
      else if (event.type === "devour") {
        const player = state.actors.find((candidate) => candidate.side === "player");
        const corpse = previousCorpses.get(event.targetId ?? "");
        if (!player || !corpse) continue;
        const cx = wx(zOf(corpse)), cz = wz(corpse.x), px = wx(zOf(player)), pz = wz(player.x);
        for (let i = 0; i < (still ? 12 : 36); i++) {
          const life = 0.35 + Math.random() * 0.2, x = cx + Math.random() - 0.5, z = cz + Math.random() - 0.5;
          fx.parts.add(x, 0.3 + Math.random(), z, (px - x) / life, 0, (pz - z) / life, i % 2 ? 0x4fe3d6 : 0x8b5cf6, life, 2, 0);
        }
        fx.ring(cx, cz, 1.4, 0x4fe3d6, 0.5, 0.8, 24, -0.6);
        float(cx, 1.8, cz, "¡Devorado!", "#7ff3e8", 20);
      }
    }
    for (const popup of hitPopups(state, events)) {
      const target = state.actors.find((actor) => actor.id === popup.targetId)!;
      const x = wx(zOf(target)), z = wz(target.x);
      float(x, (views.get(target.id)?.model.height ?? 1.6) + 0.4, z, popup.text, popupColor(popup), popup.kind === "finisher" ? 26 : 18);
      fx.burst(x, 1, z, popup.kind === "hurt" ? 0xff5566 : elementColor(popup.element), popup.kind === "finisher" ? 14 : 6);
      const view = views.get(target.id);
      if (view) view.hurtT = 0.25;
      if (popup.shake) shake = Math.max(shake, popup.kind === "hurt" ? 0.25 : 0.12);
    }
  };

  const previousCorpses = new Map<string, { x: number; z?: number }>();

  let raf = 0, last = performance.now();
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const elapsed = Math.min(now - last, 300);
    last = now;
    const real = Math.min(elapsed / 1000, 0.05);
    const dt = paused ? 0 : real;
    clockT += dt;

    const input = readInput();
    const before = runner.state.timeMs;
    const state = paused ? runner.state : runner.tick(elapsed, input);
    const events = paused ? [] : runner.events;
    if (state.timeMs !== before) tapped.clear(); // un toque corto no se pierde si el fotograma no llegó a simular
    if (!paused) audio.feed(state, events, input);
    const player = state.actors.find((actor) => actor.side === "player")!;

    onEvents(state, events);
    for (const corpse of state.corpses) previousCorpses.set(corpse.id, corpse);

    // actores
    const seen = new Set<string>();
    for (const actor of state.actors) {
      let view = views.get(actor.id);
      const dead = !alive(actor);
      if (!view) {
        if (dead) continue;
        view = makeView(actor);
        views.set(actor.id, view);
        fx.burst(wx(zOf(actor)), 0.5, wz(actor.x), actor.side === "enemy" ? 0xa78bfa : 0x67e8f9, 10, 3);
      }
      seen.add(actor.id);
      const x = wx(zOf(actor)), z = wz(actor.x), y = Math.max(0, (state.floorY - actor.y) / U);
      const moved = Math.hypot(actor.x - view.px, zOf(actor) - view.pz);
      view.px = actor.x; view.pz = zOf(actor);
      view.castT -= dt; view.hurtT -= dt;
      view.dead = dead ? view.dead + dt : 0;
      const next: ModelState = dead ? "die" : actor.state === "dodge" ? "dodge" : actor.state === "attack" ? "attack"
        : view.castT > 0 ? "cast" : view.hurtT > 0 ? "hurt" : moved > 0.3 || (view.state === "walk" && dt === 0) ? "walk" : "idle";
      if (next !== view.state) { view.state = next; view.t = 0; } else view.t += dt;
      view.model.animate({ state: view.state, t: view.t });
      const dir = heading(actor);
      let turn = Math.atan2(dir.z, -dir.x) - view.yaw;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      view.yaw += turn * Math.min(1, dt * 16);
      view.model.group.position.set(x, y, z);
      view.model.group.rotation.y = view.yaw;
      view.model.group.visible = actor.side === "player" || view.dead < 1.3;
      view.shadow.position.set(x, 0.05, z);
      view.shadow.visible = !dead;
      if (view.bar) {
        const at = project(x, y + view.model.height + 0.3, z);
        view.bar.style.display = !dead && at.front ? "" : "none";
        view.bar.style.transform = `translate(${at.x - 23}px,${at.y}px)`;
        (view.bar.firstElementChild as HTMLElement).style.width = `${Math.max(0, actor.hp / actor.maxHp) * 100}%`;
      }
      if (dead) continue;

      // avisos de ataque
      if (actor.buffs.some((buff) => buff.multiplier > 1 || buff.reflect) && actor.side === "player") {
        const aura = mark("aura", () => lying(new THREE.RingGeometry(0.85, 1, 24), flat(0xfbbf24, 0.6), 0, 0));
        aura.position.set(x, 0.11, z);
      }
      if (actor.side !== "enemy") continue;
      const def = arenaEnemyDefs[actor.defId];
      const pulse = still ? 0.35 : 0.3 + 0.14 * Math.sin(clockT * 14);
      const zone = actor.flags.gWinding ? zoneOf(actor) : undefined;
      if (zone) {
        const mesh = mark(`zone-${actor.id}-${zone.bx}-${zone.bz}`, () => zoneMesh(zone, flat(0xff2d2d, 0.35, false)));
        (mesh.material as THREE.MeshBasicMaterial).opacity = pulse;
      }
      const slam = actor.flags.slam ? actor.skills.find((spec) => spec.id.endsWith("-slam")) : undefined;
      if (slam) mark(`slam-${actor.id}`, () => zoneMesh({ ax: actor.x, az: zOf(actor), bx: actor.x, bz: zOf(actor), r: slam.rangePx }, flat(0xff2d2d, 0.32, false)));
      if (actor.flags.winding) {
        const mesh = mark(`wind-${actor.id}`, () => lying(new THREE.RingGeometry(0.3, (def?.attackRange ?? 70) / U, 20, 1, -1, 2), flat(0xff2d2d, 0.45, false), 0, 0));
        mesh.position.set(x, 0.09, z); mesh.rotation.y = Math.atan2(dir.x, dir.z);
        (mesh.material as THREE.MeshBasicMaterial).opacity = pulse + 0.1;
      }
      if (def?.charge && (actor.cooldownsMs["charge-run"] ?? 0) > def.charge.runMs) {
        const mesh = mark(`charge-${actor.id}`, () => lying(new THREE.PlaneGeometry(1, 0.9).translate(0.5, 0, 0), flat(0xff2d2d, 0.4, false), 0, 0));
        mesh.position.set(x, 0.09, z); mesh.rotation.y = Math.atan2(-(wz(player.x) - z), wx(zOf(player)) - x);
        mesh.scale.x = dist(actor, player) / U;
      }
      if (actor.flags.comboRun && def?.combos) {
        const steps = def.combos[actor.perks.cIdx]?.steps ?? [];
        if (view.bar) view.bar.dataset.combo = `${actor.perks.cStep}/${steps.length}`;
      }
    }
    for (const [id, view] of views) if (!seen.has(id)) { removeView(view); views.delete(id); }

    // campos y auras persistentes
    for (const field of state.fields ?? []) {
      const tone = visualOfProjectile(field.id)?.colors[0] ?? elementColor(field.element);
      const mesh = mark(field.id, () => {
        const disc = lying(new THREE.CircleGeometry(field.rangePx / U, 40), flat(tone, 0.22), 0, 0);
        disc.add(new THREE.Mesh(new THREE.RingGeometry(field.rangePx / U - 0.18, field.rangePx / U, 40).rotateX(-Math.PI / 2), flat(tone, 0.8)));
        return disc;
      });
      mesh.position.set(wx(zOf(field)), 0.08, wz(field.x));
      (mesh.material as THREE.MeshBasicMaterial).opacity = still ? 0.22 : 0.18 + 0.1 * Math.sin(clockT * 8);
      if (!still && dt > 0 && Math.random() < 0.6) fx.parts.add(wx(zOf(field)) + (Math.random() - 0.5) * field.rangePx / U * 1.6, 0.1, wz(field.x) + (Math.random() - 0.5) * field.rangePx / U * 1.6, 0, 2.5, 0, tone, 0.6, 1.3, 0);
    }
    for (const [key, entry] of marks) {
      if (!entry.seen) { dropMark(entry.mesh); marks.delete(key); }
      else entry.seen = false;
    }

    // proyectiles
    let n = 0;
    for (const shot of state.projectiles.slice(0, 96)) {
      const visual = visualOfProjectile(shot.id);
      const tone = visual?.colors[0] ?? elementColor(shot.element);
      const x = wx(zOf(shot)), z = wz(shot.x), y = 1 + Math.max(0, (state.floorY - shot.y) / U);
      s.setScalar(shot.hitPx || shot.blastPx ? 1.8 : visual ? 1.35 : 1);
      shots.setMatrixAt(n, m.compose(p.set(x, y, z), q, s));
      shots.setColorAt(n++, color.set(tone));
      if (dt > 0) fx.parts.add(x, y, z, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5, visual && Math.random() < 0.5 ? visual.colors[1] : tone, 0.22, 1.6, 0);
    }
    shots.count = n; shots.instanceMatrix.needsUpdate = true;
    if (shots.instanceColor) shots.instanceColor.needsUpdate = true;
    n = 0;
    for (const corpse of state.corpses.slice(0, 64)) {
      s.setScalar(1 + (still ? 0 : 0.12 * Math.sin(clockT * 5 + n)));
      corpses.setMatrixAt(n++, m.compose(p.set(wx(zOf(corpse)), 0.15, wz(corpse.x)), q, s));
    }
    corpses.count = n; corpses.instanceMatrix.needsUpdate = true;

    fx.tick(dt);
    barriers.meshes.forEach((barrier, i) => {
      if (i < runner.run.waveIndex) {
        barrier.scale.y = Math.max(0, barrier.scale.y - real * (still ? 100 : 1.5));
        barrier.position.y = 1.3 * barrier.scale.y;
        barrier.visible = barrier.scale.y > 0;
      } else (barrier.material as THREE.MeshBasicMaterial).opacity = still ? 0.9 : 0.8 + Math.sin(clockT * 3 + i) * 0.2;
    });

    // cámara en tercera persona: detrás y arriba, algo más alejada que la demo
    const hx = wx(zOf(player)), hz = wz(player.x);
    v3.set(hx * 0.55, 12.5, hz + 11.5);
    if (camPos.lengthSq() === 0) camPos.copy(v3);
    camPos.lerp(v3, still ? 1 : Math.min(1, real * 6));
    shake = Math.max(0, shake - real * 1.6);
    const jitter = still || paused ? 0 : Math.min(0.6, shake) * 0.5;
    cam.position.set(camPos.x + (Math.random() - 0.5) * jitter, camPos.y + (Math.random() - 0.5) * jitter, camPos.z);
    cam.lookAt(look.set(camPos.x, 0.4, camPos.z - 16));
    cam.updateMatrixWorld();

    for (let i = nums.length - 1; i >= 0; i--) {
      const num = nums[i];
      num.t -= dt;
      if (num.t <= 0) { num.el.remove(); nums.splice(i, 1); continue; }
      if (!still) num.p.y += dt * 1.6;
      const at = project(num.p.x, num.p.y, num.p.z);
      num.el.style.left = `${at.x}px`; num.el.style.top = `${at.y}px`; num.el.style.opacity = String(Math.min(1, num.t * 3));
    }

    // Gran Sabio: etiquetas de análisis sobre cada enemigo (mismo orden que analysisLabels: por x)
    const texts = analysisLabels(state);
    const foes = state.actors.filter((actor) => actor.side === "enemy" && alive(actor)).sort((a, b) => a.x - b.x);
    for (let i = 0; i < Math.max(texts.length, labels.length); i++) {
      let label = labels[i];
      if (!label) {
        label = labels[i] = document.createElement("div");
        label.style.cssText = "position:absolute;left:0;top:0;white-space:nowrap;font-size:11px;color:#fde68a";
        hud.fx.appendChild(label);
      }
      const foe = foes[i];
      if (!texts[i] || !foe) { label.style.display = "none"; continue; }
      const at = project(wx(zOf(foe)), (views.get(foe.id)?.model.height ?? 1.6) + 0.75, wz(foe.x));
      label.textContent = texts[i].text;
      label.style.display = at.front ? "" : "none";
      label.style.transform = `translate(-50%,-100%) translate(${at.x}px,${at.y}px)`;
    }

    // peligro y flecha hacia el enemigo vivo más cercano fuera de la vista
    const danger = state.actors.some((actor) => {
      if (actor.side !== "enemy" || !alive(actor)) return false;
      const zone = actor.flags.gWinding ? zoneOf(actor) : undefined;
      if (zone) return inZone(player, zone);
      const slam = actor.flags.slam ? actor.skills.find((spec) => spec.id.endsWith("-slam")) : undefined;
      return Boolean(slam) && dist(actor, player) <= slam!.rangePx;
    });
    const offscreen = (actor: ArenaActor) => { const at = project(wx(zOf(actor)), 1, wz(actor.x)); return !at.front || at.x < 0 || at.y < 0 || at.x > parent.clientWidth || at.y > parent.clientHeight; };
    const living = state.actors.filter((actor) => actor.side === "enemy" && alive(actor)).sort((a, b) => dist(a, player) - dist(b, player));
    const lost = living.find(offscreen);
    const exit = stage.objective?.type === "escape" ? stage.objective.exitX : undefined;
    const goal = exit !== undefined ? { x: exit, z: zOf(player) } : lost && (living.every(offscreen) || lost.flags.gWinding) ? lost : undefined;
    arrow.style.display = goal && state.status === "running" ? "block" : "none";
    if (goal) {
      const a = Math.atan2(zOf(goal) - zOf(player), goal.x - player.x), c = project(hx, 1, hz), r = Math.min(parent.clientWidth, parent.clientHeight) * 0.24;
      arrow.style.left = `${c.x + Math.sin(a) * r - 11}px`; arrow.style.top = `${c.y - Math.cos(a) * r - 9}px`;
      arrow.style.transform = `rotate(${a}rad)`;
      arrow.style.borderBottomColor = exit !== undefined ? "#4ade80" : "#ff4d5e";
    }

    if (runner.run.waveIndex !== wave) {
      wave = runner.run.waveIndex;
      const def = enemiesById[stage.waves[wave].enemyId];
      if (wave > 0 || def.kind === "boss") hud.banner(def.kind === "boss" ? `¡${def.name}!` : `¡Camino abierto! Oleada ${wave + 1}: ${def.name}`, 2.4);
    }
    if (state.status !== "running") hud.banner(state.status === "won" ? "¡Victoria!" : "Derrota", 9);
    const names = options.allyNames ?? {};
    hud.log([...eventLines(state, events, names, corpseDefs), ...rechargedSkills(cooldowns, player).map((name) => `${name} lista`)]);
    cooldowns = { ...player.cooldownsMs };
    corpseDefs = Object.fromEntries(state.corpses.map((corpse) => [corpse.id, corpse.defId]));
    const objective = objectiveLabel(runner.run);
    hud.update(state, dt, {
      waveText: [stage.waves.length > 1 ? `Oleada ${wave + 1}/${stage.waves.length}` : "", objective.replace(/(\d+) px/, (_, px) => `${Math.ceil(Number(px) / U)} m`)].filter(Boolean).join(" · "),
      boss: bossBar(state), allies: allyRows(state, names), potions: runner.potions, danger: danger && state.status === "running",
    });
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);
  // solo en desarrollo: inspeccionar (y manejar) la pelea desde la consola
  if (import.meta.env.DEV) (window as unknown as { __arena3d?: unknown }).__arena3d = { runner, renderer };

  return () => {
    cancelAnimationFrame(raf); ro?.disconnect();
    removeEventListener("keydown", kd); removeEventListener("keyup", ku); removeEventListener("blur", away);
    document.removeEventListener("visibilitychange", hidden);
    audio.dispose();
    for (const view of views.values()) removeView(view);
    views.clear();
    for (const entry of marks.values()) dropMark(entry.mesh);
    marks.clear();
    fx.dispose();
    scene.traverse((object) => { const mesh = object as THREE.Mesh; mesh.geometry?.dispose(); (mesh.material as THREE.Material | undefined)?.dispose(); if (object instanceof THREE.InstancedMesh) object.dispose(); });
    for (const thing of [discGeo, discMat, ringGeo, allyRing, heroRing, lit, barriers.fade]) thing.dispose();
    renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); hud.el.remove();
    if (import.meta.env.DEV) delete (window as unknown as { __arena3d?: unknown }).__arena3d;
  };
};
