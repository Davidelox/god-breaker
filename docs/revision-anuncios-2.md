# Segunda revisión de los anuncios (2026-11-26)

Revisión de solo lectura de las correcciones de `docs/revision-anuncios.md` (cambios sin commit).
`npm test`: 100 tests, todos pasan. Se ha hecho un build de producción en un directorio temporal, sin tocar `dist/`,
y se ha probado `sanitizeRun` y `loadRun` con un test temporal fuera del repo.

## Hallazgos, de más a menos grave

### 1. Hay una ventana entre perder y guardar la derrota. Confirmado leyendo el código; poco grave por sí sola.
- Al detectar la derrota (`src/scenes/GameScene.js:2825`) solo se pone `turnSnap = null`. Lo único guardado sigue siendo la foto del principio del turno, con las capturas ya resueltas.
- `defeated` no se guarda hasta `onDefeat` (`GameScene.js:3127`). Eso llega 250 ms después, o hasta unos 1,3 s si hay una captura animándose, porque `onDefeat` espera a `pendingCaptures`.
- **Escenario**: el jugador va a la pantalla de inicio en ese momento, o pulsa atrás en Android (no está `@capacitor/app`). Phaser detiene el bucle en segundo plano, así que el `delayedCall` no se ejecuta. Luego mata la app con calma, pulsa CONTINUE y repite el turno.
- **Corrección**: en `GameScene.js:2825`, además de `turnSnap = null`, hacer `saveRun({ ...this.snapshot(), defeated: true })`. `onDefeat` lo vuelve a guardar después con lo que sumen las capturas.
- **Para David**: esto solo cierra la parte de después de perder. Por diseño, matar la app a mitad de un lanzamiento repite el turno (`docs/revision-guardado.md`). Quien vea un bloque en la penúltima fila puede salir antes de que vuelva el último orbe y repetir el tiro. Cerrar eso es un cambio grande: guardar el tablero durante el lanzamiento o dar el tiro por terminado al volver. ¿Se acepta?

### 2. Si se gana la tirada, la victoria se pierde al matar la app antes de `revive`. Confirmado leyendo el código.
- Tras ganar, se guarda `{ defeated: true, cont: true }` (`GameScene.js:3160`) y `revive` llega 1,4 s después (`:3165`).
- **Escenario**: el jugador mata la app en esos 1,4 s, o la manda a segundo plano y iOS la cierra después. Al volver, la derrota se carga con `cont` ya gastado y va directa a `gameOver`. Ha visto el anuncio entero y ganado la tirada, pero no recibe el premio.
- No es aceptable: arreglarlo cuesta una línea, y es la recompensa de un anuncio.
- **Corrección**: en la rama `won`, guardar ya la foto con las filas quitadas y sin `defeated`: `saveRun({ ...s, blocks: s.blocks.filter((b) => b.row + b.h - 1 < ROWS - 4) })`, con `s = this.snapshot()` y `ads.cont = true`. En el `delayedCall` solo quedan los efectos.

### 3. Al volver a una derrota guardada se espera a `ads.warmUp()` sin límite de tiempo. Sospecha.
- `GameScene.js:217` espera a `warmUp()` antes de `onDefeat`. `warmUp` también se llama en `:192`, así que hay dos cargas a la vez.
- Con una red lenta, `prepareRewardVideoAd` puede tardar varios segundos. Mientras tanto se ve el tablero quieto en `resolving` y no se puede salir, porque QUIT solo aparece en `aim`.
- Si una llamada nativa no termina nunca, la partida se queda ahí para siempre. Matar la app devuelve a lo mismo.
- **Corrección**: `Promise.race([ads.warmUp(), new Promise((r) => setTimeout(r, 3000))])`, y no esperar nada si `adState.cont` ya está gastado.

## Comprobado sin problemas
- **Punto 1, resto del recorrido**: todos guardan `defeated` antes de que se pueda matar la app.
  - Oferta de continuar: se guarda con `cont: false` y al volver se ofrece otra vez.
  - Durante el anuncio: igual. Si se mata tras ganar el premio, pero antes de la tirada, solo se pierde ese anuncio.
  - «IT DID NOT WORK»: `cont: true` y `defeated`. Al volver va directo a `gameOver`.
  - `gameOver`: `finishRun` (`clearRun` y `recordGame`) se ejecuta al principio, sin esperas, porque `onDefeat` ya esperó a las capturas.
  - `settleTurnSnap` no hace nada con `turnSnap = null`, y `autoSave` solo funciona en `aim`, así que nada pisa la foto de la derrota.
  - Durante la oferta no se puede salir al menú (QUIT solo en `aim`).
- **Punto 2**:
  - NEW GAME con una partida guardada (`TitleScene.js:216-218`): `recordGame` y `submitGame` se llaman una vez y después `clearRun`. `GameScene` arranca sin `resumeRun`, así que no se pasa por `finishRun`.
  - CONTINUE de una derrota con `cont` gastado: `onDefeat` → `gameOver` → `finishRun`, que se anota una sola vez (`gameRecorded`) y borra la partida. No hay forma de volver al título antes sin matar la app; si se mata, la partida sigue como derrota.
- **Punto 3, `ads.show()`** (plugin 8.4.2, leído en iOS y Android):
  - `Dismissed` solo se emite tras resolver la llamada, con premio o al cancelar. El listener se registra antes de `showRewardVideoAd`.
  - Si se cierra antes del premio, el plugin rechaza con `REWARDED_AD_CANCELLED` → `closed`, e ignora un premio que llegue después.
  - El listener se quita siempre en el `finally`.
  - Si `Dismissed` no llega nunca, se esperan 120 s con la oferta bloqueada. Con el código del plugin no se ve cómo puede pasar.
  - Si la app va a segundo plano durante el anuncio, el anuncio sigue y al volver termina con normalidad.
- **Punto 4**: en el build de producción la cadena `fakeads` no aparece. `fake` queda como `!1` (false), y `__ads` solo se asigna con `fs.fake`, que vale `null`. Ni el modo simulado ni `window.__ads` son accesibles.
- **Punto 5**:
  - Una partida antigua sin `ads`, `defeated`, `adSpells`, `clears` ni `combos` carga con `{max:0,pending:null,cont:false}`, `defeated:false` y todo a 0 o `[]`.
  - Valores manipulados descartados:
    - `ads`: `null`, `[]` o texto.
    - `max`: -1, NaN, Infinity y `'2'` pasan a 0; 1e9 pasa a 3; 2,9 pasa a 2.
    - `pending`: `__proto__`, `constructor`, `sombra` o un array pasan a `null`.
    - `cont` y `defeated` solo valen con `=== true`.
    - Un `__proto__` en el JSON no se cuela.
  - Un `adSpells` inflado solo da un `bestRunSpells` menor, que `bestStat` ignora.
