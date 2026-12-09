import { useAllyStore } from "./useAllyStore";
import { useCityStore } from "./useCityStore";

// Un paso de la ciudad: produce (magículas y materiales) con los trabajadores actuales y les da experiencia.
export const tickCity = (nowMs: number) => {
  const result = useCityStore.getState().collect(nowMs, useAllyStore.getState().allies);
  if (result.minutes > 0) useAllyStore.getState().grantWorkerXp(result.minutes);
  return result;
};
