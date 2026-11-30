# Plan: nuevo tutorial (guía + consejos de la partida)

Encargo: «mejora el menú del tutorial, en todos los aspectos, gráficamente y la explicación».
Alcance: `src/scenes/GuideScene.js` (se reescribe), `src/scenes/tutorial.js`, `src/data/es.js`, un archivo nuevo de datos
(`src/data/guide.js`), uno nuevo de dibujos (`src/gfx/guideArt.js`), un test nuevo y, si hace falta, helpers de `src/gfx/ui.js`.
**No se toca** guardado (formato), física, equilibrio, `GameScene.js` (solo se leen sus propiedades desde `tutorial.js`) ni proyectos nativos.

---

## 0. Decisiones

1. **10 páginas cortas** en vez de 6 densas, en orden de aprendizaje (lo que el jugador encuentra antes, primero). Máximo 5 frases por página, cada frase de 1–2 líneas.
2. **Estilo oscuro y dorado** (como el HUD de la partida y el menú principal): tarjeta `drawGoldPanel`, títulos en oro, texto crema. Se abandona el panel blanco en la guía y en los consejos.
3. **Cada página tiene una ilustración animada hecha por código** con los mismos elementos que la partida (textura real de bloque `blockBgKey`, número de vida con `HP_FONT`, orbes `ball_*`, iconos `icon_*`, sprites reales de criaturas).
4. **Los números salen de los datos** (`config.js`, `BALL_TYPES`, `SPECIALS`, `SHINY_GAIN`…), nunca escritos a mano: si cambia el equilibrio, la guía no miente.
5. **Hechizos con visor interactivo**: 7 iconos; al tocar uno, una mini-animación enseña lo que hace, con interruptor NORMAL / MAX.
6. **Navegación sin vuelta circular**: `<` desactivado en la primera, `>` pasa a `OK` (vuelve al menú) en la última; puntos de página tocables; deslizar a izquierda/derecha.
7. **Consejos de la partida con el mismo estilo y vocabulario que la guía**, con un foco que señala el elemento del que hablan, 2 consejos nuevos (orbe especial y hechizos llenos) y como mucho 2 consejos por turno.
8. **Textos en un módulo de datos puro** (`src/data/guide.js`) para poder testear traducciones y longitudes sin Phaser.

---

## 1. Auditoría de lo que hay hoy

| Página / consejo | Problema |
|---|---|
| GOAL | El mini tablero está pensado para 360 de ancho (x 70–290): a 336 queda descentrado 12 px. Imagen estática; la flecha «← drag and release» apunta lejos del dedo. No explica rebotes ni desde dónde sale el siguiente lanzamiento. |
| BLOCKS | **Incorrecto**: «Extra orb +1 for the next turn»; el +1 es para el resto de la partida (`pendingBalls` se suma a `ballCount`). No dice que las bestias salen desde el turno 5 (`CREATURE_FROM_TURN`), ni qué son la silueta negra (nunca vista), la «!» roja (sin capturar) y los halos azul/morado (rareza). Del dios faltan: 3x2, captura más difícil, el turno del dios no sale otra fila. Dice «Legendary god»; en la partida se dice «god». |
| CAPTURE | Porcentajes correctos (salen de `BALL_TYPES`). Falta: el orbe elegido vale para todo el lanzamiento, las misiones también dan orbes, la bestia que huye volverá a salir. Cabecera «beast    god» alineada con espacios. |
| SPELLS | 7 filas con la descripción entera (normal + MAX) en 8 px gris sobre blanco: ilegible en el móvil. «2 at once = COMBO» sin decir cómo se hace (tocar para preparar). Falta: etiqueta FULL/LLENA, bestias y dioses dan más magia, con hechizo el ORO suma la mitad. Se confunde con el aviso «COMBO xN!» de bloques en un tiro, que no se explica en ningún sitio. |
| GOLD | «Many blocks in one shot» es vago (son más de 3). Falta: los dioses también salen dorados, cada dorada es una especie que aún no tienes en dorado, la etiqueta ACTIVE/ACTIVO, con hechizo suma la mitad. |
| CONTROLS | **Desactualizado**: velocidades «x1…x4» (hay x6 con 100 orbes y x8 con 200, mantener pulsado = x2, velocidad automática). «Pause, music, sound and grid» (hay vibración, velocidad auto y salir guarda la partida → CONTINUAR). Iconos de texto («FIR») que no son los del HUD. La línea de teclado sale también en el móvil. |
| No existe | Limpiar el tablero (+500 y orbe especial), Ataque vertical, «COMBO xN», partida guardada, colección, misiones, orígenes (empiezas con griego, nórdico y egipcio), títulos, acompañantes (solo cambian el aspecto del orbe común). |
| Técnico | `this.tweens.killAll()` al cambiar de página (mata también los tweens de los botones). Posiciones Y fijas: en iPhone alto queda un hueco abajo. Navegación circular, sin deslizar, sin transición; solo «1 / 6». |
| Consejos | `spell` no menciona MAX. `speed` no dice que mantener pulsado da x2. Nada sobre la barra LLENA ni sobre usar orbes rúnicos/divinos. No señalan el botón del que hablan. Panel blanco distinto de la guía. Se encadenan todos en el mismo turno. Al pulsar SKIP no se dice dónde volver a verlos. |

---

## 2. Orden de aprendizaje y contenido

