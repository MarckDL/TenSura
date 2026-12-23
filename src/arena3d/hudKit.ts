// HUD DOM compartido (combate 3D y demo): estilo y joystick flotante.
export const CSS = `
.d3{position:absolute;inset:0;overflow:hidden;pointer-events:none;font-family:system-ui,sans-serif;font-weight:700;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000;--u:min(1vh,1vw)}
.d3 button,.d3 a{pointer-events:auto;font:inherit;color:inherit;cursor:pointer;touch-action:none}
.d3-stats{position:absolute;left:calc(env(safe-area-inset-left,0px) + 2*var(--u));top:calc(2*var(--u));display:flex;gap:1.4vmin;align-items:center}
.d3-face{width:max(46px,11vmin);height:max(46px,11vmin);border-radius:50%;border:2px solid #7ff3e8;background:#20214a}
.d3-bar{position:relative;width:max(130px,34vmin);height:max(14px,3.2vmin);background:#0a0d18cc;border:1px solid #ffffff55;border-radius:3px;margin:2px 0;font-size:max(10px,2.3vmin);text-align:center;line-height:max(14px,3.2vmin)}
.d3-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:2px}
.d3-bar span{position:relative}
.d3-learned{font-size:max(10px,2.2vmin);color:#a7f3d0}
.d3-top{position:absolute;left:50%;top:calc(2*var(--u));transform:translateX(-50%);text-align:center;color:#ffd257;font-size:max(17px,4.4vmin);font-style:italic;white-space:nowrap}
.d3-boss{width:min(420px,44vw);margin:4px auto 0;color:#fff;font-style:normal}
.d3-banner{position:absolute;left:0;right:0;top:24%;text-align:center;font-size:max(20px,6vmin);color:#fff2b0;font-style:italic;transition:opacity .3s}
.d3-pause{position:absolute;right:calc(env(safe-area-inset-right,0px) + 2*var(--u));top:calc(2*var(--u));width:max(44px,9vmin);height:max(44px,9vmin);border-radius:50%;background:#1e1b4bcc;border:2px solid #c7d2fe;font-size:max(16px,3.6vmin)}
.d3-zone{position:absolute;left:0;bottom:0;width:42%;height:70%;pointer-events:auto;touch-action:none}
.d3-joy{position:absolute;width:max(96px,24vmin);height:max(96px,24vmin);margin:calc(max(96px,24vmin)/-2) 0 0 calc(max(96px,24vmin)/-2);border-radius:50%;background:#0f172a55;border:3px solid #a5f3fc88;left:max(80px,19vmin);top:calc(100% - max(80px,19vmin));pointer-events:none}
.d3-joy i{position:absolute;left:30%;top:30%;width:40%;height:40%;border-radius:50%;background:#a5f3fccc}
.d3-pad{position:absolute;right:calc(env(safe-area-inset-right,0px) + 2*var(--u));bottom:calc(env(safe-area-inset-bottom,0px) + 2*var(--u));--s:max(52px,13.5vmin);--a:calc(var(--s)*1.55);width:calc(var(--a) + var(--s)*2.15);height:calc(var(--a) + var(--s)*1.15)}
.d3-btn{position:absolute;width:var(--s);height:var(--s);border-radius:50%;background:#1e1b4bdd;border:2px solid #c7d2fe;padding:0;display:grid;place-items:center;user-select:none;-webkit-user-select:none}
.d3-btn svg{width:52%;height:52%;fill:currentColor}
.d3-btn b{position:absolute;inset:0;border-radius:50%;background:conic-gradient(#000c var(--cd,0turn),#0000 0)}
.d3-btn em{position:absolute;inset:0;display:grid;place-items:center;font-style:normal;font-size:calc(var(--s)*.32)}
.d3-btn small{position:absolute;bottom:-3px;right:-3px;font-size:max(9px,calc(var(--s)*.17));background:#000b;border-radius:4px;padding:0 3px}
.d3-btn u{position:absolute;left:50%;top:-1.3em;transform:translateX(-50%);white-space:nowrap;text-decoration:none;font-size:max(10px,calc(var(--s)*.19));color:#fecaca;pointer-events:none}
.d3-btn.off{filter:grayscale(.8) brightness(.6)}
.d3-btn.ready{border-color:#fde047;box-shadow:0 0 12px #fde047}
.d3-attack{width:var(--a);height:var(--a);right:0;bottom:0;background:#9a3412dd;border-color:#fed7aa}
.d3-dodge{right:calc(var(--a) + var(--s)*.12);bottom:0}
.d3-ray{right:calc(var(--a) + var(--s)*.95);bottom:calc(var(--s)*.85);background:#3b0764dd}
.d3-flame{right:calc(var(--a)*.72);bottom:calc(var(--a)*.86);background:#7f1d1ddd}
.d3-devour{right:0;bottom:calc(var(--a) + var(--s)*.12);background:#134e4add}
.d3-screen{position:absolute;inset:0;background:#05081acc;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2vmin;padding:2vmin;text-align:center;overflow:auto}
.d3-screen h2{margin:0;font-size:max(26px,9vmin);font-style:italic;color:#7ff3e8}
.d3-screen p{margin:0;font-size:max(12px,2.8vmin);color:#cbd5e1;max-width:60ch}
.d3-screen dl{display:grid;grid-template-columns:auto auto;gap:.6vmin 6vmin;margin:0;text-align:left;font-size:max(14px,3.4vmin);color:#fde68a}
.d3-screen dd{margin:0;color:#fff}
.d3-row{display:flex;gap:2vmin;flex-wrap:wrap;justify-content:center}
.d3-row button,.d3-row a{background:#b91c1c;border:1px solid #fecaca;border-radius:8px;padding:1.6vmin 4vmin;font-size:max(14px,3.2vmin);text-decoration:none;min-height:40px}
.d3-row .alt{background:#1e293b;border-color:#64748b}
@media (orientation:portrait){.d3-pad{--s:13vw}.d3-joy{width:26vw;height:26vw;margin:-13vw 0 0 -13vw;left:18vw;top:calc(100% - 18vw)}.d3-top{top:16vw}}
@media (prefers-reduced-motion:reduce){.d3-banner{transition:none}}
`;

