# TenSura Demo "Bosque de Jura" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Primera demo jugable: combate de acción en tiempo real de lado en 3 etapas del Bosque de Jura (cueva, bosque, guarida del Líder Lobo), con Tempest (ciudad de 3 edificios), un aliado nombrable y el guardado completo.

**Architecture:** La simulación del combate es TypeScript puro (`src/arena/`, números normales, sin Phaser) para poder probarla con Vitest. Phaser 3 solo dibuja el estado y lee el teclado. React sigue haciendo menús y ciudad. Los datos (`data/`) y los stores de Zustand existentes se reutilizan; el combate por turnos se oculta de la interfaz pero no se borra.

**Tech Stack:** React 19, TypeScript 5.8, Vite 6, Zustand 5, Tailwind 3, Vitest 3, `break_eternity.js` (se conserva), **Phaser 3 (nuevo)**.

**Spec:** `docs/superpowers/specs/2026-12-06-tensura-arena-design.md` (copia en Obsidian: `Projects/TenSura/05-Diseno-v2-borrador.md`).

## Global Constraints

- Sin backend ni base de datos; guardado en `localStorage` con exportar/importar JSON (existente).
- Se conserva el stack actual; solo se añade `phaser`. Cifrado, Web Workers, Dexie, PWA, Howler y Framer Motion quedan fuera.
- Loadout: 4 activas + 2 pasivas + 1 espíritu (existente). Compañeros en combate: máximo 2.
- Los stats y recompensas de enemigos salen de `src/data/enemies.ts`; no se duplican en `data/arenaEnemies.ts`.
- EP: `HP×2 + MP×3 + STR×10 + MAG×12 + DEF×8 + SPD×15 + bonos` (sin cambios).
- Texto de interfaz en español. Arte: solo formas dibujadas por código; nada de imágenes ni música oficiales.
- La simulación usa `number`; los `Decimal` se convierten solo en el borde (`toActorStats`).
- Cada tarea termina con `pnpm test` y `pnpm typecheck` en verde. Commits en la rama `feat/arena-demo`, sin push.
- Valores de balance de la simulación (ajustables, viven en `src/arena/constants.ts`): gravedad 2200 px/s², salto −620 px/s, esquiva 280 ms con 220 ms de invulnerabilidad, enfriamiento de esquiva 700 ms, ataque básico 350 ms con golpe a los 120 ms y alcance 70 px, `moveSpeed = 160 + min(spd, 100) × 1.5` px/s, `dt` máximo por paso 100 ms.

## Review Focus

1. **Pestaña en segundo plano o tirón de CPU** (un `dt` de segundos): la simulación no debe atravesar enemigos ni dar daño múltiple; se limita a 100 ms por paso. Test en la Tarea 1.
2. **Guardado de la versión vieja (v1)**: debe cargar sin perder personaje, inventario ni progreso. Test en la Tarea 10.
3. **Personaje sin habilidades activas** (por ejemplo un Humano recién creado): puede pelear con el ataque básico y no se rompe al pulsar teclas de habilidad vacías. Test en la Tarea 3.
4. **Morir en una etapa**: no da recompensas, no deja la partida atascada y vuelve a la ciudad. Test en la Tarea 6.
5. **Stats enormes** (`Decimal` mayor que `Number.MAX_SAFE_INTEGER`): la conversión a `number` se limita a 1e9 y no produce `NaN`. Test en la Tarea 1.

---

## File Structure

```
src/arena/            (nuevo) simulación pura + Phaser
  constants.ts        valores de balance de la sección Global Constraints
  types.ts            ArenaState, ArenaActor, ArenaInput, ArenaEvent...
  sim.ts              createArena, stepArena (movimiento, ataque, daño, victoria)
  ai.ts               decideEnemy, decideAlly, fases del Líder Lobo
  skills.ts           toArenaSkill, applyPassives, casting
  runner.ts           ArenaRunner: paso fijo 1/60 s
  outcome.ts          resolveStage: recompensas, devorar, derrota
  input.ts            teclado -> ArenaInput
  ArenaScene.ts       Phaser.Scene (solo dibujo; sin pruebas automáticas)
  shapes.ts           dibujo de formas por definición
src/data/
  arenaEnemies.ts     aspecto y comportamiento por enemigo (usa enemies.ts)
  stages.ts           3 etapas con oleadas
  buildings.ts        3 edificios
  allies.ts           aliados reclutables
src/store/
  useCityStore.ts     edificios, magiculas
  useAllyStore.ts     aliados nombrados y roles
  useGameStore.ts     (modificar) clearedStageIds
src/utils/persistence.ts  (modificar) versión 2 + migración
src/components/
  Arena/ArenaCanvas.tsx   monta Phaser
  City/CityScreen.tsx     ciudad, edificios, aliados, selector de etapa
  Game/GameScreen.tsx     (modificar) pestañas Ciudad / Personaje
AGENTS.md             (nuevo) guía para Codex y otros agentes
tests/arena*.test.ts, city.test.ts, allies.test.ts ...
```

