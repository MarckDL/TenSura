# Campaña cronológica, rangos de habilidades, razas, sinergias y balance — plan

**Goal:** campaña en orden de la novela con más enemigos, daño de enemigos acorde a su nivel, 4+4 habilidades equipadas, rangos hasta «Definitiva» para toda habilidad, sinergias y evolución de raza.
**Spec:** petición del usuario (2026-12-09). Notas: `Obsidian/TenSura/13-Pendientes-y-pruebas.md`.

## Tareas (ejecutadas en paralelo por áreas disjuntas)
- [x] Loadout 4 activas + 4 pasivas (`MAX_ACTIVE_SKILLS`, `MAX_PASSIVE_SKILLS`, tests/loadoutLimits).
- [x] Daño de enemigos por nivel (`src/arena/enemyScale.ts`; tests/enemyDamage): mordisco = 5–10 % (normales) o 12–17 % (jefes) de la vida de un jugador de su nivel; más nivel del jugador, menos daño.
- [x] Sinergias (`src/data/synergies.ts`, `src/arena/synergy.ts`, panel en Habilidades).
- [x] Campaña cronológica + más enemigos + misiones más duras (agente campaña).
- [x] Rangos de habilidad 0–3 con escalado y UI (agente rangos).
- [x] Evolución de raza fiel + panel (agente razas).
- [ ] Integración, balance final, documentación.

## Review Focus
- Un jugador sin equipo y de nivel bajo no debe morir de un golpe (test: ningún enemigo > 25 % de la vida).
- Guardados antiguos sin `skillRanks`/etapas reordenadas cargan sin romperse.
- Rangos y sinergias nunca superan `MAX_RESISTANCE`.