Orden: lo básico (turno 1) → rondas (turno 2) → bestias y captura (turno 5) → orbes (primera huida) → hechizos (primera barra llena) → combinaciones → dioses (turno 8, aviso en el 6) → doradas (raras) → trucos → progreso fuera de la partida.

Formato de cada línea: inglés (clave en el código) / español (`es.js`). `{0}` = valor de los datos. Colores de línea: `body` crema `#e8dcc0`, `gold` `#ffe27a`, `cyan` `#4ce0e8`, `red` `#ff7a6a`, `green` `#7cf07c`, `violet` `#c8a8ff`, `soft` `#a89c80`.
Los títulos van en Press Start 2P y en mayúsculas: en español sin tilde (lo hace `t()`; si se hace `.toUpperCase()` en código, usar `upper()`).

### Página 1 · AIM & LAUNCH / APUNTA Y LANZA (icono `ball`)

Entradilla (gold, encima de la figura): `You are a hunter of beasts and gods.` / `Eres un cazador de bestias y dioses.`

Figura (alto 200): mini tablero de 7 columnas (celda 28, ancho 196, centrado) con 3 bloques de vida 3, 2 y 5, línea roja discontinua abajo y el lanzador en el centro. Bucle de 4 s:
1. Un «toque» (anillo blanco r=8 con punto, alfa 0.8) sale del lanzador y se arrastra arriba a la izquierda (600 ms). Aparece la línea de puntos (cada 8 px, blanca, alfa 0.9) hasta la pared, con un aro pequeño en el punto de choque (como en la partida). Rótulo junto al dedo: `drag & release` / `arrastra y suelta` (Press Start 8, `#a8b4cc`).
2. El toque desaparece y salen 3 orbes separados 150 ms que recorren un `Phaser.Curves.Path` con rebotes. Ruta en coordenadas de la figura (origen arriba a la izquierda, ancho 196 + márgenes; ajustar a la caja real): lanzador (98, 190) → pared izquierda (0, 121) → base del bloque de vida 3 (62, 78) → pared derecha (196, 172) → suelo (171, 190). Velocidad constante (`tweens.addCounter` 0→1 y `path.getPoint`). Al pasar por el bloque, su número baja 1 por orbe (3→0) y en 0 se rompe en 4 cuadraditos que caen.
3. Donde cae el último orbe queda el marcador semitransparente (`ball`, alfa 0.4) y el rótulo `next launch` / `próximo lanzamiento`. Pausa 800 ms y reinicio.

Frases:
1. `Drag on the board to aim. Release to launch.` / `Arrastra por el tablero para apuntar. Suelta para lanzar.`
2. `Your orbs bounce off walls and blocks.` / `Tus orbes rebotan en las paredes y en los bloques.`
3. `The dotted line shows where the first hit lands.` / `La línea de puntos marca dónde será el primer choque.`
4. `Next turn you launch from where the last orb landed.` / `El siguiente turno lanzas desde donde cayó el último orbe.`
5. (solo si `!MOBILE`, soft) `Keyboard: ← → to aim, SPACE to launch.` / `Teclado: ← → para apuntar, ESPACIO para lanzar.`

### Página 2 · ROUNDS / RONDAS (icono `icon_hour`)

Figura (alto 210): mini tablero de 7x6 (celda 28) con 2 filas de bloques, un `pickup` en una de ellas, línea roja y el lanzador con `x3` debajo. Bucle cada 1,6 s:
- Todos los bloques bajan una celda (300 ms, `Quad.easeOut`); entra una fila nueva arriba (alfa 0→1) con vida mayor que la anterior; sobre el lanzador flota `+1` verde y el contador pasa a `x4`, `x5`…
- Cuando un bloque queda justo encima de la línea roja, la línea parpadea 3 veces en rojo y aparece `DANGER!` (clave existente). Fundido y reinicio.

Frases:
1. `The number is the block HP. Each hit takes 1.` / `El número es la vida del bloque. Cada golpe quita 1.`
2. `Every round: +1 orb, and all blocks drop one row.` / `Cada ronda: +1 orbe y todos los bloques bajan una fila.`
3. `New rows get tougher as the turns go by.` / `Las filas nuevas son más duras con cada turno.`
4. (green) `Hit a +1 to keep one more orb for the whole run.` / `Dale a un +1 y tendrás un orbe más toda la partida.`
5. (red, clave existente) `If a block reaches the red line, the game is over.` / `Si un bloque llega a la línea roja, se acaba la partida.`

### Página 3 · BEASTS / BESTIAS (icono `newmark`)

Figura (alto 220), dos zonas:
- Arriba, 4 bloques de 48 en fila con el sprite real (`CREATURES[4]`) y rótulo debajo (bodyText tamaño 7, 2 líneas como mucho):
  silueta (sprite con `setTint(0x000000)`): `Never seen` / `Nunca vista` · con la «!» (`newmark`): `Not captured` / `Sin capturar` · halo azul `0x6aa8ff` alfa 0.38: `Uncommon` · halo morado `0xb070ff` alfa 0.5 con 2 motas que suben: `Rare` (claves existentes).
- Abajo, secuencia de captura en bucle (3 s): un orbe golpea un bloque de bestia con vida 1 → el bloque se rompe → la criatura queda sola, el `orb` (escala 3) se balancea ±18° tres veces → alterna en cada vuelta `CAPTURED!` / `¡CAPTURADA!` (verde, la criatura se encoge dentro del orbe) y `ESCAPED!` (clave existente, rojo, la criatura sale a saltitos por un lado).

