import { decimal } from "../utils/decimal";
import type { StatKey } from "../types/game";
import type { ArenaPart, ArenaSkillSpec, PartMech } from "../arena/types";
import type { SkillDefinition } from "../types/game";

/*
 * Mecánica propia de cada habilidad de daño del combate en tiempo real. Es la fuente de verdad de MP, recarga (en turnos de 1,5 s),
 * poder, alcance y efecto: skills.ts la vuelca en el catálogo y arena/skills.ts la convierte en ArenaSkillSpec.
 * Mecánicas: perforante, ráfaga, explosión, cono, línea, cadena, campo, aura, embestida, drenaje y aturdimiento (ver arena/sim.ts).
 * El poder de un campo es POR TICK. Las definitivas (categoría ultimate) pegan ≥12× (8× de poder de rango 3 × 1,5) la mejor habilidad no definitiva; Ciel ≥1,5× la mejor definitiva. [A] todo es diseño propio.
 */
export type SkillTuning = { mp: number; cd: number; text: string; spec: Omit<ArenaSkillSpec, "id" | "cooldownMs" | "mpCost"> };

type Element = ArenaPart["element"];
type Extra = PartMech & { debuff?: ArenaPart["debuff"]; stat?: never };

const deb = (stat: StatKey, percent: number, seconds: number, stunMs?: number) => ({ stat, multiplier: 1 + percent, durationMs: seconds * 1000, ...(stunMs ? { stunMs } : {}) });
const proj = (element: Element, power: number, width: number, extra: Extra = {}): SkillTuning["spec"] => ({ kind: "projectile", element, power, rangePx: width, ...extra });
const area = (element: Element, power: number, rangePx: number, extra: Extra = {}): SkillTuning["spec"] => ({ kind: "area", element, power, rangePx, ...extra });
const part = (element: Element, power: number, rangePx: number, extra: Extra = {}): ArenaPart => ({ kind: "area", element, power, rangePx, ...extra });
const field = (durationMs: number, tickMs: number, aheadPx = 0, follow = false) => ({ durationMs, tickMs, aheadPx, ...(follow ? { follow } : {}) });
const withExtra = (spec: SkillTuning["spec"], ...extra: ArenaPart[]): SkillTuning["spec"] => ({ ...spec, extra });

