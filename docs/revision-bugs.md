# Revisión de bugs (2026-11-25)

Revisión de solo lectura: guardado, partida a medias, copia nativa, GameScene, misiones y móvil.
«Confirmado» significa comprobado con un script de Node o siguiendo el código paso a paso; «sospecha» significa que no se ha podido reproducir.
Los 55 tests pasan.

## Hallazgos, de más a menos grave

### 1. Una captura ya decidida se pierde si se sale justo después del turno (también las doradas). Confirmado leyendo el código.
- `src/scenes/GameScene.js:2450`: el éxito de la captura se decide al romper el bloque.
- `src/scenes/GameScene.js:2503`: `recordCapture` no se llama hasta que acaba la animación, unos 1,06 s después.
- `src/scenes/GameScene.js:2789`: mientras tanto, si el turno termina, `autoSave()` guarda la partida sin ese bloque (ya está muerto) y sin la captura.
- **Escenario**: el último orbe (o «recoger orbes») rompe una criatura. Antes de 1 s el jugador pulsa II y luego QUIT TO MENU, o bloquea el móvil y iOS cierra la app. La pausa congela los tweens y al salir se destruyen. La captura no queda en la colección ni en la partida guardada. Las doradas se capturan siempre (probabilidad 1), así que se pierde una dorada segura.
- **Corrección**: en `tryCapture`, si `success`, llamar ya a `save.recordCapture`, `runCaptures.push` y `addScore`. La animación queda solo como efecto (pasar `res.isNew` a la tarjeta).

### 2. Salir a mitad de lanzamiento repite el turno, pero lo ganado en él ya está guardado. Confirmado leyendo el código.
- `src/scenes/GameScene.js:2838`: `openPause` permite la pausa en `shooting` y `resolving`.
- `src/scenes/GameScene.js:2887`: QUIT TO MENU vuelve al título.
- `src/scenes/GameScene.js:2924`: la partida solo se guarda en `aim`.
- Capturas, estadísticas (`powersUsed`, `bossKills`, `clears`, `godStreak`) y misiones se escriben en el momento.
- **Escenarios**:
  - Reintentar capturas: un dios que escapa (40–60 %) se vuelve a intentar con QUIT, luego CONTINUE. Uno capturado se vuelve a capturar.
  - Esto infla `cap_*`, `godcap` (desbloqueo de orígenes), `power_300` y `maxboss_*`.
  - Deshacer una derrota: entre `endTurn` y `gameOver` hay al menos 250 ms (`:2771`, más la espera de `pendingCaptures`). Si se pausa y se sale ahí, CONTINUE repite el turno perdido.
  - Lo mismo ocurre al cerrar la app o con el botón atrás de Android, que cierra la actividad porque no hay listener.
- **Corrección**: permitir QUIT TO MENU solo en `aim` (en el resto, que la pausa solo ofrezca RESUME). Además, guardar en la partida las criaturas capturadas en el lanzamiento en curso y no restaurar esos bloques al continuar.

### 3. Al continuar una partida se pierden `clears` y `combos`. Confirmado con un script.
- `src/core/run.js:63`: `sanitizeRun` solo conserva `blocks`, `beasts`, `gods`, `spells` y `bestShot`.
- **Escenario**: llevas 4 tableros limpios o 10 combinaciones, sales o cierras la app y continúas. El contador vuelve a 0 y las misiones `clearrun_5`, `clearrun_10` y `combo_15` son casi imposibles en móvil, donde cerrar la app es lo normal.
- **Corrección**: añadir `'clears'` a la lista y `combos: strings(raw.runStats?.combos)`. Es un campo opcional y no hace falta subir `RUN_VERSION`.

### 4. Un guardado ilegible o de una versión más nueva se borra también de Preferences. Confirmado con un script.
- `src/core/save.js:49`, `src/core/save.js:151-161`, `src/core/nativeStorage.js:15`.
- **Escenario**: un guardado con `version > SAVE_VERSION` (por ejemplo, tras probar una build más nueva y volver a una anterior) o con JSON roto:
  1. `load()` lo trata como corrupto.
  2. Escribe `defaultSave()`.
  3. Esa escritura se copia a Preferences y sustituye a la única copia duradera.
  4. La copia `.corrupt` solo queda en localStorage, que es justo lo que iOS puede borrar.
- **Corrección**: si la versión es más nueva, no escribir (modo solo lectura y aviso). En los demás casos, añadir `beastbreaker.save.corrupt` a `DURABLE_KEYS`.

### 5. En el arranque, Preferences sobrescribe siempre sin comparar cuál es más reciente. Sospecha: necesita un fallo nativo.
- `src/core/nativeStorage.js:33`, `src/core/nativeStorage.js:38-42`.
- **Escenarios**:
  - Un `prefs.set` falla (solo se registra el error) o se pierde al matar la app. En el siguiente arranque la copia vieja de Preferences pisa la más nueva de localStorage.
  - Si `prefs.get` lanza un error, la copia se activa igualmente. Si localStorage estaba vacío (el caso que la copia quiere cubrir), la primera escritura del juego sustituye en Preferences el progreso por un guardado vacío.
- **Corrección**: guardar un contador de escrituras en una clave aparte en los dos sitios y restaurar solo si Preferences no es más antiguo. Si `get` falla, no activar `mirrorWrites` en esa sesión.

### 6. La micropausa no frena el lanzador y los orbes se amontonan. Confirmado leyendo el código. Es un cambio reciente.
- `src/scenes/GameScene.js:1263-1266`, `src/scenes/GameScene.js:1295`.
- **Escenario**: `hitStop` multiplica por 0,15 el `dt` de los orbes, pero `launchTimer` sigue al ritmo normal. En cada micropausa (cada 350 ms con criaturas) y en la de 0,45 s de los dioses salen 1–3 orbes casi uno encima de otro y pegan al mismo bloque a la vez.
- **Corrección**: multiplicar `launchTimer.timeScale` por 0,15 mientras `hitStop > 0`.

### 7. El audio de iOS puede quedarse mudo tras una llamada o Siri. Sospecha.
- `src/audio/audio.js:143`.
- **Escenario**: WebKit deja el `AudioContext` en estado `interrupted` (no `suspended`). Si la página no llegó a ocultarse, `visibilitychange` no lo reanuda, y `unlock()` solo reanuda `suspended`.
- **Corrección**: reanudar con cualquier estado distinto de `running` y `closed`.

## No revisado o no comprobado
- No he podido ejecutar el juego en el navegador ni en un dispositivo. Los puntos 1, 2 y 6 se han seguido en el código, no se han reproducido en pantalla.
- **Rendimiento del guardado en móvil (sospecha)**: `bestStat` escribe el guardado completo (hasta unos 45 KB) varias veces por bloque mientras se bate un récord, y ahora cada escritura cruza también el puente a Preferences. No lo he medido. Si hay tirones, agrupar las escrituras y forzarlas al ocultar la página.
- No he revisado a fondo: daño y hechizos (`damage`, `powerHitFx`, combinaciones), `flushHits`, el resto de escenas (`Collection`, `Missions`, `Stats`, `Guide`), `gfx/` ni los proyectos nativos (`ios/`, `android/`).
- **Android**: la zona segura está bien cubierta por SystemBars de Capacitor 8 (rellena la vista con WebView < 140 y deja pasar `env()` con las más nuevas). No he comprobado si el audio se para en segundo plano en Android WebView.
