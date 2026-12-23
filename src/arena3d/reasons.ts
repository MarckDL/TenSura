// Por qué un botón del HUD está apagado ("" si se puede usar). Puro: espeja las condiciones de la simulación.
import { potionsLeft } from "../arena/potions";
import { DEVOUR_RANGE } from "../arena/constants";
import { dist } from "../arena/plane";
import type { ArenaActor, ArenaSkillSpec, ArenaState } from "../arena/types";
import type { PotionKind } from "../data/potions";

const stunned = (actor: ArenaActor) => (actor.cooldownsMs.stun ?? 0) > 0;

export const skillBlock = (player: ArenaActor, spec: ArenaSkillSpec | undefined): string => {
  if (!spec) return "vacío";
  if (stunned(player)) return "aturdido";
  if ((player.cooldownsMs[spec.id] ?? 0) > 0) return "recarga";
  return player.mp < spec.mpCost ? "sin MP" : "";
};

export const devourBlock = (state: ArenaState): string => {
  const player = state.actors.find((actor) => actor.side === "player");
  if (!player || !state.corpses.length) return "sin restos";
  return state.corpses.some((corpse) => dist(corpse, player) <= DEVOUR_RANGE) ? "" : "acércate";
};

export const potionBlock = (player: ArenaActor, kind: PotionKind, count: number): string => {
  if (!count) return "no tienes";
  if (potionsLeft(player.perks.potionsUsed) <= 0) return "límite";
  if ((player.cooldownsMs.potion ?? 0) > 0) return "recarga";
  if (kind === "hp") return player.hp >= player.maxHp ? "vida llena" : "";
  if (kind === "mp") return player.mp >= player.maxMp ? "MP lleno" : "";
  return player.buffs.some((buff) => buff.multiplier < 1) ? "" : "sin efectos";
};
