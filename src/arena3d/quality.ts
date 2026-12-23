// Calidad del render 3D. En «auto» baja si el intervalo entre fotogramas se sostiene alto y solo vuelve a subir tras un
// buen rato holgado; con dos caídas se queda en baja (histéresis: sin vaivén).
export type Quality = "auto" | "low" | "high";

const SLOW_MS = 21, FAST_MS = 17.5, DOWN_AFTER_MS = 2000, UP_AFTER_MS = 15000;

export const createQualityGovernor = (setting: Quality) => {
  let low = setting === "low", avg = 1000 / 60, slow = 0, fast = 0, drops = 0;
  return {
    get low() { return low; },
    /** Un fotograma de `ms`; devuelve true si cambió el nivel. */
    frame: (ms: number): boolean => {
      if (setting !== "auto" || ms > 250) return false; // pestaña oculta o parón suelto: no cuenta
      avg += (ms - avg) * 0.1;
      slow = avg > SLOW_MS ? slow + ms : 0;
      fast = avg < FAST_MS ? fast + ms : 0;
      if (!low && slow > DOWN_AFTER_MS) { low = true; drops++; slow = fast = 0; return true; }
      if (low && drops < 2 && fast > UP_AFTER_MS) { low = false; slow = fast = 0; return true; }
      return false;
    },
  };
};