---

### Task 0: Línea base, rama y guía para otros agentes

**Files:**
- Create: `AGENTS.md`
- Modify: `package.json` (añadir `phaser`)

**Interfaces:**
- Produces: rama `feat/arena-demo`; `pnpm test`, `pnpm typecheck` y `pnpm build` verdes.

- [ ] **Step 1:** `git switch -c feat/arena-demo` y `pnpm install`.
- [ ] **Step 2:** Ejecutar `pnpm test && pnpm typecheck && pnpm build`. Anotar el resultado exacto (pasan o fallan, cuántas suites) en `Projects/TenSura/ISSUES.md` de Obsidian. Si algo falla, corregir solo lo que impida la línea base y commitear aparte.
- [ ] **Step 3:** `pnpm add phaser`. Comprobar que `pnpm build` sigue en verde.
- [ ] **Step 4:** Escribir `AGENTS.md`: comandos (`pnpm dev/test/typecheck/build`), rutas del spec y de este plan, convenciones (simulación pura en `src/arena/`, Phaser solo dibuja, texto en español, no inventar canon de Tensura sin marcarlo), y que el estado vivo está en `Documentos/Development/Projects/TenSura/STATE.md`.
- [ ] **Step 5:** Commit `chore: baseline, add phaser and AGENTS.md`.

### Task 1: Simulación base (movimiento, esquiva, ataque, daño, victoria)

**Files:**
- Create: `src/arena/constants.ts`, `src/arena/types.ts`, `src/arena/sim.ts`
- Test: `tests/arenaSim.test.ts`

**Interfaces:**
- Produces:
  - `type ArenaInput = { left: boolean; right: boolean; jump: boolean; attack: boolean; dodge: boolean; skillSlot: 0 | 1 | 2 | 3 | null; devour: boolean }`
  - `type ActorStats = { hp: number; mp: number; str: number; mag: number; def: number; spd: number }`
  - `type ArenaActor = { id: string; side: "player" | "enemy" | "ally"; defId: string; x: number; y: number; vx: number; vy: number; facing: 1 | -1; hp: number; maxHp: number; mp: number; maxMp: number; stats: ActorStats; state: "idle" | "run" | "attack" | "dodge" | "hurt" | "dead"; stateMs: number; invulnMs: number; cooldownsMs: Record<string, number>; resistances: Partial<Record<CombatElement, number>> }`
  - `type ArenaEvent = { type: "hit" | "kill" | "cast" | "corpse"; actorId: string; targetId?: string; amount?: number; skillId?: string }`
  - `type ArenaState = { timeMs: number; floorY: number; width: number; actors: ArenaActor[]; projectiles: Projectile[]; corpses: Corpse[]; events: ArenaEvent[]; status: "running" | "won" | "lost" }`
  - `toActorStats(stats: Stats): ActorStats` (limita cada valor a 1e9; `NaN` pasa a 0)
  - `createArena(config: { width: number; floorY: number; player: ArenaActor }): ArenaState`
  - `stepArena(state: ArenaState, inputs: Record<string, ArenaInput>, dtMs: number): ArenaState` (devuelve un estado nuevo; `inputs` va por id de actor)
  - `damageBetween(att: ActorStats, def: ActorStats, power: number, element: CombatElement, resistance?: number): number` (envuelve `calculateDamage` de `utils/combatEngine.ts`)
- Consumes: `calculateDamage`, `createStats` de `utils/`.

