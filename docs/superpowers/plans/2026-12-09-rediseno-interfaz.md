# Rediseño de interfaz Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Reorganizar la UI en 5 secciones (Tempest · Combate · Personaje · Habilidades · Ajustes) con costos claros, estadísticas explicadas y sin código por turnos.

**Architecture:** `GameScreen` posee la navegación y una barra de recursos. `CityScreen` se parte en `TempestScreen` (edificios + aliados) y `CombatScreen` (etapas + arena). `PlayerDemo` se parte en `CharacterScreen` y `SkillsScreen`. Lógica pura nueva en `src/utils/costStatus.ts` y `src/data/statHelp.ts`. Se conserva el estilo oscuro slate existente (refinamiento, no cambio de mundo visual).

**Tech Stack:** React 19, Tailwind 3, Zustand 5, Vitest + RTL.

**Spec:** `/home/dino/Documentos/Development/Projects/TenSura/08-Auditoria-y-rediseno.md`

## Global Constraints
- Español en todo el texto de UI. No push ni merge.
- Cada cambio de comportamiento con test RED→GREEN; `pnpm test && pnpm typecheck && pnpm build` verdes al cerrar cada tarea.
- Decisiones del usuario: Gran Sabio con efecto real; tienda dentro de la Forja; código por turnos se borra al final.

## Review Focus
- Costo con material ausente del inventario (`player.materials[name]` undefined) → «tienes 0/N», sin lanzar.
- Cambiar de pestaña en pleno combate no debe dejar la arena viva ni dar recompensas.
- Borrar el código por turnos no rompe la carga de guardados (`loadSave` sigue llamando a lo necesario).
- Gran Sabio sin enemigos vivos no rompe el HUD.

---

### Task 1: costStatus + tarjetas de edificio claras
**Files:** Create `src/utils/costStatus.ts`, `tests/costStatus.test.ts`; Modify `src/components/City/CityScreen.tsx`
**Produces:** `costStatus(cost: BuildingCost, player: {souls: Decimal; materials: Record<string, Decimal>}): { lines: {label: string; have: number; need: number; ok: boolean}[]; affordable: boolean }`
- [ ] Test: almas 50/100 y 5 Gel con 5 → `affordable false`, línea almas `ok false`, gel `ok true`; material ausente → `have 0`.
- [ ] Implementar; en la tarjeta mostrar cada línea «tienes X/N» (verde/rojo) y botón deshabilitado con el motivo «Faltan: …».
- [ ] Commit.

### Task 2: Navegación y secciones
**Files:** Modify `GameScreen.tsx`; Create `src/components/City/TempestScreen.tsx`, `src/components/City/CombatScreen.tsx`, `src/components/Game/ResourceBar.tsx`; Modify/rename tests `cityScreen.test.tsx`, `buildingGates.test.tsx`
- [ ] Tests: GameScreen muestra las 5 pestañas; Combate lista etapas con motivo del candado; entrar y salir de la arena (los tests actuales de CityScreen se reparten entre Tempest y Combat).
- [ ] Persistencia pasa a pestaña Ajustes (con botón de reiniciar personaje).
- [ ] Commit.

### Task 3: Hoja de personaje y estadísticas explicadas
**Files:** Create `src/data/statHelp.ts`, `src/components/UI/CharacterScreen.tsx`, `tests/characterScreen.test.tsx`
- [ ] Test: cada estadística (hp, mp, str, mag, def, spd) tiene texto de ayuda no vacío; la hoja lo muestra.
- [ ] Equipo + inventario unidos; materiales; reparto de puntos.
- [ ] Commit.

### Task 4: Habilidades + Forja con tienda + Taller con fusión
**Files:** Create `src/components/UI/SkillsScreen.tsx`; Modify `TempestScreen.tsx` (paneles dentro de edificios construidos); Create `src/data/skillHelp.ts` (`combatSummary(skill): string`)
- [ ] Test: `combatSummary` devuelve texto para pasiva, activa y Gran Sabio.
- [ ] Forja construida → CraftingPanel + ShopPanel + MaterialExchangePanel; Taller → SkillLabPanel; Sala → aliados.
- [ ] Commit.

### Task 5: Gran Sabio con efecto real
**Files:** Modify `src/arena/skills.ts` (flag `analysis` en el actor), `src/arena/ArenaScene.ts`; test en `tests/arenaSkills.test.ts`
- [ ] Test: `applyPassives(actor, ["great-sage"])` marca `flags.analysis`; el HUD (función pura `analysisLabels(state)`) devuelve «Nombre HP x/y» por enemigo vivo solo con el flag, y `[]` sin enemigos.
- [ ] Dibujar etiquetas en ArenaScene.
- [ ] Commit.

### Task 6: Quitar código por turnos
**Files:** Delete `useCombatStore.ts`, `useHuntStore.ts`, `CombatArena.tsx`, `SkillTestBenchPanel.tsx`, `PlayerDemo.tsx`, `EvolutionPanel.tsx` (oculto), tests asociados; Modify `usePersistenceStore.ts`
- [ ] Antes de borrar: grep de usos; mantener `combatEngine` (lo usa `buildLoadout`).
- [ ] Suite completa verde tras borrar.
- [ ] Commit.

### Task 7: Tutorial y HUD de arena con nombres
**Files:** Create `src/components/Game/GettingStarted.tsx`; Modify `ArenaScene.ts`
- [ ] Test: la lista de pasos marca hecho (etapa limpia / edificio / aliado) a partir del estado; desaparece con todo hecho.
- [ ] HUD muestra nombres de habilidad en vez de ids.
- [ ] Commit; actualizar Obsidian (08, 07, STATE) y README.
