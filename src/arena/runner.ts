import { ABSORB_MS, MAX_DT_MS } from "./constants";
import { stepStage, type StageRun } from "./stage";
import type { ArenaEvent, ArenaInput, ArenaState } from "./types";

export const STEP_MS = 1000 / 60;
const MAX_FRAME_MS = MAX_DT_MS * 3; // tope de recuperación: un tirón largo se convierte en cámara lenta

export class ArenaRunner {
  events: ArenaEvent[] = [];
  private accumulatorMs = 0;
  private finished = false;
  private devourHeld = false;
  private absorbLeftMs: number | null = null;

  constructor(
    public run: StageRun,
    private readonly onFinish: (result: "won" | "lost", state: ArenaState) => void,
    private readonly devour?: (state: ArenaState) => ArenaState,
    private readonly autoDevour?: (state: ArenaState) => ArenaState,
  ) {}

  private emitDevoured(before: ArenaState, after: ArenaState): void {
    for (const corpse of before.corpses) if (!after.corpses.some((c) => c.id === corpse.id)) this.events.push({ type: "devour", actorId: "player", targetId: corpse.id, x: corpse.x });
  }

  get state(): ArenaState {
    return this.run.arena;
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
    while (this.accumulatorMs >= STEP_MS && this.run.arena.status === "running") {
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