Frases:
1. `From turn {0}, beasts hide in some blocks.` (`CREATURE_FROM_TURN`) / `Desde el turno {0} hay bestias en algunos bloques.`
2. `Break the block and your orb tries to capture it.` / `Rompe el bloque y tu orbe intentará capturarla.`
3. `If it fails, it escapes. It will show up again.` / `Si falla, huye. Ya volverá a salir.`
4. `Rarer beasts give more points.` / `Las más raras dan más puntos.`

### Página 4 · CAPTURE ORBS / ORBES DE CAPTURA (icono `ball_super`)

Figura (alto 200):
- Tabla de 4 filas × 3 columnas. Cabecera (Press Start 8, soft): `BEAST` / `BESTIA` y `GOD` / `DIOS` en columnas propias (sin alinear con espacios). Filas: icono `ball_normal`/`ball_super`/`ball_ultra` (escala 3) + `upper(tr(name))`, y los porcentajes de `BALL_TYPES[id].rates.normal` (verde) y `.legendary` (oro). Cuarta fila: `spark` + `GOLD` / `ORO` con 100% y 100%. La fila Rúnico se ilumina en bucle (rectángulo `0xffffff` alfa 0.08 que late).
- Debajo, maqueta de los dos botones de la barra inferior (`makeButton` con `GOLD_UI`, 64x40): orbe rúnico «2» y divino «1». Un toque (anillo) pulsa el rúnico cada 2 s y lo marca con `setSelected(true)`; al segundo toque se desmarca.

Frases:
1. `Common orbs never run out.` / `Los orbes comunes no se acaban.`
2. `Runic and Divine orbs capture better, but you have few.` / `Los rúnicos y divinos capturan mejor, pero tienes pocos.`
3. `Tap one at the bottom before launching. The whole shot uses it.` / `Toca uno abajo antes de lanzar. Se usa en todo el lanzamiento.`
4. (violet) `Get them by defeating gods, clearing the board and from missions.` / `Los ganas al derrotar dioses, limpiar el tablero y con misiones.`

### Página 5 · SPELLS / HECHIZOS (icono `icon_fuego`)

Figura (alto 230): **visor de hechizos**.
- Arriba, barra MAGIA de muestra (como `drawMeter` del HUD: marco `0x6a3e0c`, fondo `0x1e1838`, relleno `0x4ce0e8`) que se llena en 3 saltos con chispas `+4`, `+10`, `+40` (de `MAGIC_GAIN`) y, al llenarse, un orbe del color del elemento vuela al hueco seleccionado.
- Debajo, caja de demo de 5x4 celdas de 24 (ver §3.4) con, encima a la derecha, dos botones pequeños 56x22 `NORMAL` / `MAX` (el activo con `setSelected`).
- Debajo, fila de 7 botones cuadrados (`GOLD_UI`, ancho `(cw - 6*4) / 7`, alto 40) con `icon_<elemento>` escala 3. El seleccionado con `setSelected(true)`. Sin tocar, avanza solo cada 3,5 s; al primer toque deja de avanzar.
- Bajo la fila: nombre del hechizo (`upper(tr(sp.name))`, Press Start 8, color `ELEMENTS[type].light`) y su efecto (bodyText, crema): la parte antes de `MAX:` de `tr(sp.desc)` en modo NORMAL, la parte de después en modo MAX (en oro, precedida de `MAX: `).

Frases (debajo de todo):
1. (cyan) `Breaking blocks fills the MAGIC bar. Beasts and gods fill it more.` / `Romper bloques llena la barra de MAGIA. Bestias y dioses, más.`
2. `Full bar = a random spell. You can hold 2.` / `Barra llena = un hechizo al azar. Puedes guardar 2.`
3. (soft) `Tap a spell to see what it does.` / `Toca un hechizo para ver qué hace.`

### Página 6 · COMBO & MAX / COMBO Y MAX (icono `icon_electrico`)

Figura (alto 190), dos filas que se animan por turnos (2 s cada una):
- Fila A: botón hueco con `icon_fuego` + botón con `icon_electrico` (64x44, `GOLD_UI`); un toque marca los dos (`setSelected`) → flecha → banda partida (mitad `ELEMENTS.fuego.base`, mitad `ELEMENTS.electrico.base`) con `COMBO!` (clave existente) que entra con `Back.easeOut`.
- Fila B: dos botones con `icon_fuego` → se funden en uno ancho dorado con `FIREBALL MAX` (nombre traducido) → banda dorada con `MAX!` (clave existente), rayos girando detrás (4 rectángulos finos alfa 0.25 rotando).

Frases:
1. `Tap a spell before launching to use it on that shot.` / `Toca un hechizo antes de lanzar para usarlo en ese tiro.`
2. `Two different spells at once = COMBO: both effects.` / `Dos hechizos distintos a la vez = COMBO: los dos efectos.`
3. (gold) `Two equal spells at once = MAX: a much stronger version.` / `Dos iguales a la vez = MAX: una versión mucho más fuerte.`
4. `With 2 spells stored the bar shows FULL and stops.` / `Con 2 hechizos guardados la barra pone LLENA y se para.`
5. (soft) `Shots with a spell don't fill MAGIC.` / `Los tiros con hechizo no llenan la MAGIA.`

### Página 7 · GODS / DIOSES (icono `icon_crown`)

