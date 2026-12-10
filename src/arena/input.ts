import type { ArenaInput } from "./types";

// `down` recibe nombres de tecla de Phaser (A, LEFT, SPACE, ONE...). Así se prueba sin navegador.
export const readKeyboard = (down: (name: string) => boolean): ArenaInput => {
  const slots = ["ONE", "TWO", "THREE", "FOUR"] as const;
  const slot = slots.findIndex((name) => down(name));
  return {
    left: down("A") || down("LEFT"),
    right: down("D") || down("RIGHT"),
    jump: down("W") || down("UP") || down("SPACE"),
    attack: down("J"),
    dodge: down("K"),
    skillSlot: slot === -1 ? null : (slot as 0 | 1 | 2 | 3),
    devour: down("L"),
    potionHp: down("Q"),
    potionMp: down("E"),
    potionCure: down("R"),
  };
};
