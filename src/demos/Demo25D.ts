import Phaser from "phaser";
import { drawShape, type ShapeKind } from "../arena/shapes";
import { aoe, depthScale, enemyAI, enemyStrike, laneOf, makeActor, meleeArc, moveActor, separate, startDodge, tickTimers, type Actor, type Bounds } from "./logic";

const W = 960, H = 540, HORIZON = 210, LANES = 5, PX = 70; // PX = píxeles por unidad de mundo
const B: Bounds = { minX: -9, maxX: 9, minZ: 0, maxZ: 4 };
const SHAPE: Record<string, [ShapeKind, number, number]> = { slime: ["slime", 0x38bdf8, 70], goblin: ["goblin", 0x65a30d, 78], wolf: ["wolf", 0x94a3b8, 70], orc: ["orc", 0x9a3412, 120] };

interface Fx { x: number; z: number; t: number; max: number; r: number; color: number }
interface Pop { x: number; z: number; t: number; text: Phaser.GameObjects.Text }

class Scene25 extends Phaser.Scene {
  private g!: Phaser.GameObjects.Graphics;
  private player = makeActor(0, "slime", 0, 2, { hp: 120, maxHp: 120, speed: 4, dmg: 12, range: 1.6 });
  private enemies: Actor[] = [];
  private fx: Fx[] = [];
  private pops: Pop[] = [];
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private cd = [0, 0];
  private camX = 0;
  private hud!: Phaser.GameObjects.Text;

  create() {
    this.g = this.add.graphics();
    this.hud = this.add.text(12, 10, "", { fontSize: "14px", color: "#fff", fontFamily: "monospace" }).setDepth(1000);
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard!.addKeys({ w: K.W, a: K.A, s: K.S, d: K.D, up: K.UP, left: K.LEFT, down: K.DOWN, right: K.RIGHT, atk: K.J, atk2: K.SPACE, dodge: K.K, dodge2: K.SHIFT, s1: K.ONE, s2: K.TWO, r: K.R }) as typeof this.keys;
    this.spawn();
  }

  private spawn() {
    this.player = makeActor(0, "slime", 0, 2, { hp: 120, maxHp: 120, speed: 4, dmg: 12, range: 1.6 });
    this.enemies = [
      makeActor(1, "goblin", 5, 1, { hp: 40, maxHp: 40, speed: 2.2, dmg: 8 }),
      makeActor(2, "goblin", 6, 3, { hp: 40, maxHp: 40, speed: 2.2, dmg: 8 }),
      makeActor(3, "wolf", -6, 2, { hp: 55, maxHp: 55, speed: 3.4, dmg: 10, range: 1.3 }),
      makeActor(4, "orc", 8, 2, { hp: 160, maxHp: 160, speed: 1.4, dmg: 22, r: 0.7, range: 1.8 }),
    ];
  }

  // Proyección: x mundo -> pantalla, z -> fila de profundidad
  private proj(x: number, z: number) {
    const s = depthScale(z, B), t = (z - B.minZ) / (B.maxZ - B.minZ);
    return { sx: W / 2 + (x - this.camX) * PX * s, sy: HORIZON + 70 + t * (H - HORIZON - 110), s };
  }