Figura (alto 220): mini tablero 7x6 (celda 32 si cabe, si no 28). Bucle de 5 s:
1. Franja roja en la fila superior que parpadea (alfa 0.3↔0.1) con `A GOD IN 2 TURNS` (clave existente); luego `A GOD COMES NEXT TURN!` (clave existente).
2. Los bloques bajan **2 filas**; el dios entra desde arriba (y −40 → su sitio, alfa 0→1): bloque 3x2 con `blockBgKey(scene, color, COLORS.gold, 3*cell, 2*cell)`, sprite de `LEGENDARIES[0]` y barra de vida (como en la partida), aura dorada que late.
3. Rótulo `x2 rows` / `x2 filas` junto a la flecha de bajada. Pausa y reinicio.

Frases:
1. `A god descends every {0} turns.` (`BOSS_EVERY`) / `Baja un dios cada {0} turnos.`
2. `You are warned 2 turns ahead.` / `Se avisa 2 turnos antes.`
3. `It takes 3x2 cells and everything drops 2 rows.` / `Ocupa 3x2 casillas y todo baja 2 filas.`
4. (violet) `Lots of HP. Defeat it to win a Runic or Divine orb.` / `Tiene mucha vida. Derrótalo y ganas un orbe rúnico o divino.`
5. `Gods are harder to capture: use your best orbs.` / `Los dioses cuestan más de capturar: usa tus mejores orbes.`

### Página 8 · GOLD BEASTS / BESTIAS DORADAS (icono `spark`)

Figura (alto 220):
- Arriba, la criatura dorada actual (como hoy: `CREATURES[9]` gold, brillo que late y 4 chispas).
- Debajo, medidor ORO de muestra (relleno `0xffd84a`) que sube por pasos, cada uno con su rótulo flotante a la derecha: `+{SHINY_GAIN.perKillOver3}` · `+{capture}` · `+{legendary}` · `+{clear}`. Al llenarse destella blanco, se ve gris dorado `0xa07c28` con `ACTIVE` (clave existente) y aparece en grande `{SHINY_BOOST_RATE}%`. Reinicio.

Frases:
1. `Any beast or god can be gold: {0} chance.` (`pct(SHINY_RATE)`) / `Cualquier bestia o dios puede salir dorado: {0}.`
2. (gold) `Gold ones are always captured!` / `¡Los dorados siempre se capturan!`
3. `Each gold is one you don't have in gold yet.` / `Cada dorado es uno que aún no tienes en dorado.`
4. `GOLD fills with: 4+ blocks in a shot, captures, gods, clearing the board.` / `El ORO se llena con: 4+ bloques de un tiro, capturas, dioses, limpiar el tablero.`
5. `Full = {0} gold chance for {1} turns.` (`pct(SHINY_BOOST_RATE)`, `SHINY_BOOST_TURNS`) / `Lleno = {0} de dorados durante {1} turnos.`

(«4+» porque suma con `shotKills > 3`.)

### Página 9 · PRO TIPS / TRUCOS (icono `icon_gear`)

Sin figura grande: rejilla de 8 tarjetas (2 columnas × 4 filas) dentro de la tarjeta principal. Cada tarjeta: panel `0x241c40` con borde `0x8a6a30` de 1 px, etiqueta arriba a la izquierda (Press Start 8, oro) y texto (bodyText tamaño 7, crema). Entrada escalonada (alfa 0→1, y +6→0, 60 ms entre tarjetas).

| Etiqueta | Texto EN | Texto ES |
|---|---|---|
| `HOLD` / `MANTEN` | `Hold the screen while orbs fly: x2 speed.` | `Mantén pulsada la pantalla mientras vuelan: x2.` |
| `x1.5` | `Speed button: up to x4. x6 with {0} orbs, x8 with {1}.` (de `SPEED_UNLOCKS`) | `Botón de velocidad: hasta x4. x6 con {0} orbes, x8 con {1}.` |
| `▼` | `Recall all your orbs at once.` | `Recoge todos tus orbes de golpe.` |
| `AUTO` | `If no orb can hit anything, they speed up alone.` | `Si ningún orbe puede dar en nada, aceleran solos.` |
| `CLEAR` / `LIMPIO` | `Clear the board: +500 and a special orb.` | `Limpia el tablero: +500 y un orbe especial.` |
| `COMBO x10` | `Break 10 or more blocks in one shot.` | `Rompe 10 bloques o más de un tiro.` |
| `VERTICAL` | `An orb stuck going straight up and down breaks its whole column.` | `Un orbe atrapado en vertical rompe toda su columna.` |
| `II` | `Quit any time: CONTINUE picks up the run.` | `Sal cuando quieras: CONTINUAR retoma la partida.` |

### Página 10 · PROGRESS / PROGRESO (icono `icon_stats`)

Figura (alto 150): 3 losetas en fila (panel `0x241c40`):
- `COLLECTION` (clave existente): `CREATURES[0]` normal y dorado lado a lado.
- `MISSIONS` (clave existente): barra fina de avance 3/5 y el globo rojo de «por recoger» con `1`.
- `COMPANIONS` / `ACOMPAÑANTES`: `avatarKey(scene, primerId, true)` (silueta) con «?» que late.

