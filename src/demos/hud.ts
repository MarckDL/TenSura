// HUD DOM de la demo 3D: barras, joystick, botones con enfriamiento radial y pantallas de pausa/resultado.
import { CSS, createJoystick } from "../arena3d/hudKit";
import { DODGE_CD, SKILLS, WAVES, blockedReason, stars, type SkillId, type World } from "./logic";

export type Button = "attack" | "dodge" | SkillId;
export interface HudHandlers { press: (b: Button) => void; release: (b: Button) => void; start: () => void; pause: (on: boolean) => void; menu: () => void; exit: (to: "game" | "25d") => void }

const svg = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS: Record<Button, string> = {
  attack: svg('<path d="M19 3l2 2-10 10-2-2zM7 12l5 5-2 2-2-2-3 3-2-2 3-3-2-2z"/>'),
  dodge: svg('<path d="M12 7c4 0 8 6 8 9s-4 4-8 4-8-1-8-4 4-9 8-9zM2 8h5v2H2zM3 4h7v2H3z"/>'),
  ray: svg('<path d="M14 1L4 14h6l-2 9 12-14h-7z"/>'),
  flame: svg('<path d="M12 2c2 5 7 7 7 13a7 7 0 01-14 0c0-3 2-5 3-6 0 2 1 3 2 3 2-3-1-6 2-10z"/>'),
  devour: svg('<path d="M3 4l3 6 3-5 3 6 3-6 3 5 3-6v9c0 5-4 9-9 9s-9-4-9-9z"/>'),
};
const KEYS: Record<Button, string> = { attack: "J", dodge: "Espacio", ray: "K", flame: "L", devour: "U" };
const NAMES: Record<Button, string> = { attack: "Atacar", dodge: "Esquivar", ray: SKILLS.ray.name, flame: SKILLS.flame.name, devour: SKILLS.devour.name };


const FACE = '<svg class="d3-face" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="23" r="12" fill="#f7d9c4"/><path d="M6 24C4 10 15 7 20 7l9-5-3 7c8 3 10 10 8 16l-5-9c-6 2-14 2-18-1z" fill="#4fe3d6"/><path d="M14 22h3v5h-3zM24 22h3v5h-3z" fill="#1e1b3a"/><path d="M10 40l4-6h12l4 6z" fill="#343a8f"/></svg>';

