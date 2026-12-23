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
// orden de la barra de teclado: objetos, habilidades, movimientos (en táctil cada grupo se coloca aparte)
const GROUPS: [string, Button[]][] = [["items", ["hp", "mp", "cure", "devour"]], ["skills", ["s1", "s2", "s3", "s4"]], ["moves", ["jump", "dodge", "attack"]]];
const button = (b: Button) => `<button class="d3-btn a-${b}" data-b="${b}"><span>${LABELS[b][1]}</span><u></u><b></b><em></em><small>${LABELS[b][0]}</small></button>`;

// Arco táctil alrededor de "atacar": [diámetro, desplazamiento a la izquierda, hacia arriba] en px desde su centro.
const ARC: Partial<Record<Button, [number, number, number]>> = {
  attack: [76, 0, 0], dodge: [56, 76, 0], jump: [52, 40, 68],
  s1: [58, 140, 0], s2: [58, 121, 70], s3: [58, 70, 121], s4: [58, 0, 140],
};

// --k = escala de HUD de Ajustes. Todo el estilo va bajo .a3: la demo comparte solo CSS (hudKit).
const EXTRA = `
.a3 .d3-bar{width:clamp(130px,24vmin,240px);height:clamp(14px,2.2vmin,18px);line-height:clamp(14px,2.2vmin,18px);font-size:clamp(10px,1.6vmin,12px)}
.a3 .d3-learned,.a3-rows{font-size:clamp(10px,1.6vmin,12px)}
.a3 .d3-bar i{transition:width .1s}
.a3-rows{margin-top:2px}.a3-rows div{display:flex;gap:6px;align-items:center}.a3-rows b{display:inline-block;height:5px;background:#4ade80}
.a3 .d3-top{max-width:52vw;font-size:clamp(16px,3vmin,28px)}
.a3 .d3-boss{font-size:12px;width:min(360px,40vw)}
.a3 .d3-banner{font-size:clamp(18px,4vmin,40px);top:17%;padding:0 12vw}
.a3-log{position:absolute;left:calc(env(safe-area-inset-left,0px) + 2*var(--u));top:max(96px,16vmin);font-size:clamp(10px,1.7vmin,13px);color:#cbd5e1;white-space:pre-line;font-weight:600}

.a3 .d3-pause{width:calc(36px*max(1,var(--k)));height:calc(36px*max(1,var(--k)));font-size:14px;border-width:1px}
.a3 .d3-pause.q{right:calc(env(safe-area-inset-right,0px) + 2*var(--u) + 36px*max(1,var(--k)) + 8px)}
.a3-help{position:absolute;right:calc(env(safe-area-inset-right,0px) + 2*var(--u));top:calc(2*var(--u) + 36px*max(1,var(--k)) + 8px);padding:6px 10px;border-radius:6px;background:#0f172acc;text-align:right;white-space:pre-line;font-size:calc(11px*var(--k));line-height:1.45;color:#e2e8f0;font-weight:600}

.a3 .d3-pad{inset:auto 0 calc(env(safe-area-inset-bottom,0px) + 8px);width:auto;height:auto;display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:6px calc(14px*var(--k));padding:0 8px}
.a3-items,.a3-skills,.a3-moves{display:flex;gap:calc(4px*var(--k));align-items:flex-end}
.a3 .d3-btn{position:relative;width:calc(58px*var(--k));height:calc(50px*var(--k));border-radius:8px;border-width:1px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:calc(10px*var(--k));line-height:1.1;background:#1e1b4bd9}
.a3 .a-items,.a3 .a-hp,.a3 .a-mp,.a3 .a-cure{background:#14532dd9}.a3 .a-devour{background:#134e4ad9}.a3 .a-attack{background:#9a3412e6;border-color:#fed7aa}
.a3 .d3-btn[class*="a-s"]{width:calc(68px*var(--k));background:#3b0764d9}
.a3-items .d3-btn{width:calc(58px*var(--k));height:calc(44px*var(--k))}
.a3 .d3-btn span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;max-width:100%;overflow-wrap:anywhere;text-align:center}
.a3 .d3-btn u{position:static;transform:none;font-size:max(9px,calc(9px*var(--k)));color:#fecaca}
.a3 .d3-btn u:empty{display:none}
.a3 .d3-btn b{border-radius:inherit}
.a3 .d3-btn em{font-size:calc(18px*var(--k))}
.a3 .d3-btn:has(em:not(:empty)) span{opacity:.2} /* el segundo restante no se encima al nombre */
.a3 .d3-btn small{top:-7px;bottom:auto;left:-3px;right:auto;font-size:max(9px,calc(9px*var(--k)));line-height:1.3;border:1px solid #ffffff55}
.a3 .d3-btn.off{filter:none;background:#111827b3;border-color:#64748b;color:#a8b3c5}
.a3 .d3-btn.ready{border:2px solid #fde047;box-shadow:0 2px 10px #fde047aa}
.a3-danger{position:absolute;inset:0;border:6px solid #ef4444aa;pointer-events:none}

@media (pointer:fine){.a3 .d3-joy{visibility:hidden}.a3 .d3-zone:active+.d3-joy{visibility:visible}}
@media (min-width:701px){.a3 .d3-top{top:calc(2*var(--u))}}
@media (pointer:coarse){
.a3 .d3-pause{width:44px;height:44px}.a3 .d3-pause.q,.a3-help,.a3 .d3-btn small{display:none}
.a3 .d3-pad{inset:0;display:block;padding:0;--a:min(var(--k),1.2)} /* tope: con 1.3 el arco pisaría los objetos en 844x390 */
.a3-skills,.a3-moves{display:contents}
.a3-items{position:absolute;right:calc(env(safe-area-inset-right,0px) + 2*var(--u));top:calc(env(safe-area-inset-top,0px) + 2*var(--u) + 52px)}
.a3-skills .d3-btn span{font-size:max(9px,calc(9px*var(--k)));letter-spacing:-.03em}
@media (max-width:700px){.a3 .d3-top{top:112px}} /* bajo la fila de objetos */
.a3-items .d3-btn{width:max(58px,calc(58px*var(--k)));height:max(44px,calc(44px*var(--k)));border-radius:12px}
${Object.entries(ARC).map(([b, [d, x, y]]) => `.a3 .d3-pad .a-${b}{position:absolute;width:calc(${d}px*var(--a));height:calc(${d}px*var(--a));border-radius:50%;right:calc(env(safe-area-inset-right,0px) + 8px + ${38 + x - d / 2}px*var(--a));bottom:calc(env(safe-area-inset-bottom,0px) + 8px + ${38 + y - d / 2}px*var(--a))}`).join("\n")}
}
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
<div class="d3-pad">${GROUPS.map(([group, ids]) => `<div class="a3-${group}">${ids.map(button).join("")}</div>`).join("")}</div>
<div class="d3-screen" role="dialog" aria-modal="true" style="display:none"></div>`;
  parent.appendChild(el);
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector(s) as T;
  const fx = $(".d3-fx"), screen = $(".d3-screen"), banner = $(".d3-banner"), wave = $(".d3-wave"), info = $(".d3-learned"), rows = $(".a3-rows"), log = $(".a3-log"), help = $(".a3-help"), boss = $(".d3-boss"), danger = $(".a3-danger");
  help.textContent = HELP.split(" · ").join("\n");
  el.style.setProperty("--k", String(scale));
  $(".d3-stats").style.zoom = String(scale);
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
