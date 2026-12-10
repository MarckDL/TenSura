import { arenaEnemyDefs, type ArenaEnemyDef } from "../data/arenaEnemies";
import { enemiesById } from "../data/enemies";
import { ATTACK_MS, DODGE_MS } from "./constants";
import { levelBonus } from "./enemyScale";
import { strikeZone } from "./sim";
import type { ArenaActor, ArenaInput, ArenaState } from "./types";
import type { ComboStep, EnemyCombo } from "./aiTypes";

// Comportamientos opcionales de la IA enemiga (cada uno es un campo de ArenaEnemyDef). Todo determinista: el azar sale de roll().
// Estado de cada enemigo: cooldownsMs (cuentas atrás), flags (winding, slam, comboPending) y perks (hurt, step).
const NO_INPUT: ArenaInput = { left: false, right: false, jump: false, attack: false, dodge: false, skillSlot: null, devour: false };
const COMBO_GAP_MS = ATTACK_MS + 50; // el 2.º golpe entra dentro de la ventana de combo (450 ms tras acabar el 1.º)
const EVADE_WINDOW_PX = 190; // un proyectil a esta distancia llega en ~0,3 s: tiempo justo para saltar
const RETREAT_ROLL_MS = 80;

export const roll = (seed: string): number => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

const cd = (actor: ArenaActor, key: string): number => actor.cooldownsMs[key] ?? 0;

const alive = (actor: ArenaActor): boolean => actor.hp > 0 && actor.state !== "dead";
const foesOf = (actor: ArenaActor, state: ArenaState): ArenaActor[] =>
  state.actors.filter((other) => alive(other) && (other.side === "enemy") !== (actor.side === "enemy"));

// Niveles que el jugador supera al enemigo (0..8): la IA se vuelve más agresiva con ellos.
const levelOver = (actor: ArenaActor): number => {
  const enemy = enemiesById[actor.defId];
  return enemy ? levelBonus(enemy.recommendedLevel, actor.perks.playerLevel) : 0;
};
// Alcance de detección: +3 % por nivel efectivo de ventaja del jugador (tope +24 %).
export const aggroOf = (actor: ArenaActor, def: ArenaEnemyDef): number => def.aggroRange * (1 + 0.03 * levelOver(actor));

// Herido: menos de la mitad de vida, o acaba de beber una poción sin estar sano (la IA lo remata).
export const isWounded = (target: ArenaActor): boolean =>
  target.hp / target.maxHp < 0.5 || (cd(target, "potion") > 0 && target.hp / target.maxHp < 0.75);
export const isDebuffed = (target: ArenaActor): boolean => target.buffs.some((buff) => buff.multiplier < 1);

// Objetivo del enemigo: el más cercano; los oportunistas prefieren al herido (el de menos vida) a menos de 1,3 x su alcance.
export const pickTarget = (actor: ArenaActor, state: ArenaState, def: ArenaEnemyDef | undefined): ArenaActor | undefined => {
  const foes = foesOf(actor, state);
  const near = foes.reduce<ArenaActor | undefined>((best, foe) => (!best || Math.abs(foe.x - actor.x) < Math.abs(best.x - actor.x) ? foe : best), undefined);
  if (!def?.opportunist) return near;
  const weak = foes.filter((foe) => isWounded(foe) && Math.abs(foe.x - actor.x) <= aggroOf(actor, def) * 1.3);
  return weak.reduce<ArenaActor | undefined>((best, foe) => (!best || foe.hp / foe.maxHp < best.hp / best.maxHp ? foe : best), undefined) ?? near;
};

// Pinza: los enemigos `flank` cercanos al objetivo se reparten por orden de id entre ambos lados (par: izquierda, impar: derecha).
// Quien aún no está en su lado camina hasta él (sin colisiones entre actores: lo cruza); null = comportarse normal.
export const flankInput = (actor: ArenaActor, target: ArenaActor, state: ArenaState, def: ArenaEnemyDef): ArenaInput | null => {
  if (!def.flank) return null;
  const group = state.actors
    .filter((other) => other.side === actor.side && alive(other) && arenaEnemyDefs[other.defId]?.flank && Math.abs(other.x - target.x) <= aggroOf(other, arenaEnemyDefs[other.defId]))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const slot = group.findIndex((other) => other.id === actor.id);
  if (group.length < 2 || slot < 0) return null;
  const side = slot % 2 === 0 ? -1 : 1;
  const goal = target.x + side * def.attackRange * 0.85;
  const wrongSide = (actor.x - target.x) * side < 0;
  if (!wrongSide && Math.abs(target.x - actor.x) <= def.attackRange) return null; // ya en su lado y a tiro: ataca
  if (Math.abs(goal - actor.x) <= 6) return null;
  return { ...NO_INPUT, left: goal < actor.x, right: goal > actor.x };
};

