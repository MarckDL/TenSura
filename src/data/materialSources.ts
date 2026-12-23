import { enemiesById } from "./enemies";
import { missions } from "./missions";
import { SEED_STAGE_IDS, WILL_SEED } from "./originManas";
import { FRESH_HERB, HERB, herbOffers } from "./potions";
import { stages } from "./stages";

const MAX_SOURCES = 3;
export const UNKNOWN_SOURCE = "Fuente desconocida";
// Hierbas por etapa: ver herbDropsForStage (potions.ts), que no expone la lista.
const HERB_STAGE_IDS = ["jura-forest", "jura-moth-glade", "jura-goblin-village", "jura-wolf-pack", "jura-swamp"];

type Source = { kind: "drop" | "shop" | "mission"; text: string };
const byChapter = [...stages].sort((a, b) => a.chapter - b.chapter);
const where = (stage: { chapter: number; name: string }) => `Cap. ${stage.chapter} · ${stage.name}`;

const compute = (name: string): Source[] => {
  const out: Source[] = [];
  const seen = new Set<string>();
  if (name in herbOffers) out.push({ kind: "shop", text: `Alquimia (${herbOffers[name]} Almas)` }); // comprar es la vía más directa: va primero
  for (const stage of byChapter) {
    for (const wave of stage.waves) {
      const enemy = enemiesById[wave.enemyId];
      if (!enemy?.rewards.materials.includes(name) || seen.has(enemy.id)) continue;
      seen.add(enemy.id);
      out.push({ kind: "drop", text: `${enemy.name} (${where(stage)})` });
    }
    if (name === WILL_SEED && SEED_STAGE_IDS.includes(stage.id)) out.push({ kind: "drop", text: `${enemiesById[stage.waves[stage.waves.length - 1].enemyId]?.name ?? stage.name} (${where(stage)}, poca probabilidad)` });
    if ((name === HERB || name === FRESH_HERB) && HERB_STAGE_IDS.includes(stage.id)) out.push({ kind: "drop", text: `${stage.name} (Cap. ${stage.chapter})` });
  }
  for (const mission of [...missions].sort((a, b) => a.chapter - b.chapter)) if (mission.reward.materials?.[name]) out.push({ kind: "mission", text: `${mission.title} (Cap. ${mission.chapter})` });
  return out;
};

const label = { drop: "Lo suelta", shop: "Se compra", mission: "Misión" } as const;

// Dónde conseguir un material (siempre disponible, sin Gran Sabio): fuentes por orden de capítulo, máx. 3 + «y N más».
export const materialSources = (name: string): string => {
  const all = compute(name);
  if (all.length === 0) return UNKNOWN_SOURCE;
  const shown = all.slice(0, MAX_SOURCES);
  const parts = (["shop", "drop", "mission"] as const)
    .map((kind) => { const texts = shown.filter((s) => s.kind === kind).map((s) => s.text); return texts.length ? `${label[kind]}: ${texts.join(", ")}` : ""; })
    .filter(Boolean);
  const rest = all.length - shown.length;
  return parts.join(" · ") + (rest > 0 ? ` y ${rest} más` : "");
};
