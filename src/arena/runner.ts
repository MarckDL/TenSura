import { ABSORB_MS, MAX_DT_MS } from "./constants";
import { potionsById, type PotionKind } from "../data/potions";
import { applyPotion } from "./potions";
import { stepStage, type StageRun } from "./stage";
import type { ArenaEvent, ArenaInput, ArenaState } from "./types";

// Inventario de pociones del jugador: `pick` elige qué poción usar (o null si no hay), `consume` la descuenta.
export type PotionHooks = { pick: (kind: PotionKind) => string | null; consume: (potionId: string) => void; count: (kind: PotionKind) => number };

export const STEP_MS = 1000 / 60;
const MAX_FRAME_MS = MAX_DT_MS * 3; // tope de recuperación: un tirón largo se convierte en cámara lenta

export class ArenaRunner {
  events: ArenaEvent[] = [];
  private accumulatorMs = 0;
  private before?: ArenaState;
  private finished = false;
  private devourHeld = false;
  private potionHeld = { hp: false, mp: false, cure: false };
  private absorbLeftMs: number | null = null;

  constructor(
    public run: StageRun,
    private readonly onFinish: (result: "won" | "lost", state: ArenaState) => void,
    private readonly devour?: (state: ArenaState) => ArenaState,
    private readonly autoDevour?: (state: ArenaState) => ArenaState,
    readonly potions?: PotionHooks,
  ) {}

  private emitDevoured(before: ArenaState, after: ArenaState): void {
    for (const corpse of before.corpses) if (!after.corpses.some((c) => c.id === corpse.id)) this.events.push({ type: "devour", actorId: "player", targetId: corpse.id, x: corpse.x });
  }

  // La poción solo se descuenta si de verdad se aplicó (enfriamiento, límite y vida/maná completos la rechazan).
  private drink(kind: PotionKind): void {
    const id = this.potions?.pick(kind);
    const potion = id ? potionsById[id] : undefined;
    const arena = potion && this.run.arena.status === "running" ? applyPotion(this.run.arena, "player", potion) : null;
    if (!arena || !potion) return;
    this.run = { ...this.run, arena };
    this.events.push(arena.events[arena.events.length - 1]);
    this.potions?.consume(potion.id);
  }

  get state(): ArenaState {
    return this.run.arena;
  }

  // Para dibujar entre pasos fijos: el estado anterior al último paso y la fracción del siguiente (no afecta a la simulación).
  get previous(): ArenaState {
    return this.before ?? this.run.arena;
  }

  get alpha(): number {
    return this.run.arena.status === "running" ? this.accumulatorMs / STEP_MS : 1;
  }

  tick(frameMs: number, input: ArenaInput): ArenaState {
    this.accumulatorMs += Math.min(Math.max(frameMs, 0), MAX_FRAME_MS);
    this.events = [];
    if (input.devour && !this.devourHeld && this.devour) {
      const before = this.run.arena;
      this.run = { ...this.run, arena: this.devour(before) };
      this.emitDevoured(before, this.run.arena);
    }
    this.devourHeld = input.devour;
    for (const kind of ["hp", "mp", "cure"] as const) {
      const pressed = Boolean(kind === "hp" ? input.potionHp : kind === "mp" ? input.potionMp : input.potionCure);
      if (pressed && !this.potionHeld[kind]) this.drink(kind);
      this.potionHeld[kind] = pressed;
    }
    while (this.accumulatorMs >= STEP_MS && this.run.arena.status === "running") {
      this.before = this.run.arena;
      this.run = stepStage(this.run, input, STEP_MS);
      this.events.push(...this.run.arena.events);
      this.accumulatorMs -= STEP_MS;
    }
    if (!this.finished && this.run.arena.status !== "running") {
      if (this.absorbLeftMs === null) {
        // Victoria con Depredador: absorbe todos los restos y deja ver la animación antes de cerrar la pelea.
        const before = this.run.arena;
        const absorbing = before.status === "won" && this.autoDevour && before.corpses.length > 0;
        if (absorbing) { this.run = { ...this.run, arena: this.autoDevour!(before) }; this.emitDevoured(before, this.run.arena); }
        this.absorbLeftMs = absorbing ? ABSORB_MS : 0;
      } else this.absorbLeftMs -= frameMs;
      if (this.absorbLeftMs <= 0) {
        this.finished = true;
        this.onFinish(this.run.arena.status as "won" | "lost", this.run.arena);
      }
    }
    return this.run.arena;
  }
}