// Arqueros/magos: alternan cada everyMs entre la banda cercana (minPx x 1,15) y la lejana (castRangePx x 0,85) para no ser un blanco fijo.
export const repositionInput = (actor: ArenaActor, target: ArenaActor, state: ArenaState, def: ArenaEnemyDef): ArenaInput | null => {
  if (!def.reposition || !def.kite || !def.castRangePx) return null;
  const desired = Math.floor(state.timeMs / def.reposition.everyMs) % 2 ? def.kite.minPx * 1.15 : def.castRangePx * 0.85;
  const gap = Math.abs(target.x - actor.x) - desired;
  if (Math.abs(gap) <= 15) return NO_INPUT;
  const toward = target.x > actor.x;
  const goRight = gap > 0 ? toward : !toward;
  const cornered = goRight ? actor.x >= state.width - 80 : actor.x <= 80;
  return cornered ? NO_INPUT : { ...NO_INPUT, left: !goRight, right: goRight };
};

// --- Combos de enemigo (def.combos) ---
// Estado: flags.comboRun, perks.cIdx (combo elegido), perks.cStep (siguiente paso), perks.clast (último combo), perks.cn (combos hechos),
// cooldownsMs.cNext (pausa entre golpes) y cooldownsMs.cTimeout (si el combo se atasca, termina).
const COMBO_TIMEOUT_MS = 5000;
const comboStart = (combo: EnemyCombo): ComboStep["kind"] => combo.steps[0].kind;

// Elige el combo de la ronda: determinista (roll del id y el contador) y distinto del anterior si hay donde elegir.
export const pickCombo = (actor: ArenaActor, def: ArenaEnemyDef, trigger: "hit" | "shot"): number => {
  const eligible = (def.combos ?? []).map((combo, index) => (comboStart(combo) === trigger ? index : -1)).filter((index) => index >= 0);
  if (eligible.length === 0) return -1;
  const last = actor.perks.clast ?? -1;
  const pool = eligible.length > 1 ? eligible.filter((index) => index !== last) : eligible;
  return pool[Math.floor(roll(`${actor.id}|combo${actor.perks.cn ?? 0}`) * pool.length)];
};

// Fin del combo (también si se atasca o el objetivo se aleja): recuerda cuál fue y aplica el enfriamiento completo del ataque.
export const endCombo = (actor: ArenaActor, def: ArenaEnemyDef): void => {
  actor.flags.comboRun = false;
  actor.perks = { ...actor.perks, clast: actor.perks.cIdx ?? -1, cn: (actor.perks.cn ?? 0) + 1 };
  // Descanso: el combo cuenta como un ataque normal por paso (n x enfriamiento): así variar los golpes no sube el DPS medio del enemigo.
  const steps = def.combos?.[actor.perks.cIdx]?.steps.length ?? 1;
  const elapsed = COMBO_TIMEOUT_MS - cd(actor, "cTimeout");
  const cooldown = def.attackCooldownMs * (actor.perks.haste ?? 1);
  actor.cooldownsMs.attack = Math.max(cd(actor, "attack"), cooldown, steps * cooldown - elapsed);
  // Los combos de disparo también dejan en reposo la habilidad a distancia (si no, dispararían más que sin combo).
  const spec = def.combos?.[actor.perks.cIdx]?.steps[0].kind === "shot" ? actor.skills[0] : undefined;
  if (spec) actor.cooldownsMs[spec.id] = Math.max(cd(actor, spec.id), cd(actor, "attack"));
  actor.cooldownsMs.cNext = 0;
  actor.cooldownsMs.cTimeout = 0;
};

