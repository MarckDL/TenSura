import { audio as defaultAudio, type AudioEngine } from "./audioEngine";

// Música ambiental generativa y determinista: acordes (pad) + arpegio lento, sin archivos. Una "escena" define tempo y progresión.
export type MusicScene = "menu" | "city" | "combat" | "boss";
type SceneDef = { bpm: number; root: number; chords: number[][]; pad: OscillatorType; padVol: number; arpVol: number; rest: number; pulse?: boolean; seed: number };

const SCENES: Record<MusicScene, SceneDef> = {
  menu: { bpm: 54, root: 50, chords: [[0, 7, 12, 16], [-3, 4, 9, 12], [-5, 2, 7, 11], [-7, 0, 5, 9]], pad: "sine", padVol: 0.09, arpVol: 0.05, rest: 0.45, seed: 11 },
  city: { bpm: 66, root: 48, chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, 0, 4, 9], [-5, 2, 7, 11]], pad: "triangle", padVol: 0.08, arpVol: 0.06, rest: 0.35, seed: 23 },
  combat: { bpm: 104, root: 45, chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 9]], pad: "sawtooth", padVol: 0.04, arpVol: 0.07, rest: 0.15, pulse: true, seed: 37 },
  boss: { bpm: 126, root: 38, chords: [[0, 3, 7, 10], [1, 5, 8, 12], [0, 3, 6, 10], [-1, 2, 6, 9]], pad: "sawtooth", padVol: 0.05, arpVol: 0.08, rest: 0.05, pulse: true, seed: 53 },
};

const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);
// PRNG determinista (mulberry32): la misma escena y compás suenan siempre igual.
export const rng = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export type Note = { midi: number; beat: number; kind: "pad" | "arp" | "bass" };
// Notas de un compás de 4 tiempos (puro, para tests). Arpegio a corcheas con silencios según la escena.
export const barNotes = (scene: MusicScene, bar: number): Note[] => {
  const def = SCENES[scene];
  const chord = def.chords[bar % def.chords.length].map((offset) => def.root + offset);
  const out: Note[] = chord.map((note) => ({ midi: note, beat: 0, kind: "pad" }));
  const random = rng(def.seed * 1009 + bar);
  for (let step = 0; step < 8; step++) {
    if (random() < def.rest) continue;
    out.push({ midi: chord[Math.floor(random() * chord.length)] + (random() < 0.4 ? 24 : 12), beat: step / 2, kind: "arp" });
  }
  if (def.pulse) for (let beat = 0; beat < 4; beat++) out.push({ midi: chord[0] - 12, beat, kind: "bass" });
  return out;
};

type Active = { scene: MusicScene; gain: GainNode; bar: number; next: number };
const FADE = 1.6;
const LOOKAHEAD = 0.8;

export class Music {
  private wanted: MusicScene | null = null;
  private active: Active | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly engine: AudioEngine = defaultAudio) { engine.onReady(() => this.apply()); }

  get scene(): MusicScene | null { return this.wanted; }
  setScene(scene: MusicScene | null): void { if (scene === this.wanted && (scene === null || this.active?.scene === scene)) return; this.wanted = scene; this.apply(); }

  refresh(): void { this.apply(); } // tras cambiar volúmenes o silencio

  private apply(): void {
    const handle = this.engine.music();
    const ctx = handle?.ctx;
    if (this.active && (this.active.scene !== this.wanted || !handle)) {
      const old = this.active; this.active = null;
      if (ctx) { old.gain.gain.cancelScheduledValues(ctx.currentTime); old.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE / 3); }
      setTimeout(() => { try { old.gain.disconnect(); } catch { /* ya desconectado */ } }, FADE * 1500);
    }
    if (!handle || !this.wanted) { if (!this.active && this.timer) { clearInterval(this.timer); this.timer = null; } return; }
    if (!this.active) {
      const gain = handle.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, handle.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1, handle.ctx.currentTime + FADE);
      gain.connect(handle.bus);
      this.active = { scene: this.wanted, gain, bar: 0, next: handle.ctx.currentTime + 0.05 };
    }
    if (!this.timer) this.timer = setInterval(() => this.tick(), 250);
    this.tick();
  }

  // Programa los compases que caen dentro de la ventana de anticipación.
  tick(): void {
    const handle = this.engine.music();
    const a = this.active;
    if (!handle || !a) { if (a) this.apply(); return; } // silenciada: se reanuda al volver a sonar
    const { ctx } = handle;
    const def = SCENES[a.scene];
    const beat = 60 / def.bpm;
    if (a.next < ctx.currentTime) a.next = ctx.currentTime + 0.05; // pestaña dormida: no recuperar el atraso
    while (a.next < ctx.currentTime + LOOKAHEAD) {
      for (const note of barNotes(a.scene, a.bar)) this.voice(ctx, a.gain, def, note, a.next + note.beat * beat, beat);
      a.next += beat * 4; a.bar++;
    }
  }

  private voice(ctx: AudioContext, out: GainNode, def: SceneDef, note: Note, at: number, beat: number): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    osc.frequency.value = midi(note.midi);
    let len: number, peak: number, attack: number;
    if (note.kind === "pad") { osc.type = def.pad; filter.frequency.value = 900; len = beat * 4.4; peak = def.padVol; attack = beat * 1.5; }
    else if (note.kind === "arp") { osc.type = "sine"; filter.frequency.value = 3000; len = beat * 1.6; peak = def.arpVol; attack = 0.02; }
    else { osc.type = "triangle"; filter.frequency.value = 400; len = beat * 0.7; peak = def.arpVol * 1.4; attack = 0.01; }
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(peak, at + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, at + len);
    osc.connect(filter); filter.connect(env); env.connect(out);
    osc.start(at); osc.stop(at + len + 0.05);
  }
}

export const music = new Music();
