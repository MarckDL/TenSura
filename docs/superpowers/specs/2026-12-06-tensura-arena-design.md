# 05 · Diseño v2 (aprobado el 2026-12-06)

Volver a [[INDEX]]. **Estado: aprobado por el usuario el 2026-12-06** ("claro, adelante"). Aún no hay código. Cada punto marca si es **[usuario]** (lo dijo o aprobó) o **[mía]** (propuesta de Claude que el usuario aprobó en bloque al aprobar el documento). Copia en el repo: `docs/superpowers/specs/2026-12-06-tensura-arena-design.md`. Plan: [[06-Plan-demo-Bosque-de-Jura]].

## Respuestas del usuario a las preguntas abiertas (2026-12-06)
1. **Cámara:** no sabía; pidió explicación. **[mía]**: combate **de lado**; mundo "estilo Pokémon" (vista desde arriba) solo en una fase posterior.
2. **Arte:** empezar con formas simples; a futuro modelos personalizables. **[usuario]**
3. **Publicación:** personal y amigos; le gustaría publicarlo para otros fans. **[usuario]** Se hospeda como sitio estático gratuito, sin cobrar ni usar arte oficial.
4. **Primer arco:** Bosque de Jura. **[usuario]** Alcance de la demo definido en el plan. Mundo abierto después, según recomiende Claude.
5. **Aprobación:** sí. **[usuario]**
- **Equipo:** el usuario y Claude, y quizá Codex más adelante. Por eso el repo lleva un `AGENTS.md` con el estado y las convenciones.

## Intención
Un juego de acción web basado en Tensura donde progresar signifique **transformarse** (devorar, evolucionar, nombrar, fundar), no solo subir números. Nace de un incremental propio que se estancaba ([[03-Vision-y-conversacion]]).

## Objetivos
- Combate de acción en tiempo real, con habilidades de Tensura jugables. **[usuario]**
- Habilidades con evolución y fusión, y que conseguirlas no sea un muro. **[usuario]**
- Ciudad (Tempest) con edificios como meta-progresión entre salidas. **[usuario]**
- Reclutar seguidores, héroes y aliados. **[usuario]**
- Guardado completo del progreso. **[usuario]** (ya existe, se conserva).
- Documentar todo en Obsidian. **[usuario]**

## No objetivos (por ahora) **[mía]**
Mundo abierto, multijugador, cuentas o backend, campaña completa de la novela (enfoque C), animación propia para todo, móvil nativo.

## Antiobjetivos (fracaso aunque "funcione") **[mía]**
- Que el combate vuelva a aburrir porque solo se suben números.
- Que la ciudad sea un segundo juego aparte, desconectado del combate.
- Que acabe como el incremental: sin terminar. Por eso la primera meta es algo **jugable pronto**.

## Restricciones
- Reutilizar `data/`, stores y pruebas siempre que sirva. **[usuario: acepta reestructurar o rehacer]**
- El usuario no sabe de 2D: Claude escribe todo el código, el usuario solo juega y opina. **[usuario]**
- Claude no puede juzgar si el combate "se siente bien" ni hacer arte final.
- Derechos de la obra si se publica. Ver [[ISSUES]].

## Enfoques considerados
- **A. Arreglar el incremental por turnos:** barato; no cumple "acción".
- **B. Acción en tiempo real + ciudad (elegido por el usuario):** reutiliza ~70 % de datos y sistemas; riesgo de que la ciudad se infle.
- **C. Campaña por arcos:** lo más fiel; demasiado contenido a mano para empezar. Etapa futura sobre B.

## Decisiones de cómo se construye (todas **[mía]**, corregibles)
- **Stack:** se mantiene React, TypeScript, Vite, Zustand, Tailwind y Vitest. Se añade **Phaser 3** solo para la arena; menús y ciudad siguen en React.
- **Cámara:** **de lado (side-view)**, por Epic Conquest y porque las habilidades y sprites de anime se leen mejor así. Alternativa: vista desde arriba, más simple de mover pero menos vistosa.
- **Datos:** sin base de datos ni backend; `localStorage` con exportar/importar JSON, que ya existe.
- **`break_eternity.js`:** se conserva por ahora para no romper el código ni las pruebas; se retira solo si estorba al balance.
- **Arte:** formas simples o paquetes libres para probar el combate; arte final por decidir.
- **Cifrado, Web Workers, Dexie, PWA, Howler, Framer Motion** del GDD original: se **posponen**. No aportan a la acción.

## Diseño de los sistemas

### Inicio: quiz y habilidades
Se mantiene el quiz como "último deseo" (**[mía]**). Cada resultado es una habilidad única con su propia cadena de evolución (por ejemplo Predator → Gluttony → Beelzebuth). El camino de Rimuru es un modo aparte. Además, fragmentos de habilidad por enemigo y subida por uso.

### Combate
Tiempo real. Ataque básico + 4 habilidades con cooldown + esquiva (**[mía]**). Las habilidades existentes se reinterpretan como acciones jugables (proyectil, área, buff, invocación, devorar).

### Devorar (Predator)
Al derrotar a un enemigo en la arena puedes devorarlo para capturar una habilidad o material. Es el vínculo entre combate y progresión.

### Ciudad: Tempest
Edificios con producción y mejoras. Primera versión de 3 o 4 (por ejemplo: hogar/casa del consejo, forja, taller de habilidades, aldea de aliados). Los recursos vienen del combate. Cada edificio y raza que se une desbloquea contenido (tienda, recetas, habilidades). **[mía]**

### Aliados y héroes
Nombrar monstruos con magicules para que evolucionen y se unan. Hasta 2 compañeros en combate con IA simple, o trabajando en un edificio. Héroes y personajes de historia por evento. **[usuario: la idea; mía: el detalle]**

### Primera versión jugable
Un arco (Gran Bosque de Jura), una arena de lado, 4 o 5 enemigos y un jefe, devorar habilidades, ciudad con 3 edificios, 1 o 2 aliados, guardado. **[mía]**

## Qué queda al constructor
Elegir entre Phaser y canvas propio (se recomienda Phaser), arquitectura de la capa de combate, formato de datos de habilidades en tiempo real, balance numérico inicial, y plan de sprints.

Fuentes: [[02-Auditoria-del-codigo]] · [[04-Referencias-de-juego]] · [[DECISIONS]].
