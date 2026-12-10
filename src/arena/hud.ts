import { allyDefs } from "../data/allies";
import { arenaEnemyDefs } from "../data/arenaEnemies";
import { enemiesById } from "../data/enemies";
import { skillsById } from "../data/skills";
import type { BasicAttackMode, CombatElement } from "../types/game";
import type { ArenaActor, ArenaEvent, ArenaState } from "./types";

const alive = (actor: ArenaActor) => actor.hp > 0 && actor.state !== "dead";

const LABEL_WIDTH = 150; // px aproximados que ocupa una etiqueta
const LABEL_LINE = 16;

// Gran Sabio: etiqueta con nombre y vida sobre cada enemigo vivo. Sin el flag no hay etiquetas.
export const analysisLabels = (state: ArenaState): { x: number; y: number; text: string }[] => {
  const player = state.actors.find((actor) => actor.side === "player");
  if (!player?.flags.analysis) return [];
  const placed: { x: number; y: number; text: string }[] = [];
  const foes = state.actors.filter((actor) => actor.side === "enemy" && alive(actor)).sort((a, b) => a.x - b.x);
  for (const actor of foes) {
    // Etiquetas de enemigos pegados se apilan hacia arriba para no pisarse.
    const crowd = placed.filter((label) => Math.abs(label.x - actor.x) < LABEL_WIDTH).length;
    const tier = player.perks.analysis ?? 0; // rango de la habilidad de análisis: 1 nivel, 2 resistencias, 3 aviso de ataque
    const def = enemiesById[actor.defId];
    const extra = [
      tier >= 1 && def ? `Nv ${def.recommendedLevel}` : "",
      tier >= 2 && def ? [...def.immunities.map((e) => `inmune ${e}`), ...Object.entries(def.resistances).filter(([, v]) => (v ?? 0) >= 0.3).map(([e]) => `resiste ${e}`)].join(", ") : "",
      tier >= 3 && actor.state === "attack" ? "¡ATACA!" : "",
    ].filter(Boolean).join(" · ");
    placed.push({ x: actor.x, y: actor.y - crowd * LABEL_LINE, text: `${def?.name ?? actor.defId} ${Math.ceil(actor.hp)}/${Math.ceil(actor.maxHp)}${extra ? ` · ${extra}` : ""}` });
  }
  return placed;
};

// Chip del ataque básico (tecla J): el modo elegido y, en automático, el que resulta de tus estadísticas.
export const basicModeLabel = (mode: BasicAttackMode | undefined, magicBasic: boolean): string =>
  `J ${mode === "melee" ? "Cuerpo a cuerpo" : mode === "magic" ? "Mágico" : `Auto · ${magicBasic ? "mágico" : "cuerpo a cuerpo"}`}`;

export const skillName = (id: string): string => skillsById[id]?.name ?? id;

export type HitPopup = { x: number; y: number; text: string; kind: "damage" | "finisher" | "hurt"; shake: boolean; targetId: string; element?: CombatElement };

// Retroalimentación de golpes: número flotante sobre el objetivo y temblor al recibir daño o cerrar un combo.
export const hitPopups = (state: ArenaState, events: ArenaEvent[]): HitPopup[] =>
  events.flatMap((event) => {
    const target = event.type === "hit" ? state.actors.find((actor) => actor.id === event.targetId) : undefined;
    if (!target || event.amount === undefined) return [];
    const hurt = target.side === "player";
    const finisher = !hurt && event.combo === 2;
    return [{
      x: target.x,
      y: target.y - 70,
      text: finisher ? `${event.amount}!` : String(event.amount),
      kind: hurt ? "hurt" : finisher ? "finisher" : "damage",
      shake: hurt || finisher,
      targetId: target.id,
      ...(event.element ? { element: event.element } : {}),
    } as HitPopup];
  });

// Color de cada número de daño: el que recibes (rojo), el remate del combo (dorado, tamaño mayor) o el elemento del golpe.
const ELEMENT_COLORS: Record<CombatElement, string> = { physical: "#f8fafc", fire: "#fb923c", magic: "#a78bfa", dark: "#c084fc" };
export const popupColor = (popup: Pick<HitPopup, "kind" | "element">): string =>
  popup.kind === "hurt" ? "#f87171" : popup.kind === "finisher" ? "#fbbf24" : ELEMENT_COLORS[popup.element ?? "physical"];

// --- Minimapa lineal de la etapa ---
export type MinimapMarker = { kind: "player" | "ally" | "enemy" | "boss" | "exit"; ratio: number };
const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));
// Posiciones 0..1 sobre el ancho de la etapa: jugador, aliados vivos, enemigos vivos, jefes y salida (si el objetivo es huir).
export const minimapMarkers = (state: ArenaState, exitX?: number): MinimapMarker[] => {
  const at = (x: number) => clamp01(x / Math.max(1, state.width));
  const markers: MinimapMarker[] = state.actors.filter(alive).map((actor) => ({
    kind: actor.side === "player" ? "player" : actor.side === "ally" ? "ally" : enemiesById[actor.defId]?.kind === "boss" ? "boss" : "enemy",
    ratio: at(actor.x),
  }));
  if (exitX !== undefined) markers.push({ kind: "exit", ratio: at(exitX) });
  return markers;
};
// Ventana de la cámara sobre el minimapa: inicio y ancho (0..1).
export const minimapView = (state: ArenaState, cameraX: number, viewW: number): { start: number; size: number } => ({ start: clamp01(cameraX / Math.max(1, state.width)), size: clamp01(viewW / Math.max(1, state.width)) });

