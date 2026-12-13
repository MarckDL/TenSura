import { useEffect } from "react";
import { onAction } from "../store/actionHooks";
import { useAudioSettings } from "../store/useAudioSettings";
import { useMissionStore } from "../store/useMissionStore";
import { usePlayerStore } from "../store/usePlayerStore";
import { useQuizStore } from "../store/useQuizStore";
import { audio } from "./audioEngine";
import { music } from "./music";
import type { SfxId } from "./sfx";

// Sonido de un clic según el botón: pestañas de navegación, acciones por su texto y clic genérico. `data-sfx="none"` lo omite.
// Mejorar y Reclamar suenan desde las suscripciones a los stores (solo si la acción ocurrió de verdad).
export const sfxForClick = (target: Element | null): SfxId | null => {
  const el = target?.closest<HTMLElement>("button, [role='tab'], [role='button'], summary");
  if (!el || el.closest("[data-sfx='none']")) return null;
  if (el.getAttribute("aria-disabled") === "true") return "error";
  if (el.closest("nav[aria-label='Secciones']") || el.getAttribute("role") === "tab") return "tab";
  const label = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().toLowerCase();
  if (/^fabricar/.test(label)) return "craft";
  if (/^comprar/.test(label)) return "buy";
  if (/^vender/.test(label)) return "sell";
  if (/^(evolucionar|confirmar evoluci)/.test(label)) return null; // suena la fanfarria de la animación de evolución
  if (/^equipar/.test(label)) return "equip";
  if (/^(desequipar|quitar|retirar)/.test(label)) return "unequip";
  if (/^fusionar/.test(label)) return "fuse";
  if (/^(seleccionar|elegir)/.test(label) || el.getAttribute("role") === "radio" || el.hasAttribute("aria-pressed")) return "select";
  if (/^(mejorar|reclamar)/.test(label)) return null;
  return "ui-click";
};

const sum = (record: Record<string, number> | undefined) => Object.values(record ?? {}).reduce((a, b) => a + b, 0);

export function AudioProvider() {
  const status = useQuizStore((state) => state.status);

  useEffect(() => {
    const apply = () => {
      const { master, sfx, music: musicVolume, muted } = useAudioSettings.getState();
      audio.setVolumes({ master, sfx, music: musicVolume }); audio.mute(muted); music.refresh();
    };
    apply();
    const stops: (() => void)[] = [useAudioSettings.subscribe(apply)];

    // Autoplay: el contexto nace en el primer gesto; hasta entonces todo es silencio.
    const unlock = () => { audio.unlock(); };
    for (const type of ["pointerdown", "keydown", "touchstart"]) { addEventListener(type, unlock, { capture: true }); stops.push(() => removeEventListener(type, unlock, { capture: true })); }

    const onClick = (event: MouseEvent) => { audio.unlock(); const id = sfxForClick(event.target instanceof Element ? event.target : null); if (id) audio.play(id); };
    addEventListener("click", onClick, { capture: true }); stops.push(() => removeEventListener("click", onClick, { capture: true }));

    // Ventanas modales (role=dialog) al aparecer y desaparecer.
    const isDialog = (node: Node) => node instanceof Element && (node.matches("[role='dialog']") || node.querySelector("[role='dialog']") !== null);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if ([...record.addedNodes].some(isDialog)) audio.play("panel-open");
        if ([...record.removedNodes].some(isDialog)) audio.play("panel-close");
      }
    });
    observer.observe(document.body, { childList: true, subtree: true }); stops.push(() => observer.disconnect());

    stops.push(
      usePlayerStore.subscribe((state, prev) => {
        if (state.player.level > prev.player.level) audio.play("levelup");
        else if (sum(state.player.itemLevels) > sum(prev.player.itemLevels)) audio.play("upgrade");
        // +1 exacto: así cargar o importar una partida (saltos grandes) no suena.
        else if (sum(state.player.skillRanks) - sum(prev.player.skillRanks) === 1) audio.play("rank-up");
        else if (state.player.fusedSkills.length - prev.player.fusedSkills.length === 1) audio.play("fuse");
      }),
      // Botín y almas al cobrar un combate (solo cuando la acción ocurre de verdad).
      onAction(usePlayerStore, "grantCombatRewards", (_before, _now, _result, [rewards]) => {
        const r = rewards as { materials?: string[]; itemIds?: string[]; souls?: unknown };
        if (r.materials?.length || r.itemIds?.length) audio.play("loot");
        if (Number(r.souls) > 0) audio.play("soul");
      }),
      useMissionStore.subscribe((state, prev) => { if (state.completed.length > prev.completed.length) audio.play("claim"); }),
    );
    return () => stops.forEach((stop) => stop());
  }, []);

  useEffect(() => { music.setScene(status === "confirmed" ? "city" : "menu"); }, [status]);
  return null;
}