export const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const createHud = (parent: HTMLElement, on: HudHandlers) => {
  const el = document.createElement("div");
  el.className = "d3";
  el.innerHTML = `<style>${CSS}</style>
<div class="d3-fx"></div>
<div class="d3-zone" aria-label="Joystick de movimiento"></div><div class="d3-joy"><i></i></div>
<div class="d3-stats">${FACE}<div>
<div class="d3-bar" data-k="hp"><i style="background:#dc2626"></i><span></span></div>
<div class="d3-bar" data-k="mp"><i style="background:#0891b2"></i><span></span></div>
<div class="d3-learned"></div></div></div>
<div class="d3-top"><div class="d3-wave" aria-live="polite"></div><div class="d3-bar d3-boss" hidden><i style="background:#be123c"></i><span></span></div></div>
<div class="d3-banner" aria-live="polite"></div>
<button class="d3-pause" aria-label="Pausa">II</button>
<div class="d3-pad">${(Object.keys(ICONS) as Button[]).map((b) => `<button class="d3-btn d3-${b}" data-b="${b}" aria-label="${NAMES[b]} (${KEYS[b]})">${ICONS[b]}<b></b><em></em><u></u><small>${KEYS[b]}</small></button>`).join("")}</div>
<div class="d3-screen" role="dialog" aria-modal="true"></div>`;
  parent.appendChild(el);
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector(s) as T;
  const fx = $(".d3-fx"), screen = $(".d3-screen"), banner = $(".d3-banner"), wave = $(".d3-wave"), learned = $(".d3-learned"), bossBar = $(".d3-boss");

  const { stick, end: joyEnd } = createJoystick(el, $(".d3-zone"), $(".d3-joy"));

  const btns = [...el.querySelectorAll<HTMLButtonElement>(".d3-btn")];
  for (const b of btns) {
    const id = b.dataset.b as Button;
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); on.press(id); });
    b.addEventListener("pointerup", () => on.release(id));
    b.addEventListener("pointercancel", () => on.release(id));
    b.addEventListener("click", (e) => { if (e.detail === 0) { on.press(id); on.release(id); } }); // activación por teclado
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  $(".d3-pause").addEventListener("click", () => on.pause(true));

  const actions: Record<string, () => void> = {
    start: on.start, resume: () => on.pause(false), retry: on.start, menu: on.menu, exit: () => on.exit("game"), d25: () => on.exit("25d"),
  };
  screen.addEventListener("click", (e) => { const a = (e.target as HTMLElement).dataset.a; if (a) actions[a](); });
  const show = (html: string) => { joyEnd(); screen.innerHTML = html; screen.hidden = !html; screen.style.display = html ? "" : "none"; (screen.querySelector<HTMLElement>('[data-a="retry"]:not(.alt)') ?? screen.querySelector("button"))?.focus(); };
  const row = (...b: [string, string, boolean?][]) => `<div class="d3-row">${b.map(([a, t, alt]) => `<button data-a="${a}"${alt ? ' class="alt"' : ""}>${t}</button>`).join("")}</div>`;

  const bar = (k: HTMLElement, v: number, max: number, text: string) => {
    (k.firstElementChild as HTMLElement).style.width = `${Math.max(0, (v / max) * 100)}%`;
    k.lastElementChild!.textContent = text;
  };
  let bannerT = 0;

  return {
    el, fx, stick,
    banner: (text: string, secs = 1.8) => { banner.textContent = text; bannerT = secs; banner.style.opacity = "1"; },
    menu: () => show(`<h2>Bosque de Jura</h2><p>Cuatro oleadas y un jefe. Muévete con el joystick o WASD/flechas. Ataca (J), esquiva (Espacio), Rayo Negro (K), Aliento de Llamas (L) y Depredador (U) para devorar presas debilitadas y aprender de ellas. Pausa: Esc.</p>${row(["start", "Empezar"], ["d25", "Demo 2.5D", true], ["exit", "Volver al juego", true])}`),
    paused: () => show(`<h2>Pausa</h2>${row(["resume", "Continuar"], ["retry", "Reintentar", true], ["menu", "Menú", true])}`),
    hide: () => show(""),
    result: (w: World, bestCombo: number) => {
      const n = stars(w), win = w.phase === "victory";
      show(`<h2>${win ? "Victoria" : "Derrota"}</h2>${win ? `<p style="font-size:max(24px,7vmin);color:#fde047" aria-label="${n} de 3 estrellas">${"★".repeat(n)}${"☆".repeat(3 - n)}</p>` : ""}
<dl><dt>Tiempo</dt><dd>${clock(w.time)}</dd><dt>Bajas</dt><dd>${w.kills}</dd><dt>Experiencia</dt><dd>${w.xp}</dd><dt>Daño recibido</dt><dd>${w.damageTaken}</dd><dt>Golpes seguidos</dt><dd>${bestCombo}</dd><dt>Presas asimiladas</dt><dd>${w.learned.length}/3</dd></dl>${row(["menu", "Menú", true], ["retry", "Reintentar"])}`);
    },
    update: (w: World, dt: number, bossName: string) => {
      const h = w.hero;
      bar($('[data-k="hp"]'), h.hp, h.maxHp, `${Math.ceil(h.hp)} / ${h.maxHp}`);
      bar($('[data-k="mp"]'), h.mp, h.maxMp, `${Math.floor(h.mp)} / ${h.maxMp}`);
      const last = w.wave === WAVES.length - 1;
      wave.textContent = last ? "Jefe final" : `Oleada ${w.wave + 1}/${WAVES.length - 1}`;
      const boss = w.enemies.find((e) => e.kind === "boss");
      bossBar.hidden = !boss;
      if (boss) bar(bossBar, boss.hp, boss.maxHp, bossName);
      learned.textContent = w.learned.length ? `Asimilado: ${w.learned.map((k) => ({ wolf: "Agilidad", goblin: "Astucia", orc: "Vigor", boss: "" })[k]).join(" · ")}` : "";
      for (const b of btns) {
        const id = b.dataset.b as Button;
        if (id === "attack") continue;
        const left = w.cd[id], total = id === "dodge" ? DODGE_CD : SKILLS[id].cd;
        b.style.setProperty("--cd", `${left / total}turn`);
        b.querySelector("em")!.textContent = left > 0.3 ? String(Math.ceil(left)) : "";
        const why = id === "dodge" ? "" : blockedReason(w, id);
        b.querySelector("u")!.textContent = why === "recarga" ? "" : why;
        b.classList.toggle("off", why !== "" && why !== "recarga");
        if (id === "devour") b.classList.toggle("ready", why === "");
      }
      bannerT -= dt;
      if (bannerT <= 0) banner.style.opacity = "0";
    },
  };
};