/** Joystick flotante: nace donde se apoya el dedo. */
export const createJoystick = (el: HTMLElement, zone: HTMLElement, joy: HTMLElement) => {
  const knob = joy.firstElementChild as HTMLElement;
  const stick = { x: 0, z: 0 };
  let joyId: number | null = null, ox = 0, oy = 0;
  const joyEnd = (e?: PointerEvent) => {
    if (e && e.pointerId !== joyId) return;
    joyId = null; stick.x = stick.z = 0; knob.style.transform = ""; joy.style.left = joy.style.top = "";
  };
  const joyMove = (e: PointerEvent) => {
    if (e.pointerId !== joyId) return;
    const R = joy.offsetWidth / 2, dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
    knob.style.transform = `translate(${dx * k * 0.8}px,${dy * k * 0.8}px)`;
    stick.x = d > 8 ? dx / d : 0; stick.z = d > 8 ? dy / d : 0;
  };
  zone.addEventListener("pointerdown", (e) => {
    if (joyId !== null) return;
    const r = el.getBoundingClientRect();
    joyId = e.pointerId; ox = e.clientX; oy = e.clientY;
    joy.style.left = `${ox - r.left}px`; joy.style.top = `${oy - r.top}px`;
    zone.setPointerCapture(e.pointerId);
  });
  zone.addEventListener("pointermove", joyMove);
  zone.addEventListener("pointerup", joyEnd);
  zone.addEventListener("pointercancel", joyEnd);
  return { stick, end: joyEnd };
};
