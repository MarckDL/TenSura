# TenSura Incremental RPG

Prototipo jugable de un RPG incremental inspirado en el sistema de reencarnación, habilidades y evolución de *That Time I Got Reincarnated as a Slime*. Las estadísticas y valores de balance son propios del proyecto y no representan valores oficiales del canon.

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
- La evolución de razas, el inventario equipable, el loot aleatorio y el motor de combate avanzado quedan para sprints posteriores.
