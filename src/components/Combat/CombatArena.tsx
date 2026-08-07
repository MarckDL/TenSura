import { useEffect } from "react";
import { enemies, enemiesById } from "../../data/enemies";
import { skillsById } from "../../data/skills";
import { useCombatStore } from "../../store/useCombatStore";
import { useGameStore } from "../../store/useGameStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { formatDecimal } from "../../utils/decimal";
import { isMagicSkill } from "../../utils/combatEngine";

const barWidth = (current: number, maximum: number) => `${Math.max(0, Math.min(100, (current / Math.max(1, maximum)) * 100))}%`;

export function CombatArena() {
  const combat = useCombatStore((state) => state.combat);
  const startBattle = useCombatStore((state) => state.startBattle);
  const performAction = useCombatStore((state) => state.performAction);
  const processEnemyTurn = useCombatStore((state) => state.processEnemyTurn);
  const processAutoTurn = useCombatStore((state) => state.processAutoTurn);
  const setAutoMode = useCombatStore((state) => state.setAutoMode);
  const setAutoPriorityIds = useCombatStore((state) => state.setAutoPriorityIds);
  const resetCombat = useCombatStore((state) => state.resetCombat);
  const unlockedEnemyIds = useGameStore((state) => state.unlockedEnemyIds);
  const defeatedEnemyIds = useGameStore((state) => state.defeatedEnemyIds);
  const autoBattleEnemyIds = useGameStore((state) => state.autoBattleEnemyIds);
  const player = usePlayerStore((state) => state.player);
  const enemy = combat.enemyId ? enemiesById[combat.enemyId] : null;
  const commonEnemies = enemies.filter((candidate) => candidate.kind === "common");
  const storyEnemies = enemies.filter((candidate) => candidate.kind === "boss");

  useEffect(() => {
    if (combat.status === "enemy-turn") {
      const timer = window.setTimeout(processEnemyTurn, 350);
      return () => window.clearTimeout(timer);
    }
    if (combat.status === "player-turn" && combat.autoMode) {
      const timer = window.setTimeout(processAutoTurn, 350);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [combat.status, combat.autoMode, combat.turn, processEnemyTurn, processAutoTurn]);

  if (combat.status === "idle" || !enemy) {
    return (
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-300">Modo historia</p>
        <h2 className="mt-2 text-2xl font-black text-white">Selecciona un encuentro</h2>
        <h3 className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-emerald-300">Cacerías comunes</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {commonEnemies.map((candidate) => {
            const unlocked = unlockedEnemyIds.includes(candidate.id);
            const levelLocked = player.level < candidate.recommendedLevel;
            return <button key={candidate.id} type="button" disabled={!unlocked || levelLocked} onClick={() => startBattle(candidate.id)} className="rounded-xl border border-slate-700 bg-slate-950/70 p-4 text-left transition hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-45">
              <p className="font-bold text-white">{candidate.name}</p>
              <p className="mt-1 text-sm text-slate-400">Nivel {candidate.recommendedLevel} · HP {formatDecimal(candidate.baseStats.hp)} · SPD {formatDecimal(candidate.baseStats.spd)}</p>
              <p className="mt-2 text-xs text-emerald-200">{!unlocked ? "Bloqueado por progresión" : levelLocked ? `Requiere nivel ${candidate.recommendedLevel}` : defeatedEnemyIds.includes(candidate.id) ? "Derrotado · auto disponible" : "Primer encuentro manual"}</p>
              <p className="mt-2 text-xs text-slate-500">+{candidate.rewards.experience} XP · +{candidate.rewards.souls} almas</p>
            </button>;
          })}
        </div>
        <h3 className="mt-8 text-sm font-semibold uppercase tracking-[0.18em] text-rose-300">Jefes de historia</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {storyEnemies.map((candidate) => {
            const unlocked = unlockedEnemyIds.includes(candidate.id);
            const levelLocked = player.level < candidate.recommendedLevel;
            return <button key={candidate.id} type="button" disabled={!unlocked || levelLocked} onClick={() => startBattle(candidate.id)} className="rounded-xl border border-slate-700 bg-slate-950/70 p-4 text-left transition hover:border-rose-400 disabled:cursor-not-allowed disabled:opacity-45">
              <p className="font-bold text-white">{candidate.name}</p>
              <p className="mt-1 text-sm text-slate-400">Nivel {candidate.recommendedLevel} · HP {formatDecimal(candidate.baseStats.hp)} · SPD {formatDecimal(candidate.baseStats.spd)}</p>
              <p className="mt-2 text-xs text-rose-200">{!unlocked ? "Bloqueado por historia" : levelLocked ? `Requiere nivel ${candidate.recommendedLevel}` : defeatedEnemyIds.includes(candidate.id) ? "Derrotado · auto disponible" : "Primer encuentro manual"}</p>
              <p className="mt-2 text-xs text-slate-500">+{candidate.rewards.experience} XP · +{candidate.rewards.souls} almas</p>
            </button>;
          })}
        </div>
      </section>
    );
  }

  const terminal = ["victory", "defeat", "escaped"].includes(combat.status);
  const enemyMaxHp = enemy.baseStats.hp.toNumber();
  const playerMaxHp = player.stats.hp.toNumber();
  const playerMaxMp = player.stats.mp.toNumber();

  return (
    <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-300">Arena de combate</p>
          <h2 className="mt-2 text-3xl font-black text-white">{enemy.name}</h2>
          <p className="mt-1 text-sm text-slate-400">Turno {combat.turn} · {combat.status === "player-turn" ? "Actúa el jugador" : combat.status === "enemy-turn" ? "Actúa el enemigo" : "Combate finalizado"}</p>
        </div>
        <div className="flex gap-2">
          {autoBattleEnemyIds.includes(enemy.id) && !terminal && <button type="button" onClick={() => setAutoMode(!combat.autoMode)} className="rounded-lg border border-amber-400/50 px-3 py-2 text-sm font-semibold text-amber-200">{combat.autoMode ? "Desactivar auto" : "Activar auto"}</button>}
          <button type="button" onClick={resetCombat} className="rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-300">Jefes</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-sky-400/20 bg-sky-400/10 p-4">
          <div className="flex justify-between text-sm"><span className="font-semibold text-white">Jugador</span><span className="text-slate-300">{formatDecimal(combat.playerHp)} / {formatDecimal(player.stats.hp)}</span></div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-950"><div className="h-full bg-sky-400 transition-all" style={{ width: barWidth(combat.playerHp.toNumber(), playerMaxHp) }} /></div>
          <p className="mt-2 text-sm text-slate-300">MP {formatDecimal(combat.playerMp)} / {formatDecimal(player.stats.mp)}</p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-950"><div className="h-full bg-violet-400 transition-all" style={{ width: barWidth(combat.playerMp.toNumber(), playerMaxMp) }} /></div>
        </div>
        <div className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-4">
          <div className="flex justify-between text-sm"><span className="font-semibold text-white">{enemy.name}</span><span className="text-slate-300">{formatDecimal(combat.enemyHp)} / {formatDecimal(enemy.baseStats.hp)}</span></div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-950"><div className="h-full bg-rose-400 transition-all" style={{ width: barWidth(combat.enemyHp.toNumber(), enemyMaxHp) }} /></div>
          {combat.summons.length > 0 && <p className="mt-2 text-sm text-amber-200">Clones activos: {combat.summons.length} · DEF de Ifrit +50%</p>}
          {combat.enemyStatuses.length > 0 && <p className="mt-2 text-xs text-slate-300">Estados: {combat.enemyStatuses.join(", ")}</p>}
        </div>
      </div>

      {combat.victoryChance > 0 && <div className="rounded-xl border border-violet-400/30 bg-violet-400/10 p-4 text-sm text-violet-100"><strong>Gran Sabio:</strong> probabilidad estimada de victoria {combat.victoryChance}%. Recomendación: {combat.recommendation}.</div>}
      {combat.enemyStatuses.includes("anti-magic-field") && <div className="rounded-xl border border-fuchsia-400/30 bg-fuchsia-400/10 p-3 text-sm text-fuchsia-100">Campo Anti-Magícula: las habilidades mágicas están bloqueadas.</div>}

      {!terminal && <>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button type="button" disabled={combat.status !== "player-turn" || combat.autoMode} onClick={() => performAction("attack")} className="rounded-xl bg-sky-500 px-4 py-3 font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">Ataque básico</button>
          <button type="button" disabled={combat.status !== "player-turn" || combat.autoMode} onClick={() => performAction("defend")} className="rounded-xl border border-slate-600 px-4 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Defender</button>
          <button type="button" disabled={!combat.canFlee || combat.status !== "player-turn" || combat.autoMode} onClick={() => performAction("flee")} className="rounded-xl border border-slate-600 px-4 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Huir</button>
          <div className="rounded-xl border border-slate-700 px-4 py-3 text-sm text-slate-300">{combat.canFlee ? "Huida disponible" : "Huida bloqueada en este primer encuentro"}</div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {combat.activeSkillIds.map((skillId) => {
            const skill = skillsById[skillId];
            const blocked = combat.status !== "player-turn" || combat.autoMode || combat.cooldowns[skillId] > 0 || combat.playerMp.lt(skill.mpCost) || (combat.enemyStatuses.includes("anti-magic-field") && isMagicSkill(skill));
            return <button key={skillId} type="button" disabled={blocked} onClick={() => performAction("skill", skillId)} className="rounded-xl border border-violet-400/40 bg-violet-400/10 px-4 py-3 text-left text-violet-100 disabled:cursor-not-allowed disabled:opacity-40"><span className="block font-bold">{skill.name}</span><span className="mt-1 block text-xs">MP {formatDecimal(skill.mpCost)} · CD {combat.cooldowns[skillId] ?? 0}</span></button>;
          })}
        </div>
      </>}

      {autoBattleEnemyIds.includes(enemy.id) && <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4"><p className="text-sm font-bold text-amber-100">Prioridad de auto-battle</p><div className="mt-2 flex flex-wrap gap-2">{combat.activeSkillIds.map((skillId, index) => <button key={skillId} type="button" onClick={() => setAutoPriorityIds([skillId, ...combat.autoPriorityIds.filter((id) => id !== skillId)])} className={`rounded-lg px-3 py-2 text-xs ${index === 0 && combat.autoPriorityIds[0] === skillId ? "bg-amber-400 text-slate-950" : "border border-slate-600 text-slate-300"}`}>{index + 1}. {skillsById[skillId].name}</button>)}</div><p className="mt-2 text-xs text-slate-400">Si una prioridad no es válida por MP o cooldown, se intenta la siguiente y luego el ataque básico.</p></div>}

      {terminal && <div className={`rounded-xl border p-5 ${combat.status === "victory" ? "border-emerald-400/40 bg-emerald-400/10" : "border-rose-400/40 bg-rose-400/10"}`}><h3 className="text-2xl font-black text-white">{combat.status === "victory" ? "Victoria" : combat.status === "escaped" ? "Combate abandonado" : "Derrota"}</h3>{combat.rewards && <p className="mt-2 text-sm text-slate-200">Recompensas: {combat.rewards.souls} almas, {combat.rewards.experience} experiencia y {combat.rewards.materials.join(", ")}.</p>}{combat.status === "defeat" && <p className="mt-2 text-sm text-rose-200">Penalización aplicada al intento: 10% sobre recompensas numéricas.</p>}<button type="button" onClick={resetCombat} className="mt-4 rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold text-white">Volver a selección</button></div>}

      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"><h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">Registro de combate</h3><div className="mt-3 max-h-48 space-y-2 overflow-auto text-sm text-slate-300">{combat.log.slice().reverse().map((entry, index) => <p key={`${entry}-${index}`}>› {entry}</p>)}</div></div>
    </section>
  );
}
