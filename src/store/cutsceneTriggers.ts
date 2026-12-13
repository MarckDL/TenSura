import { allRacesById } from "../data/allRaces";
import { allyDefsById } from "../data/allies";
import { allyStats } from "../data/allyGrowth";
import { MAX_RANK } from "../data/skillRanks";
import { skillEvolutionDefinitionsById } from "../data/skillProgression";
import { skillsById } from "../data/skills";
import type { StatKey } from "../types/game";
import { formatDecimal } from "../utils/decimal";
import { onAction } from "./actionHooks";
import { useAllyStore } from "./useAllyStore";
import { useCutscene } from "./useCutscene";
import { usePlayerStore } from "./usePlayerStore";

const STATS: StatKey[] = ["hp", "mp", "str", "mag", "def", "spd"];
const isManas = (id: string) => /-manas$/.test(id) || skillsById[id]?.category === "ultimate";

// Suscripciones externas a las acciones reales de evolución (raza, aliado, habilidad): encolan la animación. Devuelve la función que las quita.
export function installCutsceneTriggers(): () => void {
  const { enqueue } = useCutscene.getState();
  const stops = [
    onAction(usePlayerStore, "evolve", (before, now) => {
      const from = allRacesById[before.player.raceId]; const to = allRacesById[now.player.raceId];
      if (!from || !to || from.id === to.id) return;
      const chips = STATS.flatMap((key) => { const gain = to.baseStats[key].minus(from.baseStats[key]); return gain.gt(0) ? [`${key.toUpperCase()} +${formatDecimal(gain)}`] : []; });
      enqueue({ kind: "race", fromId: from.id, toId: to.id, name: to.name, fromName: from.name, chips, special: to.evolutionIds.length === 0 });
    }),
    onAction(useAllyStore, "evolveAlly", (before, now, result, [allyId]) => {
      const was = before.allies.find((ally) => ally.id === allyId); const is = now.allies.find((ally) => ally.id === allyId);
      if (!result || !was || !is || was.defId === is.defId) return;
      const a = allyStats(was.defId, was.level); const b = allyStats(is.defId, is.level);
      const chips = STATS.filter((key) => b[key] - a[key] >= 1).map((key) => `${key.toUpperCase()} +${Math.round(b[key] - a[key])}`);
      enqueue({ kind: "ally", fromId: was.defId, toId: is.defId, name: is.name, fromName: allyDefsById[was.defId]?.name ?? was.defId, chips });
    }),
    onAction(usePlayerStore, "evolveSkill", (before, now, _result, [evolutionId]) => {
      if (now.player.skillEvolutionHistory.length <= before.player.skillEvolutionHistory.length) return;
      const evolution = skillEvolutionDefinitionsById[evolutionId as string]; const to = evolution && skillsById[evolution.toSkillId]; const from = evolution && skillsById[evolution.fromSkillId];
      if (!evolution || !to || !from) return;
      const gain = to.power.minus(from.power);
      enqueue({ kind: "skill", fromId: from.id, toId: to.id, name: to.name, fromName: from.name, chips: gain.gt(0) ? [`Poder +${formatDecimal(gain)}`] : [], special: isManas(to.id) });
    }),
    onAction(usePlayerStore, "rankUpSkill", (before, now, _result, [skillId]) => {
      const id = skillId as string;
      if ((now.player.skillRanks[id] ?? 0) < MAX_RANK || (before.player.skillRanks[id] ?? 0) >= MAX_RANK || !skillsById[id]) return;
      enqueue({ kind: "skill", fromId: id, toId: id, name: skillsById[id].name, fromName: skillsById[id].name, chips: ["Rango Trascendida"], special: true });
    }),
  ];
  return () => stops.forEach((stop) => stop());
}
