import type Phaser from "phaser";

export type ShapeKind = "blob" | "biped" | "beast" | "bat" | "hero" | "block" | "flame";

// Formas simples dibujadas por código (arte provisional). (x, y) es el punto de los pies.
export const drawShape = (
  g: Phaser.GameObjects.Graphics,
  kind: ShapeKind,
  x: number,
  y: number,
  w: number,
  h: number,
  color: number,
  facing: 1 | -1,
): void => {
  g.fillStyle(color, 1);
  switch (kind) {
    case "blob":
      g.fillEllipse(x, y - h / 2, w, h);
      break;
    case "block":
      g.fillRect(x - w / 2, y - h, w, h);
      g.fillStyle(0xffffff, 1);
      g.fillRect(x + facing * (w / 4) - 3, y - h + 12, 6, 6);
      break;
    case "flame":
      g.fillTriangle(x - w / 2, y, x + w / 2, y, x, y - h);
      g.fillStyle(0xfde047, 1);
      g.fillTriangle(x - w / 4, y, x + w / 4, y, x, y - h / 2);
      break;
    case "bat":
      g.fillTriangle(x - w / 2, y - h, x + w / 2, y - h, x, y);
      break;
    case "beast":
      g.fillRoundedRect(x - w / 2, y - h, w, h, 8);
      g.fillTriangle(x + facing * (w / 2 - 14), y - h, x + facing * (w / 2 - 4), y - h - 14, x + facing * (w / 2), y - h);
      break;
    case "biped":
    case "hero":
      g.fillRoundedRect(x - w / 2, y - h, w, h, 6);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(x + facing * (w / 4), y - h + 14, 4);
      break;
  }
};
