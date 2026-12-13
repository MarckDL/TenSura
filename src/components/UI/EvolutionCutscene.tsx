import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "../../audio/audioEngine";
import { allyDefsById } from "../../data/allies";
import { skillsById } from "../../data/skills";
import { installCutsceneTriggers } from "../../store/cutsceneTriggers";
import { useCutscene, type CutsceneItem } from "../../store/useCutscene";
import { AllyPortrait } from "../icons/AllyPortrait";
import { SkillIcon } from "../icons/SkillIcons";
import { RaceAvatar } from "./RaceAvatar";
import "./evolutionCutscene.css";

// Tiempos de la animación (ms): aura 0-1,4 s, destello 1,4-2,1 s, revelación 2,1-3,4 s, botón desde 3,4 s. Debe coincidir con evolutionCutscene.css.
export const PHASE_MS = [1400, 2100, 3400] as const;
export const SKIP_AFTER_MS = 1000;
const PITCH = { race: 1, ally: 1.12, skill: 1.26 } as const;
const PARTICLES = Array.from({ length: 20 }, (_, i) => { const a = (i * 18 * Math.PI) / 180; const r = 110 + (i % 3) * 40; return { x: Math.round(Math.cos(a) * r), y: Math.round(Math.sin(a) * r) }; });

const reducedMotion = () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

const Visual = ({ item, id }: { item: CutsceneItem; id: string }) => {
  if (item.kind === "race") return <RaceAvatar raceId={id} golden />;
  if (item.kind === "ally") { const def = allyDefsById[id]; return def ? <AllyPortrait kind={def.shape.kind} color={def.shape.color} size={132} /> : null; }
  return <span className="evo-icon"><SkillIcon skill={skillsById[id]} size={112} /></span>;
};

function Scene({ item }: { item: CutsceneItem }) {
  const dismiss = useCutscene((state) => state.dismiss);
  const reduced = useRef(reducedMotion()).current;
  const [phase, setPhase] = useState(reduced ? 3 : 0);
  const [canSkip, setCanSkip] = useState(reduced);
  const dialog = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => { if (useCutscene.getState().queue[0]?.id === item.id) dismiss(); }, [dismiss, item.id]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    audio.play(item.special ? "evolve-ultimate" : "evolve", { pitch: PITCH[item.kind] });
    audio.duck(0.2, reduced ? 2 : 4); // la música baja mientras suena la fanfarria
    const timers = reduced ? [] : [...PHASE_MS.map((ms, i) => setTimeout(() => setPhase(i + 1), ms)), setTimeout(() => setCanSkip(true), SKIP_AFTER_MS)];
    return () => { timers.forEach(clearTimeout); if (previous?.isConnected) previous.focus(); };
  }, [item, reduced]);

  useEffect(() => { if (phase === 3) button.current?.focus(); }, [phase]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Tab") { event.preventDefault(); button.current?.focus(); return; } // el foco no sale de la ventana
      if (!canSkip || (event.key !== "Escape" && event.key !== "Enter")) return;
      if (event.key === "Enter" && event.target instanceof HTMLButtonElement) return; // el botón ya cierra con su clic
      event.preventDefault(); close();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [canSkip, close]);

  const tone = item.kind;
  return (
    <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="evo-title" tabIndex={-1} data-phase={phase} data-tone={tone}
      className={`evo night-sky ${item.special ? "evo-special" : ""} ${reduced ? "evo-reduced" : ""}`} onClick={() => { if (canSkip) close(); }}>
      <div className="evo-stage" aria-hidden="true">
        {[0, 1, 2].map((i) => <span key={i} className="evo-aura" style={{ animationDelay: `${i * 0.3}s` }} />)}
        <div className="evo-before"><Visual item={item} id={item.fromId} /></div>
        <span className="evo-wave" />
        {item.special && <span className="evo-ring" />}
        {PARTICLES.map((p, i) => <span key={i} className="evo-particle" style={{ "--x": `${p.x}px`, "--y": `${p.y}px` } as React.CSSProperties} />)}
        <div className="evo-after"><Visual item={item} id={item.toId} /></div>
      </div>
      <span className="evo-flash" aria-hidden="true" />
      <h2 id="evo-title" className="evo-title">¡Evolución!</h2>
      <p className="evo-name"><span className="evo-from">{item.fromName}</span>{item.fromId !== item.toId && " → "}<b>{item.name}</b></p>
      {item.chips.length > 0 && <ul className="evo-chips" aria-label="Mejoras obtenidas">{item.chips.map((chip, i) => <li key={chip} style={{ animationDelay: `${2.3 + i * 0.12}s` }}>{chip}</li>)}</ul>}
      <p className="sr-only" aria-live="polite">{phase >= 2 ? `¡Evolución! ${item.fromName} ahora es ${item.name}. ${item.chips.join(", ")}` : ""}</p>
      <div className="evo-actions">
        {phase === 3 ? <button ref={button} type="button" data-sfx="none" className="evo-continue" onClick={(event) => { event.stopPropagation(); close(); }}>Continuar</button> : <span className="evo-hint">{canSkip ? "Clic, Esc o Intro para omitir" : ""}</span>}
      </div>
    </div>
  );
}

// Animación a pantalla completa al evolucionar (raza, aliado o habilidad). Las evoluciones seguidas se encolan.
export function EvolutionCutscene() {
  useEffect(() => installCutsceneTriggers(), []);
  const current = useCutscene((state) => state.queue[0]);
  return current ? <Scene key={current.id} item={current} /> : null;
}
