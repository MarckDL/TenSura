import { competentBot } from "../../src/arena/bot";
import { buildCompanions } from "../../src/arena/companions";
import { buildPlayerActor } from "../../src/arena/fromPlayer";
import { createStageRun, stepStage } from "../../src/arena/stage";
import { stages } from "../../src/data/stages";
import { usePlayerStore } from "../../src/store/usePlayerStore";
import { statsForLevel } from "../../src/utils/progression";
import { xpToReach } from "./xp";

export const LOADOUT = ["celestial-shot", "absolute-inversion", "asmodeus", "beelzebuth"];
export const PASSIVE = ["body-armor", "hunger", "regenerative-body", "scale-armor"];

// Mide, contra un jefe con vida enorme durante `seconds` s, el daño por segundo del jugador de referencia (4 definitivas rango 3) y de cada aliado, y cuántos aliados siguen vivos.
// healAllies: repone la vida de los aliados en cada paso (mide solo su ataque); sin él se ve cuánto aguantan.
export const measureTeam = (opts: { stageId: string; race: string; level: number; allies: { defId: string; level: number }[]; seconds?: number; healAllies?: boolean }) => {
  const { stageId, race, level, allies, seconds = 60, healAllies = true } = opts;
  usePlayerStore.getState().resetPlayer();
  usePlayerStore.getState().grantCombatRewards({ souls: 0, experience: xpToReach(level), materials: [], skillIds: [] });
  usePlayerStore.getState().captureSkills([...LOADOUT, ...PASSIVE]);
  usePlayerStore.getState().setActiveSkillLoadout(LOADOUT);
  usePlayerStore.getState().setPassiveSkillLoadout(PASSIVE);
  usePlayerStore.setState((s) => ({ player: { ...s.player, raceId: race, skillRanks: Object.fromEntries(LOADOUT.map((id) => [id, 3])), stats: statsForLevel(race, level, s.player.attributeBonuses) } }));
  let actor = buildPlayerActor(usePlayerStore.getState().player);
  const gear = 1 + 0.04 * Math.max(0, level - 30);
  actor = { ...actor, hp: actor.hp * gear, maxHp: actor.maxHp * gear, stats: { ...actor.stats, hp: actor.stats.hp * gear, str: actor.stats.str * gear, mag: actor.stats.mag * gear, def: actor.stats.def * gear } };
  const companions = buildCompanions(allies.map((a, i) => ({ id: `ally-${i + 1}`, defId: a.defId, name: a.defId, level: a.level, xp: 0, role: "companion" as const, buildingId: null })), 0, actor);
  let run = createStageRun(stages.find((s) => s.id === stageId)!, actor, companions);
  const bossId = run.arena.actors.find((x) => x.side === "enemy")!.id;
  const bossHp = run.arena.actors.find((x) => x.id === bossId)!.maxHp;
  const HUGE = 1e14;
  run = { ...run, arena: { ...run.arena, actors: run.arena.actors.map((x) => (x.id === bossId ? { ...x, hp: HUGE, maxHp: HUGE } : x)) } };
  const dealt: Record<string, number> = {};
  const deathMs: Record<string, number> = {};
  let ms = 0;
  for (; ms < seconds * 1000; ms += 1000 / 60) {
    run = stepStage(run, competentBot(run.arena, 0), 1000 / 60);
    for (const e of run.arena.events) if (e.type === "hit" && e.targetId === bossId) dealt[e.actorId] = (dealt[e.actorId] ?? 0) + e.amount;
    run = { ...run, arena: { ...run.arena, status: "running", actors: run.arena.actors.map((x) => {
      if (x.side === "player") return { ...x, hp: x.maxHp, state: x.state === "dead" ? "idle" : x.state };
      if (x.id.startsWith("ally-") && x.hp <= 0 && deathMs[x.id] === undefined) deathMs[x.id] = ms;
      return healAllies && x.id.startsWith("ally-") ? { ...x, hp: x.maxHp, state: x.state === "dead" ? "idle" : x.state } : x;
    }) } };
  }
  const total = HUGE - run.arena.actors.find((x) => x.id === bossId)!.hp;
  const secs = ms / 1000;
  const allyDps = allies.map((_, i) => (dealt[`ally-${i + 1}`] ?? 0) / secs);
  const player = actor;
  return { bossHp, dps: total / secs, playerDps: (dealt.player ?? 0) / secs, allyDps, deaths: deathMs, playerMaxHp: player.maxHp, allyMaxHp: companions.map((c) => c.maxHp) };
};
