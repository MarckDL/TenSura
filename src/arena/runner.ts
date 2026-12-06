import { MAX_DT_MS } from "./constants";
import { stepStage, type StageRun } from "./stage";
import type { ArenaEvent, ArenaInput, ArenaState } from "./types";

export const STEP_MS = 1000 / 60;
const MAX_FRAME_MS = MAX_DT_MS * 3; // tope de recuperación: un tirón largo se convierte en cámara lenta

export class ArenaRunner {
  events: ArenaEvent[] = [];
  private accumulatorMs = 0;
  private finished = false;

  constructor(
    public run: StageRun,
    private readonly onFinish: (result: "won" | "lost", state: ArenaState) => void,
  ) {}

  get state(): ArenaState {
    return this.run.arena;
  }

  tick(frameMs: number, input: ArenaInput): ArenaState {
    this.accumulatorMs += Math.min(Math.max(frameMs, 0), MAX_FRAME_MS);
    this.events = [];
    while (this.accumulatorMs >= STEP_MS && this.run.arena.status === "running") {
      this.run = stepStage(this.run, input, STEP_MS);
      this.events.push(...this.run.arena.events);
      this.accumulatorMs -= STEP_MS;
    }
    if (!this.finished && this.run.arena.status !== "running") {
      this.finished = true;
      this.onFinish(this.run.arena.status, this.run.arena);
    }
    return this.run.arena;
  }
}