- [ ] **Step 1: Tests que fallan** en `tests/arenaSim.test.ts`:
  - `moves right at moveSpeed`: con `right:true` y `dt=100`, `x` sube `moveSpeed(spd) × 0.1`.
  - `dt is clamped to 100ms`: un paso de 5000 ms mueve igual que uno de 100 ms.
  - `dodge makes actor invulnerable for 220ms`: enemigo golpea al jugador a los 100 ms de esquiva y el jugador conserva su `hp`.
  - `attack hits enemy in front, not behind`: enemigo a 50 px delante recibe daño `> 0`; a 50 px detrás, no.
  - `kill emits event and corpse`: enemigo con 1 de HP muere, `events` contiene `kill` y `corpses.length === 1`.
  - `status becomes won when no enemies alive; lost when player dead`.
  - `toActorStats clamps huge Decimal`: `decimal("1e400")` da `1e9`.
- [ ] **Step 2:** Ejecutar `pnpm vitest run tests/arenaSim.test.ts`. Esperado: FAIL (módulos no existen).
- [ ] **Step 3:** Implementar `constants.ts`, `types.ts` y `sim.ts` con las firmas anteriores. Paso con paso fijo interno; sin `Math.random` (el crítico usa un contador determinista `state.timeMs`) para que los tests sean estables.
- [ ] **Step 4:** Ejecutar `pnpm vitest run tests/arenaSim.test.ts`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(arena): pure real-time simulation core`.

### Task 2: IA de enemigos y Líder Lobo por fases

**Files:**
- Create: `src/arena/ai.ts`, `src/data/arenaEnemies.ts`
- Test: `tests/arenaAi.test.ts`

**Interfaces:**
- Produces:
  - `type ArenaEnemyDef = { enemyId: string; behavior: "melee" | "charger" | "boss-wolf"; aggroRange: number; attackRange: number; attackCooldownMs: number; shape: { kind: "blob" | "biped" | "beast" | "bat"; color: string; w: number; h: number } }`
  - `arenaEnemyDefs: Record<string, ArenaEnemyDef>` (claves = ids de `enemies.ts`: `common-slime`, `goblin-scout`, `horn-rabbit`, `giant-bat`, `forest-wolf`, `leader-wolf`)
  - `decideEnemy(actor: ArenaActor, state: ArenaState): ArenaInput`
  - `decideAlly(actor: ArenaActor, state: ArenaState): ArenaInput`
- Consumes: `ArenaState`, `ArenaInput` (Tarea 1).

- [ ] **Step 1: Tests que fallan:**
  - `enemy outside aggroRange idles; inside it moves toward player`.
  - `enemy in attackRange attacks and respects attackCooldownMs`.
  - `leader wolf at 100% hp uses howl: player def reduced 20% for 4000ms` (GDD: Aullido reduce DEF).
  - `leader wolf at <=50% hp summons 2 forest-wolf actors once` (no se repite).
  - `ally moves toward nearest enemy and attacks`.
- [ ] **Step 2:** Ejecutar `pnpm vitest run tests/arenaAi.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar `decideEnemy`/`decideAlly` y las definiciones. Los stats base no se copian: se leen de `enemies.ts` por `enemyId`. El aullido y la invocación se emiten como eventos que `stepArena` procesa (añadir `type: "howl" | "summon"` a `ArenaEvent`).
- [ ] **Step 4:** Ejecutar la prueba. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(arena): enemy and ally AI, leader wolf phases`.

### Task 3: Habilidades en tiempo real

**Files:**
- Create: `src/arena/skills.ts`
- Modify: `src/arena/sim.ts` (casting y proyectiles)
- Test: `tests/arenaSkills.test.ts`

**Interfaces:**
- Produces:
  - `type ArenaSkillSpec = { id: string; kind: "projectile" | "area" | "heal" | "buff" | "summon"; cooldownMs: number; mpCost: number; power: number; element: CombatElement; rangePx: number }`
  - `toArenaSkill(def: SkillDefinition): ArenaSkillSpec | null` (regla: `combatEffect.kind` `damage` con elemento ≠ `physical` es `projectile`; `damage` físico es `area`; `heal` es `heal`; `stat-buff` es `buff`; `summon` es `summon`; el resto, `null`; `cooldownMs = max(1500, cooldownTurns × 1500)`)
  - `applyPassives(actor: ArenaActor, passiveSkillIds: string[]): ArenaActor` (resistencias y regeneración de `combatEffect` existentes)
  - en `ArenaInput`, `skillSlot` indexa el loadout activo; `createArena` recibe `loadout: ArenaSkillSpec[]`.
- Consumes: `skillsById` de `data/skills.ts`.

- [ ] **Step 1: Tests que fallan:**
  - `projectile skill spends mp, starts cooldown and damages enemy on contact`.
  - `cannot cast without mp or while on cooldown` (sin efecto, sin error).
  - `empty skill slot does nothing` (Review Focus 3: jugador sin habilidades activas puede atacar con básico).
  - `toArenaSkill returns null for passive-only skills`.
  - `regeneration passive heals 5% max hp per second`; `resistance passive reduces fire damage by its percent`.
- [ ] **Step 2:** Ejecutar `pnpm vitest run tests/arenaSkills.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Los pasivos usan los mismos números que `combatEffect` (no se redefinen).
- [ ] **Step 4:** Ejecutar la prueba. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(arena): real-time skills from existing skill definitions`.

### Task 4: Etapas del Bosque de Jura

**Files:**
- Create: `src/data/stages.ts`
- Test: `tests/stages.test.ts`

**Interfaces:**
- Produces:
  - `type StageDef = { id: string; name: string; width: number; waves: { enemyId: string; count: number }[]; requiresStageId?: string }`
  - `stages: StageDef[]` con `jura-cave` (common-slime ×3, giant-bat ×2), `jura-forest` (goblin-scout ×3, horn-rabbit ×2, forest-wolf ×2; requiere `jura-cave`), `jura-wolf-lair` (leader-wolf ×1; requiere `jura-forest`)
  - `spawnWave(state: ArenaState, stage: StageDef, waveIndex: number): ArenaState`
- Consumes: `arenaEnemyDefs`, `enemies`.

- [ ] **Step 1: Tests que fallan:** `every wave enemyId exists in enemies.ts and arenaEnemyDefs`; `requiresStageId chain has no cycles`; `spawnWave places count actors on the enemy side inside stage width`; `next wave spawns only when previous is cleared` (usa `stepWithAi`; ojo: `stepArena` marca `won` al morir el último enemigo, así que las oleadas se encadenan antes de ese cambio de estado). Además `spawnWave` coloca a los actores en `y: state.floorY`.
- [ ] **Step 2:** Ejecutar `pnpm vitest run tests/stages.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar datos y `spawnWave` (posiciones repartidas a la derecha del jugador).
- [ ] **Step 4:** Ejecutar la prueba. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(arena): jura stages and wave spawning`.

### Task 5: Phaser: dibujo, teclado y paso fijo

**Files:**
- Create: `src/arena/runner.ts`, `src/arena/input.ts`, `src/arena/shapes.ts`, `src/arena/ArenaScene.ts`, `src/components/Arena/ArenaCanvas.tsx`
- Test: `tests/arenaRunner.test.ts`

**Interfaces:**
- Produces:
  - `class ArenaRunner { constructor(initial: ArenaState, stage: StageDef); tick(frameMs: number, inputs: Record<string, ArenaInput>): ArenaState; readonly state: ArenaState }` (acumulador a pasos de 1000/60 ms)
  - `readKeyboard(keys): ArenaInput` (A/D o flechas mover, W/Espacio saltar, J atacar, K esquivar, 1–4 habilidades, L devorar)
  - `<ArenaCanvas stageId: string; onFinish: (result: "won" | "lost", state: ArenaState) => void />`
- Consumes: **`stepWithAi`** (no `stepArena`: solo `stepWithAi` mueve a enemigos y aliados y aplica las fases del jefe), `spawnWave`, `stages`. El test del runner debe comprobar que un enemigo se mueve y que el Líder Lobo aúlla.

- [ ] **Step 1: Test que falla:** `ArenaRunner advances N fixed steps for a given frameMs` (por ejemplo 50 ms avanza 3 pasos de 16,67 ms y guarda el resto) y `calls onFinish once when status leaves running`.
- [ ] **Step 2:** Ejecutar `pnpm vitest run tests/arenaRunner.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar `runner.ts` y `input.ts`. `ArenaScene` dibuja con `Phaser.GameObjects.Graphics` según `shapes.ts` (slime: óvalo; goblin: rectángulo con orejas; lobo: forma alargada; murciélago: triángulo), barra de HP/MP y de enfriamiento de habilidades, cámara que sigue al jugador, `Scale.FIT`. `ArenaCanvas` crea y destruye el `Phaser.Game` en `useEffect`.
- [ ] **Step 4:** `pnpm test` (PASS), `pnpm typecheck`, `pnpm build` (verdes). **Verificación manual:** `pnpm dev`, jugar `jura-cave` y confirmar que se ve, se mueve, se ataca y no hay errores en consola. Phaser no tiene prueba automática; este paso lo cubre y debe anotarse en `STATE.md`.
- [ ] **Step 5:** Commit `feat(arena): Phaser rendering, keyboard input, fixed timestep`.

