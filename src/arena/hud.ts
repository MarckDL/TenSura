import { enemiesById } from "../data/enemies";
import { skillsById } from "../data/skills";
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
    placed.push({ x: actor.x, y: actor.y - crowd * LABEL_LINE, text: `${enemiesById[actor.defId]?.name ?? actor.defId} ${Math.ceil(actor.hp)}/${Math.ceil(actor.maxHp)}` });
  }
  return placed;
};

export const skillName = (id: string): string => skillsById[id]?.name ?? id;

export type HitPopup = { x: number; y: number; text: string; kind: "damage" | "finisher" | "hurt"; shake: boolean; targetId: string };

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
    } as HitPopup];
  });
