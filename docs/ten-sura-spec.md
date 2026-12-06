# TenSura Incremental RPG — Especificación base

## Sprint 1

- El juego usa razas base con rareza `common`, `uncommon`, `rare`, `exceptional` y `mythic`.
- Las evoluciones se almacenan como referencias y se implementarán en un sprint posterior.
- El EP se calcula con las estadísticas finales y bonos especiales:

```text
EPStats = HP×2 + MP×3 + STR×10 + MAG×12 + DEF×8 + SPD×15
EPFinal = EPStats + equipmentEp + passiveEp + skillEp
```

- El personaje de demostración inicial es un Slime con 1,805 EP.
- El catálogo inicial contiene 16 razas base.
- El selector de raza actual es temporal y será reemplazado por el Quiz de Reencarnación en el Sprint 2.

## Sprint 2

- El inicio utiliza un quiz de cinco preguntas.
- El resultado entrega una raza base, una habilidad de soporte y una habilidad única.
- Las razas se seleccionan por peso base más compatibilidad de etiquetas.
- Slime y Goblin reciben un bono explícito según la tercera pregunta.
- El catálogo amplio de skills se registra como datos; solo las habilidades únicas genéricas de Otherworlders tienen `quizEligible: true`.
- Las habilidades intrínsecas se asignan automáticamente según la raza.
- Los efectos funcionales de soporte, únicas e intrínsecas se implementarán junto con combate y evolución.
- El usuario puede hacer hasta tres rerolls; el tercero activa la protección de calidad Pity.

## Sprint 5

- Cada nivel entrega 2 puntos de atributo manuales.
- Cada punto suma +1 plano a HP, MP, STR, MAG, DEF o SPD después del crecimiento racial.
- Los bonos manuales se conservan separados del perfil de crecimiento y recalculan el EP.
- No existe reasignación de puntos en esta versión.

## Sprint 6

- Las cacerías y jefes entregan botín fijo y determinista.
- El inventario conserva cantidades de objetos obtenidos.
- Existen espacios de arma, armadura y accesorio.
- Los objetos equipados aportan estadísticas y EP.
- No se implementan crafting, loot aleatorio ni persistencia permanente.

## Sprint 7

- Geld desbloquea la ruta general de evolución.
- Se implementan Hobgoblin, Demon Slime, Star Wolf, High Orc y Kijin.
- Cada transformación exige raza, nivel, almas y materiales.
- La evolución conserva nivel, atributos, habilidades obtenidas, inventario y equipo.
- Las evoluciones son permanentes y se registran en el historial del jugador.
## Sprint 8

- La fórmula de nivel se mantiene como `100 × nivel²`; la XP común se ajustó para acelerar la progresión inicial.
- Las cacerías comunes requieren una primera victoria manual antes de habilitar tandas automáticas de hasta 100 combates.
- Las recompensas de las victorias reales se acumulan y una derrota detiene la tanda sin recompensar el intento fallido.
- El simulador reutiliza estadísticas, equipo, habilidades implementadas, MP, cooldowns, SPD, daño y resistencias.
- Los jefes no participan en tandas automáticas y no existe progreso offline ni persistencia permanente.
## Sprint 9

- La partida se guarda automáticamente en `localStorage` mediante un snapshot versionado.
- Los valores `Decimal` se serializan como strings y se validan antes de reconstruirse.
- Se puede guardar, cargar, exportar e importar la partida como JSON.
- El combate activo no se persiste y siempre vuelve a estado `idle` al cargar.
- La cacería offline requiere activación explícita para un enemigo común ya derrotado.
- El progreso offline representa 60 combates por hora, con un máximo acumulable de 8 horas.
- Las recompensas offline reutilizan el simulador de combate, aplican niveles durante el procesamiento y se detienen ante una derrota.
- Los jefes, el crafting, la sincronización en nube y las recompensas offline ilimitadas quedan fuera del alcance.

## Sprint 10