### Task 6: Recompensas, devorar y derrota

**Files:**
- Create: `src/arena/outcome.ts`
- Modify: `src/store/useGameStore.ts` (añadir `clearedStageIds: string[]` y `recordStageClear(stageId: string): void`; `resetProgress` los limpia)
- Test: `tests/arenaOutcome.test.ts`

**Interfaces:**
- Produces:
  - `resolveStage(state: ArenaState, stage: StageDef): { rewards: CombatRewards | null }`: suma `rewards` de `enemies.ts` de cada enemigo muerto; `null` si `status` es `lost`. Si `won`, llama `usePlayerStore.getState().grantCombatRewards(rewards)` y `useGameStore.getState().recordStageClear(stage.id)`.
  - `devourCorpse(state: ArenaState, playerId: string, canDevour: boolean): ArenaState`: con `canDevour` (el jugador tiene `predator` o `gluttony`), consume el cadáver a ≤ 90 px, llama `grantSkillPractice(enemyId)`, 30 % de añadir un fragmento con `addSkillFragments` (usa el contador determinista, sin `Math.random`) y cura 10 % del HP máximo; sin `canDevour` no hace nada.
- Consumes: `usePlayerStore`, `useGameStore`, `enemies`.

- [ ] **Step 1: Tests que fallan:** `won stage grants summed rewards and records clear`; `lost stage grants nothing and records nothing` (Review Focus 4); `devour with predator removes corpse, grants practice and heals 10%`; `devour without predator leaves corpse`; `corpse farther than 90px is ignored`.
- [ ] **Step 2:** Ejecutar `pnpm vitest run tests/arenaOutcome.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. `ArenaCanvas` llama `resolveStage` en `onFinish` y la interfaz vuelve a la ciudad tanto en victoria como en derrota.
- [ ] **Step 4:** Ejecutar la prueba. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(arena): rewards, devour and defeat handling`.