// --- Barra de jefe ---
export type BossBar = { id: string; name: string; ratio: number; marks: number[]; phase: number; phases: number };
// Primer jefe vivo: nombre, vida, muescas en los umbrales de fase (def.phases y def.moves) y fase actual.
export const bossBar = (state: ArenaState): BossBar | null => {
  const boss = state.actors.find((actor) => actor.side === "enemy" && alive(actor) && enemiesById[actor.defId]?.kind === "boss");
  if (!boss) return null;
  const def = arenaEnemyDefs[boss.defId];
  const marks = [...new Set([...(def?.phases ?? []).map((phase) => phase.hpBelow), ...(def?.moves ?? []).map((move) => move.hpBelow)])].filter((mark) => mark > 0 && mark < 1).sort((a, b) => b - a);
  const ratio = clamp01(boss.hp / boss.maxHp);
  return { id: boss.id, name: enemiesById[boss.defId]?.name ?? boss.defId, ratio, marks, phase: 1 + marks.filter((mark) => ratio <= mark).length, phases: marks.length + 1 };
};

// --- Aliados ---
export type AllyRow = { id: string; name: string; ratio: number; down: boolean };
export const allyRows = (state: ArenaState, names: Record<string, string>): AllyRow[] =>
  state.actors.filter((actor) => actor.side === "ally" && !actor.lifetimeMs).map((actor) => ({ id: actor.id, name: names[actor.id] ?? actor.defId, ratio: clamp01(actor.hp / actor.maxHp), down: !alive(actor) }));

// --- Aviso de peligro ---
export type DangerWarning = { x0: number; x1: number; onPlayer: boolean; offscreen: "left" | "right" | null; msLeft: number };
// Ataques de zona con aviso (hechizo, barrido, salto, golpe cargado): dónde caen, si te alcanzan y, si están fuera de la pantalla, hacia qué lado mirar.
export const dangerWarnings = (state: ArenaState, cameraX: number, viewW: number): DangerWarning[] => {
  const player = state.actors.find((actor) => actor.side === "player" && alive(actor));
  const out: DangerWarning[] = [];
  for (const foe of state.actors.filter((actor) => actor.side === "enemy" && alive(actor))) {
    let zone: { x0: number; x1: number; msLeft: number } | null = null;
    if (foe.flags.gWinding) zone = { x0: foe.perks.gx0, x1: foe.perks.gx1, msLeft: foe.cooldownsMs.gWind ?? 0 };
    else if (foe.flags.slam) {
      const radius = foe.skills.find((spec) => spec.id.endsWith("-slam"))?.rangePx ?? 0;
      zone = { x0: foe.x - radius, x1: foe.x + radius, msLeft: foe.cooldownsMs.slamWind ?? 0 };
    }
    if (!zone) continue;
    const center = (zone.x0 + zone.x1) / 2;
    out.push({ ...zone, onPlayer: Boolean(player) && player!.x >= zone.x0 - 10 && player!.x <= zone.x1 + 10, offscreen: center < cameraX ? "left" : center > cameraX + viewW ? "right" : null });
  }
  return out;
};

// --- Registro breve de eventos ---
const allySkillLabels: Record<string, string> = Object.fromEntries(allyDefs.flatMap((def) => def.skills.map((skill) => [skill.spec.id, skill.label])));
export const skillLabel = (id: string): string => allySkillLabels[id] ?? skillName(id);

// Mensajes cortos de lo que acaba de pasar (absorciones, pociones, refuerzos, jefes caídos, habilidades de aliados).
// corpseDefs: id del resto -> enemigo (el resto ya no está en el estado cuando llega el evento de absorción).
export const eventLines = (state: ArenaState, events: ArenaEvent[], names: Record<string, string>, corpseDefs: Record<string, string> = {}): string[] => {
  const lines: string[] = [];
  for (const event of events) {
    const actor = state.actors.find((candidate) => candidate.id === event.actorId);
    if (event.type === "devour") {
      const defId = corpseDefs[event.targetId ?? ""];
      lines.push(`Absorbiste: ${defId ? (enemiesById[defId]?.name ?? defId) : "un resto"}`);
    } else if (event.type === "potion") lines.push("Usaste una poción");
    else if (event.type === "howl") lines.push("¡El jefe aúlla!");
    else if (event.type === "summon") lines.push(`${enemiesById[actor?.defId ?? ""]?.name ?? "Un enemigo"} pide refuerzos`);
    else if (event.type === "kill") {
      const dead = state.actors.find((candidate) => candidate.id === event.targetId);
      if (dead && enemiesById[dead.defId]?.kind === "boss") lines.push(`${enemiesById[dead.defId].name} derrotado`);
      else if (dead?.side === "ally") lines.push(`${names[dead.id] ?? "Un aliado"} cayó`);
    } else if (event.type === "cast" && actor?.side === "ally" && event.skillId) lines.push(`${names[actor.id] ?? "Aliado"}: ${skillLabel(event.skillId)}`);
  }
  return lines;
};

// Habilidades del jugador cuyo enfriamiento acaba de terminar entre dos fotogramas.
export const rechargedSkills = (before: Record<string, number>, player: ArenaActor): string[] =>
  player.skills.filter((skill) => (before[skill.id] ?? 0) > 0 && (player.cooldownsMs[skill.id] ?? 0) <= 0).map((skill) => skillName(skill.id));

export const PAUSE_ITEMS = ["Continuar", "Ayuda de teclas", "Salir del combate"] as const;