// El ataque que dispara el combo acaba de salir (golpe o disparo): empieza uno nuevo o, si ya había uno en marcha, cuenta ese paso.
// Devuelve el enfriamiento que toca (la pausa corta entre golpes) o null si este ataque no entra en un combo.
export const comboOnAction = (actor: ArenaActor, def: ArenaEnemyDef, trigger: "hit" | "shot"): number | null => {
  if (!def.combos) return null;
  if (actor.flags.comboRun) {
    if (def.combos[actor.perks.cIdx]?.steps[0].kind !== trigger) return null; // p. ej. un arquero que golpea en melé no cuenta un paso de disparo
    const length = def.combos[actor.perks.cIdx]?.steps.length ?? 0;
    if (actor.perks.cStep >= length) { endCombo(actor, def); return cd(actor, "attack"); }
    actor.cooldownsMs.cNext = COMBO_GAP_MS;
    return COMBO_GAP_MS;
  }
  const index = pickCombo(actor, def, trigger);
  if (index < 0) return null;
  actor.flags.comboRun = true;
  actor.perks = { ...actor.perks, cIdx: index, cStep: 1 };
  actor.cooldownsMs.cNext = COMBO_GAP_MS;
  actor.cooldownsMs.cTimeout = COMBO_TIMEOUT_MS;
  return COMBO_GAP_MS;
};

// Lanza el siguiente paso del combo cuando toca (con el actor ya clonado). Los pasos de suelo reutilizan el aviso de zona de los jefes.
export const advanceCombo = (actor: ArenaActor, target: ArenaActor, def: ArenaEnemyDef): void => {
  if (!actor.flags.comboRun || !def.combos) return;
  if (cd(actor, "cTimeout") <= 0) return endCombo(actor, def);
  if (actor.flags.gWinding || actor.flags.winding || cd(actor, "cNext") > 0 || actor.state === "attack" || actor.state === "dodge") return;
  const step = def.combos[actor.perks.cIdx]?.steps[actor.perks.cStep];
  if (!step) return endCombo(actor, def);
  const distance = Math.abs(target.x - actor.x);
  const dir = target.x >= actor.x ? 1 : -1;
  if (step.kind === "hit") {
    if (distance > def.attackRange * 1.6) return endCombo(actor, def); // el objetivo se alejó: el combo se rompe
    actor.facing = dir;
    actor.flags.winding = true;
    actor.cooldownsMs.windup = step.telegraphMs ?? 220;
    actor.cooldownsMs.attack = 0;
  } else if (step.kind === "shot") {
    const spec = actor.skills[0];
    if (!spec) return endCombo(actor, def);
    actor.cooldownsMs[spec.id] = 0; // el siguiente disparo sale ya (decideEnemy lo lanza)
    actor.cooldownsMs.cNext = step.telegraphMs ?? 250;
  } else if (step.kind === "leap") {
    if (distance > 520) return endCombo(actor, def);
    startGround(actor, -2, target.x - step.radiusPx, target.x + step.radiusPx, step.telegraphMs, target.x);
    actor.perks.gmult = step.damageMult;
  } else {
    actor.facing = dir;
    const end = actor.x + dir * step.lengthPx;
    startGround(actor, -2, Math.min(actor.x, end) - (step.kind === "sweep" ? 0 : 20), Math.max(actor.x, end), step.telegraphMs, step.kind === "charge" ? Math.max(0, end) : undefined);
    actor.perks.gmult = step.damageMult;
  }
  actor.perks.cStep += 1;
};

// --- Ataques con aviso en el suelo (areaCast del mago y moves de jefe) ---
// Estado: flags.gWinding + cooldownsMs.gWind (aviso) + perks.gx0/gx1 (zona fijada al empezar) + perks.gmove (índice en def.moves, -1 = areaCast) + perks.gland (salto).
export const GROUND_GAP_MS = 900; // pausa de ataque normal tras un golpe de zona
const startGround = (actor: ArenaActor, move: number, x0: number, x1: number, telegraphMs: number, land?: number): void => {
  actor.flags.gWinding = true;
  actor.cooldownsMs.gWind = telegraphMs;
  actor.perks = { ...actor.perks, gx0: x0, gx1: x1, gmove: move, gland: land ?? -1 };
};