### Task 7: Ciudad (Tempest): edificios y magiculas

**Files:**
- Create: `src/data/buildings.ts`, `src/store/useCityStore.ts`
- Modify: `src/arena/outcome.ts` (llamar `addMagicules` al resolver la etapa)
- Test: `tests/city.test.ts`

**Interfaces:**
- Produces:
  - `type BuildingDef = { id: "council-hall" | "forge" | "skill-workshop"; name: string; maxLevel: 3; costs: { souls: number; materials: Record<string, number> }[]; unlocks: string[][] }` (un arreglo de costos y de desbloqueos por nivel; índice 0 = nivel 1)
  - `buildings: BuildingDef[]`: Sala del Consejo (nivel 1 desbloquea nombrar aliados; nivel 2 la 2.ª plaza de compañero), Forja (nivel 1 desbloquea el crafting y las recetas existentes), Taller de Habilidades (nivel 1 desbloquea el laboratorio de fusión y las evoluciones de habilidad)
  - `useCityStore`: `{ buildingLevels: Record<string, number>; magicules: number; build(id: string): boolean; upgrade(id: string): boolean; addMagicules(n: number): void; spendMagicules(n: number): boolean; isUnlocked(feature: string): boolean }`. `build` y `upgrade` descuentan `souls` y materiales de `usePlayerStore`; devuelven `false` y no cambian nada si falta algo o se supera `maxLevel`.
- Consumes: `usePlayerStore` (`souls`, `materials`).
- Magiculas: cada enemigo muerto da `recommendedLevel × 2`; `resolveStage` (Tarea 6) llama `addMagicules` al ganar. Añadir un test: `won stage adds magicules = sum(recommendedLevel × 2)`.

- [ ] **Step 1: Tests que fallan:** `build deducts souls and materials`; `build with insufficient souls returns false and changes nothing`; `upgrade stops at maxLevel 3`; `isUnlocked("naming") is false until council-hall level 1`; `spendMagicules fails when short`.
- [ ] **Step 2:** Ejecutar `pnpm vitest run tests/city.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Costos iniciales sugeridos (balance ajustable): nivel 1 de cada edificio 100 almas; nivel 2, 400; nivel 3, 1200; materiales de `enemies.ts` ya existentes (por ejemplo "Gel de Slime", "Oreja Goblin").
- [ ] **Step 4:** Ejecutar la prueba. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(city): buildings and magicules`.