  private pop(x: number, z: number, text: string, color: string) {
    this.pops.push({ x, z, t: 0.8, text: this.add.text(0, 0, text, { fontSize: "18px", color, fontStyle: "bold", stroke: "#000", strokeThickness: 3 }).setDepth(900) });
  }
  private hit(hits: { id: number; dmg: number }[]) {
    for (const h of hits) { const e = this.enemies.find((a) => a.id === h.id); if (e) this.pop(e.x, e.z, String(h.dmg), "#fde047"); }
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  update(_: number, ms: number) {
    const dt = Math.min(ms / 1000, 0.05), k = this.keys, p = this.player;
    tickTimers(p, dt); this.cd = this.cd.map((c) => Math.max(0, c - dt));
    const dx = (k.d.isDown || k.right.isDown ? 1 : 0) - (k.a.isDown || k.left.isDown ? 1 : 0);
    const dz = (k.s.isDown || k.down.isDown ? 1 : 0) - (k.w.isDown || k.up.isDown ? 1 : 0);
    if (p.hp > 0) {
      if (Phaser.Input.Keyboard.JustDown(k.dodge) || Phaser.Input.Keyboard.JustDown(k.dodge2)) startDodge(p, dx || p.faceX, dz);
      moveActor(p, p.dodgeT > 0 ? p.faceX : dx, p.dodgeT > 0 ? p.faceZ : dz, dt, B, p.dodgeT > 0 ? 2.8 : 1);
      if (Phaser.Input.Keyboard.JustDown(k.atk) || Phaser.Input.Keyboard.JustDown(k.atk2)) { this.hit(meleeArc(p, this.enemies)); this.fx.push({ x: p.x + p.faceX, z: p.z + p.faceZ, t: 0.2, max: 0.2, r: 1.2, color: 0xffffff }); }
      if (Phaser.Input.Keyboard.JustDown(k.s1) && this.cd[0] <= 0) { this.cd[0] = 4; this.hit(aoe(p.x, p.z, 3, p.dmg * 2, this.enemies)); this.fx.push({ x: p.x, z: p.z, t: 0.5, max: 0.5, r: 3, color: 0x38bdf8 }); }
      if (Phaser.Input.Keyboard.JustDown(k.s2) && this.cd[1] <= 0) { this.cd[1] = 6; p.x = Math.max(B.minX, Math.min(B.maxX, p.x + p.faceX * 3)); this.hit(aoe(p.x, p.z, 2, p.dmg * 3, this.enemies)); this.fx.push({ x: p.x, z: p.z, t: 0.4, max: 0.4, r: 2, color: 0xf97316 }); }
    } else if (Phaser.Input.Keyboard.JustDown(k.r)) this.spawn();
    for (const e of this.enemies) {
      tickTimers(e, dt);
      const ai = enemyAI(e, p);
      moveActor(e, ai.dx, ai.dz, dt, B);
      if (ai.attack) { const d = enemyStrike(e, p); if (d) this.pop(p.x, p.z, String(d), "#f87171"); }
      for (const o of this.enemies) if (o !== e) separate(e, o);
      separate(e, p);
    }
    this.camX += (p.x - this.camX) * Math.min(1, dt * 5);
    this.draw(dt);
  }

  private draw(dt: number) {
    const g = this.g, p = this.player;
    g.clear();
    g.fillGradientStyle(0x1e3a8a, 0x1e3a8a, 0xfbbf24, 0xfbbf24, 1).fillRect(0, 0, W, HORIZON + 40);
    // parallax: montañas (0.15) y árboles (0.4)
    g.fillStyle(0x334155, 1);
    for (let i = -2; i < 12; i++) { const bx = i * 220 - ((this.camX * PX * 0.15) % 220); g.fillTriangle(bx, HORIZON + 40, bx + 110, HORIZON - 70, bx + 220, HORIZON + 40); }
    g.fillStyle(0x14532d, 1);
    for (let i = -2; i < 20; i++) { const bx = i * 120 - ((this.camX * PX * 0.4) % 120); g.fillTriangle(bx, HORIZON + 50, bx + 30, HORIZON - 20, bx + 60, HORIZON + 50); }
    // suelo por carriles
    for (let l = 0; l < LANES; l++) {
      const y0 = HORIZON + 40 + (l / LANES) * (H - HORIZON - 40), y1 = HORIZON + 40 + ((l + 1) / LANES) * (H - HORIZON - 40);
      g.fillStyle(l % 2 ? 0x3f6212 : 0x4d7c0f, 1).fillRect(0, y0, W, y1 - y0);
    }
    // actores ordenados por z (pintor), con sombra
    const all = [p, ...this.enemies].sort((a, b) => a.z - b.z);
    for (const a of all) {
      const { sx, sy, s } = this.proj(a.x, a.z), [kind, color, h0] = SHAPE[a.kind];
      g.fillStyle(0x000000, 0.35).fillEllipse(sx, sy, 60 * s * (a.r * 2), 14 * s);
      if (a.hp <= 0) continue;
      const face = a.faceX >= 0 ? 1 : -1, alpha = a.dodgeT > 0 ? 0.4 : 1;
      g.setAlpha(alpha);
      drawShape(g, kind, sx, sy - (a.dodgeT > 0 ? 6 : 0), h0 * s, h0 * s, a.hurtT > 0 ? 0xffffff : color, face);
      g.setAlpha(1);
      if (a !== p) g.fillStyle(0x000000, 0.7).fillRect(sx - 25 * s, sy - h0 * s - 14, 50 * s, 6).fillStyle(0xef4444, 1).fillRect(sx - 25 * s, sy - h0 * s - 14, 50 * s * (a.hp / a.maxHp), 6);
    }
    for (const f of this.fx) {
      f.t -= dt; const { sx, sy, s } = this.proj(f.x, f.z), k = 1 - f.t / f.max;
      g.lineStyle(4, f.color, 1 - k).strokeEllipse(sx, sy - 20 * s, f.r * PX * s * 2 * k, f.r * PX * s * k);
    }
    this.fx = this.fx.filter((f) => f.t > 0);
    for (const q of this.pops) { q.t -= dt; const { sx, sy, s } = this.proj(q.x, q.z); q.text.setPosition(sx - 8, sy - 110 * s - (0.8 - q.t) * 50).setAlpha(Math.min(1, q.t * 3)); if (q.t <= 0) q.text.destroy(); }
    this.pops = this.pops.filter((q) => q.t > 0);
    // HUD
    const lane = laneOf(p.z, B, LANES) + 1;
    g.fillStyle(0x000000, 0.6).fillRect(10, 32, 204, 14).fillStyle(0x22c55e, 1).fillRect(12, 34, 200 * (p.hp / p.maxHp), 10);
    this.hud.setText(p.hp <= 0 ? "Derrotado - R reinicia" : this.enemies.length ? `Carril ${lane}/${LANES}  [1] Onda ${this.cd[0] > 0 ? this.cd[0].toFixed(1) : "OK"}  [2] Embestida ${this.cd[1] > 0 ? this.cd[1].toFixed(1) : "OK"}` : "Victoria - R reinicia").setY(10);
    if (!this.enemies.length && Phaser.Input.Keyboard.JustDown(this.keys.r)) this.spawn();
  }
}

export const createDemo25D = (parent: HTMLElement) => {
  const game = new Phaser.Game({ type: Phaser.AUTO, parent, width: W, height: H, scene: Scene25, backgroundColor: "#0f172a", scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH } });
  return () => game.destroy(true);
};
