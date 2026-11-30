# Revisión del guardado (2026-11-25)

Revisión de solo lectura de los arreglos de los bugs 1-4 de `docs/revision-bugs.md` (cambios sin commit).
Queda fuera lo del tutorial (`GuideScene`, `tutorial.js`, `guide.js`, `guideArt.js`, `resetTips`).
`npm test`: 70 tests, todos pasan. Los escenarios A-D se han comprobado con un test temporal (ya borrado).

## Hallazgos, de más a menos grave

### 1. El bug 2 sigue abierto al cerrar la app o pulsar atrás en Android a mitad de lanzamiento: la captura se duplica. Confirmado leyendo el código.
- QUIT TO MENU ya solo sale en `aim` (`src/scenes/GameScene.js:2906`). Pero la partida guardada sigue siendo la del principio del turno: `autoSave` solo escribe en `aim` (`GameScene.js:2943`).
- Ahora la captura se registra al romper el bloque (`recordCaptureNow`, `GameScene.js:2515`). Si iOS mata la app o se pulsa atrás en Android, CONTINUE vuelve a poner el bloque. Android cierra la actividad porque no hay listener: `@capacitor/app` no está instalado.
- **Escenarios**:
  - Una criatura o dorada capturada se vuelve a capturar. Sube `count`, `stats.captures`, `cap_*` y `godcap`.
  - Un dios que escapó se vuelve a intentar.
  - Una derrota se deshace si se sale en los 250 ms o más que pasan antes de `gameOver` (`GameScene.js:2789`).
- **Corrección**:
  1. Guardar la foto de `aim` en `this.turnSnap`.
  2. En `tryCapture`, haya éxito o no, quitar ese bloque de `turnSnap.blocks`, añadir la captura a `turnSnap.runCaptures` y hacer `saveRun(turnSnap)`.
  3. Al detectar la derrota en `endTurn` (`GameScene.js:2788`), llamar ya a `clearRun()` y a `recordGame`.

### 2. El modo solo lectura no protege `godbreaker.run`. Confirmado con un script.
- Con un guardado de una versión más nueva, la partida a medias sigue escribiéndose y borrándose, también en Preferences:
  - `saveRun` en cada turno.
  - `clearRun` en NEW GAME (`src/scenes/TitleScene.js:212`, `:226`) y en `GameScene.init`.
  - `loadRun` borra una partida con otra `RUN_VERSION` (`src/core/run.js:82`). Comprobado: hace `prefs.remove('godbreaker.run')` en cuanto se llama a `hasRun()` en el título.
- **Escenario**: se vuelve a una build anterior con una partida a medias de la nueva. Se pierde esa partida, o se mezcla con jugadas cuyas capturas no se han guardado en la colección.
- **Respuesta a la pregunta abierta**: sí, el modo solo lectura debe cubrirla.
- **Corrección**: en `run.js`, un almacén configurable. `BootScene` le pasa `memoryStorage()` si `store.readOnly`, así no hay CONTINUE y NEW GAME juega sin escribir nada.

### 3. Regresión: lo que la captura suma al medidor de oro ya no se guarda. Confirmado leyendo el código.
- Se quitó `this.autoSave()` de `captureSuccess` (`GameScene.js:2530`), pero `addShiny` sigue ahí: suma 10 con una criatura y 25 con un dios, y puede activar los turnos de oro.
- La animación dura 1,06 s y el paso a `aim` llega 220 ms después de `endTurn`. Si la captura es del último orbe, la partida ya se ha guardado antes de esa suma.
- El `autoSave` de `recordCaptureNow` no hace nada en la práctica, porque se llama en `shooting`.
- **Escenario**: se captura con el último orbe y luego se pulsa QUIT en `aim`, o se cierra la app. Al continuar falta lo ganado en el medidor y, si lo llenó, los turnos de oro.
- **Corrección**: volver a llamar a `this.autoSave()` al final de `captureSuccess`.

## Comprobado sin problemas
- **Bug 4, versión más nueva**: `readOnly` evita cualquier escritura de `beastbreaker.save`. Probado con `recordCapture`, `bestStat`, `recordGame`, `resetProgress`, `markSeen`, `takeBank` y `resetTips`, con la copia en Preferences activa: no se hace ninguna operación en Preferences y la copia local y la de Preferences quedan intactas.
- **Bug 4, guardado dañado**: la copia `beastbreaker.save.corrupt` llega a Preferences y el arranque no la pisa (se restaura antes de activar la copia).
- **Aviso en el título**: correcto.
- **Bug 3**: una partida antigua sin `clears` ni `combos` carga con `clears: 0, combos: []`. Los valores que no son texto se descartan de `combos`. No hace falta subir `RUN_VERSION`.
- **Bug 1, todos los caminos**: el registro es único (`recordCaptureNow` solo con `success`) en estos casos:
  - Dios que escapa: no registra nada.
  - Dorada: probabilidad 1, se registra al romper el bloque.
  - Orbe especial o hechizo: pasa por el mismo `killBlock` → `tryCapture`.
  - Fin de partida inmediato: `gameOver` espera a `pendingCaptures` y los puntos ya están sumados.
  - La foto de la partida excluye el bloque, porque `dead = true` se pone antes (`GameScene.js:1837`).
  - No hay doble suma de puntos.

## Game Center en solo lectura
- No hace falta bloquearlo para no perder datos:
  - Las clasificaciones clásicas guardan el mejor valor, así que un valor menor no baja el récord.
  - `submitRecords` con el guardado vacío envía ceros y `submit` los descarta.
  - La semanal recibe puntuaciones reales de esa sesión.
- Si se quiere aplicar la misma regla que en `docs/cuenta-y-leaderboards.md`, basta con `recovered: save.recovered || save.readOnly`.
- **Aviso sobre ese mismo filtro**: `TitleScene.js:171` pone `save.recovered = false` al enseñar el aviso. El envío de `BootScene.js:34` (asíncrono, tras `signIn`) y los de `GameScene` casi nunca ven `true`, así que el filtro de guardado recuperado apenas actúa. No es grave por la misma razón: las clasificaciones guardan el mejor valor.
