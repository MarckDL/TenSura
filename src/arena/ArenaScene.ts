import Phaser from "phaser";
import { arenaEnemyDefs } from "../data/arenaEnemies";
import { analysisLabels, skillName } from "./hud";
import { canDevour } from "./outcome";
import { readKeyboard } from "./input";
import type { ArenaRunner } from "./runner";
import { drawShape, type ShapeKind } from "./shapes";
import type { ArenaActor } from "./types";

export const VIEW_W = 960;
export const VIEW_H = 540;
const KEY_NAMES = ["A", "D", "W", "J", "K", "L", "LEFT", "RIGHT", "UP", "SPACE", "ONE", "TWO", "THREE", "FOUR"];

const toColor = (css: string): number => Number.parseInt(css.replace("#", ""), 16);

export class ArenaScene extends Phaser.Scene {
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private graphics!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private labels: Phaser.GameObjects.Text[] = [];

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
      g.fillStyle(projectile.element === "fire" ? 0xf97316 : 0xa78bfa, 1).fillCircle(projectile.x, projectile.y - 28, 9);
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
        `A/D mover · W/Espacio saltar · J atacar · K esquivar · 1-4 habilidades${canDevour() ? " · L devorar" : ""}`,
      ]);
    }
    if (state.status !== "running") {
      this.banner.setText(state.status === "won" ? "¡Victoria!" : "Derrota");
    }
  }

  private drawActor(actor: ArenaActor): void {
    const g = this.graphics;
    const def = arenaEnemyDefs[actor.defId];
    const dead = actor.hp <= 0 || actor.state === "dead";
    if (dead && actor.side === "enemy") return;

    const shape = def?.shape ?? { kind: "biped" as ShapeKind, color: actor.side === "player" ? "#38bdf8" : "#4ade80", w: 38, h: 58 };
    const dodging = actor.state === "dodge";
    drawShape(g, shape.kind as ShapeKind, actor.x, actor.y, shape.w, shape.h, toColor(shape.color), actor.facing);
    if (dodging) g.fillStyle(0xffffff, 0.35).fillRect(actor.x - shape.w / 2, actor.y - shape.h, shape.w, shape.h);
    if (actor.state === "attack") {
      g.lineStyle(4, 0xfef08a, 1).lineBetween(actor.x, actor.y - shape.h / 2, actor.x + actor.facing * 70, actor.y - shape.h / 2);
    }
    const ratio = Math.max(0, actor.hp / actor.maxHp);
    g.fillStyle(0x0f172a, 1).fillRect(actor.x - 24, actor.y - shape.h - 14, 48, 6);
    g.fillStyle(actor.side === "enemy" ? 0xef4444 : 0x22c55e, 1).fillRect(actor.x - 24, actor.y - shape.h - 14, 48 * ratio, 6);
  }
}
