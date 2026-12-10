import Phaser from "phaser";
import { arenaEnemyDefs } from "../data/arenaEnemies";
import { analysisLabels, hitPopups, skillName } from "./hud";
import { POTION_LIMIT_PER_FIGHT } from "../data/potions";
import { canDevour } from "./outcome";
import { readKeyboard } from "./input";
import type { ArenaRunner } from "./runner";
import { summonShapeByDefId } from "./summons";
import { elementColor, slashFor, slashPoints, vfxForEvents, type Vfx } from "./vfx";
import { allyShape, playerShape } from "./actorShapes";
import { drawShape, type ShapeKind } from "./shapes";
import type { ArenaActor } from "./types";

export const VIEW_W = 960;
export const VIEW_H = 540;
const KEY_NAMES = ["A", "D", "W", "J", "K", "L", "Q", "E", "LEFT", "RIGHT", "UP", "SPACE", "ONE", "TWO", "THREE", "FOUR"];

const potionLine = (potions: ArenaRunner["potions"], player: ArenaActor): string => {
  if (!potions) return "";
  const cooldown = Math.ceil((player.cooldownsMs.potion ?? 0) / 1000);
  const left = Math.max(0, POTION_LIMIT_PER_FIGHT - (player.perks.potionsUsed ?? 0));
  return `Q: pociones x${potions.count("hp")} · E: maná x${potions.count("mp")} · quedan ${left}/${POTION_LIMIT_PER_FIGHT}${cooldown > 0 ? ` (${cooldown}s)` : ""}`;
};

const toColor = (css: string): number => Number.parseInt(css.replace("#", ""), 16);

export class ArenaScene extends Phaser.Scene {
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private graphics!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private labels: Phaser.GameObjects.Text[] = [];
  private flashUntil = new Map<string, number>();
  private effects: (Vfx & { t0: number })[] = [];

  constructor(private readonly runner: ArenaRunner, private readonly stageName: string) {
    super("arena");
  }

  create(): void {
    const keyboard = this.input.keyboard;
    if (keyboard) {
      this.keys = keyboard.addKeys(KEY_NAMES.join(",")) as Record<string, Phaser.Input.Keyboard.Key>;
    }
    this.graphics = this.add.graphics();
    this.hud = this.add.text(12, 10, "", { fontFamily: "monospace", fontSize: "14px", color: "#e2e8f0" }).setScrollFactor(0).setDepth(10);
    this.banner = this.add.text(VIEW_W / 2, 90, this.stageName, { fontFamily: "monospace", fontSize: "22px", color: "#fbbf24" })
      .setOrigin(0.5).setScrollFactor(0).setDepth(10);
    this.time.delayedCall(2500, () => this.banner.setText(""));
  }