export const skillMechanics: Record<string, SkillTuning> = {
  // --- Proyectiles: perforantes, ráfagas y explosivos ---
  thrower: { mp: 6, cd: 1, text: "Ráfaga: lanzas tres cuchillos seguidos.", spec: proj("physical", 24, 0, { count: 3 }) },
  sniper: { mp: 14, cd: 3, text: "Disparo perforante: atraviesa a dos enemigos y les clava las piernas (-40 % de velocidad).", spec: proj("physical", 165, 25, { pierce: 2, debuff: deb("spd", -0.4, 3) }) },
  "wind-shot": { mp: 16, cd: 2, text: "Doble disparo de viento que atraviesa a tres enemigos.", spec: proj("physical", 70, 35, { count: 2, pierce: 3 }) },
  "black-ray": { mp: 20, cd: 2, text: "Rayo oscuro perforante: atraviesa a todos los enemigos de la línea.", spec: proj("dark", 60, 0, { pierce: 99 }) },
  murderer: { mp: 12, cd: 2, text: "Doble disparo mortal que abre la guardia (-25 % de defensa).", spec: proj("dark", 24, 0, { count: 2, debuff: deb("def", -0.25, 3) }) },
  bewilder: { mp: 14, cd: 3, text: "Esfera confusa que estalla al impactar y debilita la fuerza de los cercanos.", spec: proj("dark", 58, 20, { blastPx: 110, blastMult: 0.7, debuff: deb("str", -0.4, 4.5) }) },
  reverser: { mp: 18, cd: 3, text: "Proyectil invertido: explota al impactar y quiebra la defensa de los cercanos.", spec: proj("magic", 66, 20, { blastPx: 140, blastMult: 0.8, debuff: deb("def", -0.3, 4.5) }) },
  reaper: { mp: 16, cd: 3, text: "Guadaña volante: atraviesa a dos enemigos y te devuelve parte del daño.", spec: proj("dark", 87, 0, { pierce: 2, drain: 0.05 }) },
  // --- Cadenas ---
  envy: { mp: 16, cd: 3, text: "Envidia: salta entre enemigos cercanos y les arrebata fuerza.", spec: area("dark", 66, 380, { chain: 2, chainRangePx: 220, debuff: deb("str", -0.3, 4.5) }) },
  falsifier: { mp: 14, cd: 3, text: "Falsa realidad: salta hasta a cuatro enemigos y les resta magia.", spec: area("dark", 58, 380, { chain: 3, chainRangePx: 200, debuff: deb("mag", -0.4, 4.5) }) },
  usurper: { mp: 16, cd: 3, text: "Usurpación: salta entre enemigos, les quita fuerza y te cura parte del daño.", spec: area("dark", 60, 380, { chain: 2, chainRangePx: 200, drain: 0.2, debuff: deb("str", -0.3, 4.5) }) },
  lust: { mp: 18, cd: 3, text: "Drenaje: un lazo oscuro salta entre enemigos y te cura.", spec: area("dark", 74, 360, { chain: 2, chainRangePx: 200, drain: 0.4 }) },
  // --- Conos y líneas (solo por delante) ---
  "flame-breath": { mp: 10, cd: 2, text: "Bola de fuego: explota al impactar y quema a los enemigos cercanos al objetivo.", spec: proj("fire", 50, 0, { blastPx: 120, blastMult: 0.6 }) },
  "hellflare-breath": { mp: 20, cd: 4, text: "Cono infernal que quiebra la defensa y deja un campo de llamas.", spec: withExtra(area("fire", 38, 300, { arc: "front", debuff: deb("def", -0.3, 4.5) }), part("fire", 10, 160, { field: field(3000, 500, 150) })) },
  "absolute-severance": { mp: 22, cd: 4, text: "Tajo en línea: una larga línea de corte que rompe la defensa.", spec: area("physical", 210, 330, { arc: "front", debuff: deb("def", -0.4, 4.5) }) },
  severer: { mp: 18, cd: 3, text: "Corta los vínculos mágicos: línea de corte que anula parte de la magia de los alcanzados.", spec: area("magic", 66, 300, { arc: "front", debuff: deb("mag", -0.3, 4.5) }) },
  "soul-reaper": { mp: 22, cd: 3, text: "Siega en línea: un barrido de alma que te cura parte del daño.", spec: area("dark", 76, 300, { arc: "front", drain: 0.35 }) },
  suppressor: { mp: 14, cd: 3, text: "Supresión: cono que aturde un instante y resta magia.", spec: area("magic", 20, 230, { arc: "front", debuff: deb("mag", -0.5, 4.5, 700) }) },
  charm: { mp: 12, cd: 3, text: "Hechizo en cono: quiebra la voluntad (menos fuerza) y deja atónito un instante.", spec: area("magic", 18, 220, { arc: "front", debuff: deb("str", -0.5, 4.5, 500) }) },
  "ultrasonic-waves": { mp: 12, cd: 2, text: "Cono ultrasónico: ralentiza y aturde.", spec: area("magic", 26, 250, { arc: "front", debuff: deb("spd", -0.4, 3, 600) }) },
  // --- Campos, auras y tormentas ---
  "black-storm": { mp: 32, cd: 3, text: "Tormenta de rayos negros: una zona que castiga a todo el que entre durante varios segundos.", spec: area("dark", 11, 270, { field: field(4500, 500, 200) }) },
  "infinity-prison": { mp: 30, cd: 6, text: "Prisión: un campo que aturde y casi inmoviliza a quien esté dentro.", spec: area("magic", 14, 190, { field: field(4000, 500, 110), debuff: deb("spd", -0.8, 3, 900) }) },
  sloth: { mp: 16, cd: 4, text: "Pereza: un campo a tus pies que ralentiza y daña poco a poco.", spec: area("dark", 16, 170, { field: field(3000, 500), debuff: deb("spd", -0.5, 3) }) },
  villain: { mp: 12, cd: 4, text: "Aura de terror: te rodea y daña a los cercanos mientras dura.", spec: area("dark", 13, 130, { field: field(4000, 500, 0, true), debuff: deb("str", -0.25, 3) }) },
  // --- Ondas, embestidas y saltos ---
  musician: { mp: 14, cd: 3, text: "Onda sonora en área: aturde un instante y ralentiza.", spec: area("magic", 58, 190, { debuff: deb("spd", -0.35, 3, 500) }) },
  spearhead: { mp: 14, cd: 3, text: "Embestida de lanza: avanzas atravesando a todos y rompes su defensa.", spec: area("physical", 158, 50, { dashPx: 220, debuff: deb("def", -0.3, 4.5) }) },
  "shadow-striker": { mp: 15, cd: 2, text: "Salto de sombra: cruzas el campo hiriendo a todo el que toques.", spec: area("dark", 60, 60, { dashPx: 260 }) },
  "assassin-art": { mp: 18, cd: 3, text: "Arte del asesino: embestida letal y una onda al caer.", spec: withExtra(area("dark", 50, 60, { dashPx: 320 }), part("dark", 39, 130)) },
  oppressor: { mp: 16, cd: 3, text: "Salto aplastante: embistes y una onda de choque aturde a los cercanos.", spec: withExtra(area("dark", 14, 60, { dashPx: 150 }), part("dark", 26, 150, { debuff: deb("str", -0.4, 4.5, 900) })) },
  gluttony: { mp: 18, cd: 3, text: "Mordisco devorador: gran golpe oscuro en área que te cura gran parte del daño.", spec: area("dark", 60, 220, { drain: 0.6, debuff: deb("def", -0.2, 4.5, 600) }) },

  // --- DEFINITIVAS (≥12× el daño total de la mejor no definitiva en rango 0, ver tests/definitiveStrength.test.ts: más poder, más área, mecánicas únicas) ---
  satan: { mp: 55, cd: 6, text: "Soberano de la Envidia: una cadena de cinco saltos que arrebata fuerza, y un aura de envidia que castiga a tu alrededor.",
    spec: withExtra(area("dark", 500, 420, { chain: 4, chainRangePx: 300, drain: 0.3, debuff: deb("str", -0.5, 6) }), part("dark", 240, 220, { field: field(3000, 500, 0, true), debuff: deb("str", -0.5, 3) })) },
  belphegor: { mp: 60, cd: 7, text: "Soberano de la Pereza: un golpe que paraliza y un campo de pereza que mantiene a todos casi inmóviles.",
    spec: withExtra(area("dark", 560, 380, { debuff: deb("spd", -0.8, 6, 1400) }), part("dark", 230, 380, { field: field(4500, 750), debuff: deb("spd", -0.8, 3) })) },
  asmodeus: { mp: 55, cd: 6, text: "Soberano de la Lujuria: golpe en área que te cura y seduce (-30 % de velocidad), y un aura que drena a los cercanos.", spec: 
    withExtra(area("dark", 560, 380, { drain: 0.6, debuff: deb("spd", -0.3, 6) }), { kind: "heal", element: "dark", power: 0.15, rangePx: 0 }, part("dark", 230, 220, { field: field(3000, 500, 0, true), drain: 0.4 })) },
  beelzebuth: { mp: 60, cd: 8, text: "Devoración total: un mordisco gigante que devora en área y te cura, y un vacío devorador que sigue drenando a tu alrededor.",
    spec: withExtra(area("dark", 780, 380, { drain: 0.8 }), { kind: "heal", element: "dark", power: 0.2, rangePx: 0 }, part("dark", 250, 300, { field: field(3000, 500, 0, true), drain: 0.6 })) },
  "absolute-inversion": { mp: 60, cd: 8, text: "Inversión: golpe mágico que aturde y destroza la defensa (-70 %), y un campo de inversión que sigue dañando.",
    spec: withExtra(area("magic", 730, 380, { debuff: deb("def", -0.7, 8, 1200) }), part("magic", 240, 380, { field: field(4500, 750), debuff: deb("def", -0.7, 3) })) },
  "final-symphony": { mp: 70, cd: 7, text: "Sinfonía final: una onda enorme que aturde y una tormenta de sonido que cubre toda la pantalla.",
    spec: withExtra(area("magic", 530, 380, { debuff: deb("spd", -0.6, 6, 800) }), part("magic", 182, 520, { field: field(5000, 500, 0, true), debuff: deb("spd", -0.6, 3) })) },
  "celestial-shot": { mp: 60, cd: 8, text: "Disparo celestial: un rayo gigantesco que atraviesa a todos los enemigos y quiebra su defensa.",
    spec: proj("magic", 2700, 70, { pierce: 99, debuff: deb("def", -0.4, 6) }) },
  "veldora-storm": { mp: 80, cd: 11, text: "Invocas a Veldora y desatas su tempestad: una tormenta que cubre toda la pantalla mientras el dragón combate a tu lado.", spec: 
    withExtra({ kind: "summon", element: "magic", power: 0, rangePx: 0, summonId: "veldora" }, part("magic", 160, 640, { field: field(5000, 500, 0, true) })) },
  "ciel-manas": { mp: 120, cd: 14, text: "Ciel, Manas de la Sabiduría: una cadena de seis saltos que reescribe el destino (-70 % de defensa, aturde y drena) y un campo de reescritura que cubre la pantalla y sigue castigando.",
    spec: withExtra(area("magic", 960, 520, { chain: 6, chainRangePx: 360, drain: 0.5, debuff: deb("def", -0.7, 8, 1000) }), part("magic", 450, 640, { field: field(6000, 500, 0, true), debuff: deb("def", -0.7, 3) })) },
  // Más Manas [A]: cada uno con una mecánica distinta a Ciel (cadena+campo): rayo+carril, aura de drenaje y embestida en cadena. Poder >= MANAS_MIN_RATIO x la mejor definitiva (tests/manas.test.ts).
  "michael-manas": { mp: 130, cd: 14, text: "Michael, Manas de la Justicia: un rayo de sentencia que atraviesa todo, quiebra la defensa (-60 %) y aturde, y un carril de juicio que casi inmoviliza a quien lo pise.",
    spec: withExtra(proj("magic", 5100, 90, { pierce: 99, debuff: deb("def", -0.6, 8, 1500) }), part("magic", 165, 600, { field: field(5000, 500, 160), debuff: deb("spd", -0.85, 3) })) },
  "lucifer-manas": { mp: 125, cd: 14, text: "Lucifer, Manas del Orgullo: un aura que te rodea durante 7 s, drena (cura mucho) y arrebata la fuerza (-50 %) a todo el que se acerque, y un estallido inicial que aturde.",
    spec: withExtra(area("dark", 1050, 420, { drain: 0.7, debuff: deb("str", -0.5, 8, 1000) }), part("dark", 435, 360, { field: field(7000, 500, 0, true), drain: 0.7, debuff: deb("str", -0.5, 3) })) },
  "logos-manas": { mp: 125, cd: 13, text: "Logos, Manas del Cálculo: una embestida de 400 px que golpea a todo el recorrido, salta entre cinco enemigos quebrando su defensa (-60 %) y aturde.",
    spec: withExtra(area("magic", 4800, 380, { dashPx: 400, chain: 5, chainRangePx: 300, debuff: deb("def", -0.6, 8, 1200) }), part("magic", 2550, 300, { debuff: deb("def", -0.6, 8, 800) })) },
  // Manas del Origen [A]: la línea secreta universal. Cadena de tres saltos que quiebra la defensa (-80 %) y drena, más un campo del origen delante de ti.
  "origin-manas": { mp: 140, cd: 15, text: "Manas del Origen: un golpe del origen que salta entre cuatro enemigos, quiebra su defensa (-80 %), aturde y te cura, y deja delante de ti un campo del origen que sigue castigando.",
    spec: withExtra(area("magic", 1500, 560, { chain: 3, chainRangePx: 340, drain: 0.4, debuff: deb("def", -0.8, 8, 1500) }), part("magic", 620, 520, { field: field(5500, 500, 200), debuff: deb("def", -0.8, 3) })) },
};

// Parche para el catálogo: MP, recarga, poder y descripción salen de la mecánica para que tarjetas y combate cuenten lo mismo.
export const mechanicPatches: Record<string, Partial<SkillDefinition>> = Object.fromEntries(Object.entries(skillMechanics).map(([id, tuning]) => [id, {
  mpCost: decimal(tuning.mp), cooldownTurns: tuning.cd, power: decimal(tuning.spec.power), effectDescription: tuning.text,
}]));
