import { describe, expect, it, vi } from "vitest";
import { AudioEngine, MAX_VOICES } from "../src/audio/audioEngine";
import { ArenaAudio, castSfx, sfxForEvents } from "../src/audio/arenaAudio";
import { sfxForClick } from "../src/audio/AudioProvider";
import { barNotes, Music } from "../src/audio/music";
import { SFX, SFX_IDS } from "../src/audio/sfx";
import { SKILL_SFX, skillSfxId } from "../src/audio/skillSfx";
import { skillMechanics } from "../src/data/skillMechanics";
import { skillsById } from "../src/data/skills";
import { toArenaSkill } from "../src/arena/skills";
import { AUDIO_DEFAULTS, sanitizeAudio } from "../src/store/useAudioSettings";
import type { ArenaActor, ArenaEvent, ArenaState } from "../src/arena/types";

// AudioContext falso: registra nodos y no toca audio real.
const param = () => ({ value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
const node = (extra: object = {}) => ({ connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), ...extra });
const fakeCtx = () => {
  const gains: ReturnType<typeof node>[] = [];
  const ctx = {
    currentTime: 0, sampleRate: 100, state: "suspended", destination: {}, resume: vi.fn(async () => undefined), gains,
    createGain: vi.fn(() => { const g = node({ gain: param() }); gains.push(g); return g; }),
    createOscillator: vi.fn(() => node({ frequency: param(), type: "sine" })),
    createBiquadFilter: vi.fn(() => node({ frequency: param(), Q: param(), type: "lowpass" })),
    createBufferSource: vi.fn(() => node({ buffer: null, loop: false })),
    createBuffer: vi.fn((_c: number, length: number) => ({ getChannelData: () => new Float32Array(length) })),
  };
  return ctx;
};
const make = () => { const ctx = fakeCtx(); const engine = new AudioEngine(() => ctx as unknown as AudioContext); return { ctx, engine }; };

describe("catálogo de efectos", () => {
  it("tiene al menos 30 efectos con capas válidas", () => {
    expect(SFX_IDS.length).toBeGreaterThanOrEqual(30);
    for (const id of SFX_IDS) for (const layer of SFX[id].layers) { expect(layer.f).toBeGreaterThan(0); expect(layer.d).toBeGreaterThan(0); expect(layer.v).toBeGreaterThan(0); }
  });
  it("cada efecto construye su grafo sin lanzar", () => {
    const { ctx, engine } = make(); engine.unlock();
    for (const id of SFX_IDS) { ctx.currentTime += 5; expect(engine.play(id), id).toBe(true); }
    expect(ctx.createOscillator).toHaveBeenCalled(); expect(ctx.createBufferSource).toHaveBeenCalled();
  });
});

describe("AudioEngine", () => {
  it("no hace nada sin AudioContext (jsdom) ni antes del primer gesto", () => {
    const none = new AudioEngine();
    expect(none.unlock()).toBe(false); expect(none.play("ui-click")).toBe(false);
    const { ctx, engine } = make();
    expect(engine.play("ui-click")).toBe(false); expect(ctx.createGain).not.toHaveBeenCalled();
    expect(engine.unlock()).toBe(true); expect(ctx.resume).toHaveBeenCalled(); expect(engine.play("ui-click")).toBe(true);
  });
  it("limita la repetición por efecto y las voces simultáneas", () => {
    const { ctx, engine } = make(); engine.unlock();
    expect(engine.play("hit-light")).toBe(true);
    expect(engine.play("hit-light")).toBe(false);
    ctx.currentTime += 0.1; expect(engine.play("hit-light")).toBe(true);
    ctx.currentTime += 10;
    let played = 0;
    for (const id of SFX_IDS) if (engine.play(id)) played++;
    expect(played).toBe(MAX_VOICES);
  });
  it("aplica volúmenes y silencio a los buses", () => {
    const { ctx, engine } = make(); engine.setVolumes({ master: 0.5, music: 2 }); engine.unlock();
    const [master, sfxBus, musicBus] = ctx.gains;
    expect(master.gain.value).toBe(0.5); expect(musicBus.gain.value).toBe(1); expect(sfxBus.gain.value).toBe(0.6);
    engine.mute(true); expect(master.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, expect.any(Number));
    expect(engine.play("ui-click")).toBe(false); expect(engine.music()).toBeNull();
    engine.mute(false); expect(engine.play("ui-click")).toBe(true);
  });
});

describe("música", () => {
  it("es determinista y distinta por escena", () => {
    expect(barNotes("city", 3)).toEqual(barNotes("city", 3));
    expect(barNotes("boss", 0)).not.toEqual(barNotes("city", 0));
    expect(barNotes("boss", 0).some((n) => n.kind === "bass")).toBe(true);
  });
  it("programa notas al elegir escena tras desbloquear y se calla al apagarla", () => {
    vi.useFakeTimers();
    const { ctx, engine } = make(); const m = new Music(engine);
    m.setScene("city"); expect(ctx.createOscillator).not.toHaveBeenCalled();
    engine.unlock(); expect(ctx.createOscillator).toHaveBeenCalled();
    m.setScene("combat"); expect(m.scene).toBe("combat");
    m.setScene(null); vi.advanceTimersByTime(5000);
    vi.useRealTimers();
  });
});

const actor = (over: Partial<ArenaActor>): ArenaActor => ({ id: "a", side: "player", defId: "x", x: 0, y: 0, maxHp: 100, hp: 100, skills: [], state: "idle", flags: {}, perks: {}, cooldownsMs: {}, ...over } as unknown as ArenaActor);
const state = (actors: ArenaActor[], over: Partial<ArenaState> = {}): ArenaState => ({ timeMs: 0, floorY: 0, width: 1000, actors, projectiles: [], corpses: [], events: [], status: "running", ...over });

describe("eventos de arena → sonidos", () => {
  const player = actor({ id: "player" });
  const foe = actor({ id: "foe", side: "enemy" });
  const s = state([player, foe]);
  const ev = (e: Partial<ArenaEvent>): ArenaEvent => ({ type: "hit", actorId: "player", ...e });
  it("golpes, elementos y daño recibido", () => {
    expect(sfxForEvents(s, [ev({ targetId: "foe", combo: 0, amount: 3 })])[0].id).toBe("hit-light");
    expect(sfxForEvents(s, [ev({ targetId: "foe", combo: 2, amount: 3 })])[0].id).toBe("hit-heavy");
    expect(sfxForEvents(s, [ev({ targetId: "foe", element: "fire", amount: 3 })])[0].id).toBe("hit-fire");
    expect(sfxForEvents(s, [ev({ targetId: "foe", element: "dark", amount: 60 })])[0].id).toBe("hit-crit");
    expect(sfxForEvents(s, [ev({ actorId: "foe", targetId: "player", amount: 3 })])[0].id).toBe("hurt");
  });
  it("muerte, absorción, poción y lanzamientos por mecánica", () => {
    expect(sfxForEvents(s, [ev({ type: "kill", targetId: "foe" })])[0].id).toBe("enemy-die");
    expect(sfxForEvents(s, [ev({ type: "devour" })])[0].id).toBe("absorb");
    expect(sfxForEvents(s, [ev({ type: "potion" })])[0].id).toBe("potion");
    const caster = actor({ id: "c", skills: [{ id: "s1", kind: "area" }, { id: "s2", kind: "heal" }, { id: "s3", kind: "buff" }, { id: "s4", kind: "summon" }, { id: "fire-dash", kind: "projectile" }] as never });
    expect(["s1", "s2", "s3", "s4", "fire-dash", "zz"].map((id) => castSfx(id, caster))).toEqual(["cast-nova", "cast-heal", "cast-buff", "cast-summon", "cast-dash", "cast-projectile"]);
  });
  it("ArenaAudio detecta jefe, esquiva, salto y resultado", () => {
    const played: string[] = []; const scenes: (string | null)[] = [];
    const a = new ArenaAudio((id) => played.push(id), (sc) => scenes.push(sc));
    a.feed(s, [], { jump: true }); a.feed(s, [], { jump: true });
    a.feed(state([actor({ id: "player", state: "dodge" }), foe]), []);
    a.feed(state([player, foe], { status: "won" }), []);
    expect(played).toEqual(["jump", "dodge", "dash-whoosh", "victory"]); expect(scenes[0]).toBe("combat");
    a.dispose(); expect(scenes.at(-1)).toBe("city");
  });
});

describe("clic de UI y ajustes", () => {
  const btn = (html: string) => { document.body.innerHTML = html; return document.querySelector("button, span"); };
  it("mapea botones por texto", () => {
    expect(sfxForClick(btn("<button>Fabricar espada</button>"))).toBe("craft");
    expect(sfxForClick(btn("<button>Comprar</button>"))).toBe("buy");
    expect(sfxForClick(btn("<button>Evolucionar</button>"))).toBeNull(); // suena la fanfarria de la animación
    expect(sfxForClick(btn("<button>Equipar</button>"))).toBe("equip");
    expect(sfxForClick(btn("<button>Desequipar</button>"))).toBe("unequip");
    expect(sfxForClick(btn("<button>Fusionar</button>"))).toBe("fuse");
    expect(sfxForClick(btn("<button aria-pressed='false'>Fuego</button>"))).toBe("select");
    expect(sfxForClick(btn("<button>Mejorar</button>"))).toBeNull();
    expect(sfxForClick(btn("<nav aria-label='Secciones'><button aria-label='Combate'>x</button></nav>"))).toBe("tab");
    expect(sfxForClick(btn("<button aria-disabled='true'>Ok</button>"))).toBe("error");
    expect(sfxForClick(btn("<button data-sfx='none'>Probar sonido</button>"))).toBeNull();
    expect(sfxForClick(btn("<button><span>Guardar</span></button>").querySelector("span"))).toBe("ui-click");
    expect(sfxForClick(btn("<p>texto</p>") as Element | null)).toBeNull();
  });
  it("sanea los ajustes persistidos", () => {
    expect(sanitizeAudio(null)).toEqual(AUDIO_DEFAULTS);
    expect(AUDIO_DEFAULTS).toMatchObject({ master: 0.4, music: 0.25 });
    expect(sanitizeAudio({ master: 5, sfx: -1, music: "x", muted: true })).toEqual({ master: 1, sfx: 0, music: 0.25, muted: true });
  });
  it("persiste en su propia clave", async () => {
    const { useAudioSettings } = await import("../src/store/useAudioSettings");
    useAudioSettings.getState().set({ music: 0.2, muted: true });
    expect(JSON.parse(localStorage.getItem("tensura-audio-v1")!)).toMatchObject({ music: 0.2, muted: true });
  });
});

describe("sonido ronda 2", () => {
  it("el mapa de habilidades cubre toda activa del arena y las mecánicas, con >= 40 timbres distintos", () => {
    const active = Object.values(skillsById).filter((def) => toArenaSkill(def)).map((def) => def.id);
    for (const id of [...Object.keys(skillMechanics), ...active]) expect(SKILL_SFX[id], id).toBeDefined();
    expect(Object.keys(SKILL_SFX).length).toBeGreaterThanOrEqual(40);
    const timbres = new Set(Object.keys(SKILL_SFX).map((id) => JSON.stringify(SFX[`skill-${id}` as keyof typeof SFX].layers)));
    expect(timbres.size).toBe(Object.keys(SKILL_SFX).length);
  });
  it("las definitivas y Manas tienen casteo largo de 2 capas con cola; los nuevos son más suaves", () => {
    const big = SFX["skill-ciel-manas"]; const small = SFX["skill-thrower"];
    expect(Math.max(...big.layers.map((l) => (l.at ?? 0) + l.d))).toBeGreaterThan(1.8);
    expect(big.layers.some((l) => l.n === "lowpass" && l.d >= 1.4)).toBe(true);
    expect(Math.max(...small.layers.map((l) => l.v))).toBeLessThanOrEqual(0.5 * 0.8 + 1e-9);
    expect(Math.max(...SFX.evolve.layers.map((l) => l.v))).toBeLessThan(0.5);
  });
  it("castSfx usa el timbre propio y mantiene el genérico para el resto", () => {
    expect(castSfx("flame-breath", undefined)).toBe("skill-flame-breath");
    expect(skillSfxId("nope")).toBeNull();
    expect(castSfx("nope", undefined)).toBe("cast-projectile");
  });
  it("los golpes y el daño alternan 3 variantes por contador, y los pasos y el aterrizaje suenan", () => {
    const played: string[] = [];
    const a = new ArenaAudio((id) => played.push(id), () => undefined);
    const player = actor({ id: "player" }); const foe = actor({ id: "foe", side: "enemy" });
    const hit = { type: "hit", actorId: "player", targetId: "foe", combo: 0, amount: 3 } as ArenaEvent;
    const hurt = { type: "hit", actorId: "foe", targetId: "player", amount: 3 } as ArenaEvent;
    for (let i = 0; i < 4; i++) a.feed(state([player, foe]), [hit, hurt]);
    expect(played.filter((id) => id.startsWith("melee"))).toEqual(["melee-1", "melee-2", "melee-3", "melee-1"]);
    expect(played.filter((id) => id.startsWith("hurt"))).toEqual(["hurt-1", "hurt-2", "hurt-3", "hurt-1"]);
    played.length = 0;
    const run = (timeMs: number, y: number) => state([actor({ id: "player", state: "run", vx: 200, y } as never), foe], { timeMs });
    a.feed(run(1000, 0), []); a.feed(run(1100, 0), []); a.feed(run(1500, 0), []);
    expect(played).toEqual(["step-1", "step-2"]);
    played.length = 0; a.feed(run(1600, -50), []); a.feed(run(1700, 0), []);
    expect(played).toEqual(["land"]);
    expect(sfxForEvents(state([player, foe]), [{ type: "hit", actorId: "foe", targetId: "player", amount: 0 }])[0].id).toBe("block");
    const shielded = actor({ id: "player", buffs: [{ reflect: 0.6 }] } as never);
    expect(sfxForEvents(state([shielded, foe]), [{ type: "hit", actorId: "foe", targetId: "player", amount: 5 }])[0].id).toBe("reflect");
    expect(sfxForEvents(state([actor({ id: "al", side: "ally" }), foe]), [{ type: "kill", actorId: "foe", targetId: "al" }])[0].id).toBe("ally-die");
  });
  it("humaniza tono (±3 %) y volumen en cada reproducción, y puede bajar la música", () => {
    const { ctx, engine } = make(); engine.unlock();
    const freqs: number[] = [];
    ctx.createOscillator.mockImplementation(() => { const o = node({ frequency: param(), type: "sine" }); (o.frequency.setValueAtTime as ReturnType<typeof vi.fn>).mockImplementation((f: number) => freqs.push(f)); return o; });
    for (let i = 0; i < 6; i++) { ctx.currentTime += 1; engine.play("jump"); }
    expect(new Set(freqs).size).toBeGreaterThan(1);
    for (const f of freqs) { expect(f).toBeGreaterThanOrEqual(260 * 0.97 - 1e-6); expect(f).toBeLessThanOrEqual(260 * 1.03 + 1e-6); }
    const musicBus = ctx.gains[2]; engine.duck(0.2, 4);
    expect(musicBus.gain.setTargetAtTime).toHaveBeenCalledWith(0.25 * 0.2, ctx.currentTime, expect.any(Number));
    expect(musicBus.gain.setTargetAtTime).toHaveBeenLastCalledWith(0.25, ctx.currentTime + 4, expect.any(Number));
  });
});