  update(_time: number, delta: number): void {
    const input = readKeyboard((name) => Boolean(this.keys[name]?.isDown));
    const state = this.runner.tick(delta, input);
    const player = state.actors.find((actor) => actor.side === "player");
    this.cameras.main.scrollX = Math.min(Math.max(0, (player?.x ?? 0) - VIEW_W / 2), Math.max(0, state.width - VIEW_W));

    const g = this.graphics;
    g.clear();
    g.fillStyle(0x1e293b, 1).fillRect(0, state.floorY, state.width, VIEW_H - state.floorY);
    g.lineStyle(2, 0x475569, 1).lineBetween(0, state.floorY, state.width, state.floorY);

    for (const corpse of state.corpses) {
      g.fillStyle(0x64748b, 0.8).fillEllipse(corpse.x, state.floorY - 6, 36, 10);
    }
    for (const actor of state.actors) this.drawActor(actor);
    for (const projectile of state.projectiles) {
      const color = elementColor(projectile.element);
      const dir = projectile.vx >= 0 ? -1 : 1;
      for (let i = 3; i >= 1; i--) g.fillStyle(color, 0.18 * (4 - i)).fillCircle(projectile.x + dir * i * 12, projectile.y - 28, 9 - i * 1.5);
      g.fillStyle(0xffffff, 0.9).fillCircle(projectile.x, projectile.y - 28, 4).fillStyle(color, 0.8).fillCircle(projectile.x, projectile.y - 28, 9);
    }
    for (const effect of vfxForEvents(state, this.runner.events)) this.effects.push({ ...effect, t0: this.time.now });
    this.effects = this.effects.filter((effect) => this.time.now - effect.t0 < effect.durationMs);
    for (const effect of this.effects) this.drawEffect(effect, g);

    for (const popup of hitPopups(state, this.runner.events)) {
      this.flashUntil.set(popup.targetId, this.time.now + 90);
      const color = popup.kind === "hurt" ? "#f87171" : popup.kind === "finisher" ? "#fb923c" : "#f8fafc";
      const text = this.add.text(popup.x, popup.y, popup.text, { fontFamily: "monospace", fontSize: popup.kind === "finisher" ? "24px" : "16px", color, stroke: "#0f172a", strokeThickness: 3 }).setOrigin(0.5).setDepth(11);
      this.tweens.add({ targets: text, y: popup.y - 36, alpha: 0, duration: 650, ease: "Cubic.easeOut", onComplete: () => text.destroy() });
      if (popup.shake) this.cameras.main.shake(popup.kind === "hurt" ? 120 : 70, popup.kind === "hurt" ? 0.006 : 0.003);
    }

    const labels = analysisLabels(state);
    labels.forEach((label, index) => {
      const text = (this.labels[index] ??= this.add.text(0, 0, "", { fontFamily: "monospace", fontSize: "12px", color: "#fde68a" }).setOrigin(0.5, 1).setDepth(9));
      text.setText(label.text).setPosition(label.x, label.y - 84).setVisible(true);
    });
    this.labels.slice(labels.length).forEach((text) => text.setVisible(false));

    if (player) {
      const cooldowns = player.skills.map((skill, index) => {
        const left = Math.ceil((player.cooldownsMs[skill.id] ?? 0) / 1000);
        return `${index + 1}:${skillName(skill.id)}${left > 0 ? ` (${left}s)` : ""}`;
      });
      this.hud.setText([
        `HP ${Math.ceil(player.hp)}/${Math.ceil(player.maxHp)}   MP ${Math.floor(player.mp)}/${Math.floor(player.maxMp)}`,
        cooldowns.join("  ") || "Sin habilidades activas",
        player.comboStep > 0 && (player.state === "attack" || player.comboMs > 0) ? `Combo ${player.comboStep + 1}/3` : "",
        potionLine(this.runner.potions, player),
        `A/D mover · W/Espacio saltar · J atacar · K esquivar · 1-4 habilidades${canDevour() ? " · L devorar" : ""}`,
      ]);
    }
    if (state.status !== "running") {
      this.banner.setText(state.status === "won" ? "¡Victoria!" : "Derrota");
    }
  }