// Decide (con el actor ya clonado) si empieza un ataque de zona. La vida manda: cada movimiento solo se activa por debajo de su hpBelow.
export const beginGround = (actor: ArenaActor, target: ArenaActor, def: ArenaEnemyDef): void => {
  if (actor.flags.gWinding || actor.flags.slam || actor.flags.winding || actor.state === "attack" || actor.state === "dodge") return;
  const distance = Math.abs(target.x - actor.x);
  const ratio = actor.hp / actor.maxHp;
  const cast = def.areaCast;
  if (cast && cd(actor, "areaCast") <= 0 && distance <= cast.rangePx) {
    actor.cooldownsMs.areaCast = cast.cooldownMs;
    startGround(actor, -1, target.x - cast.radiusPx, target.x + cast.radiusPx, cast.telegraphMs);
    return;
  }
  const dir = target.x >= actor.x ? 1 : -1;
  for (const [index, move] of (def.moves ?? []).entries()) {
    if (ratio > move.hpBelow || cd(actor, `mv${index}`) > 0 || distance > aggroOf(actor, def)) continue;
    if (move.kind === "barrier") {
      actor.cooldownsMs[`mv${index}`] = move.cooldownMs;
      actor.buffs.push({ stat: "def", multiplier: move.defMult, remainingMs: move.durationMs });
      return;
    }
    if (move.kind === "sweep" && distance <= move.lengthPx * 0.9) {
      actor.cooldownsMs[`mv${index}`] = move.cooldownMs;
      actor.facing = dir;
      startGround(actor, index, dir > 0 ? actor.x - 20 : actor.x - move.lengthPx, dir > 0 ? actor.x + move.lengthPx : actor.x + 20, move.telegraphMs);
      return;
    }
    if (move.kind === "leap" && distance >= move.minPx && distance <= move.rangePx) {
      actor.cooldownsMs[`mv${index}`] = move.cooldownMs;
      startGround(actor, index, target.x - move.radiusPx, target.x + move.radiusPx, move.telegraphMs, target.x);
      return;
    }
  }
};

// Resuelve los avisos que acaban de terminar: golpea la zona fijada (el salto además aterriza en ella).
export const resolveGround = (state: ArenaState): ArenaState => {
  let next = state;
  for (const boss of state.actors.filter((actor) => actor.side === "enemy" && alive(actor) && actor.flags.gWinding && cd(actor, "gWind") <= 0)) {
    const def = arenaEnemyDefs[boss.defId];
    const index = boss.perks.gmove ?? -1;
    const move = index >= 0 ? def?.moves?.[index] : undefined;
    const hit = index === -2 ? { power: 0, mult: boss.perks.gmult ?? 1, element: "physical" as const }
      : move && move.kind !== "barrier" ? { power: 0, mult: move.damageMult, element: "physical" as const } : def?.areaCast ? { power: def.areaCast.power, mult: 1, element: def.areaCast.element } : null;
    if (hit) next = strikeZone(next, boss.id, boss.perks.gx0, boss.perks.gx1, hit.power, hit.element, hit.mult);
    const land = boss.perks.gland;
    next = {
      ...next,
      actors: next.actors.map((actor) => actor.id !== boss.id ? actor : {
        ...actor,
        x: land >= 0 ? Math.min(next.width, Math.max(0, land)) : actor.x,
        flags: { ...actor.flags, gWinding: false },
        cooldownsMs: { ...actor.cooldownsMs, attack: Math.max(actor.cooldownsMs.attack ?? 0, index === -2 ? COMBO_GAP_MS : GROUND_GAP_MS), ...(index === -2 ? { cNext: COMBO_GAP_MS } : {}) },
      }),
    };
    if (index === -2 && def) {
      const done = next.actors.find((actor) => actor.id === boss.id)!;
      if (done.perks.cStep >= (def.combos?.[done.perks.cIdx]?.steps.length ?? 0)) {
        const clone = { ...done, flags: { ...done.flags }, perks: { ...done.perks }, cooldownsMs: { ...done.cooldownsMs } };
        endCombo(clone, def);
        next = { ...next, actors: next.actors.map((actor) => (actor.id === boss.id ? clone : actor)) };
      }
    }
  }
  return next;
};

// El bot (y la UI) necesitan saber si un aviso de zona está a punto de caer sobre x.
export const groundThreat = (foe: ArenaActor, x: number): boolean =>
  !!foe.flags.gWinding && cd(foe, "gWind") <= DODGE_MS + 40 && x >= foe.perks.gx0 - 10 && x <= foe.perks.gx1 + 10;

