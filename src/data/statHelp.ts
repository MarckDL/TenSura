import type { StatKey } from "../types/game";

// Qué hace cada estadística en el combate en tiempo real (ver arena/sim.ts y data/arenaEnemies.ts).
export const statHelp: Record<StatKey, string> = {
  hp: "Vida. Si llega a 0 pierdes la etapa.",
  mp: "Maná. Cada habilidad activa gasta MP; se regenera sola.",
  str: "Fuerza. Sube el daño de tus ataques físicos (J).",
  mag: "Magia. Sube el daño de las habilidades que no son físicas.",
  def: "Defensa. Resta daño a cada golpe que recibes.",
  spd: "Velocidad. Te mueves más rápido por la arena.",
};