### Task 8: Aliados: nombrar, compañeros y trabajadores

**Files:**
- Create: `src/data/allies.ts`, `src/store/useAllyStore.ts`
- Modify: `src/arena/sim.ts` (`createArena` acepta `companions: ArenaActor[]` y los añade como `side: "ally"`)
- Test: `tests/allies.test.ts`

**Interfaces:**
- Produces:
  - `allyDefs: { id: "goblin-clan" | "storm-wolf"; sourceEnemyId: string; statMultiplier: number; namingCost: number }[]` (`goblin-clan` ← `goblin-scout`; `storm-wolf` ← `leader-wolf`, solo tras derrotarlo; `statMultiplier = 1.2`; `namingCost = 100` magiculas). Los nombres propios del canon no se hardcodean: el jugador escribe el nombre.
  - `useAllyStore`: `{ allies: AllyInstance[]; nameAlly(defId: string, name: string): boolean; assign(allyId: string, role: "idle" | "companion" | "worker", buildingId?: string): boolean; companionSlots(): number }`. `companionSlots` = 0 sin Sala del Consejo, 1 en nivel 1, 2 en nivel 2 o más. `nameAlly` exige `isUnlocked("naming")`, el requisito de la definición y `namingCost` magiculas; nombre vacío o repetido es `false`. `assign` a `companion` falla si ya se llenaron las plazas; a `worker` exige un edificio construido.
  - Un trabajador suma `+10 %` de producción de magiculas por minuto en `useCityStore` (una llamada `collect(nowMs: number)` que acumula con tope de 8 horas, igual que el offline existente).
- Consumes: `useCityStore`, `useGameStore.defeatedEnemyIds`, `decideAlly`.

- [ ] **Step 1: Tests que fallan:** `nameAlly spends magicules and creates an instance`; `nameAlly fails without council hall, with empty or duplicate name`; `storm-wolf needs leader-wolf defeated`; `assign companion beyond slots returns false`; `worker needs a built building`; `collect caps at 8 hours`; `companions appear as ally actors with 1.2x stats at stage start`.
- [ ] **Step 2:** Ejecutar `pnpm vitest run tests/allies.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Los aliados evolucionan en una fase posterior (fuera de la demo).
- [ ] **Step 4:** Ejecutar la prueba. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(allies): naming, companions and workers`.

### Task 9: Pantalla de ciudad y navegación

**Files:**
- Create: `src/components/City/CityScreen.tsx`
- Modify: `src/components/Game/GameScreen.tsx` (pestañas Ciudad / Personaje; "Personaje" conserva `PlayerDemo` y los paneles actuales; se quita `CombatArena` de la interfaz pero no se borra el archivo)
- Test: `tests/cityScreen.test.tsx`

**Interfaces:**
- Produces: `<CityScreen />` con la lista de edificios (construir/mejorar), aliados (nombrar, asignar), selector de etapa (bloqueadas según `requiresStageId` y `clearedStageIds`) y `<ArenaCanvas>` a pantalla completa al salir. Al terminar vuelve a la ciudad.
- Consumes: `stages`, `useCityStore`, `useAllyStore`, `useGameStore`, `ArenaCanvas`.

- [ ] **Step 1: Tests que fallan** (con `vi.mock("../src/components/Arena/ArenaCanvas")`): `shows the three buildings`; `locked stage button is disabled until required stage is cleared`; `clicking an unlocked stage mounts ArenaCanvas with that stageId`; `onFinish returns to the city view`.
- [ ] **Step 2:** Ejecutar `pnpm vitest run tests/cityScreen.test.tsx`. Esperado: FAIL.
- [ ] **Step 3:** Implementar con Tailwind y el estilo oscuro actual.
- [ ] **Step 4:** `pnpm test`, `pnpm typecheck`, `pnpm build`. Esperado: verdes.
- [ ] **Step 5:** Commit `feat(ui): city screen and navigation`.

### Task 10: Guardado versión 2 con migración