- Se implementan siete recetas fijas que consumen materiales y Almas.
- Las recetas se desbloquean mediante enemigo derrotado y nivel del jugador.
- Se implementa una tienda de cinco ofertas de equipo con stock ilimitado y precios fijos en Almas.
- Los materiales pueden venderse por precios unitarios fijos.
- Las operaciones inválidas no modifican el estado del jugador.
- Los objetos comprados y fabricados usan el mismo sistema de equipamiento, estadísticas y EP.
- El inventario conserva el origen del objeto: enemigo, receta o tienda.
- No se incluyen moneda secundaria, venta de equipo, mercado, descuentos, stock aleatorio ni mejora de objetos.

## Sprint 11

- Todas las habilidades existentes del catalogo se marcan como implementadas y tienen un efecto funcional de combate, analisis, crafting o recompensas.
- El loadout permite 4 habilidades activas, 2 pasivas y 1 habilidad de espiritu.
- El ataque basico siempre esta disponible y las habilidades se validan por posesion y tipo de accion.
- Se anaden estados temporales, resistencias acumulables hasta 90%, inmunidades y soporte para clones.
- AntiMagicField bloquea habilidades magicas y desactiva temporalmente resistencias magicas pasivas.
- Vender la ultima unidad de un material elimina su entrada del inventario y evita que se muestre como poseida.
- Las evoluciones de habilidades quedan para un sprint posterior.

## Sprint 12

- El Codex muestra efecto, adquisicion y escenario de prueba para cada habilidad.
- El banco de pruebas simula habilidades sin modificar recompensas ni progreso.
- La practica de cacerias entrega progreso determinista para aprender habilidades.
- Depredador analiza y captura habilidades elegibles; Gluttony amplia la captura.
- Fusionist y Degenerate habilitan el laboratorio de fusion y descomposicion.
- Se implementan las evoluciones Predator → Gluttony y Great Sage → Raphael.
- Crafting, venta, evolucion y fusion eliminan materiales agotados del inventario.

## Sprint 13 (demo Bosque de Jura): arena en tiempo real

- `src/arena/` contiene una simulación pura (números normales, sin Phaser): movimiento, salto, esquiva con 220 ms de invulnerabilidad, ataque con golpe a los 120 ms, proyectiles, áreas, curas, buffs e invocaciones. El `dt` se limita a 100 ms por paso y el runner usa paso fijo de 1/60 s.
- Los stats de enemigos salen de `enemies.ts`; en la arena su `str` y `mag` se multiplican por `ARENA_ENEMY_POWER_SCALE` (0,4) porque esos valores nacieron para turnos.
- El Líder Lobo aúlla una vez (DEF -20 % durante 4 s) y a 50 % de vida invoca 2 lobos del bosque.
- Las habilidades del catálogo se convierten con `toArenaSkill`; las activas sin efecto explícito se tratan como daño (físicas en área, el resto proyectil).
- Devorar (tecla L, solo con Predator o Gluttony) consume un cadáver a 90 px o menos, suma práctica de habilidad y cura 10 %.
- Solo una victoria entrega recompensas, magículas y registra la etapa; una derrota no deja nada.
- Tempest: Sala del Consejo (nombrar aliados, plazas de compañero), Forja (crafting) y Taller de Habilidades (laboratorio). Producción de magículas: 5 por nivel de edificio por minuto, +10 % por trabajador, con tope de 8 horas.
- Aliados: nombrar cuesta 100 magículas; compañeros máximo 2 según el nivel de la Sala del Consejo; el Lobo Tormenta exige haber completado la Guarida del Líder Lobo.
- Guardado versión 2: añade etapas completadas, ciudad y aliados; `migrateSnapshot` convierte los guardados v1. Cualquier sección corrupta rechaza el guardado completo.
- Gluttony evoluciona a Beelzebuth (nivel 20, 5000 almas, 10 Gel de Slime y 5 Colmillo de Lobo).

