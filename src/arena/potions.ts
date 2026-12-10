import { POTION_COOLDOWN_MS, POTION_LIMIT_PER_FIGHT, type PotionDefinition } from "../data/potions";
import type { ArenaActor, ArenaState } from "./types";

export const potionsLeft = (used: number | undefined): number => Math.max(0, POTION_LIMIT_PER_FIGHT - (used ?? 0));

// Aplica una poción al actor: null si no puede usarla (enfriamiento, límite por pelea, muerto o ya al máximo).
// Pura y determinista; el límite y el enfriamiento viven en el propio actor (perks.potionsUsed, cooldownsMs.potion).
export const applyPotion = (state: ArenaState, actorId: string, potion: PotionDefinition): ArenaState | null => {
  const actor = state.actors.find((candidate) => candidate.id === actorId);
  if (state.status !== "running" || !actor || actor.hp <= 0 || actor.state === "dead") return null;
  if ((actor.cooldownsMs.potion ?? 0) > 0 || potionsLeft(actor.perks.potionsUsed) <= 0) return null;
  const isDebuff = (buff: ArenaActor["buffs"][number]) => buff.multiplier < 1;
  if (potion.kind === "hp" ? actor.hp >= actor.maxHp : potion.kind === "mp" ? actor.mp >= actor.maxMp : !actor.buffs.some(isDebuff)) return null;

  const next = {
    ...actor,
    cooldownsMs: { ...actor.cooldownsMs, potion: POTION_COOLDOWN_MS },
    perks: { ...actor.perks, potionsUsed: (actor.perks.potionsUsed ?? 0) + 1 },
    ...(potion.kind === "hp" ? { hp: Math.min(actor.maxHp, actor.hp + actor.maxHp * potion.fraction) }
      : potion.kind === "mp" ? { mp: Math.min(actor.maxMp, actor.mp + actor.maxMp * potion.fraction) }
      : { buffs: actor.buffs.filter((buff) => !isDebuff(buff)) }),
  };
  return {
    ...state,
    actors: state.actors.map((candidate) => (candidate === actor ? next : candidate)),
    events: [...state.events, { type: "potion", actorId, skillId: potion.id }],
  };
};
