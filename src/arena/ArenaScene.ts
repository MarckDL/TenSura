import Phaser from "phaser";
import { arenaEnemyDefs } from "../data/arenaEnemies";
import { allyRows, analysisLabels, basicModeLabel, bossBar, dangerWarnings, eventLines, hitPopups, minimapMarkers, minimapView, PAUSE_ITEMS, popupColor, rechargedSkills, skillName } from "./hud";
import { useHudSettings } from "../store/useHudSettings";
import { POTION_LIMIT_PER_FIGHT } from "../data/potions";
import { canDevour } from "./outcome";
import { readKeyboard } from "./input";
import type { ArenaRunner } from "./runner";
import { objectiveLabel } from "./stage";
import { summonShapeByDefId } from "./summons";
import { drawSkillFx, drawTrail } from "./drawSkillFx";
import { skillVisuals, visualOfProjectile } from "./skillVisuals";
import { elementColor, slashFor, slashPoints, vfxForEvents, type Vfx } from "./vfx";
import { ArenaAudio } from "../audio/arenaAudio";
import { allyShape, playerShape } from "./actorShapes";
import { drawShape, type ShapeKind } from "./shapes";
import type { BasicAttackMode } from "../types/game";
import type { ArenaActor } from "./types";

export const VIEW_W = 960;
export const VIEW_H = 540;
const KEY_NAMES = ["ESC", "P", "A", "D", "W", "J", "K", "L", "Q", "E", "R", "LEFT", "RIGHT", "UP", "SPACE", "ONE", "TWO", "THREE", "FOUR"];

const potionLine = (potions: ArenaRunner["potions"], player: ArenaActor): string => {
  if (!potions) return "";
  const cooldown = Math.ceil((player.cooldownsMs.potion ?? 0) / 1000);
  const left = Math.max(0, POTION_LIMIT_PER_FIGHT - (player.perks.potionsUsed ?? 0));
  return `Q pociones x${potions.count("hp")} · E maná x${potions.count("mp")} · R antídoto x${potions.count("cure")} · ${left}/${POTION_LIMIT_PER_FIGHT}${cooldown > 0 ? ` (${cooldown}s)` : ""}`;
};

const HUD_BAR_W = 170;
const HELP_MS = 4000;
const helpLine = (): string => `A/D mover · W/Espacio saltar · J atacar · K esquivar · 1-4 habilidades${canDevour() ? " · L devorar" : ""}`;
// Barra de HUD compacta (esquina superior izquierda): el resto del lienzo queda libre para el terreno.
const hudBars = (hp: number, maxHp: number, mp: number, maxMp: number) => ({ hpRatio: Math.max(0, Math.min(1, hp / Math.max(1, maxHp))), mpRatio: Math.max(0, Math.min(1, mp / Math.max(1, maxMp))) });

const toColor = (css: string): number => Number.parseInt(css.replace("#", ""), 16);
const mono11 = { fontFamily: "monospace", fontSize: "11px", color: "#e2e8f0", stroke: "#0f172a", strokeThickness: 3 };
const COMBO_PIP_COLORS: Record<string, number> = { hit: 0xfbbf24, shot: 0x38bdf8, sweep: 0xef4444, charge: 0xf97316, leap: 0xa78bfa };

const prefersReducedMotion = () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

