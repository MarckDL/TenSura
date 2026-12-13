import { SFX, type Layer, type SfxId } from "./sfx";

export type Volumes = { master: number; sfx: number; music: number };
export type PlayOpts = { volume?: number; pitch?: number };
export const MAX_VOICES = 24;
const clamp01 = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);

// Generador propio con semilla (mulberry32): la variación de tono/volumen no usa Math.random y es reproducible en tests.
export const seeded = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

type Ctor = typeof AudioContext;
const defaultFactory = (): AudioContext | null => {
  const Ctx: Ctor | undefined = typeof window === "undefined" ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext);
  return Ctx ? new Ctx() : null; // sin AudioContext (jsdom, navegadores viejos) todo es no-op
};

// Motor: el contexto se crea en el primer gesto del usuario (autoplay). Buses master → (sfx | music).
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private sfxBus!: GainNode; private musicBus!: GainNode;
  private noise: AudioBuffer | null = null;
  private voices: number[] = []; // instantes de fin de cada voz activa
  private last = new Map<string, number>();
  private volumes: Volumes = { master: 0.4, sfx: 0.6, music: 0.25 };
  private muted = false;
  private readyListeners: (() => void)[] = [];
  private human = seeded(0x7e5a);

  constructor(private readonly factory: () => AudioContext | null = defaultFactory) {}

  get unlocked(): boolean { return this.ctx !== null; }
  get audible(): boolean { return !this.muted && this.volumes.master > 0; }

  // Crea o reanuda el contexto; llamar desde un gesto del usuario. Devuelve si hay audio disponible.
  unlock(): boolean {
    if (!this.ctx) {
      try { this.ctx = this.factory(); } catch { this.ctx = null; }
      if (!this.ctx) return false;
      const ctx = this.ctx;
      this.master = ctx.createGain(); this.sfxBus = ctx.createGain(); this.musicBus = ctx.createGain();
      // Paso bajo suave: quita el filo agudo de los efectos sintetizados.
      const soften = ctx.createBiquadFilter(); soften.type = "lowpass"; soften.frequency.value = 5500;
      this.sfxBus.connect(soften); soften.connect(this.master); this.musicBus.connect(this.master); this.master.connect(ctx.destination);
      this.applyVolumes(true);
      for (const listener of this.readyListeners) listener();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume?.()?.catch?.(() => undefined);
    return true;
  }

  onReady(listener: () => void): () => void {
    this.readyListeners.push(listener);
    if (this.ctx) listener();
    return () => { this.readyListeners = this.readyListeners.filter((item) => item !== listener); };
  }

  setVolumes(volumes: Partial<Volumes>): void {
    this.volumes = { master: clamp01(volumes.master ?? this.volumes.master), sfx: clamp01(volumes.sfx ?? this.volumes.sfx), music: clamp01(volumes.music ?? this.volumes.music) };
    this.applyVolumes();
  }
  mute(value: boolean): void { this.muted = value; this.applyVolumes(); }

  private applyVolumes(immediate = false): void {
    if (!this.ctx) return;
    const at = this.ctx.currentTime;
    const set = (node: GainNode, value: number) => (immediate ? (node.gain.value = value) : node.gain.setTargetAtTime(value, at, 0.03));
    set(this.master, this.muted ? 0 : this.volumes.master); set(this.sfxBus, this.volumes.sfx); set(this.musicBus, this.volumes.music);
  }

  // Baja la música a `level` (0..1 de su volumen) durante `seconds` y la devuelve (ducking: fanfarria de evolución).
  duck(level: number, seconds: number): void {
    if (!this.ctx) return;
    const at = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(this.volumes.music * clamp01(level), at, 0.12);
    this.musicBus.gain.setTargetAtTime(this.volumes.music, at + seconds, 0.6);
  }

  // Para la música: contexto y bus (null mientras no hay gesto, está silenciado o la música está a 0).
  music(): { ctx: AudioContext; bus: GainNode } | null {
    return this.ctx && this.audible && this.volumes.music > 0 ? { ctx: this.ctx, bus: this.musicBus } : null;
  }
  get context(): AudioContext | null { return this.ctx; }

  // Reproduce un efecto. Devuelve false si se descartó (sin contexto, mudo, repetición demasiado rápida o demasiadas voces).
  play(id: SfxId, opts: PlayOpts = {}): boolean {
    const ctx = this.ctx;
    const def = SFX[id];
    if (!ctx || !def || !this.audible || this.volumes.sfx <= 0) return false;
    const now = ctx.currentTime;
    this.voices = this.voices.filter((end) => end > now);
    if (this.voices.length >= MAX_VOICES) return false;
    const lastAt = this.last.get(id);
    if (lastAt !== undefined && (now - lastAt) * 1000 < (def.gapMs ?? 45)) return false;
    this.last.set(id, now);
    // Humanizar: ±3 % de tono y ±8 % de volumen en cada reproducción.
    const volume = clamp01((opts.volume ?? 1) * (0.92 + this.human() * 0.16));
    const pitch = (opts.pitch && opts.pitch > 0 ? opts.pitch : 1) * (0.97 + this.human() * 0.06);
    let end = now;
    for (const layer of def.layers) { this.layer(ctx, layer, now, volume, pitch); end = Math.max(end, now + (layer.at ?? 0) + layer.d + 0.03); }
    this.voices.push(end);
    return true;
  }

  private noiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noise) {
      const length = Math.max(1, Math.floor(ctx.sampleRate));
      this.noise = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }

  private layer(ctx: AudioContext, layer: Layer, now: number, volume: number, pitch: number): void {
    const start = now + (layer.at ?? 0);
    const end = start + layer.d;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, layer.v * volume), start + Math.min(layer.a ?? 0.004, layer.d / 2));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    gain.connect(this.sfxBus);
    let source: OscillatorNode | AudioBufferSourceNode;
    let freq: AudioParam;
    if (layer.n) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(ctx); src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = layer.n; filter.Q.value = layer.q ?? 1;
      src.connect(filter); filter.connect(gain);
      source = src; freq = filter.frequency;
    } else {
      const osc = ctx.createOscillator();
      osc.type = layer.w ?? "sine";
      osc.connect(gain);
      source = osc; freq = osc.frequency;
    }
    freq.setValueAtTime(layer.f * pitch, start);
    if (layer.f2 && layer.f2 !== layer.f) freq.exponentialRampToValueAtTime(layer.f2 * pitch, end);
    source.start(start);
    source.stop(end + 0.02);
  }
}

export const audio = new AudioEngine();