Frases:
1. `Captures fill your COLLECTION: {0} beings, also in gold.` (`CREATURES.length`) / `Las capturas llenan tu COLECCIÓN: {0} seres, también en dorado.`
2. `You start with Greek, Norse and Egyptian myths.` / `Empiezas con los mitos griegos, nórdicos y egipcios.`
3. `ORIGINS missions open new myths when a run ends.` / `Las misiones de ORÍGENES abren mitos nuevos al acabar la partida.`
4. `Other missions give titles and companions. Tap them to claim.` / `Las demás dan títulos y acompañantes. Tócalas para recogerlas.`
5. (soft) `A companion changes the look of your common orb.` / `Un acompañante cambia el aspecto de tu orbe común.`

Títulos nuevos de página (`es.js`): `AIM & LAUNCH`→`APUNTA Y LANZA`, `ROUNDS`→`RONDAS`, `BEASTS`→`BESTIAS`, `CAPTURE ORBS`→`ORBES DE CAPTURA`, `SPELLS` (existe), `COMBO & MAX`→`COMBO Y MAX`, `GODS`→`DIOSES` (nueva), `GOLD BEASTS`→`BESTIAS DORADAS`, `PRO TIPS`→`TRUCOS`, `PROGRESS`→`PROGRESO`.

---

## 3. Gráficos

### 3.1 Maqueta (base 336x640; `W` ≥ 336 y `H` ≥ 640)

- Fondo: `fullRect(COLORS.night)` + campo de estrellas (Graphics: 50 puntos de 1–2 px en `0x8090c0` alfa 0.3–0.8 por todo `FULL_H`, desde `y = -SAFE_TOP`) y 6 estrellas que titilan (tween de alfa 0.2↔1, 1,2–2 s, retraso aleatorio). Estático, fuera de la capa de página.
- Cabecera: icono de la página (escala 2) + título (Press Start 16, `COLORS.goldHex`, `setStroke('#3a1c04', 4)`) centrados en `y = 22`.
- Tarjeta: `drawGoldPanel(g, 8, 42, W - 16, cardH, 0x1a1430)` con `cardH = H - 42 - 100` (498 a 640 de alto).
- Contenido: ancho `cw = Math.min(W - 40, 340)`, centrado en `W / 2`. Pila vertical: entradilla opcional → figura (caja con fondo `COLORS.board`, borde 2 px `0x0c1020`, cuadrícula tenue `0x24304c` cada celda) → frases.
- Alto extra (iPhone alto): `extra = cardH - 498`. La figura crece `Math.min(60, extra / 2)` y el resto se reparte centrando la pila en la tarjeta. Las animaciones se colocan respecto a la caja, no a coordenadas absolutas.
- Frases: viñeta (rombo 4x4 del color de la línea) + `bodyText(…, 8, color, { align: 'left', wordWrap: { width: cw - 16 } })`; separación 8 px; la Y siguiente se calcula con `height` real del texto.
- Control de desbordes: tras dibujar una página, si el fondo del contenido pasa de `42 + cardH - 8`, con `DEBUG` se avisa por consola (`console.warn('guide overflow', id)`); el test de longitudes (§6) lo evita de antemano.

### 3.2 Pie: puntos y botones

- Puntos en `y = H - 84`: 10 cuadrados de 6x6 separados 10 px; el actual es una píldora dorada de 14x6 (tween de ancho 120 ms). Cada punto tiene una zona tocable de 18x28 que salta a esa página.
- Botones en `y = H - 40`, alto 40: `<` (60 de ancho, x = 38), `BACK` (140, centro), `>` (60, x = W − 38). Estilos: flechas `GOLD_UI`; BACK oscuro (`fill 0x161c34, border 0x8a6a30, textColor '#e8dcc0'`). En la última página `>` cambia a `OK` con estilo oro (`fill 0xffd84a, border 0x6a3e0c, textColor '#3a1c04'`) y vuelve al menú. En la primera `<` con `setEnabled(false)`.
- Exportar esos tres estilos desde `ui.js` como `BTN_GOLD`, `BTN_DARK`, `BTN_SOFT` (mismos valores que `GOLD_BTN`, `DARK_BTN`, `SOFT_BTN` de `TitleScene.js:19-21`; Title puede seguir con los suyos).

### 3.3 Animaciones y transición

- Cada página dibuja en su propio `Container`. Todos los tweens y temporizadores de la página se crean con dos helpers que los apuntan en listas: `this.tw(cfg)` y `this.after(ms, fn)` / `this.every(ms, fn)`. Al cambiar de página se hace `stop()`/`remove()` de lo apuntado y se destruye el contenedor. **Quitar `this.tweens.killAll()`.**
- Transición: la página saliente va a `x = -dir * 40`, alfa 0 (140 ms, `Cubic.easeIn`); la entrante empieza en `x = dir * 40`, alfa 0 y llega a 0/1 (180 ms, `Cubic.easeOut`). Mientras dura, `this.busy = true` ignora navegación. Las animaciones de la página empiezan al terminar la entrada.
- Movimiento sutil: periodos de 0,5–2 s, `Sine.easeInOut`, amplitudes de 1–4 px o alfa 0.2↔1. Nada que parpadee más rápido de 4 Hz.
- Sonido: `audio.play('click')` ya lo hace `makeButton`; al deslizar, llamar a `audio.play('click')` también.

### 3.4 Visor de hechizos (`src/gfx/guideArt.js`)

`spellDemo(scene, box, spellId, max, track)` dibuja en `box` una rejilla de 5x4 celdas de 24 con bloques fijos (vida 2–9, colores de bloque normales) y el lanzador abajo en el centro; `track` es el objeto con `tw/after` de la escena para que se limpie todo. Bucle: orbe sale (400 ms) → efecto (600 ms) → pausa (900 ms) → se restauran las vidas.