export class ArenaScene extends Phaser.Scene {
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private graphics!: Phaser.GameObjects.Graphics;
  private hudGfx!: Phaser.GameObjects.Graphics; // dentro de hudLeft (se escala con el ajuste de HUD)
  private hudFixed!: Phaser.GameObjects.Graphics; // minimapa, barra de jefe, avisos de peligro: no se escalan
  private hudLeft!: Phaser.GameObjects.Container;
  private hudRight!: Phaser.GameObjects.Container; // anclado a la esquina superior derecha
  private bossName!: Phaser.GameObjects.Text;
  private dangerText!: Phaser.GameObjects.Text;
  private allyTexts: Phaser.GameObjects.Text[] = [];
  private logText!: Phaser.GameObjects.Text;
  private log: { text: string; until: number }[] = [];
  private prevCooldowns: Record<string, number> = {};
  private corpseDefs: Record<string, string> = {};
  private paused = false;
  private pauseGroup!: Phaser.GameObjects.Container;
  private pauseHelp!: Phaser.GameObjects.Text;
  private hudBarText!: Phaser.GameObjects.Text;
  private hudSkills: Phaser.GameObjects.Text[] = [];
  private hudPotions!: Phaser.GameObjects.Text;
  private hudBasic!: Phaser.GameObjects.Text;
  private hudCombo!: Phaser.GameObjects.Text;
  private helpText!: Phaser.GameObjects.Text;
  private helpToggle!: Phaser.GameObjects.Text;
  private helpOn = true;
  private banner!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text; // temporizador / distancia a la salida (esquina superior derecha, bajo el HUD de pociones)
  private labels: Phaser.GameObjects.Text[] = [];
  private flashUntil = new Map<string, number>();
  private effects: (Vfx & { t0: number })[] = [];
  private arenaAudio = new ArenaAudio();

  constructor(
    private readonly runner: ArenaRunner,
    private readonly stageName: string,
    private readonly basicMode: BasicAttackMode = "auto",
    private readonly options: { allyNames?: Record<string, string>; onExit?: () => void } = {},
  ) {
    super("arena");
  }

