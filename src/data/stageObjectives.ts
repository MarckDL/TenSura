// Objetivo de una etapa. Sin `objective` equivale a "defeat" (derrotar a todos).
// survive: ganas al seguir vivo `seconds` segundos de simulación; escape: ganas al llegar a la coordenada exitX (px del escenario).
// Perder siempre es morir. Las recompensas son las mismas que al derrotar a todos.
export type StageObjective =
  | { type: "defeat" }
  | { type: "survive"; seconds: number }
  | { type: "escape"; exitX: number };