**Files:**
- Modify: `src/utils/persistence.ts` (`SAVE_VERSION = 2`, `SaveSnapshot` suma `stages: { clearedStageIds: string[] }`, `city: PersistedCityState`, `allies: PersistedAllyState`), `src/store/usePersistenceStore.ts`
- Test: `tests/persistence.test.ts` (ampliar)

**Interfaces:**
- Produces: `migrateSnapshot(raw: unknown): SaveSnapshot | null` (acepta v1 y v2; v1 recibe `stages.clearedStageIds` = ids de `defeatedEnemyIds` que no aplican → `[]`, `city` y `allies` vacíos); `validateSnapshot` la usa.
- Consumes: tipos de `useCityStore` y `useAllyStore` (Tareas 7 y 8, ya implementadas; tipos persistidos: `PersistedCityState = { buildingLevels: Record<string, number>; magicules: number; lastCollectAt: number }` y `PersistedAllyState = { allies: { id: string; defId: string; name: string; level: number; role: "idle" | "companion" | "worker"; buildingId: string | null }[] }`).

- [ ] **Step 1: Tests que fallan:** `v1 snapshot loads into v2 keeping player, inventory and defeated enemies` (Review Focus 2); `v2 round-trips export/import`; `corrupt city section returns null without throwing`.
- [ ] **Step 2:** Ejecutar `pnpm vitest run tests/persistence.test.ts`. Esperado: FAIL en los nuevos.
- [ ] **Step 3:** Implementar. La clave `tensura-save-v1` no cambia; la versión interna sí.
- [ ] **Step 4:** Ejecutar `pnpm test`. Esperado: PASS (incluidas las suites v1 existentes).
- [ ] **Step 5:** Commit `feat(save): version 2 with v1 migration`.

### Task 11: Evolución Gluttony → Beelzebuth

**Files:**
- Modify: `src/data/skills.ts` (definir `beelzebuth`, categoría `ultimate`, origen `evolution`), `src/data/skillProgression.ts` (`evolve-gluttony-beelzebuth`)
- Test: `tests/skillSystems.test.ts` (ampliar)

**Interfaces:**
- Produces: `SkillEvolutionDefinition` con `id: "evolve-gluttony-beelzebuth"`, `fromSkillId: "gluttony"`, `toSkillId: "beelzebuth"`, nivel mínimo 20, costo de almas 5000 (balance ajustable).

- [ ] **Step 1: Tests que fallan:** `skillsById has beelzebuth with category ultimate`; `evolveSkill("evolve-gluttony-beelzebuth") replaces gluttony when level and souls suffice`; `fails without gluttony`.
- [ ] **Step 2:** Ejecutar `pnpm vitest run tests/skillSystems.test.ts`. Esperado: FAIL en los nuevos.
- [ ] **Step 3:** Implementar. Las otras 19 habilidades únicas del quiz no reciben cadena en la demo (queda registrado en `ISSUES.md`).
- [ ] **Step 4:** Ejecutar la prueba. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(skills): gluttony to beelzebuth evolution`.

### Task 12: Aceptación de la demo y documentación

**Files:**
- Modify: `README.md`, `docs/ten-sura-spec.md`; en Obsidian `STATE.md`, `ISSUES.md`, `02-Auditoria-del-codigo.md`

- [ ] **Step 1:** `pnpm test && pnpm typecheck && pnpm build`. Esperado: todo verde.
- [ ] **Step 2: Lista de aceptación manual** (el usuario la juega; marcar cada punto en `STATE.md`): quiz → ciudad; construir Sala del Consejo; salir a `jura-cave` y ganar; devorar un cadáver con Depredador; `jura-forest`; derrotar al Líder Lobo; nombrar un aliado; llevarlo como compañero; cerrar el navegador, reabrir y comprobar que todo se conservó; cargar un guardado v1 antiguo.
- [ ] **Step 3:** Actualizar README (nuevo flujo y controles), la especificación (sprints 13 en adelante) y las notas de Obsidian (qué quedó hecho y qué no).
- [ ] **Step 4:** Commit `docs: demo acceptance and docs`.

---

## Fuera de la demo (para planes posteriores)
Mundo abierto con mapa estilo Pokémon (vista desde arriba) tras completar el arco; arcos del Orco Rey y Ifrit; evolución de aliados; cadenas de evolución para las otras 19 habilidades únicas del quiz; camino de Rimuru como modo aparte; héroes y reclutamiento por eventos; arte personalizable; audio; PWA y despliegue estático; controles táctiles.
