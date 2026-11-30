# Revisión de los anuncios con recompensa (2026-11-25)

Revisión de solo lectura de los cambios sin commit: `src/core/run.js`, `src/core/ads.js`, `src/config.js`, el flujo de
derrota y el MAX por anuncio en `src/scenes/GameScene.js`, y la configuración nativa.
`npm test`: 95 tests, todos pasan. `sanitizeAds` y el paso por `loadRun`/`saveRun` se han comprobado con un script de Node.

## Hallazgos, de más a menos grave

### 1. Se reabre el fallo de la revisión anterior: matar la app en la derrota la deshace. Confirmado leyendo el código.
- Al detectar la derrota (`GameScene.js:2820`) no se escribe nada. La partida guardada sigue siendo la foto del
  principio del turno que se acaba de perder (`turnSnap`, `GameScene.js:2977`). Solo se borra en `gameOver` → `finishRun`.
- Hay tres momentos en los que matar la app deja esa foto como CONTINUE:
  - **Durante la oferta de continuar.** La oferta no tiene límite de tiempo, así que la trampa es fácil: se pierde, se mata la app y se repite el turno con otro tiro.
  - **Durante el anuncio.** iOS también puede matar la vista web por falta de memoria sin que el jugador haga nada.
  - **En los 2 s del mensaje «IT DID NOT WORK».** Aquí es peor: `showContinueOffer` vuelve a guardar a propósito la foto del principio del turno con `cont = true` (`GameScene.js:3152-3154`). Es la trampa que había que evitar: se pierde el 50 %, se mata la app y se vuelve a jugar el turno.
- Además, si se mata la app en la oferta y después se pulsa NEW GAME, la partida no se anota en ningún sitio (`recordGame` y `submitGame`). Se pierden la puntuación, el récord y `games`.
- **Corrección**:
  1. Al detectar la derrota, `this.turnSnap = null` y `saveRun({ ...this.snapshot(), defeated: true })`.
  2. Guardar `cont` en esa misma foto (no en `turnSnap`).
  3. `sanitizeRun` conserva `defeated`.
  4. Al restaurar con `defeated`, sin `autoSave` (`GameScene.js:214`), ir directo a `onDefeat()`.
  5. En NEW GAME, si la partida guardada tiene `defeated`, hacer `recordGame` antes de borrarla.
- No hace falta subir `RUN_VERSION`: una build antigua ignora el campo y la partida se pierde en el turno siguiente.

### 2. `ads.show()` termina al ganar el premio, no al cerrar el anuncio. Confirmado en el código del plugin; el efecto visible es una sospecha.
- En `@capacitor-community/admob` 8.4.2, `showRewardVideoAd` termina en cuanto se gana el premio, con el anuncio todavía en pantalla:
  - iOS: `userDidEarnRewardHandler` → `RewardedAdShowCall.reward`.
  - Android: `RewardedAdShowCallback.onUserEarnedReward`.
- Por eso `src/core/ads.js` llama a `sound.release()` con la pantalla final del anuncio todavía visible, y el juego ya sigue detrás:
  - Se hace la tirada del 50 %.
  - Suenan `audio.play('shiny'/'gameover')`.
  - Arranca el temporizador de 1,4 o 2 s, `revive`/`gameOver`.
- **Sospecha**: en Android la música del juego suena encima del anuncio, porque el plugin solo pausa el audio de la vista web en iOS. Si la vista web sigue funcionando, el jugador vuelve y ya no ve el mensaje del resultado, que es la condición de David.
- Los tests no lo detectan porque el simulado `showRewardVideoAd` termina al instante.
- **Corrección**: en `show()`, después de ganar el premio, esperar al evento `Dismissed` (`AdMob.addListener`) antes de `release()` y de devolver el resultado.
- Matar la app entre el premio y el cierre solo pierde ese anuncio, no da ninguna ventaja.

### 3. `?debug&fakeads` funciona en la build web de producción. Confirmado; poco grave.
- `FAKE_ADS = DEBUG && params.has('fakeads')` (`src/config.js:179`) y `DEBUG` no depende de `import.meta.env.DEV`.
- En la versión web de producción, esa URL da MAX y continuar sin anuncio, y `window.__ads` queda accesible.
- En la app nativa no se puede activar: `fake = FAKE_ADS && !Capacitor.isNativePlatform()` (`src/core/ads.js:41`). En la web solo afecta al guardado local y no hay Game Center.
- **Corrección**: `FAKE_ADS = import.meta.env.DEV && DEBUG && params.has('fakeads')`.

## Respuesta a la pregunta de `bestRunSpells`
- No es un bug importante. Si se lanza un hechizo normal después de un MAX de anuncio, el récord «Spells cast in a game» (`StatsScene`) cuenta también los 2 del anuncio.
- Ninguna misión ni clasificación usa ese récord, y `runStats.spells += 2` es correcto para «sin hechizos».
- Si se quiere exacto, hace falta un contador `runStats.adSpells` y usar `spells - adSpells` en el `bestStat`.

## Comprobado sin problemas
- **`run.js`**:
  - Una partida antigua sin `ads` carga con `{ max: 0, pending: null, cont: false }`.
  - Valores manipulados: `max` se limita a 0..3 y se trunca; `max: '2'` pasa a 0; `pending` fuera de `AD_MAX_SPELLS` (`sombra`, `__proto__`) pasa a `null`; `cont` solo vale con `=== true`.
  - El paso por `saveRun`/`loadRun` conserva los tres valores.
  - No hace falta subir `RUN_VERSION`.
- **Contador y MAX pendiente**:
  - Tras ver el anuncio, `max++` y el sorteo se guardan (`autoSave`, en `aim`) antes de enseñar el hechizo, así que no se puede volver a sortear.
  - Salir al menú o matar la app conserva el contador y el pendiente.
  - Si se mata la app a mitad de lanzamiento, el turno se repite con el mismo hechizo pendiente (la foto de `aim` lo tiene).
- **MAX por anuncio**:
  - Si se cierra antes de tiempo, no hay premio ni descuento.
  - Sin red, sale un aviso.
  - Doble pulsación: protegida por `busy`, `paused` y `ads.busy`.
  - No suma a `powersUsed`, `maxBossKills`, `bestRunSpells` ni combos (es el mismo id dos veces).
- **Continuar**:
  - Si el anuncio se cierra antes de tiempo, se puede volver a intentar y `cont` no se gasta.
  - `cont = true` se guarda antes de enseñar el resultado; el fallo es en qué foto se guarda (hallazgo 1).
  - `revive` deja `aim` y guarda.
- **IDs**: todos son de prueba de Google.
  - App iOS: `~1458002511`.
  - App Android: `~3347511713`.
  - Bloques rewarded: `/1712485313` en iOS y `/5224354917` en Android.
  - `testing: true`.
- **ATT**: no hay `NSUserTrackingUsageDescription` en `ios/` ni en `android/`, y en 8.4.2 `initialize` no pide ATT (es un método aparte que no se llama).
- **`Package.swift` y `AndroidManifest`**: correctos.
- **`ADS_ENABLED = false`**: en JS no queda rastro, porque los botones y AD PRIVACY dependen de `ads.available`. El SDK nativo y el permiso `AD_ID` de Android siguen dentro mientras el plugin esté instalado.
