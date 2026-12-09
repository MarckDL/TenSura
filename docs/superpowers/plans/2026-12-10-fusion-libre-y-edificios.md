# Fusión libre y mejoras de edificio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** (A) Fusionar libremente dos habilidades activas o dos pasivas en una híbrida generada; (B) que cada nivel de Sala, Forja y Taller dé algo distinto.

**Architecture:** Una híbrida es un `SkillDefinition` generado de forma determinista a partir de sus padres y registrado en `skillsById`; se guarda en la partida como `fusedSkills: {id,name,parentIds}[]` y se reconstruye al cargar (campo opcional, el formato de guardado sigue en v2). El simulador acepta habilidades de varias partes (`extra`). Lógica pura en `src/utils/skillFusion.ts` (planFusion).

**Spec:** `/home/dino/Documentos/Development/Projects/TenSura/09-Propuesta-fusion-edificios-misiones.md` + ajuste del usuario: «los límites no deben ser muy cortos ni limitantes».

## Límites acordados (generosos, escalan con el Taller)
- Requiere Degenerate o Fusionist. Originales se conservan.
- Híbridas simultáneas: 5 / 10 / 20 (Taller 1/2/3).
- Activas desde Taller 1; pasivas desde Taller 2; coste de almas −20 % en Taller 3.
- Cada fusión: poder ×0.8 por parte, MP ×0.8 de la suma, recarga la mayor; hasta 4 efectos distintos por híbrida; coste ×1.5 por generación de híbrida.
- No fusionables: buffs, invocaciones y habilidades sin efecto activo/pasivo reconocido. Un mismo par solo una vez.

## Review Focus
- Cargar un guardado con `fusedSkills` corrupto o con padres desconocidos no rompe nada.
- Fusionar cuando no alcanzan las almas no descuenta nada.
- Una híbrida equipada en la barra que se descompone sale de la barra.
- Dos efectos del mismo elemento/forma se suman, no se duplican.

### Task 1: Simulador y tipos
Files: `src/types/game.ts` (FusionPart, efectos `fusion` y `multi`), `src/arena/types.ts` (`ArenaPart`, `extra?`), `src/arena/sim.ts` (applyPart), `src/arena/skills.ts` (toArenaSkill fusion, applyPassives multi), `src/data/skillHelp.ts`. Tests en `tests/arenaSkills.test.ts`.
### Task 2: `src/utils/skillFusion.ts`
`planFusion(player, aId, bId, workshopLevel, name?)` → `{ ok: true, def, soulCost } | { ok: false, reason }`; `registerFusedSkills(records)`; `fusionLimit(level)`. Tests `tests/skillFusion.test.ts`.
### Task 3: Store y guardado
`fuseSkills`, `decomposeFused` en usePlayerStore; `fusedSkills` en PlayerState, persistence (serialize/deserialize tolerante). Tests.
### Task 4: UI del Taller
Panel de fusión libre con vista previa y razón; descomponer híbridas.
### Task 5: Mejoras de edificio
Sala (3.er compañero, +10 % poder), Forja (tiers de recetas/tienda, venta +20 %), Taller (límites). Tests.
### Task 6: Documentación en Obsidian
