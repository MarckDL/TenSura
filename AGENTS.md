# AGENTS.md · TenSura

Juego web de acción basado en *Tensei shitara Slime Datta Ken*, en reorientación desde un incremental por turnos hacia combate en tiempo real con ciudad (Tempest) como base. Proyecto personal de fans, sin fines de lucro.

## Comandos
```bash
pnpm install
pnpm dev          # servidor de desarrollo
pnpm test         # Vitest (debe quedar en verde antes de cada commit)
pnpm typecheck
pnpm build
```

## Dónde está todo
- **Diseño aprobado:** `docs/superpowers/specs/2026-12-06-tensura-arena-design.md`
- **Plan de la demo "Bosque de Jura" (tareas 0 a 12):** `docs/superpowers/plans/2026-12-06-bosque-de-jura-demo.md`
- **Estado vivo y decisiones** (fuera del repo, en Obsidian): `~/Documentos/Development/Projects/TenSura/` → `STATE.md`, `DECISIONS.md`, `ISSUES.md`.
- GDD original del incremental: el PDF de la raíz (histórico; el diseño v2 lo reemplaza donde difieran).

## Convenciones
- La simulación del combate vive en `src/arena/` como TypeScript **puro**: usa `number`, no importa Phaser ni React, y se prueba con Vitest. Phaser solo dibuja y lee el teclado; React hace menús y ciudad.
- Los `Decimal` (`break_eternity.js`) solo existen en el estado del jugador y los datos; se convierten a `number` en el borde con `toActorStats`.
- Los stats y recompensas de enemigos salen de `src/data/enemies.ts`; no se duplican.
- Cámara: combate **de lado** (estilo Epic Conquest). La exploración de ciudades y bosques sin pelea será **vista desde arriba** (estilo Pokémon) en una fase posterior a la demo.
- Texto de interfaz en español. Arte: formas dibujadas por código; no se usan imágenes ni música oficiales de la obra.
- No inventar canon de Tensura: si un dato no está en `data/` ni en la novela, marcarlo como propio.
- El combate por turnos antiguo (`CombatArena`, `useCombatStore`, `autoHunt`, offline) sigue en el código pero se retira de la interfaz; no borrar hasta que la demo esté aceptada.
- TDD: primero el test que falla, luego el código. Commits pequeños en la rama `feat/arena-demo`; no hacer push ni merge sin pedirlo.

## Estado de pruebas conocido
Estado actual (2026-12-06, rama `feat/arena-demo`): 61 archivos, 400 tests en verde; `pnpm typecheck` y `pnpm build` en verde. Línea base previa a la demo: 16 suites, 84 tests.
