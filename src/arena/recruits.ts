import { isRecruitable } from "../data/allyRecruit";
import type { ArenaState } from "./types";

// Enemigos reclutables vencidos en la última etapa ganada (módulo, como el registro de absorciones): ArenaCanvas lo llena y el diálogo de victoria lo lee.
let candidates: string[] = [];

export const setRecruitCandidates = (state: ArenaState | null): void => {
  const killed = state?.status === "won" ? state.actors.filter((actor) => actor.side === "enemy" && (actor.hp <= 0 || actor.state === "dead")).map((actor) => actor.defId) : [];
  candidates = [...new Set(killed)].filter(isRecruitable);
};
export const getRecruitCandidates = (): string[] => [...candidates];
export const clearRecruitCandidates = (): void => { candidates = []; };
