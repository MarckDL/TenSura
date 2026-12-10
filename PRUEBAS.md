# Qué probar (sesión de pruebas manual)

Estado: `pnpm test` y `pnpm build` en verde no garantizan que se vea bien. **Nada de lo siguiente se ha visto en un navegador.** Marca ✅/❌ y anota lo que falle (ver también las notas 13, 14 y 16–21 de Obsidian: `Projects/TenSura/`).

Arranque: `pnpm dev` → http://localhost:5173 (o la app de escritorio, ver abajo). Demos: añade `#demos` a la URL.

## 1. Interfaz nueva
- [ ] Habilidades: pestañas Aprendiendo / Activas / Pasivas / Espíritu / Rangos / Fusión; «Aprendiendo» muestra barras de práctica; buscador y filtros.
- [ ] Mochila: filtros (Todo, Materiales, Equipo, Armas, Armaduras, Accesorios, Pociones), panel «Equipado», comparación +/−.
- [ ] Personaje: pestañas Atributos / Evolución / Equipo.
- [ ] Combate: pestañas por capítulo, panel de detalle, botón «Entrar», Bestiario en diálogo.
- [ ] Victoria: lo absorbido con Depredador sale agrupado (×N).
- [ ] Logo en cabecera y pestaña (también en la app de escritorio).
- [ ] HUD de arena: no tapa el terreno; chip del modo de ataque; chips de pociones (Q/E/R); ayuda «?».

## 2. Combate y dificultad
- [ ] Un personaje nivel 25 con Túnica Viva: ¿los jefes ya hacen daño notable (suelo de daño)?
- [ ] Efecto visual de pociones (burbujas verdes/azules); antídoto (R) y venta de pociones.
- [ ] Objetivos: sobrevivir (Hinata 90 s, Luminus 100 s) y escapar (Milim, Guy): contador, puerta de salida; ¿se puede ganar?
- [ ] IA: flanqueo de lobos, hechizos con zona roja de aviso, fases de jefe, combos variados.
- [ ] Uriel: barrera + reflejo 30 %.

## 3. Progresión
- [ ] Cada habilidad del quiz tiene ruta a una definitiva (panel Laboratorio → «Rutas hacia la definitiva»).
- [ ] Verdadero Rey Demonio: salto de poder, Regeneración Infinita, las 4 definitivas.
- [ ] Equipo: mejorar +1…+10, despertar (Espada de hierro → Espada del Rey Demonio a +5 y nivel 30), sets, rangos de armas (Normal…God).
- [ ] Aliados: más de 3 en combate, nivel máx. 60, reclutar enemigos vencidos, nombrarlos, que suban nivel.

## 4. Campaña
- [ ] Orden cronológico (ver nota 18): Laberinto tras el festival/torneo con Masayuki.
- [ ] Varias etapas por capítulo; progreso por capítulo correcto en partidas guardadas antiguas (migración).
- [ ] Apariencia de mobs: licántropos humanoides, caballeros, vampiros, marionetas, Phobio pantera.

## 5. Demos y escritorio
- [ ] `#demos`: 2.5D (WASD/J/K/1/2/R) y 3D (WASD, clic, Shift, 1/2/R).
- [ ] Escritorio Linux: `pnpm desktop:build` y ejecutar `release/*.AppImage`; guardado persiste al cerrar con normalidad.
- [ ] Escritorio Windows/.deb: solo por CI (tag `v*`), sin probar.

## Sospechas de fallo (revisar primero)
Posiciones del HUD en Phaser, siluetas hechas a ojo, balance del endgame (el bot no usa equipo real/aliados/pociones), cronología de capítulos 13/14/18 y habilidades/rangos de equipo marcados [A].