| Hechizo | NORMAL | MAX |
|---|---|---|
| `estallido` Fireball | Golpea un bloque central; él −1 y los 4 de los lados (cruz) destellan naranja y −1. | 3x3 completo + las 4 casillas a 2 en línea. Destello doble. |
| `torrente` Tidal Wave | Orbe grande (escala 1,5) atraviesa los 2 primeros bloques de una columna (−1 cada uno) y rebota en el 3.º. | Atraviesa 3. |
| `enredadera` Overgrowth | Contador de orbes `2 → 3` y salen 3 orbes. | `2 → 4`. |
| `arco` Chain Lightning | Al golpear, 2 rayos en zigzag (`0xfff07a`, 2 px) saltan a 2 bloques lejanos (−1). | 4 rayos de 3 px. |
| `escarcha` Ice Lance | El número baja de 2 en 2 (6→4), escarcha azul en el bloque. | De 3 en 3 (6→3). |
| `derrumbe` Stone Rain | Se marcan los 2 bloques de más vida y les caen `rock` (escala 2) que los rompen. | 3 bloques. |
| `sombra` Shadow Bounce | El orbe toca la línea del suelo, rebota con un aro morado y vuelve a subir una vez. | Igual + rótulo `+1 LIFE` (clave existente) en morado `#b494f0`. |

Separar normal/MAX: `const [base, maxPart] = tr(sp.desc).split(/\s*MAX:\s*/)`. Ajuste de traducción necesario: en `es.js`, Tidal Wave `MAX: 3` → `MAX: 3 bloques` (suelto se entiende mal). El test de §6 comprueba que las 7 descripciones se parten en 2 en los dos idiomas.

Otros dibujos compartidos que van en `guideArt.js`: `miniBoard(scene, x, y, cols, rows, cell)` (fondo, cuadrícula, línea roja discontinua `0xe05858`), `miniBlock(scene, x, y, w, h, fill, hp, { creature, shiny, border })` (usa `blockBgKey` + `blockBgOrigin` + `bitmapText(HP_FONT)` a escala de la celda), `touchRing(scene)` y `zigzag(g, x1, y1, x2, y2)`.

---

## 4. Navegación y detalles

- `<` / `>`, teclas ← →, ESC y BACK vuelven al menú. Sin vuelta circular (§0.6).
- Deslizar: en `pointerdown` de la escena se guarda `{x, y, t}`; en `pointerup`, si `|dx| > 50`, `|dx| > 1.5·|dy|` y duró < 600 ms, `go(dx < 0 ? 1 : -1)`. Los botones ya hacen `stopPropagation`, así que pulsar un botón no inicia un deslizamiento. En la página de hechizos los iconos son botones: no hay conflicto.
- `init(data)` mantiene `data.page`; además acepta `data.page` como id (`'spells'`) para poder abrir una página concreta en el futuro.
- Zona segura: `fitCamera` ya desplaza `SAFE_TOP`; todo se coloca entre `y = 0` y `y = H`, y solo el fondo usa `FULL_H`. El pie (`H - 84` … `H - 20`) queda por encima de la barra de inicio porque `H` ya descuenta `SAFE_BOTTOM`.
- Pantallas pequeñas: el mínimo lógico es 336x640 (config lo garantiza). Todo se diseña para ese tamaño; lo extra solo agranda la figura y centra. Comprobar con 360x640 y 393x852 (§7).
- Teclado: la frase de teclado solo con `!MOBILE`.

---

## 5. Consejos de la partida (`tutorial.js`)

### 5.1 Lista nueva (orden = prioridad dentro de un turno)

Ids existentes se mantienen (están en `save.tutorial.seen`); los nuevos son `orbs` y `full`. **No cambia el formato del guardado.**

