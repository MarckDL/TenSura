# Misiones, aliados con crecimiento, más etapas y combate Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** (1) 4 etapas nuevas para conseguir materiales de mejora; (2) tablón de misiones (cazar N enemigos → recompensas y permiso de reclutar); (3) aliados con estadísticas visibles, crecimiento y beneficios al trabajar en edificios; (4) combos y retroalimentación de golpes; (5) revisión de diseño con Impeccable y alternativas.

**Architecture:** `killCounts` en `useGameStore` (se suma solo al ganar una etapa); `useMissionStore` guarda `accepted: {id: bajasAlAceptar}` y `completed`; las misiones son datos (`data/missions.ts`). Los aliados ganan `xp` y su fuerza escala `1 + 0.08·(nivel−1)`. `collect` de la ciudad recibe la lista de trabajadores y produce magículas (Sala), materiales de su especie (Forja) o descuento de fusión (Taller). Guardado sigue en v2 con campos opcionales (`stages.killCounts`, `missions`, `allies[].xp`, `city.workerProgress`).

**Spec:** `/home/dino/Documentos/Development/Projects/TenSura/10-Misiones-aliados-y-combates.md`

## Review Focus
- Un guardado sin los campos nuevos carga con valores por defecto.
- Una misión no se puede reclamar dos veces ni sin completarla.
- Todo material que cuesta una mejora de edificio se puede conseguir (etapa o trabajador).
- Perder una pelea no suma bajas.
- Un aliado de una especie cuya misión no se completó no se puede nombrar.

### Task 1: Etapas nuevas y enemigos de arena (tests de invariantes de materiales)
### Task 2: killCounts + guardado
### Task 3: Misiones (datos, store, guardado)
### Task 4: Aliados: especies, reclutar por misión, estadísticas, XP y nivel
### Task 5: Trabajadores con beneficio por edificio
### Task 6: UI: tablón, tarjetas de aliado
### Task 7: Combate: combo y retroalimentación
### Task 8: Revisión de diseño (Impeccable) y alternativas
### Task 9: Documentación
