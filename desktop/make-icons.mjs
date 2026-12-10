// Genera desktop/icon.png (512) e icon.ico desde public/favicon.svg. Uso: pnpm desktop:icons
import sharp from "sharp";
import pngToIco from "png-to-ico";
import { writeFileSync } from "node:fs";

const svg = "public/favicon.svg";
await sharp(svg, { density: 600 }).resize(512, 512).png().toFile("desktop/icon.png");
const sizes = await Promise.all([16, 32, 48, 64, 128, 256].map((s) => sharp(svg, { density: 600 }).resize(s, s).png().toBuffer()));
writeFileSync("desktop/icon.ico", await pngToIco(sizes));