| id | Cuándo | Título EN / ES | Texto EN / ES | Icono | Foco |
|---|---|---|---|---|---|
| `aim` | siempre | `AIM & SHOOT` (existe) | `Drag on the board to aim and release to launch. Orbs bounce off walls and blocks, then come back.` / `Arrastra por el tablero para apuntar y suelta para lanzar. Los orbes rebotan en paredes y bloques y luego vuelven.` | `ball` | lanzador (`launchX`, `LAUNCH_Y`, 40x24) |
| `danger` | igual que hoy | `DANGER!` (existe) | `If a block reaches the red line, the game is over. Break the lowest blocks first!` / `Si un bloque llega a la línea roja, se acaba la partida. ¡Rompe primero los de abajo!` | — (raya roja dibujada) | línea roja (`WALL_L`, `LAUNCH_Y − 4`, ancho del tablero, 8) |
| `drop` | `turn >= 2` | `EACH ROUND` (existe) | texto actual (sin cambios) | `icon_hour` | — |
| `god` | hay dios | `A GOD!` (existe) | `Gods take 3x2 cells and have lots of HP. Defeat one for a special orb and a chance to capture it.` / `Los dioses ocupan 3x2 casillas y tienen mucha vida. Derrota a uno: ganas un orbe especial y puedes capturarlo.` | `icon_crown` | bloque del dios |
| `gold` | hay dorado | `GOLD BEAST!` (existe) | texto actual | `spark` | bloque dorado |
| `beast` | hay bestia | `A BEAST!` (existe) | `Break a beast block and your orb tries to capture it. A red ! means it is not in your collection yet.` / `Rompe el bloque de una bestia y tu orbe intentará capturarla. Una ! roja indica que aún no está en tu colección.` | `newmark` | bloque de la bestia |
| `pickup` | hay +1 | `EXTRA ORB` (existe) | `Hit the +1 to keep one more orb for the rest of the run.` / `Dale al +1 y tendrás un orbe más el resto de la partida.` | `pickup` | el +1 |
| `escape` | huyó una | `IT ESCAPED` (existe) | `Captures can fail. Runic and Divine orbs (bottom right) capture more often.` / `Las capturas pueden fallar. Los orbes rúnicos y divinos (abajo a la derecha) capturan más.` | `orb` | botón rúnico |
| `orbs` **nuevo** | `ballInv.super + ballInv.ultra > 0` | `SPECIAL ORB` / `ORBE ESPECIAL` | `Tap a Runic or Divine orb before launching. The whole shot uses it and captures more often.` / `Toca un orbe rúnico o divino antes de lanzar. Se usa en todo el lanzamiento y captura más.` | `ball_super` | el botón con existencias |
| `spell` | `powers.length > 0` | `NEW SPELL` (existe) | `Tap it before launching to use it on that shot. Two different at once = COMBO. Two equal = MAX!` / `Tócalo antes de lanzar para usarlo en ese tiro. Dos distintos a la vez = COMBO. Dos iguales = ¡MAX!` | `icon_<elemento de powers[0]>` | `slotButtons[0]` |
| `full` **nuevo** | `powers.length >= MAX_POWERS` | `SPELLS FULL` / `HECHIZOS LLENOS` | `You hold 2 spells: the MAGIC bar stops until you use one.` / `Tienes 2 hechizos: la barra de MAGIA se para hasta que uses uno.` | `icon_<elemento>` | barra de magia (`meterGeom('magic')`, alto 10) |
| `speed` | `turn >= 4` | `SPEED` (existe) | `Tap the speed button to go faster. Hold the screen while orbs fly for x2.` / `Toca el botón de velocidad para ir más rápido. Mantén pulsada la pantalla mientras vuelan: x2.` | — (texto `x2`) | `speedBtn` |

Rectángulo de un bloque: `BOARD_X + blk.col * CELL`, `BOARD_TOP + blk.row * CELL`, `blk.w * CELL`, `blk.h * CELL`. De un botón: `btn.getBounds()`. Si el objetivo no existe en ese momento, el consejo se muestra sin foco.

### 5.2 Ventana del consejo

- Panel `drawGoldPanel` oscuro (`0x1a1430`), ancho `W − 48`; icono (escala 3) a la izquierda del título (Press Start 10, `#ffe27a`); texto `bodyText` crema `#e8dcc0`.
- Botones: `GOT IT` estilo oro (derecha), `SKIP TIPS` oscuro (izquierda). Traducción de `SKIP TIPS`: `OMITIR TODOS` (hoy `OMITIR`, ambiguo).
- **Foco**: el oscurecido (alfa 0.5) se dibuja como 4 rectángulos interactivos alrededor del objetivo (+6 px de margen), dejando el objetivo a la vista; marco dorado de 2 px que late (alfa 1↔0.4, 520 ms) y una flecha triangular dorada de 12 px entre panel y objetivo que se mueve 4 px (`Sine.easeInOut`, 450 ms). Los toques en el hueco llegan a la partida, pero `scene.paused = true` ya los ignora.
- Posición: si el centro del objetivo está en la mitad inferior de la pantalla, panel en `BOARD_TOP + CELL * 2.5`; si no, en `BOARD_TOP + CELL * 5.5`. Sin objetivo, como hoy.
- **Como mucho 2 consejos por turno**: en `checkTips`, encolar solo los 2 primeros que se cumplan; el resto espera al turno siguiente (se vuelven a evaluar).
- Al pulsar `SKIP TIPS`: `scene.showToast(tr('Tips off. You can read them in TUTORIAL.'), '#2a6aa8')` / `Consejos desactivados. Los tienes en el TUTORIAL.`
- La lógica (`wantsTip`, `markTip`, `skipTips`, el retraso de 60 ms al cerrar, `tipOpen`, `paused`) no cambia.

---

## 6. Pasos

