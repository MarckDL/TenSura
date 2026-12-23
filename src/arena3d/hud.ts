// HUD DOM del combate 3D: barras, joystick, botones reales del jugador (con recarga radial y motivo) y pausa.
import { basicModeLabel, skillName, type BossBar } from "../arena/hud";
import { POTION_COOLDOWN_MS, POTION_LIMIT_PER_FIGHT, type PotionKind } from "../data/potions";
import type { PotionHooks } from "../arena/runner";
import type { ArenaState } from "../arena/types";
import type { BasicAttackMode } from "../types/game";
import { DODGE_COOLDOWN_MS } from "../arena/constants";
import { CSS, createJoystick } from "./hudKit";
import { devourBlock, potionBlock, skillBlock } from "./reasons";

export type Button = "attack" | "dodge" | "jump" | "devour" | "s1" | "s2" | "s3" | "s4" | "hp" | "mp" | "cure";
export type HudHandlers = { press: (b: Button) => void; release: (b: Button) => void; pause: (on: boolean) => void; exit: () => void };

export const HELP = "WASD/flechas mover · J atacar · Espacio/K esquivar · Shift saltar · 1-4 habilidades · L devorar · Q/E/R pociones · Esc pausa";

// teclas del teclado (event.key en minúsculas) -> botón
export const KEYS: Record<string, Button> = { j: "attack", " ": "dodge", k: "dodge", shift: "jump", l: "devour", "1": "s1", "2": "s2", "3": "s3", "4": "s4", q: "hp", e: "mp", r: "cure" };
const LABELS: Record<Button, [key: string, name: string]> = {
  s1: ["1", ""], s2: ["2", ""], s3: ["3", ""], s4: ["4", ""], jump: ["Shift", "Saltar"], dodge: ["Espacio", "Esquivar"], attack: ["J", "Atacar"], devour: ["L", "Devorar"],
  hp: ["Q", "Vida"], mp: ["E", "Maná"], cure: ["R", "Antídoto"],
};
const ORDER: Button[] = ["hp", "mp", "cure", "devour", "s1", "s2", "s3", "s4", "jump", "dodge", "attack"];

const EXTRA = `
.a3 .d3-pad{width:auto;height:auto;display:grid;grid-template-columns:repeat(4,var(--s));grid-auto-rows:var(--s);gap:calc(var(--s)*.34) calc(var(--s)*.22);--s:max(44px,11.5vmin)}
.a3 .d3-btn{position:relative;font-size:calc(var(--s)*.34);line-height:1}
.a3 .d3-btn span{font-size:max(9px,calc(var(--s)*.165));line-height:1.05;width:calc(var(--s)*1.12);text-align:center;max-height:3.2em;overflow:hidden}
.a3 .d3-btn em{align-items:start;padding-top:1px}
.a3 .d3-banner{font-size:max(17px,3.8vmin);top:15%;padding:0 12vw}
.a3 .d3-btn u{top:auto;bottom:calc(100% - 2px);font-size:max(10px,calc(var(--s)*.2))}
.a3 .a-hp,.a3 .a-mp,.a3 .a-cure{background:#14532ddd}.a3 .a-devour{background:#134e4add}.a3 .a-attack{background:#9a3412dd;border-color:#fed7aa}
.a3 .d3-btn[class*="a-s"]{background:#3b0764dd}
.a3 .d3-bar i{transition:width .1s}
.a3-rows{font-size:max(10px,2.2vmin);margin-top:2px}.a3-rows div{display:flex;gap:6px;align-items:center}.a3-rows b{display:inline-block;height:5px;background:#4ade80}
.a3-log{position:absolute;left:calc(env(safe-area-inset-left,0px) + 2*var(--u));top:max(110px,27vmin);font-size:max(10px,2.1vmin);color:#cbd5e1;white-space:pre-line;font-weight:600}
.a3-help{position:absolute;left:50%;bottom:calc(1*var(--u));transform:translateX(-50%);width:min(52ch,40vw);text-align:center;font-size:max(10px,2.1vmin);color:#cbd5e1;font-weight:600}
.a3 .d3-pause.q{right:calc(env(safe-area-inset-right,0px) + max(56px,12vmin))}
.a3-danger{position:absolute;inset:0;border:6px solid #ef4444aa;pointer-events:none}
.a3 .d3-top{max-width:52vw}
@media (max-width:700px){.a3 .d3-pad{--s:13vw}.a3-help{display:none}}
`;