export const patternStep = (actor: ArenaActor, def: ArenaEnemyDef): "fast" | "heavy" | "summon" | undefined => {
  const steps = def.pattern?.steps;
  return steps?.length ? steps[(actor.perks.step ?? 0) % steps.length] : undefined;
};

export const heavySlot = (actor: ArenaActor): number => actor.skills.findIndex((spec) => spec.id.endsWith("-slam"));

const strikeReady = (actor: ArenaActor, target: ArenaActor, def: ArenaEnemyDef): boolean =>
  Math.abs(target.x - actor.x) <= def.attackRange && cd(actor, "attack") <= 0 && actor.state !== "attack";

// ¿Empieza ahora el ataque cargado en área del jefe? (paso "heavy" del patrón, objetivo a distancia de golpe, sin otro aviso en curso)
const startsSlam = (actor: ArenaActor, target: ArenaActor, def: ArenaEnemyDef): boolean =>
  patternStep(actor, def) === "heavy" && !!def.pattern?.heavy && !actor.flags.slam && cd(actor, "attack") <= 0 && actor.state !== "attack"
  && Math.abs(target.x - actor.x) <= def.pattern.heavy.radiusPx * 0.85;

// ¿Empieza el aviso de un ataque normal? (no en mitad de un combo, ni mientras ya avisa)
const startsWindup = (actor: ArenaActor, target: ArenaActor, def: ArenaEnemyDef): boolean =>
  !!def.windup && !actor.flags.winding && !actor.flags.slam && !actor.flags.comboRun && !actor.flags.comboPending && patternStep(actor, def) !== "heavy" && strikeReady(actor, target, def);

const incomingShot = (actor: ArenaActor, state: ArenaState) =>
  state.projectiles.find((shot) => {
    const owner = state.actors.find((candidate) => candidate.id === shot.ownerId);
    const dx = Math.abs(shot.x - actor.x);
    return owner && (owner.side === "enemy") !== (actor.side === "enemy") && (shot.vx > 0) === (actor.x > shot.x) && dx <= EVADE_WINDOW_PX && dx >= 30;
  });

// Decisiones que anulan la persecución normal; null si no hay ninguna (decideEnemy sigue con su lógica de siempre).
export const behaviorInput = (actor: ArenaActor, target: ArenaActor, state: ArenaState, def: ArenaEnemyDef): ArenaInput | null => {
  const away = { left: target.x > actor.x, right: target.x < actor.x };
  const toward = { left: target.x < actor.x, right: target.x > actor.x };

  if (actor.flags.gWinding) return NO_INPUT; // quieto: es el aviso del ataque de zona
  // Entre golpe y golpe de un combo se queda quieto (la pausa deja leer el aviso del siguiente); los disparos sí salen.
  if (actor.flags.comboRun && !actor.flags.winding && cd(actor, "cNext") > 0 && def.combos?.[actor.perks.cIdx]?.steps[actor.perks.cStep]?.kind !== "shot") return NO_INPUT;
  if (def.retreat && cd(actor, "retreat") > 0) {
    const cornered = actor.x <= 80 || actor.x >= state.width - 80;
    // Primero una voltereta hacia atrás (invulnerable) y luego se aleja caminando.
    if (cd(actor, "retreat") > def.retreat.backMs - RETREAT_ROLL_MS && cd(actor, "dodge") <= 0) return { ...NO_INPUT, ...away, dodge: true };
    return cornered ? NO_INPUT : { ...NO_INPUT, ...away };
  }

  if (def.pattern?.heavy) {
    if (cd(actor, "slamWind") > 0) return NO_INPUT; // quieto: es el aviso
    if (actor.flags.slam) return { ...NO_INPUT, ...toward, skillSlot: heavySlot(actor) as ArenaInput["skillSlot"] };
    if (startsSlam(actor, target, def)) return NO_INPUT;
  }

  if (actor.flags.winding) return cd(actor, "windup") > 0 ? NO_INPUT : { ...NO_INPUT, ...toward, attack: true };
  if (startsWindup(actor, target, def)) return NO_INPUT;

  if (def.evade && cd(actor, "evade") <= 0 && actor.y >= state.floorY && actor.state !== "attack" && actor.state !== "dodge") {
    const shot = incomingShot(actor, state);
    if (shot && roll(`${actor.id}|${shot.id}`) < def.evade.chance) {
      // saltar: el proyectil pasa por debajo; voltereta: lo esquiva con invulnerabilidad; flank: voltereta hacia el objetivo (acaba a su espalda)
      if (def.evade.mode === "jump") return { ...NO_INPUT, ...toward, jump: true };
      if (cd(actor, "dodge") <= 0) return { ...NO_INPUT, ...(def.evade.mode === "flank" ? toward : away), dodge: true };
    }
  }
  return null;
};

