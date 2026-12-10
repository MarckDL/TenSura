import type Phaser from "phaser";

export type ShapeKind = "blob" | "biped" | "beast" | "bat" | "hero" | "block" | "flame"
  | "ifrit" | "slime" | "rabbit" | "wolf" | "goblin" | "skeleton" | "spider" | "snake" | "moth" | "beetle" | "orc" | "lizard";

const shade = (color: number, factor: number): number => {
  const r = Math.min(255, Math.round(((color >> 16) & 255) * factor));
  const gr = Math.min(255, Math.round(((color >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((color & 255) * factor));
  return (r << 16) | (gr << 8) | b;
};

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
  const f = facing;
  const dark = shade(color, 0.6);
  switch (kind) {
    case "ifrit":
      g.fillRoundedRect(x - w * 0.35, y - h * 0.62, w * 0.7, h * 0.62, 10);
      g.fillStyle(shade(color, 1.2), 1).fillCircle(x, y - h * 0.76, h * 0.17);
      g.fillStyle(0xfde047, 1).fillTriangle(x - h * 0.17, y - h * 0.84, x - h * 0.08, y - h * 0.84, x - h * 0.2, y - h * 1.02).fillTriangle(x + h * 0.17, y - h * 0.84, x + h * 0.08, y - h * 0.84, x + h * 0.2, y - h * 1.02).fillTriangle(x - 7, y - h * 0.9, x + 7, y - h * 0.9, x, y - h * 1.12);
      g.fillStyle(0x7f1d1d, 1).fillCircle(x + f * 6, y - h * 0.78, 3.5);
      g.fillStyle(0xfdba74, 0.8).fillTriangle(x - w * 0.5, y, x - w * 0.3, y, x - w * 0.42, y - h * 0.35).fillTriangle(x + w * 0.5, y, x + w * 0.3, y, x + w * 0.42, y - h * 0.35);
      return;
    case "slime":
      g.fillEllipse(x, y - h * 0.45, w, h * 0.9);
      g.fillRoundedRect(x - w / 2, y - h * 0.2, w, h * 0.2, 6);
      g.fillStyle(0xffffff, 0.35).fillEllipse(x - w * 0.18, y - h * 0.68, w * 0.28, h * 0.2);
      g.fillStyle(0x0f172a, 1).fillCircle(x + f * w * 0.1 - 6, y - h * 0.5, 3).fillCircle(x + f * w * 0.1 + 8, y - h * 0.5, 3);
      return;
    case "rabbit":
      g.fillEllipse(x - f * w * 0.1, y - h * 0.32, w * 0.85, h * 0.55);
      g.fillCircle(x + f * w * 0.3, y - h * 0.58, h * 0.26);
      g.fillStyle(dark, 1).fillEllipse(x + f * w * 0.22, y - h * 1.0, w * 0.1, h * 0.5).fillEllipse(x + f * w * 0.38, y - h * 0.98, w * 0.1, h * 0.5);
      g.fillStyle(0xfef3c7, 1).fillTriangle(x + f * w * 0.3 - 3, y - h * 0.8, x + f * w * 0.3 + 3, y - h * 0.8, x + f * w * 0.3, y - h * 0.97);
      g.fillStyle(0xffffff, 1).fillCircle(x - f * w * 0.5, y - h * 0.35, h * 0.12);
      g.fillStyle(0x0f172a, 1).fillCircle(x + f * w * 0.38, y - h * 0.6, 2.5);
      return;
    case "wolf":
      g.fillRoundedRect(x - w * 0.4, y - h * 0.72, w * 0.8, h * 0.45, 8);
      g.fillStyle(dark, 1);
      for (const lx of [-0.34, -0.14, 0.14, 0.34]) g.fillRect(x + lx * w - 3, y - h * 0.3, 6, h * 0.3);
      g.fillStyle(color, 1).fillRoundedRect(x + f * w * 0.28 - w * 0.17, y - h * 0.92, w * 0.34, h * 0.36, 6);
      g.fillTriangle(x + f * w * 0.5, y - h * 0.8, x + f * w * 0.5, y - h * 0.62, x + f * w * 0.68, y - h * 0.64);
      g.fillTriangle(x + f * w * 0.2, y - h * 0.9, x + f * w * 0.3, y - h * 0.9, x + f * w * 0.26, y - h * 1.08);
      g.fillTriangle(x - f * w * 0.4, y - h * 0.7, x - f * w * 0.4, y - h * 0.55, x - f * w * 0.62, y - h * 0.4);
      g.fillStyle(0xfde047, 1).fillCircle(x + f * w * 0.36, y - h * 0.78, 2.5);
      return;
    case "goblin":
      g.fillRoundedRect(x - w * 0.32, y - h * 0.62, w * 0.64, h * 0.62, 5);
      g.fillCircle(x, y - h * 0.8, h * 0.2);
      g.fillTriangle(x - h * 0.18, y - h * 0.85, x - h * 0.42, y - h * 0.8, x - h * 0.2, y - h * 0.7);
      g.fillTriangle(x + h * 0.18, y - h * 0.85, x + h * 0.42, y - h * 0.8, x + h * 0.2, y - h * 0.7);
      g.fillStyle(0xfef08a, 1).fillCircle(x + f * 5, y - h * 0.82, 3);
      g.lineStyle(4, 0x78350f, 1).lineBetween(x + f * w * 0.4, y - h * 0.3, x + f * w * 0.75, y - h * 0.75);
      return;
    case "skeleton":
      g.fillStyle(color, 1).fillCircle(x, y - h * 0.86, h * 0.14);
      g.fillRect(x - 2, y - h * 0.72, 4, h * 0.34);
      for (const ry of [0.68, 0.58, 0.48]) g.fillRect(x - w * 0.28, y - h * ry, w * 0.56, 3);
      g.fillRect(x - w * 0.2, y - h * 0.38, 4, h * 0.38).fillRect(x + w * 0.2 - 4, y - h * 0.38, 4, h * 0.38);
      g.fillStyle(0x0f172a, 1).fillCircle(x - 4, y - h * 0.87, 2.5).fillCircle(x + 4, y - h * 0.87, 2.5);
      g.lineStyle(3, 0x94a3b8, 1).lineBetween(x + f * w * 0.4, y - h * 0.5, x + f * w * 0.7, y - h * 0.8);
      return;
    case "spider": {
      g.fillEllipse(x - f * w * 0.1, y - h * 0.55, w * 0.5, h * 0.6);
      g.fillCircle(x + f * w * 0.22, y - h * 0.55, h * 0.2);
      g.lineStyle(3, dark, 1);
      for (let i = 0; i < 4; i++) {
        const ox = x + f * (w * 0.15 - i * w * 0.12);
        g.lineBetween(ox, y - h * 0.55, x + (w * 0.5 + i * 3) * -1 + i * 8, y - h * 0.9 + i * 5).lineBetween(ox, y - h * 0.55, x + (w * 0.5 + i * 3) - i * 8, y - h * 0.9 + i * 5);
        g.lineBetween(x - w * 0.5 + i * 8, y - h * 0.9 + i * 5, x - w * 0.55 + i * 8, y).lineBetween(x + w * 0.5 - i * 8, y - h * 0.9 + i * 5, x + w * 0.55 - i * 8, y);
      }
      g.fillStyle(0xef4444, 1).fillCircle(x + f * w * 0.28, y - h * 0.6, 2.5).fillCircle(x + f * w * 0.28, y - h * 0.5, 2.5);
      return;
    }
    case "snake":
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        g.fillCircle(x - f * w * (0.5 - t) , y - h * 0.5 + Math.sin(t * Math.PI * 3) * h * 0.25, h * (0.28 - 0.1 * (1 - t)));
      }
      g.fillStyle(0xef4444, 1).fillCircle(x + f * w * 0.46, y - h * 0.55 + Math.sin(3 * Math.PI) * h * 0.25, 2.5);
      return;
    case "moth":
      g.fillEllipse(x, y - h / 2, w * 0.2, h * 0.7);
      g.fillStyle(shade(color, 1.15), 1).fillEllipse(x - w * 0.28, y - h * 0.62, w * 0.5, h * 0.8).fillEllipse(x + w * 0.28, y - h * 0.62, w * 0.5, h * 0.8);
      g.fillStyle(dark, 1).fillCircle(x - w * 0.28, y - h * 0.62, h * 0.12).fillCircle(x + w * 0.28, y - h * 0.62, h * 0.12);
      g.lineStyle(2, dark, 1).lineBetween(x, y - h * 0.85, x - 8, y - h * 1.1).lineBetween(x, y - h * 0.85, x + 8, y - h * 1.1);
      return;
    case "beetle":
      g.fillEllipse(x - f * w * 0.05, y - h * 0.5, w * 0.85, h);
      g.fillStyle(dark, 1).fillRect(x - f * w * 0.05 - 1.5, y - h * 0.98, 3, h * 0.9);
      g.fillStyle(color, 1).fillCircle(x + f * w * 0.42, y - h * 0.4, h * 0.2);
      g.lineStyle(3, dark, 1).lineBetween(x - w * 0.3, y - 4, x - w * 0.4, y).lineBetween(x, y - 4, x, y).lineBetween(x + w * 0.3, y - 4, x + w * 0.4, y);
      g.lineStyle(3, 0x78716c, 1).lineBetween(x + f * w * 0.5, y - h * 0.55, x + f * w * 0.7, y - h * 0.8);
      return;
    case "orc":
      g.fillRoundedRect(x - w * 0.5, y - h * 0.7, w, h * 0.7, 8);
      g.fillStyle(shade(color, 1.15), 1).fillRoundedRect(x - w * 0.28, y - h, w * 0.56, h * 0.34, 6);
      g.fillStyle(0xfef9c3, 1).fillTriangle(x + f * 4, y - h * 0.68, x + f * 11, y - h * 0.68, x + f * 8, y - h * 0.8).fillTriangle(x - f * 6, y - h * 0.68, x - f * 13, y - h * 0.68, x - f * 9, y - h * 0.8);
      g.fillStyle(0xef4444, 1).fillCircle(x + f * 6, y - h * 0.88, 3).fillCircle(x - f * 6, y - h * 0.88, 3);
      return;
    case "lizard":
      g.fillRoundedRect(x - w * 0.3, y - h * 0.65, w * 0.6, h * 0.65, 6);
      g.fillStyle(shade(color, 1.1), 1).fillRoundedRect(x + f * w * 0.05 - w * 0.2, y - h, w * 0.4, h * 0.3, 6);
      g.fillTriangle(x + f * w * 0.25, y - h * 0.95, x + f * w * 0.25, y - h * 0.78, x + f * w * 0.55, y - h * 0.85);
      g.fillStyle(color, 1).fillTriangle(x - f * w * 0.3, y - h * 0.2, x - f * w * 0.3, y - h * 0.05, x - f * w * 0.75, y);
      g.fillStyle(0xfde047, 1).fillCircle(x + f * w * 0.2, y - h * 0.88, 3);
      return;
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
      g.fillTriangle(x - w / 2, y - h * 0.9, x - w * 0.08, y - h * 0.6, x - w * 0.14, y - h * 0.1);
      g.fillTriangle(x + w / 2, y - h * 0.9, x + w * 0.08, y - h * 0.6, x + w * 0.14, y - h * 0.1);
      g.fillEllipse(x, y - h * 0.5, w * 0.26, h * 0.7);
      g.fillTriangle(x - 6, y - h * 0.82, x - 2, y - h * 0.82, x - 5, y - h * 1.02).fillTriangle(x + 6, y - h * 0.82, x + 2, y - h * 0.82, x + 5, y - h * 1.02);
      g.fillStyle(0xfca5a5, 1).fillCircle(x - 3, y - h * 0.6, 2).fillCircle(x + 3, y - h * 0.6, 2);
      break;
    case "beast":
      g.fillRoundedRect(x - w / 2, y - h, w, h, 8);
      g.fillTriangle(x + facing * (w / 2 - 14), y - h, x + facing * (w / 2 - 4), y - h - 14, x + facing * (w / 2), y - h);
      break;
    case "hero":
      g.fillRoundedRect(x - w * 0.3, y - h * 0.62, w * 0.6, h * 0.62, 6);
      g.fillCircle(x, y - h * 0.8, h * 0.17);
      g.fillStyle(shade(color, 0.6), 1).fillRect(x - w * 0.22, y - h * 0.3, 6, h * 0.3).fillRect(x + w * 0.22 - 6, y - h * 0.3, 6, h * 0.3);
      g.fillStyle(0xffffff, 1).fillCircle(x + facing * 5, y - h * 0.82, 3);
      g.lineStyle(4, 0xe2e8f0, 1).lineBetween(x + facing * w * 0.4, y - h * 0.45, x + facing * w * 0.85, y - h * 0.85);
      break;
    case "biped":
      g.fillRoundedRect(x - w / 2, y - h, w, h, 6);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(x + facing * (w / 4), y - h + 14, 4);
      break;
  }
};