1. **Datos de textos** — nuevo `src/data/guide.js` (sin Phaser): `GUIDE_PAGES` = `[{ id, title, icon, intro?, lines: [{ s, args?: () => [...], color, desktopOnly? }] }]` con las 10 páginas de §2 (los `args` leen `config.js`, `BALL_TYPES`, `SHINY_GAIN`, `CREATURES.length`…), `TRICKS` (las 8 tarjetas) y `TIP_TEXT = { id: { title, body } }` de §5.1.
2. **Traducciones** — `src/data/es.js`: añadir todas las claves nuevas de §2 y §5 (sección `// --- Guía` y `// --- Tutorial`); cambiar `SKIP TIPS` → `OMITIR TODOS` y la descripción MAX de Tidal Wave (`MAX: 3 bloques`); borrar las claves de la guía antigua que queden sin uso (antes, `grep` de cada una en `src/`; `CAPTURE`, `SPELLS`, `GOLD` se usan en otras pantallas y se quedan).
3. **Test** — nuevo `tests/guide.test.js`: (a) cada `title`, `intro`, `s`, tarjeta y texto de consejo tiene entrada en `ES`; (b) con `setLang('es')` y en inglés, cada línea rellenada mide ≤ 70 caracteres, cada tarjeta ≤ 60 y cada cuerpo de consejo ≤ 130; (c) cada página tiene ≤ 5 líneas; (d) `tr(sp.desc).split(/\s*MAX:\s*/)` da 2 partes no vacías para los 7 `SPECIALS` en los dos idiomas; (e) ids de `TIP_TEXT` sin repetir e incluyen los 10 ids antiguos.
4. **Estilos de botón** — `src/gfx/ui.js`: exportar `BTN_GOLD`, `BTN_DARK`, `BTN_SOFT` (§3.2). Nada más en ui.js.
5. **Dibujos** — nuevo `src/gfx/guideArt.js`: `miniBoard`, `miniBlock`, `touchRing`, `zigzag` y `spellDemo` (§3.4). Recibe un objeto `track` con `tw/after/every` para que la escena pueda limpiar.
6. **Esqueleto de GuideScene** — reescribir `src/scenes/GuideScene.js`: fondo con estrellas, cabecera, tarjeta, pie con puntos y botones (§3.1–3.2), helpers `tw/after/every/clearPage`, `go(d)` sin vuelta circular, `goTo(i)`, transición (§3.3), deslizar y teclado (§4), helper `bullets(lines, y)` y cálculo de figura/extra. Comprobar navegación con figuras vacías antes de seguir.
7. **Páginas 1–4** (aim, rounds, beasts, orbs) con sus figuras animadas.
8. **Páginas 5–6** (visor de hechizos y combo/MAX).
9. **Páginas 7–10** (dioses, doradas, trucos, progreso).
10. **Consejos** — `src/scenes/tutorial.js`: `TIPS` pasa a `[{ id, when, icon, target }]` y toma título/texto de `TIP_TEXT`; orden y 2 nuevos de §5.1; ventana nueva con foco y flecha (§5.2); tope de 2 por turno; aviso al omitir.
11. **CHANGELOG.md** — en *Unreleased*, sección «Tutorial y guía» con lo cambiado (páginas nuevas, visor de hechizos, navegación, consejos nuevos y foco).

Orden obligatorio: 1→2→3 (los tests fallan hasta que existan las claves), luego 4→5→6, y 7–10 en cualquier orden. 11 al final.

---

## 7. Cómo comprobarlo

1. `npm test`: pasan `i18n.test.js` (huecos `{n}`) y el nuevo `guide.test.js`.
2. `npm run dev` y abrir `http://localhost:5173/?debug` → TUTORIAL. En cada una de las 10 páginas:
   - nada se sale de la tarjeta, nada tapa el pie, y la consola no muestra `guide overflow`;
   - las animaciones se repiten bien y, tras ir y volver 20 veces rápido entre páginas, no se aceleran ni se duplican (señal de tweens sin limpiar). En consola: `__game.scene.getScene('guide').tweens.getTweens().length` no debe crecer;
   - `<` desactivado en la 1, `OK` en la 10, puntos tocables, ← → y ESC, deslizar con el ratón.
3. Tamaños (DevTools, modo dispositivo, recargar tras cambiar): 360x640, iPhone 14 Pro (393x852) con `?debug&safe=59,34`, y escritorio sin emulación (336x640). Pie por encima de la zona segura, figura más alta en el iPhone.
4. Español: en el menú, `LANGUAGE` → español, abrir TUTORIAL y repasar las 10 páginas (sin tildes en mayúsculas, sin cortes raros, visor de hechizos en NORMAL y MAX).
5. Consejos: en consola, `const s = __game.registry.get('save'); s.data.tutorial = { off: false, seen: [] }; s.write();` y empezar partida nueva:
   - turno 1: `aim` con foco en el lanzador; como mucho 2 consejos por turno;
   - `spell`/`full` con foco en el hueco y en la barra; `speed` con foco en el botón;
   - `?debug&gold` para ver antes `gold`; jugar hasta el turno 8 para `god`;
   - `SKIP TIPS` muestra el aviso y no vuelve a salir ningún consejo; al recargar siguen desactivados.
6. App: `npm run cap:sync` y probar en el simulador de iPhone (zona segura real y deslizar con el dedo).

---

## 8. Riesgos

- **Tweens que no se limpian** (fugas y animaciones aceleradas): todo tween/temporizador de página pasa por `tw/after/every`; nada de `killAll`.
- **Desbordes en español** (frases un 15–25 % más largas): el test de longitudes y el aviso con `DEBUG`.
- **API de Phaser 4**: `tweens.addCounter`, `Curves.Path.getPoint`, `bitmapText` y `getBounds` de contenedores existen, pero comprobar cada uno al usarlo por primera vez (si `getBounds` de un `makeButton` falla, calcular el rectángulo con `x, y` y el tamaño con que se creó).
- **Consejos nuevos en guardados existentes**: quien vio los antiguos sin omitirlos verá `orbs` y `full` una vez. Es lo buscado; no requiere migración.
- **`ball_normal` es el orbe del acompañante** (`setCommonOrb`): en la guía saldrá el orbe del jugador, que es correcto.

---

## 9. Para que decida David

1. **Botón «VOLVER A VER CONSEJOS»** en la última página de la guía: necesita un método `resetTips()` en `src/core/save.js` (pone `tutorial = { off: false, seen: [] }`, sin cambiar el formato). Queda fuera del alcance «nada de guardado»; recomiendo hacerlo.
2. **Abrir la guía desde la pausa** de la partida (con la partida en pausa debajo, `scene.launch`): toca `GameScene.js`. Recomiendo dejarlo para después.