// Efectos de la decisión sobre el estado del enemigo (cuentas atrás, flags, paso del patrón). Se llama antes de simular el paso.
export const commitBehavior = (actor: ArenaActor, input: ArenaInput, state: ArenaState, target: ArenaActor | undefined): ArenaActor => {
  const def = arenaEnemyDefs[actor.defId];
  if (!def) return actor;
  const next: ArenaActor = { ...actor, flags: { ...actor.flags }, perks: { ...actor.perks }, cooldownsMs: { ...actor.cooldownsMs }, buffs: [...actor.buffs] };
  const haste = actor.perks.haste ?? 1;

  // Golpes recibidos (eventos del paso anterior) -> repliegue tras N golpes seguidos.
  const hurt = state.events.filter((event) => event.type === "hit" && event.targetId === actor.id).length;
  if (def.retreat && hurt > 0) {
    if (cd(next, "hurtWindow") <= 0) next.perks.hurt = 0;
    next.perks.hurt = (next.perks.hurt ?? 0) + hurt;
    next.cooldownsMs.hurtWindow = def.retreat.windowMs;
    if (next.perks.hurt >= def.retreat.hits && cd(next, "retreatCd") <= 0) {
      next.perks.hurt = 0;
      next.cooldownsMs.retreat = def.retreat.backMs;
      next.cooldownsMs.retreatCd = def.retreat.cooldownMs;
      next.flags.winding = false;
    }
  }

  if (target && !next.flags.winding && !next.flags.slam) {
    if (startsSlam(next, target, def)) {
      const heavy = def.pattern!.heavy!;
      next.flags.slam = true;
      next.cooldownsMs.slamWind = heavy.telegraphMs;
      next.buffs.push({ stat: "str", multiplier: heavy.damageMult, remainingMs: heavy.telegraphMs + 250 });
    } else if (startsWindup(next, target, def)) {
      const { minMs, maxMs } = def.windup!;
      next.flags.winding = true;
      next.cooldownsMs.windup = minMs + (maxMs - minMs) * roll(`${actor.id}@${Math.floor(state.timeMs / 50)}`);
    }
  }

  if (input.skillSlot !== null && input.skillSlot === heavySlot(next) && next.flags.slam) {
    next.flags.slam = false;
    next.perks.step = (next.perks.step ?? 0) + 1;
    next.cooldownsMs.attack = def.attackCooldownMs * haste;
  }
  if ((input.jump || input.dodge) && def.evade && !(cd(next, "retreat") > 0)) next.cooldownsMs.evade = def.evade.cooldownMs;

  if (input.attack) {
    next.flags.winding = false;
    const step = patternStep(next, def);
    let cooldown = def.attackCooldownMs * haste;
    if (def.opportunist && target && (isWounded(target) || isDebuffed(target))) cooldown *= 0.8;
    const comboCd = comboOnAction(next, def, "hit");
    if (comboCd !== null) {
      cooldown = comboCd;
      if (step === "fast") next.perks.step = (next.perks.step ?? 0) + 1;
    } else if (def.combo && !next.flags.comboPending) {
      next.flags.comboPending = true;
      cooldown = COMBO_GAP_MS;
    } else {
      next.flags.comboPending = false;
      if (step === "fast") cooldown *= def.pattern!.fastCooldownMult;
      if (step === "fast") next.perks.step = (next.perks.step ?? 0) + 1;
    }
    next.cooldownsMs.attack = cooldown;
  }
  // Disparo de un enemigo a distancia con combos que empiezan por «shot».
  if (input.skillSlot === 0 && def.combos && next.skills[0] && !next.flags.slam && !next.skills[0].id.endsWith("-slam")) {
    const comboCd = comboOnAction(next, def, "shot");
    if (comboCd !== null) next.cooldownsMs.attack = Math.max(cd(next, "attack"), comboCd);
  }
  return next;
};
