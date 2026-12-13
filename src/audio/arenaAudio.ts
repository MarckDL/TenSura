import { audio, seeded } from "./audioEngine";
import { skillSfxId } from "./skillSfx";
import { music } from "./music";
import type { SfxId } from "./sfx";
import { bossBar, dangerWarnings } from "../arena/hud";
import type { ArenaActor, ArenaEvent, ArenaInput, ArenaState } from "../arena/types";

export type PlannedSfx = { id: SfxId; volume?: number };

const ELEMENT_HIT: Record<string, SfxId> = { fire: "hit-fire", dark: "hit-dark", magic: "hit-magic", ice: "hit-ice", water: "hit-water", wind: "hit-wind", earth: "hit-earth", holy: "hit-holy", lightning: "hit-lightning" };

// Sonido de un lanzamiento: por mecánica de la habilidad (y por id para dash/cono/drenaje, que la simulación trata como proyectil o área).
export const castSfx = (skillId: string | undefined, actor: ArenaActor | undefined): SfxId => {
  const own = skillSfxId(skillId); // timbre propio de la habilidad (ver skillSfx.ts)
  if (own) return own as SfxId;
  const kind = actor?.skills.find((skill) => skill.id === skillId)?.kind;
  if (skillId && /dash|charge|leap|rush/.test(skillId)) return "cast-dash";
  if (skillId && /drain|siphon|leech/.test(skillId)) return "cast-drain";
  if (skillId && /cone|breath|wave|beam/.test(skillId)) return "cast-cone";
  return kind === "area" ? "cast-nova" : kind === "heal" ? "cast-heal" : kind === "buff" ? "cast-buff" : kind === "summon" ? "cast-summon" : "cast-projectile";
};

// Eventos de la arena → efectos (puro). Los golpes al jugador suenan como daño recibido; los enemigos que lanzan, más bajos.
export const sfxForEvents = (state: ArenaState, events: ArenaEvent[]): PlannedSfx[] => {
  const byId = new Map(state.actors.map((actor) => [actor.id, actor]));
  const out: PlannedSfx[] = [];
  for (const event of events) {
    const actor = byId.get(event.actorId);
    const target = event.targetId ? byId.get(event.targetId) : undefined;
    if (event.type === "hit") {
      if (target?.side === "player") out.push({ id: target.buffs?.some((buff) => buff.reflect) ? "reflect" : event.amount !== undefined && event.amount <= 0 ? "block" : "hurt" });
      else if (event.combo !== undefined) out.push({ id: event.combo === 2 ? "hit-heavy" : "hit-light", volume: actor?.side === "player" ? 1 : 0.6 });
      else if (target && event.amount !== undefined && event.amount >= target.maxHp * 0.25) out.push({ id: "hit-crit" });
      else out.push({ id: ELEMENT_HIT[event.element ?? ""] ?? "hit-light", volume: actor?.side === "player" ? 1 : 0.6 });
    } else if (event.type === "cast") out.push({ id: castSfx(event.skillId, actor), volume: actor?.side === "player" ? 1 : 0.55 });
    else if (event.type === "kill") { if (target?.side === "enemy") out.push({ id: "enemy-die" }); else if (target?.side === "ally") out.push({ id: "ally-die" }); }
    else if (event.type === "devour") out.push({ id: "absorb" });
    else if (event.type === "potion") out.push({ id: "potion" });
    else if (event.type === "summon") out.push({ id: "ally-summon", volume: 0.7 });
    else if (event.type === "howl") out.push({ id: "boss-phase" });
  }
  return out;
};

// Seguimiento por fotograma: eventos + cambios de estado que no son eventos (jefe, fase, esquiva, salto, peligro, resultado) + música.
// Variantes por contador (determinista): golpes cuerpo a cuerpo y daño recibido alternan entre 3 sonidos.
const VARIANTS: Partial<Record<SfxId, SfxId[]>> = { "hit-light": ["melee-1", "melee-2", "melee-3"], hurt: ["hurt-1", "hurt-2", "hurt-3"] };
const STEP_MS = 300;

export class ArenaAudio {
  private counters = new Map<string, number>();
  private jitter = seeded(0x51ed);
  private lastStep = -Infinity;
  private stepFoot = 0;
  private airborne = false;
  private bossId: string | null = null;
  private bossPhase = 0;
  private dodging = false;
  private jumpHeld = false;
  private dangers = 0;
  private status: ArenaState["status"] = "running";

  constructor(private readonly emit: (id: SfxId, volume?: number) => void = (id, volume) => { audio.play(id, { volume }); }, private readonly setMusic = music.setScene.bind(music)) {}

  feed(state: ArenaState, events: ArenaEvent[], input?: Pick<ArenaInput, "jump">): void {
    for (const sfx of sfxForEvents(state, events)) { const pool = VARIANTS[sfx.id]; const n = this.counters.get(sfx.id) ?? 0; if (pool) this.counters.set(sfx.id, n + 1); this.emit(pool ? pool[n % pool.length] : sfx.id, sfx.volume); }
    const boss = bossBar(state);
    if (boss && boss.id !== this.bossId) { this.emit("boss-appear"); this.bossPhase = boss.phase; }
    else if (boss && boss.phase > this.bossPhase) { this.emit("boss-phase"); this.bossPhase = boss.phase; }
    this.bossId = boss?.id ?? null;
    this.setMusic(boss ? "boss" : "combat");
    const player = state.actors.find((actor) => actor.side === "player");
    const dodging = player?.state === "dodge";
    if (dodging && !this.dodging) { this.emit("dodge"); this.emit("dash-whoosh", 0.6); }
    this.dodging = dodging;
    // Pasos suaves al caminar (intervalo y volumen con variación leve) y aterrizaje tras saltar.
    const grounded = !player || player.y >= state.floorY;
    if (player && grounded && this.airborne) this.emit("land", 0.6);
    this.airborne = Boolean(player) && !grounded;
    if (player && grounded && player.state === "run" && Math.abs(player.vx ?? 0) > 20 && state.timeMs - this.lastStep >= STEP_MS * (0.9 + this.jitter() * 0.3)) {
      this.lastStep = state.timeMs; this.stepFoot ^= 1; this.emit(this.stepFoot ? "step-1" : "step-2", 0.45 + this.jitter() * 0.2);
    }
    if (input?.jump && !this.jumpHeld) this.emit("jump", 0.7);
    this.jumpHeld = Boolean(input?.jump);
    const dangers = dangerWarnings(state, 0, Number.MAX_SAFE_INTEGER).filter((warning) => warning.onPlayer).length;
    if (dangers > this.dangers) this.emit("danger");
    this.dangers = dangers;
    if (state.status !== this.status) { this.status = state.status; if (state.status === "won") this.emit("victory"); else if (state.status === "lost") this.emit("defeat"); }
  }

  dispose(): void { this.setMusic("city"); }
}