  create(): void {
    this.events.once("shutdown", () => this.arenaAudio.dispose());
    const keyboard = this.input.keyboard;
    if (keyboard) {
      this.keys = keyboard.addKeys(KEY_NAMES.join(",")) as Record<string, Phaser.Input.Keyboard.Key>;
    }
    this.graphics = this.add.graphics();
    const mono = (size: string, color = "#e2e8f0"): Phaser.Types.GameObjects.Text.TextStyle => ({ fontFamily: "monospace", fontSize: size, color, stroke: "#0f172a", strokeThickness: 3 });
    this.hudFixed = this.add.graphics().setScrollFactor(0).setDepth(10);
    this.hudLeft = this.add.container(0, 0).setScrollFactor(0).setDepth(11);
    this.hudRight = this.add.container(VIEW_W, 0).setScrollFactor(0).setDepth(11);
    this.hudGfx = this.add.graphics();
    this.hudBarText = this.add.text(12 + HUD_BAR_W + 8, 8, "", mono("12px"));
    this.hudBasic = this.add.text(0, 0, "", { fontFamily: "monospace", fontSize: "11px", color: "#fde68a", backgroundColor: "#0f172acc", padding: { x: 4, y: 2 } });
    this.hudCombo = this.add.text(12, 60, "", mono("11px", "#fbbf24"));
    this.hudLeft.add([this.hudGfx, this.hudBarText, this.hudBasic, this.hudCombo]);
    this.hudPotions = this.add.text(-36, 8, "", mono("11px", "#bae6fd")).setOrigin(1, 0);
    // La ayuda de teclas se muestra solo al empezar (4 s) y luego con el «?» (clic); el ajuste «ocultar ayuda» la deja cerrada.
    this.helpOn = useHudSettings.getState().showHelp;
    this.helpText = this.add.text(VIEW_W / 2, VIEW_H - 8, helpLine(), mono("12px", "#cbd5e1")).setOrigin(0.5, 1).setScrollFactor(0).setDepth(11);
    this.helpToggle = this.add.text(-12, 6, "?", { ...mono("14px", "#e2e8f0"), backgroundColor: "#1e293bcc", padding: { x: 6, y: 1 } }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    this.helpToggle.on("pointerdown", () => { this.helpOn = !this.helpOn; });
    if (this.helpOn) this.time.delayedCall(HELP_MS, () => { this.helpOn = false; });
    this.objectiveText = this.add.text(-12, 44, "", { ...mono("16px", "#fde68a"), strokeThickness: 3 }).setOrigin(1, 0);
    this.hudRight.add([this.hudPotions, this.helpToggle, this.objectiveText]);
    // Nombre de la etapa: banner que se desvanece, arriba al centro (bajo la barra de jefe), sin tapar el escenario.
    this.banner = this.add.text(VIEW_W / 2, 52, this.stageName, { ...mono("20px", "#fbbf24"), strokeThickness: 4 })
      .setOrigin(0.5, 0).setScrollFactor(0).setDepth(10);
    this.tweens.add({ targets: this.banner, alpha: 0, delay: 1800, duration: 700 });
    this.bossName = this.add.text(VIEW_W / 2, 6, "", mono("13px", "#fecaca")).setOrigin(0.5, 0).setScrollFactor(0).setDepth(11);
    this.dangerText = this.add.text(VIEW_W / 2, 84, "¡PELIGRO!", { ...mono("20px", "#fca5a5"), strokeThickness: 4 }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(12).setVisible(false);
    this.logText = this.add.text(12, VIEW_H - 112, "", { ...mono("11px", "#cbd5e1"), lineSpacing: 2 }).setOrigin(0, 0).setScrollFactor(0).setDepth(11);
    this.buildPause(mono);
  }

  // Menú de pausa (Esc o P): continuar, ayuda de teclas y salir. Clic o teclas 1-3.
  private buildPause(mono: (size: string, color?: string) => Phaser.Types.GameObjects.Text.TextStyle): void {
    const dim = this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, 0x020617, 0.72);
    const title = this.add.text(VIEW_W / 2, 150, "Pausa", { ...mono("30px", "#fbbf24"), strokeThickness: 5 }).setOrigin(0.5);
    const items = PAUSE_ITEMS.map((label, index) => {
      const item = this.add.text(VIEW_W / 2, 215 + index * 44, `${index + 1}  ${label}`, { ...mono("20px"), backgroundColor: "#1e293bdd", padding: { x: 18, y: 6 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      item.on("pointerover", () => item.setColor("#fde68a"));
      item.on("pointerout", () => item.setColor("#e2e8f0"));
      item.on("pointerdown", () => this.pick(index));
      return item;
    });
    this.pauseHelp = this.add.text(VIEW_W / 2, 360, `${helpLine()}\nQ/E/R pociones · Esc o P pausa`, { ...mono("13px", "#cbd5e1"), align: "center" }).setOrigin(0.5, 0).setVisible(false);
    this.pauseGroup = this.add.container(0, 0, [dim, title, ...items, this.pauseHelp]).setScrollFactor(0).setDepth(30).setVisible(false);
  }

  private pick(index: number): void {
    if (index === 0) this.setPaused(false);
    else if (index === 1) this.pauseHelp.setVisible(!this.pauseHelp.visible);
    else this.options.onExit?.();
  }

  private setPaused(value: boolean): void {
    this.paused = value;
    this.pauseGroup.setVisible(value);
    if (!value) this.pauseHelp.setVisible(false);
  }

  update(_time: number, delta: number): void {
    const input = readKeyboard((name) => Boolean(this.keys[name]?.isDown));
    const justDown = (name: string) => Boolean(this.keys[name]) && Phaser.Input.Keyboard.JustDown(this.keys[name]);
    if (this.runner.state.status === "running" && (justDown("ESC") || justDown("P"))) this.setPaused(!this.paused);
    if (this.paused) for (const [index, name] of ["ONE", "TWO", "THREE"].entries()) if (justDown(name)) this.pick(index);
    // En pausa la simulación no avanza (ni consume el reloj del runner): se redibuja el último estado sin eventos nuevos.
    const state = this.paused ? this.runner.state : this.runner.tick(delta, input);
    const events = this.paused ? [] : this.runner.events;
    if (!this.paused) this.arenaAudio.feed(state, events, input);
    const settings = useHudSettings.getState();
    this.hudLeft.setScale(settings.scale);
    this.hudRight.setScale(settings.scale);
    const player = state.actors.find((actor) => actor.side === "player");
    this.cameras.main.scrollX = Math.min(Math.max(0, (player?.x ?? 0) - VIEW_W / 2), Math.max(0, state.width - VIEW_W));

    const g = this.graphics;
    g.clear();
    g.fillStyle(0x1e293b, 1).fillRect(0, state.floorY, state.width, VIEW_H - state.floorY);
    g.lineStyle(2, 0x475569, 1).lineBetween(0, state.floorY, state.width, state.floorY);

    const objective = this.runner.run.stage.objective;
    this.objectiveText.setText(objectiveLabel(this.runner.run));
    if (objective?.type === "escape") {
      // Puerta de salida: arco luminoso que se ve desde lejos.
      g.fillStyle(0x22c55e, 0.25 + 0.1 * Math.sin(this.time.now / 250)).fillRect(objective.exitX, state.floorY - 130, 60, 130);
      g.lineStyle(3, 0x4ade80, 1).strokeRect(objective.exitX, state.floorY - 130, 60, 130);
    }
    for (const corpse of state.corpses) {
      g.fillStyle(0x64748b, 0.8).fillEllipse(corpse.x, state.floorY - 6, 36, 10);
    }
    for (const actor of state.actors) this.drawActor(actor);
    for (const projectile of state.projectiles) {
      const color = elementColor(projectile.element);
      const dir = projectile.vx >= 0 ? -1 : 1;
      for (let i = 3; i >= 1; i--) g.fillStyle(color, 0.18 * (4 - i)).fillCircle(projectile.x + dir * i * 12, projectile.y - 28, 9 - i * 1.5);
      g.fillStyle(0xffffff, 0.9).fillCircle(projectile.x, projectile.y - 28, 4).fillStyle(color, 0.8).fillCircle(projectile.x, projectile.y - 28, 9);
      const visual = visualOfProjectile(projectile.id);
      if (visual && !prefersReducedMotion()) drawTrail(g, visual, projectile.x, projectile.y - 28, -dir);
    }
    for (const field of state.fields ?? []) {
      // Campo persistente o aura: elipse pulsante en el suelo que dura lo que el campo.
      const pulse = 0.16 + 0.08 * Math.sin(this.time.now / 120);
      g.fillStyle(elementColor(field.element), pulse).fillEllipse(field.x, state.floorY - 4, field.rangePx * 2, 26);
      g.lineStyle(2, elementColor(field.element), 0.6).strokeEllipse(field.x, state.floorY - 4, field.rangePx * 2, 26);
    }
    for (const effect of vfxForEvents(state, events)) {
      this.effects.push({ ...effect, t0: this.time.now });
      const visual = effect.skillId ? skillVisuals[effect.skillId] : undefined;
      if (visual?.shake && !prefersReducedMotion()) this.cameras.main.shake(visual.durationMs / 3, visual.shake);
    }
    this.effects = this.effects.filter((effect) => this.time.now - effect.t0 < effect.durationMs);
    for (const effect of this.effects) this.drawEffect(effect, g);

    for (const popup of hitPopups(state, events)) {
      this.flashUntil.set(popup.targetId, this.time.now + 90);
      const color = popupColor(popup);
      const text = this.add.text(popup.x, popup.y, popup.text, { fontFamily: "monospace", fontSize: popup.kind === "finisher" ? "24px" : "16px", color, stroke: "#0f172a", strokeThickness: 3 }).setOrigin(0.5).setDepth(11);
      this.tweens.add({ targets: text, y: popup.y - 36, alpha: 0, duration: 650, ease: "Cubic.easeOut", onComplete: () => text.destroy() });
      if (popup.shake && !prefersReducedMotion()) this.cameras.main.shake(popup.kind === "hurt" ? 120 : 70, popup.kind === "hurt" ? 0.006 : 0.003);
    }

    const labels = analysisLabels(state);
    labels.forEach((label, index) => {
      const text = (this.labels[index] ??= this.add.text(0, 0, "", { fontFamily: "monospace", fontSize: "12px", color: "#fde68a" }).setOrigin(0.5, 1).setDepth(9));
      text.setText(label.text).setPosition(label.x, label.y - 84).setVisible(true);
    });
    this.labels.slice(labels.length).forEach((text) => text.setVisible(false));

    if (player) {
      const { hpRatio, mpRatio } = hudBars(player.hp, player.maxHp, player.mp, player.maxMp);
      const h = this.hudGfx;
      h.clear();
      h.fillStyle(0x0f172a, 0.85).fillRoundedRect(10, 8, HUD_BAR_W + 4, 28, 4);
      h.fillStyle(hpRatio < 0.3 ? 0xef4444 : 0x22c55e, 1).fillRect(12, 10, HUD_BAR_W * hpRatio, 14);
      h.fillStyle(0x38bdf8, 1).fillRect(12, 27, HUD_BAR_W * mpRatio, 7);
      this.hudBarText.setText(`HP ${Math.ceil(player.hp)}/${Math.ceil(player.maxHp)}\nMP ${Math.floor(player.mp)}/${Math.floor(player.maxMp)}`).setFontSize("11px").setLineSpacing(0);
      // Habilidades en una fila: tecla + nombre corto, atenuadas y con segundos mientras recargan.
      player.skills.forEach((skill, index) => {
        const left = Math.ceil((player.cooldownsMs[skill.id] ?? 0) / 1000);
        const chip = (this.hudSkills[index] ??= this.hudLeft.add(this.add.text(0, 0, "", { fontFamily: "monospace", fontSize: "11px", color: "#e2e8f0", backgroundColor: "#0f172acc", padding: { x: 4, y: 2 } })).last as Phaser.GameObjects.Text);
        const name = skillName(skill.id);
        chip.setText(`${index + 1} ${name.length > 11 ? `${name.slice(0, 10)}…` : name}${left > 0 ? ` ${left}s` : ""}`).setAlpha(left > 0 ? 0.45 : 1).setColor(left > 0 ? "#94a3b8" : "#e2e8f0").setPosition(12 + index * 112, 38).setVisible(true);
      });
      this.hudSkills.slice(player.skills.length).forEach((chip) => chip.setVisible(false));
      this.hudBasic.setText(basicModeLabel(this.basicMode, Boolean(player.flags.magicBasic))).setPosition(12 + player.skills.length * 112, 38);
      this.hudCombo.setText(player.comboStep > 0 && (player.state === "attack" || player.comboMs > 0) ? `Combo ${player.comboStep + 1}/3` : "");
      this.hudPotions.setText(potionLine(this.runner.potions, player));
      this.helpText.setVisible(this.helpOn || this.paused).setText(helpLine());

      // Aliados: nombre y barrita de vida (hasta 5), debajo de las habilidades.
      const rows = allyRows(state, this.options.allyNames ?? {});
      rows.forEach((row, index) => {
        const y = 78 + index * 16;
        const label = (this.allyTexts[index] ??= this.hudLeft.add(this.add.text(12, 0, "", mono11)).last as Phaser.GameObjects.Text);
        label.setText(row.name.length > 12 ? `${row.name.slice(0, 11)}…` : row.name).setPosition(12, y).setAlpha(row.down ? 0.4 : 1).setVisible(true);
        h.fillStyle(0x0f172a, 0.85).fillRect(106, y + 3, 64, 7);
        h.fillStyle(row.ratio < 0.3 ? 0xef4444 : 0x4ade80, row.down ? 0.3 : 1).fillRect(107, y + 4, 62 * row.ratio, 5);
      });
      this.allyTexts.slice(rows.length).forEach((label) => label.setVisible(false));

      // Registro breve: lo absorbido, pociones, refuerzos y habilidades que se recargaron.
      const now = this.time.now;
      for (const text of [...eventLines(state, events, this.options.allyNames ?? {}, this.corpseDefs), ...rechargedSkills(this.prevCooldowns, player).map((name) => `${name} lista`)]) this.log.push({ text, until: now + 4000 });
      this.log = this.log.filter((line) => line.until > now).slice(-4);
      this.logText.setText(this.log.map((line) => line.text).join("\n"));
      this.prevCooldowns = { ...player.cooldownsMs };
      this.corpseDefs = Object.fromEntries(state.corpses.map((corpse) => [corpse.id, corpse.defId]));
    }

    // Elementos fijos: barra de jefe, minimapa y avisos de peligro (en la franja del suelo y los bordes, sin tapar el terreno).
    const f = this.hudFixed;
    f.clear();
    const boss = bossBar(state);
    this.bossName.setVisible(Boolean(boss));
    if (boss) {
      const bw = 460;
      const bx = (VIEW_W - bw) / 2;
      f.fillStyle(0x0f172a, 0.9).fillRoundedRect(bx - 3, 22, bw + 6, 20, 4);
      f.fillStyle(boss.ratio < 0.3 ? 0xf43f5e : 0xdc2626, 1).fillRect(bx, 25, bw * boss.ratio, 14);
      f.lineStyle(2, 0xfef3c7, 0.9);
      for (const mark of boss.marks) f.lineBetween(bx + bw * mark, 23, bx + bw * mark, 41);
      this.bossName.setText(`${boss.name}${boss.phases > 1 ? ` · Fase ${boss.phase}/${boss.phases}` : ""}`);
    }
    const exitX = objective?.type === "escape" ? objective.exitX : undefined;
    const mw = 420;
    const mx = (VIEW_W - mw) / 2;
    const my = VIEW_H - 40;
    const view = minimapView(state, this.cameras.main.scrollX, VIEW_W);
    f.fillStyle(0x0f172a, 0.8).fillRoundedRect(mx - 4, my - 6, mw + 8, 18, 4);
    f.fillStyle(0x334155, 1).fillRect(mx, my + 2, mw, 4);
    f.lineStyle(1, 0xe2e8f0, 0.7).strokeRect(mx + mw * view.start, my - 2, mw * view.size, 12);
    for (const marker of minimapMarkers(state, exitX)) {
      const px = mx + mw * marker.ratio;
      if (marker.kind === "exit") f.fillStyle(0x4ade80, 1).fillTriangle(px, my - 3, px, my + 11, px + 8, my + 4);
      else if (marker.kind === "boss") f.fillStyle(0xf43f5e, 1).fillRect(px - 4, my - 1, 8, 10);
      else if (marker.kind === "enemy") f.fillStyle(0xef4444, 1).fillCircle(px, my + 4, 2.5);
      else if (marker.kind === "ally") f.fillStyle(0x4ade80, 1).fillCircle(px, my + 4, 2.5);
      else f.fillStyle(0x38bdf8, 1).fillTriangle(px, my - 2, px - 4, my + 9, px + 4, my + 9);
    }
    // Peligro: un «!» sobre cada zona que va a caer, flechas en el borde si está fuera de pantalla y un marco rojo si te alcanza.
    const warnings = dangerWarnings(state, this.cameras.main.scrollX, VIEW_W);
    const pulse = 0.5 + 0.5 * Math.sin(this.time.now / 80);
    const camX = this.cameras.main.scrollX;
    for (const warning of warnings) {
      const cx = (warning.x0 + warning.x1) / 2;
      if (warning.offscreen) {
        const ax = warning.offscreen === "left" ? 18 : VIEW_W - 18;
        const dir = warning.offscreen === "left" ? -1 : 1;
        f.fillStyle(0xef4444, 0.6 + 0.4 * pulse).fillTriangle(ax + dir * 10, state.floorY - 70, ax - dir * 8, state.floorY - 84, ax - dir * 8, state.floorY - 56);
      } else {
        const sx = cx - camX;
        f.fillStyle(0xfbbf24, 0.7 + 0.3 * pulse).fillTriangle(sx, state.floorY - 120, sx - 12, state.floorY - 96, sx + 12, state.floorY - 96);
        f.fillStyle(0x7f1d1d, 1).fillRect(sx - 1.5, state.floorY - 114, 3, 10).fillRect(sx - 1.5, state.floorY - 101, 3, 3);
      }
    }
    const onPlayer = warnings.some((warning) => warning.onPlayer);
    this.dangerText.setVisible(onPlayer && state.status === "running").setAlpha(0.6 + 0.4 * pulse);
    if (onPlayer) {
      f.fillStyle(0xef4444, 0.12 + 0.18 * pulse);
      f.fillRect(0, 0, VIEW_W, 6).fillRect(0, VIEW_H - 6, VIEW_W, 6).fillRect(0, 0, 6, VIEW_H).fillRect(VIEW_W - 6, 0, 6, VIEW_H);
    }
    if (state.status !== "running") {
      this.tweens.killTweensOf(this.banner);
      this.banner.setText(state.status === "won" ? "¡Victoria!" : "Derrota").setAlpha(1).setY(VIEW_H / 2 - 60).setFontSize("32px");
    }
  }

  private drawEffect(effect: Vfx & { t0: number }, g: Phaser.GameObjects.Graphics): void {
    const p = Math.min(1, (this.time.now - effect.t0) / effect.durationMs);
    const alpha = 1 - p;
    if (effect.kind === "signature") {
      const visual = skillVisuals[effect.skillId ?? ""];
      if (visual) drawSkillFx(g, visual, effect.x, effect.y, effect.tx ?? 1, p, prefersReducedMotion());
      return;
    }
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
    if (effect.kind === "cone") {
      const dir = effect.tx ?? 1;
      const len = effect.radius * (0.3 + 0.7 * Math.min(1, p * 2.5));
      g.fillStyle(effect.color, alpha * 0.45).fillTriangle(effect.x, effect.y, effect.x + dir * len, effect.y - len * 0.4, effect.x + dir * len, effect.y + len * 0.4);
      g.lineStyle(2, 0xffffff, alpha * 0.8).lineBetween(effect.x, effect.y, effect.x + dir * len, effect.y);
      return;
    }
    if (effect.kind === "beam") {
      const tx = effect.tx ?? effect.x;
      const ty = effect.ty ?? effect.y;
      g.lineStyle(4 + effect.radius * alpha, effect.color, alpha * 0.7).lineBetween(effect.x, effect.y, tx, ty);
      g.lineStyle(2, 0xffffff, alpha).lineBetween(effect.x, effect.y, tx, ty);
      return;
    }
    if (effect.kind === "bubbles") {
      for (let i = 0; i < 6; i++) {
        const bx = effect.x + Math.sin(i * 2.1 + p * 4) * effect.radius * 0.6;
        const by = effect.y - 10 - ((p * 90 + i * 17) % 90);
        g.fillStyle(effect.color, alpha * 0.6).fillCircle(bx, by, 3 + (i % 3));
        g.lineStyle(1, 0xffffff, alpha * 0.8).strokeCircle(bx, by, 3 + (i % 3));
      }
    } else if (effect.kind === "ring") g.lineStyle(2 + 5 * alpha, effect.color, alpha).strokeCircle(effect.x, effect.y, effect.radius * (0.35 + 0.65 * p));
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
    // Ataque de zona con aviso (hechizo del mago, barrido/salto del jefe): la zona exacta que se va a golpear, en rojo sobre el suelo.
    if (actor.flags.gWinding) {
      const pulse = 0.2 + 0.15 * Math.sin(this.time.now / 70);
      g.fillStyle(0xef4444, pulse).fillRect(actor.perks.gx0, actor.y - 8, actor.perks.gx1 - actor.perks.gx0, 16);
      g.lineStyle(2, 0xef4444, 0.8).strokeRect(actor.perks.gx0, actor.y - 8, actor.perks.gx1 - actor.perks.gx0, 16);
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
    // Combo en marcha: un punto por golpe (color según el tipo; lleno = ya lanzado) para leer qué viene.
    const steps = actor.side === "enemy" && actor.flags.comboRun ? def?.combos?.[actor.perks.cIdx]?.steps : undefined;
    if (steps) {
      steps.forEach((step, index) => {
        const px = actor.x - ((steps.length - 1) * 11) / 2 + index * 11;
        const py = actor.y - shape.h - 26;
        const color = COMBO_PIP_COLORS[step.kind] ?? 0xffffff;
        if (index < actor.perks.cStep) g.fillStyle(color, 1).fillCircle(px, py, 4);
        else g.lineStyle(2, color, 0.9).strokeCircle(px, py, 4);
      });
    }
    const ratio = Math.max(0, actor.hp / actor.maxHp);
    g.fillStyle(0x0f172a, 1).fillRect(actor.x - 24, actor.y - shape.h - 14, 48, 6);
    g.fillStyle(actor.side === "enemy" ? 0xef4444 : 0x22c55e, 1).fillRect(actor.x - 24, actor.y - shape.h - 14, 48 * ratio, 6);
  }
}