export const createHud = (parent: HTMLElement, stageName: string, on: HudHandlers, basicMode: BasicAttackMode | undefined, showHelp: boolean, scale: number) => {
  const el = document.createElement("div");
  el.className = "d3 a3";
  el.innerHTML = `<style>${CSS}${EXTRA}</style>
<div class="d3-fx"></div><div class="a3-danger" hidden></div>
<div class="d3-zone" aria-label="Joystick de movimiento"></div><div class="d3-joy"><i></i></div>
<div class="d3-stats"><div>
<div class="d3-bar" data-k="hp"><i style="background:#dc2626"></i><span></span></div>
<div class="d3-bar" data-k="mp"><i style="background:#0891b2"></i><span></span></div>
<div class="d3-learned"></div><div class="a3-rows"></div></div></div>
<div class="a3-log" aria-live="polite"></div>
<div class="d3-top"><div class="d3-wave" aria-live="polite"></div><div class="d3-bar d3-boss" hidden><i style="background:#be123c"></i><span></span></div></div>
<div class="d3-banner" aria-live="polite"></div>
<button class="d3-pause q" aria-label="Ayuda de teclas">?</button><button class="d3-pause p" aria-label="Pausa">II</button>
<div class="a3-help"></div>
<div class="d3-pad">${ORDER.map((b) => `<button class="d3-btn a-${b}" data-b="${b}"><span>${LABELS[b][1]}</span><b></b><em></em><u></u><small>${LABELS[b][0]}</small></button>`).join("")}</div>
<div class="d3-screen" role="dialog" aria-modal="true" style="display:none"></div>`;
  parent.appendChild(el);
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector(s) as T;
  const fx = $(".d3-fx"), screen = $(".d3-screen"), banner = $(".d3-banner"), wave = $(".d3-wave"), info = $(".d3-learned"), rows = $(".a3-rows"), log = $(".a3-log"), help = $(".a3-help"), boss = $(".d3-boss"), danger = $(".a3-danger");
  help.textContent = HELP;
  for (const node of [$(".d3-stats"), $(".d3-pad")]) node.style.zoom = String(scale);
  const { stick, end: joyEnd } = createJoystick(el, $(".d3-zone"), $(".d3-joy"));

  const buttons = new Map<Button, HTMLButtonElement>();
  for (const b of el.querySelectorAll<HTMLButtonElement>(".d3-btn")) {
    const id = b.dataset.b as Button;
    buttons.set(id, b);
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); on.press(id); });
    b.addEventListener("pointerup", () => on.release(id));
    b.addEventListener("pointercancel", () => on.release(id));
    b.addEventListener("click", (e) => { if (e.detail === 0) { on.press(id); on.release(id); } }); // activación por teclado
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  let helpLeft = showHelp ? 6 : 0;
  $(".d3-pause.p").addEventListener("click", () => on.pause(true));
  $(".d3-pause.q").addEventListener("click", () => { helpLeft = helpLeft > 0 ? 0 : 8; });

  const show = (html: string) => { joyEnd(); screen.innerHTML = html; screen.style.display = html ? "" : "none"; screen.querySelector("button")?.focus(); };
  screen.addEventListener("click", (e) => {
    const action = (e.target as HTMLElement).dataset.a;
    if (action === "resume") on.pause(false);
    else if (action === "help") screen.querySelector<HTMLElement>("p")!.hidden = !screen.querySelector<HTMLElement>("p")!.hidden;
    else if (action === "exit") on.exit();
  });

  const text = (node: Element, value: string) => { if (node.textContent !== value) node.textContent = value; };
  const bar = (node: HTMLElement, ratio: number, label: string) => {
    (node.firstElementChild as HTMLElement).style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
    text(node.lastElementChild!, label);
  };
  const paint = (id: Button, why: string, cooldownLeft: number, cooldown: number, name?: string) => {
    const b = buttons.get(id)!;
    b.style.setProperty("--cd", `${cooldown ? cooldownLeft / cooldown : 0}turn`);
    text(b.querySelector("em")!, cooldownLeft > 300 ? String(Math.ceil(cooldownLeft / 1000)) : "");
    text(b.querySelector("u")!, why === "recarga" ? "" : why);
    b.classList.toggle("off", why !== "" && why !== "recarga");
    if (name !== undefined) text(b.querySelector("span")!, name);
    b.setAttribute("aria-label", `${name || LABELS[id][1] || "Ranura"} (${LABELS[id][0]})${why ? `: ${why}` : ""}`);
  };

  let bannerT = 0;
  let lines: { text: string; t: number }[] = [];
  const api = {
    el, fx, stick,
    banner: (value: string, secs = 2) => { banner.textContent = value; bannerT = secs; banner.style.opacity = "1"; },
    log: (values: string[]) => { lines = [...lines, ...values.map((value) => ({ text: value, t: 4 }))].slice(-4); },
    paused: () => show(`<h2>Pausa</h2><div class="d3-row"><button data-a="resume">Continuar</button><button data-a="help" class="alt">Ayuda de teclas</button><button data-a="exit" class="alt">Salir del combate</button></div><p hidden>${HELP}</p>`),
    hide: () => show(""),
    update: (state: ArenaState, dt: number, view: { waveText: string; boss: BossBar | null; allies: { name: string; ratio: number; down: boolean }[]; potions?: PotionHooks; danger: boolean }) => {
      bannerT -= dt;
      if (bannerT <= 0) banner.style.opacity = "0";
      helpLeft -= dt;
      help.style.display = helpLeft > 0 ? "" : "none";
      lines = lines.filter((line) => (line.t -= dt) > 0);
      text(log, lines.map((line) => line.text).join("\n"));
      danger.hidden = !view.danger;
      text(wave, view.waveText);
      boss.hidden = !view.boss;
      if (view.boss) bar(boss, view.boss.ratio, `${view.boss.name}${view.boss.phases > 1 ? ` · Fase ${view.boss.phase}/${view.boss.phases}` : ""}`);
      const rowsHtml = view.allies.map((ally) => `<div style="opacity:${ally.down ? 0.4 : 1}"><span></span><b style="width:${Math.round(ally.ratio * 50)}px"></b></div>`).join("");
      if (rows.dataset.html !== rowsHtml) { rows.dataset.html = rowsHtml; rows.innerHTML = rowsHtml; rows.querySelectorAll("span").forEach((span, i) => { span.textContent = view.allies[i].name.slice(0, 12); }); }
      const player = state.actors.find((actor) => actor.side === "player");
      if (!player) return;
      bar($('[data-k="hp"]'), player.hp / player.maxHp, `HP ${Math.ceil(player.hp)} / ${Math.ceil(player.maxHp)}`);
      bar($('[data-k="mp"]'), player.mp / Math.max(1, player.maxMp), `MP ${Math.floor(player.mp)} / ${Math.floor(player.maxMp)}`);
      const combo = player.comboStep > 0 && (player.state === "attack" || player.comboMs > 0) ? ` · Combo ${player.comboStep + 1}/3` : "";
      text(info, `${basicModeLabel(basicMode, Boolean(player.flags.magicBasic))}${combo}`);
      (["s1", "s2", "s3", "s4"] as const).forEach((id, i) => {
        const spec = player.skills[i];
        const why = skillBlock(player, spec);
        paint(id, why === "vacío" ? "" : why, spec ? player.cooldownsMs[spec.id] ?? 0 : 0, spec?.cooldownMs ?? 0, spec ? skillName(spec.id) : "vacío");
        buttons.get(id)!.classList.toggle("off", why !== "" && why !== "recarga");
      });
      paint("attack", "", 0, 0);
      paint("dodge", "", player.cooldownsMs.dodge ?? 0, DODGE_COOLDOWN_MS);
      paint("jump", "", 0, 0);
      paint("devour", devourBlock(state), 0, 0);
      buttons.get("devour")!.classList.toggle("ready", devourBlock(state) === "");
      for (const kind of ["hp", "mp", "cure"] as PotionKind[]) {
        const count = view.potions?.count(kind) ?? 0;
        paint(kind, potionBlock(player, kind, count), player.cooldownsMs.potion ?? 0, POTION_COOLDOWN_MS, `${LABELS[kind][1]} x${count}`);
      }
      buttons.get("hp")!.title = `Pociones usadas ${player.perks.potionsUsed ?? 0}/${POTION_LIMIT_PER_FIGHT} · ${stageName}`;
    },
  };
  api.banner(stageName, 2.5);
  return api;
};
