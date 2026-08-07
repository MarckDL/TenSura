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
