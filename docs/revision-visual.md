# Revisión visual y de uso (navegador, 2026-11-25)

Probado en el navegador del pane (Chrome emulado) a 402x874, 360x740 y 768x1024, con `?debug&gold&safe=59,34` y un guardado sembrado (240 criaturas, misiones completadas). Inglés y español. Sin errores en la consola. No evaluado: tutorial/GuideScene. No probado en el simulador de iPhone: la app no está instalada y compilarla (cap:sync + xcodebuild) toca `dist/` e `ios/`.

## Problemas (por prioridad)

### Alta
1. **Panel "NEW ORIGINS / ¡NUEVOS ORÍGENES!" con texto cortado.** Fin de partida con 2 o más misiones de origen completadas, al pulsar Menú o Reintentar: las líneas "¡Misión completada! Captura 50 bestias" / "Llega al turno 50" se salen del panel por ambos lados (empiezan fuera del borde izquierdo y se cortan por la derecha). Ocurre en español; en inglés probablemente también con títulos largos. Falta `wordWrap` o reducir la fuente. Archivo probable: `GameScene.js` (`showEndMissions`, ~3096).
2. **Etiqueta del hechizo junto a la línea de lanzamiento cortada por la izquierda.** Tras lanzar dos hechizos: "¡Hechizo! Enredadera!" se ve como "chizo! Enredadera!" pegado al borde izquierdo y "FUE+RAY" (nombres abreviados) también empieza en x=0. Posición x negativa o sin límite. Archivo probable: `GameScene.js` (`powerTag`, `powerIntro`).

### Media
3. **Panel de fin de partida tapa la barra MAGIA/ORO y los hechizos.** El panel (y su borde inferior) llega hasta y=732 y pisa la fila de las barras; arriba cubre el HUD. Con la animación de derrota, los bloques caen encima de la barra de hechizos ("MAGIC" tapado). `GameScene.js` `showDefeatPanel` (~3019).
4. **Avisos (toast) tapan la primera fila de bloques.** "Recompensas de misiones: +3 Rúnico, +1 Divino", "Partida recuperada", "A god arrives in 2 turns!" se dibujan sobre la fila 1, que es donde aparecen los bloques; además pisan la greca del HUD. Con `¡DIOS DERROTADO!` + toast "¡Has conseguido un orbe Rúnico!" se solapan dos avisos a la vez. `showToast` (~626, `BOARD_TOP + 6`).
5. **Texto "LLENA" / "ACTIVO" desborda las barras de magia/oro.** El texto es más alto que la barra y sobresale arriba y abajo. Además "MAGIC/MAGIA" y "GOLD/ORO" van pegados a la barra sin hueco. `drawMeter` (~409).
6. **[No reproducido el 2026-11-25: el panel sale al primer toque, sin cambios]** **Botón de pausa: primer toque con panel aún invisible.** Tras pulsar II, `paused` pasa a true pero el panel no aparece en el siguiente fotograma (lo vi en una captura inmediata); el segundo toque lo mostró. Conviene comprobarlo en dispositivo (posible doble toque que reabre/cierra). `openPause` (~2838).
7. **Pantalla Menú: el panel de fin pide dos toques.** Al pulsar MENÚ aparece primero el panel de orígenes nuevos y hay que volver a pulsar MENÚ tras OK; el botón parece no responder la primera vez.
8. **Colección sin márgenes laterales.** La cuadrícula de 5 columnas toca los bordes de la pantalla (celdas a x=0 y x=402) y el contador "xN" de cada celda se superpone al sprite. Los botones inferiores (BACK, CAUGHT…) usan un estilo blanco distinto al resto del juego (azul/dorado). `CollectionScene.js`.
9. **Origen bloqueado en Colección muestra el color de rareza.** En pestañas bloqueadas (EAS, etc.) las celdas son siluetas pero con el borde de rareza (verde/azul/dorado/morado), lo que desvela qué casillas son raras; el contador de la pestaña no aparece (solo "LOCKED: Reach turn 100").

### Baja
10. **Pantalla de título (sin criatura destacada): el texto "Capture beasts to show them here" / "Captura bestias para verlas aquí" queda pegado al botón de título** (sin separación) y se solapa con "???" sobre él. Con la criatura sí hay hueco.
11. **Logo del título casi transparente tras un cambio de escena** (volver de Misiones, cambiar idioma): durante ~1 s el rótulo está muy atenuado mientras los botones ya son opacos. Parece animación de entrada, pero se ve como parpadeo. No se reproduce en reposo (alpha=1).
12. **Mayúsculas sin acento en español:** "COLECCION", "ESTADISTICAS", "PUNTUACION", "VIBRACION", "CUADRICULA", "SI". En minúsculas ("Colección", "Orígenes") sí salen bien; la fuente tiene la Ñ pero no acentos en versalitas (o `upper()` los quita). `src/i18n.js` / `upper`.
13. **Número de vida del dios encima del sprite.** El "84/59/44" se dibuja sobre el pecho/piernas del dios y la barra verde, legible pero tapa el sprite. Con dioses dorados el sprite sobresale por arriba del marco.
14. **Misiones: el mismo título "Capture 50 beasts" aparece en las pestañas Origins y Capture**, sin indicar qué recompensa da cada una (origen vs título) antes de completarla. Al reclamar, el toast "¡Nuevo título…" tapa la fila anterior.
15. **Bloque blanco opaco** (cuadrado blanco con anillo, ~40 px) visto un fotograma al destruir un bloque verde con orbes en vuelo; probablemente destello de impacto sin desvanecer. No reproducido de forma fiable.
16. **Toast "Oro al 11% durante 3 turnos!" gris sobre gris**: poco contraste. Insignia "ORO 2" del HUD pegada al botón ×1.
17. **Hechizos: tooltip de descripción solo del último pulsado**, aunque haya dos seleccionados, y tapa las etiquetas MAGIA/ORO.
18. **[Solo al redimensionar la ventana en vivo (ENVELOP con tamaño lógico fijado al arrancar); recargar lo arregla; no es un caso real en móvil; sin cambios]** **Con `?safe=59,34`**: el HUD baja correctamente. Al redimensionar en vivo 360→768 dentro de una partida con `safe` el lienzo quedó ampliado y recortado (HUD y barra inferior fuera de pantalla); no se reprodujo sin `safe` ni recargando. Revisar el manejo de `resize`/rotación con zona segura.

## Pantallas revisadas
Título (inglés/español, sin y con progreso, con "Continuar/Nueva partida"), selector de títulos (2 páginas), selector de acompañantes, Colección (todas, oro, origen bloqueado, detalle), Misiones (3 pestañas, reclamar), Estadísticas (Records/Totals), Ajustes de título (idioma), partida (apuntado, lanzamiento, hechizos, combo, dios normal y dorado, derrota del dios, avisos), Pausa, Fin de partida, panel de orígenes nuevos, restauración de partida. 360x740 y 768x1024 (título y partida).

## No revisado
Tutorial/Guide (lo edita otro agente), captura de bestias con pantalla de presentación (no la pillé en capturas), simulador iOS, brillo/música/sonido en Ajustes, jefes de otros orígenes.
