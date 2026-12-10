# TenSura Incremental RPG

Prototipo jugable de un RPG incremental inspirado en el sistema de reencarnación, habilidades y evolución de *That Time I Got Reincarnated as a Slime*. Las estadísticas y valores de balance son propios del proyecto y no representan valores oficiales del canon.

## Demo "Bosque de Jura" (combate en tiempo real)

El juego se está reorientando de incremental por turnos a **acción de lado en tiempo real** con una ciudad (Tempest) como base. La demo incluye:

- **Tempest** (pestaña principal): 3 edificios (Sala del Consejo, Forja, Taller de Habilidades), magículas, aliados nombrables y selector de etapas.
- **3 etapas** de lado: Cueva de Jura, Bosque de Jura y Guarida del Líder Lobo (jefe con aullido que baja tu DEF y lobos invocados a media vida).
- **Habilidades activas** (hasta 4) con cooldown y MP, **devorar** con Depredador, compañeros de combate (hasta 2) y aliados trabajadores.
- Guardado automático versión 2 (etapas, ciudad y aliados); los guardados v1 se migran solos.

Controles: **A/D** o flechas mover · **W/Espacio** saltar · **J** atacar · **K** esquivar · **1-4** habilidades · **L** devorar.

La simulación vive en `src/arena/` (TypeScript puro, probada con Vitest); Phaser solo dibuja (`ArenaScene.ts`). Documentos: `docs/superpowers/specs/` (diseño) y `docs/superpowers/plans/` (plan). Las partes del juego por turnos (`CombatArena`, cacerías automáticas, progreso offline) siguen en el código pero ya no están en la interfaz.

Limitaciones conocidas de la demo: el arte son formas dibujadas por código; las evoluciones de raza y de habilidad necesitan materiales de arcos posteriores (Ifrit, Orcos); no hay audio ni controles táctiles.

## Requisitos

- Node.js compatible con Vite.
- pnpm.

## Instalación y comandos

```bash
pnpm install
pnpm dev
pnpm test
pnpm typecheck
pnpm build
```

## Flujo actual

1. El quiz de reencarnación determina una raza, una habilidad de soporte y una habilidad única.
2. El personaje comienza con sus estadísticas base y habilidades intrínsecas raciales.
3. Las cacerías comunes entregan experiencia, almas y materiales.
4. La experiencia permite subir de nivel y aumenta las estadísticas según el perfil de crecimiento de la raza.
5. Las cacerías se desbloquean en cadena hasta preparar al jugador para el Líder Lobo.
6. Los jefes de historia continúan con combate manual inicial, auto-battle posterior y progresión lineal.

## Estado de los sprints

- Sprint 1: razas, estadísticas, EP y estado del jugador.
- Sprint 2: quiz de reencarnación, habilidades y creación de personaje.
- Sprint 3: combate por turnos, auto-battle y jefes iniciales.
- Sprint 4: experiencia, niveles, crecimiento racial, cacerías comunes y documentación base.
- Sprint 5: puntos de atributo manuales, especialización de builds y recalculo de EP.
- Sprint 6: inventario, equipamiento y botín fijo para cacerías y jefes.
- Sprint 7: evolución de cinco razas y ruta de transformación permanente.

## Puntos de atributo

Cada nivel entrega 2 puntos para invertir manualmente en HP, MP, STR, MAG, DEF o SPD.
Cada punto suma +1 plano después del crecimiento automático de la raza. Todavía no existe
reasignación de puntos.

Los enemigos entregan objetos fijos que pueden equiparse en los espacios de arma, armadura
y accesorio. Sus bonos afectan las estadísticas de combate y el EP.

Después de derrotar a Geld se desbloquea la ruta de evolución. Las cinco primeras
transformaciones requieren nivel, almas y materiales, y conservan la build del personaje.

## Estructura

```text
src/
├── components/   Interfaz de quiz, personaje y combate
├── data/         Razas, habilidades, enemigos y perfiles de crecimiento
├── store/        Estado del jugador, quiz, combate y progreso
├── types/        Tipos compartidos del juego
└── utils/        EP, números escalables, combate y progresión
tests/            Pruebas unitarias
docs/             Especificación de diseño consolidada
```

## Notas

- El proyecto todavía no tiene persistencia permanente en localStorage o backend.
- El PDF `Documento de Diseño de Juego (GDD) - TenSura Incremental RPG (1).pdf` es la fuente de diseño de referencia del workspace.
- Las evoluciones encadenadas, el crafting, el loot aleatorio y el motor de combate avanzado quedan para sprints posteriores.
## Sprint 8: cacerías automáticas

Se añadieron tandas automáticas para enemigos comunes después de su primera victoria manual.
Aceptan 1, 10, 25 o 100 combates, acumulan las recompensas de las victorias reales y se
detienen si una simulación termina en derrota. Los jefes siguen requiriendo combates
individuales; todavía no existe progreso offline ni persistencia permanente.
## Sprint 9: persistencia y progreso offline

La partida se guarda automáticamente en `localStorage` y también puede guardarse,
cargarse, exportarse e importarse como JSON versionado. El combate activo no se
restaura al cargar. La cacería offline requiere activación explícita sobre un enemigo
común ya derrotado, procesa 60 victorias por hora y acumula como máximo 8 horas.

La nota anterior sobre la falta de persistencia queda reemplazada por este sistema de guardado local de Sprint 9.

## Sprint 10: crafting y economía

Se añadieron recetas fijas de crafting, una tienda permanente de equipo y venta de
materiales. Las tres operaciones utilizan Almas como única moneda y se conservan con
el guardado local. No hay stock aleatorio, mercado, venta de equipo ni moneda secundaria.

## Sprint 12: ecosistema de habilidades

Se añadieron Codex, banco de pruebas, práctica determinista, captura de habilidades con
Depredador, laboratorio de fusión, fragmentos y evoluciones lineales de habilidades.
El inventario normaliza cantidades y elimina entradas agotadas después de cualquier operación.

## Sprint 11: habilidades y loadouts

Todo el catalogo actual de habilidades tiene una implementacion funcional. El jugador
puede configurar hasta 4 habilidades activas, 2 pasivas y 1 habilidad de espiritu desde
el panel de loadout. La configuracion se guarda junto con la partida y se utiliza en
combate, auto-battle y cacerias automaticas. Tambien se corrigieron las ventas para que
los materiales agotados desaparezcan del inventario.

## Escritorio (Electron)

App de escritorio con Electron + electron-builder (Linux: AppImage y deb; Windows: nsis y portable).

- `pnpm desktop:dev`: Vite + ventana Electron contra el servidor de desarrollo.
- `pnpm desktop:build`: build web con `--mode desktop` (base `./`, necesaria para `file://`) y empaquetado Linux en `release/`. El `.deb` necesita `libcrypt.so.1` en el sistema (en Arch: `libxcrypt-compat`); el AppImage no.
- `pnpm desktop:build:win`: empaquetado Windows. Desde Linux requiere wine; lo normal es usar CI.
- `pnpm desktop:icons`: regenera `desktop/icon.png` e `icon.ico` desde `public/favicon.svg`.
- CI: `.github/workflows/desktop.yml` compila Linux y Windows al empujar un tag `v*` y adjunta los artefactos a la release.

La web (`pnpm build`) no cambia (base `/`). El guardado es `localStorage` en la carpeta userData de Electron (`~/.config/tensura-incremental-rpg` en Linux). Atajo F11: pantalla completa. Instancia única.