  private drawEffect(effect: Vfx & { t0: number }, g: Phaser.GameObjects.Graphics): void {
    const p = Math.min(1, (this.time.now - effect.t0) / effect.durationMs);
    const alpha = 1 - p;
    if (effect.kind === "vortex") {
      // Depredador: un agujero negro se traga los restos y una estela de energía vuelve hacia ti.
      const shrink = 1 - p * 0.8;
      g.fillStyle(0x020617, 0.95 * Math.min(1, alpha * 2)).fillEllipse(effect.x, effect.y, effect.radius * 1.6 * shrink, effect.radius * 0.7 * shrink);
      for (let arm = 0; arm < 3; arm++) {
        g.lineStyle(3, effect.color, 0.85 * alpha);
        let prev: { x: number; y: number } | null = null;
        for (let i = 0; i <= 10; i++) {
          const r = effect.radius * shrink * (1 - i / 10);
          const a = arm * 2.094 + p * 9 + i * 0.55;
          const point = { x: effect.x + Math.cos(a) * r, y: effect.y - 8 + Math.sin(a) * r * 0.45 };
          if (prev) g.lineBetween(prev.x, prev.y, point.x, point.y);
          prev = point;
        }
      }
      const tx = effect.tx ?? effect.x;
      const ty = effect.ty ?? effect.y;
      for (let i = 0; i < 7; i++) {
        const t = Math.min(1, Math.max(0, p * 1.4 - i * 0.07));
        if (t <= 0 || t >= 1) continue;
        const curve = Math.sin(t * Math.PI) * 40;
        g.fillStyle(i % 2 ? 0xc4b5fd : 0xa78bfa, 1 - t * 0.5).fillCircle(effect.x + (tx - effect.x) * t, effect.y - 8 + (ty - effect.y) * t - curve, 5 - t * 3);
      }
      return;
    }
    if (effect.kind === "ring") g.lineStyle(2 + 5 * alpha, effect.color, alpha).strokeCircle(effect.x, effect.y, effect.radius * (0.35 + 0.65 * p));
    else if (effect.kind === "burst") {
      g.fillStyle(effect.color, alpha * 0.8).fillCircle(effect.x, effect.y, effect.radius * (0.4 + p));
      g.lineStyle(2, 0xffffff, alpha);
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; g.lineBetween(effect.x + Math.cos(a) * effect.radius * p, effect.y + Math.sin(a) * effect.radius * p, effect.x + Math.cos(a) * effect.radius * (0.6 + p), effect.y + Math.sin(a) * effect.radius * (0.6 + p)); }
    } else if (effect.kind === "column") {
      g.fillStyle(effect.color, alpha * 0.35).fillRect(effect.x - effect.radius / 2, effect.y - 110 - 30 * p, effect.radius, 110);
      for (let i = 0; i < 4; i++) g.fillStyle(effect.color, alpha).fillCircle(effect.x - 18 + i * 12, effect.y - 20 - p * 90 - (i % 2) * 14, 3);
    } else g.lineStyle(3, effect.color, alpha).strokeEllipse(effect.x, effect.y, effect.radius * (1 + 0.5 * p), effect.radius * 1.6 * (1 + 0.3 * p));
  }

  private drawActor(actor: ArenaActor): void {
    const g = this.graphics;
    const def = arenaEnemyDefs[actor.defId];
    const dead = actor.hp <= 0 || actor.state === "dead";
    if (dead && actor.side === "enemy") return;

    const shape = def?.shape ?? summonShapeByDefId(actor.defId) ?? (actor.side === "player" ? playerShape(actor.defId) : allyShape(actor.defId)) ?? { kind: "biped" as ShapeKind, color: actor.side === "player" ? "#38bdf8" : "#4ade80", w: 38, h: 58 };
    const dodging = actor.state === "dodge";
    drawShape(g, shape.kind as ShapeKind, actor.x, actor.y, shape.w, shape.h, toColor(shape.color), actor.facing);
    if (actor.buffs.length > 0) g.lineStyle(2, 0xfbbf24, 0.5 + 0.3 * Math.sin(this.time.now / 150)).strokeEllipse(actor.x, actor.y - shape.h / 2, shape.w + 18, shape.h + 14);
    if (dodging || (this.flashUntil.get(actor.id) ?? 0) > this.time.now) g.fillStyle(0xffffff, 0.45).fillRect(actor.x - shape.w / 2, actor.y - shape.h, shape.w, shape.h);
    // Aviso de embestida: el enemigo parpadea en rojo mientras se prepara.
    if (def?.charge && (actor.cooldownsMs["charge-run"] ?? 0) > def.charge.runMs) g.fillStyle(0xef4444, 0.5).fillRect(actor.x - shape.w / 2, actor.y - shape.h, shape.w, shape.h);
    // Aviso de ataque con ventana (windup) o de golpe en área del jefe: parpadeo rojo y, en el área, el radio que va a alcanzar.
    if (actor.flags.winding || actor.flags.slam) {
      g.fillStyle(0xef4444, 0.35 + 0.25 * Math.sin(this.time.now / 60)).fillRect(actor.x - shape.w / 2, actor.y - shape.h, shape.w, shape.h);
      const slam = actor.skills.find((spec) => spec.id.endsWith("-slam"));
      if (actor.flags.slam && slam) g.lineStyle(3, 0xef4444, 0.7).strokeEllipse(actor.x, actor.y, slam.rangePx * 2, 24);
    }
    if (actor.state === "attack") {
      const slash = slashFor(actor.comboStep);
      const points = slashPoints(slash, actor.stateMs, actor.facing, actor.x, actor.y - shape.h / 2);
      for (let i = 1; i < points.length; i++) {
        const t = i / points.length; // cola tenue, punta intensa
        g.lineStyle(slash.width * t + 1, slash.color, 0.25 + 0.75 * t).lineBetween(points[i - 1].x, points[i - 1].y, points[i].x, points[i].y);
      }
      if (actor.comboStep === 2) g.fillStyle(slash.color, 0.35).fillEllipse(actor.x + actor.facing * 50, actor.y - 4, 90, 10);
    }
    const ratio = Math.max(0, actor.hp / actor.maxHp);
    g.fillStyle(0x0f172a, 1).fillRect(actor.x - 24, actor.y - shape.h - 14, 48, 6);
    g.fillStyle(actor.side === "enemy" ? 0xef4444 : 0x22c55e, 1).fillRect(actor.x - 24, actor.y - shape.h - 14, 48 * ratio, 6);
  }
}
