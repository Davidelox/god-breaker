# Changelog

Todos los cambios importantes de este proyecto se anotan aquí.
Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · Versiones: [SemVer](https://semver.org/lang/es/).

## [Unreleased]

### Ataque vertical en paredes y rebotes menos frenados
- Un orbe que tras golpear la esquina de un bloque sale ≥ 95 % vertical queda marcado (`cornerVertical`); la marca se conserva mientras cada rebote (bloque, techo, pared) lo deja ≥ 95 % vertical y se borra en cuanto uno lo deja por debajo. Si con la marca llega a una pared lateral yendo hacia ella, con un 75 % de probabilidad pasa a vertical recta (vx = 0) y su contador de rebotes verticales empieza en 0; el Ataque vertical llega cuando ha rebotado 4 o 5 veces en vertical (al azar 50/50, fijado al pasar a vertical; `wallVerticalAttackAt`/`verticalAttackDue`) en vez de los 6 normales, y si la columna está vacía reintenta en cada rebote (una vez por orbe). Los tiros apuntados casi rectos desde el lanzador no cuentan. `isNearVertical`/`wallVerticalLock` en `src/core/wallVertical.js`, constantes `WALL_VERTICAL_MIN`/`WALL_VERTICAL_CHANCE`. La regla de 6 rebotes y el 2 % de esquina en vertical recta siguen igual. `BOUNCE_SLOW` 0,55 → 0,8: menos aceleración visual tras el rebote.

### Cabecera del menú principal nueva
- Se quita la placa de mármol: la «O» de «GOD» es el orbe dorado agrietado del icono con su corona de rayos girando, trozos que salen despedidos y destellos, entre laureles dorados. «G» y «D» doradas con borde oscuro; «BREAKER» claro con borde dorado. G + orbe + D tienen huecos iguales (10 px) y quedan centrados con «BREAKER»; el disco del orbe alineado con las letras (±0,5 px). Texturas creadas una sola vez (`src/gfx/titleLogo.js`, `logoTexture` en `TitleScene.js`) y solo 6 tweens en bucle. La versión pasa a una línea pequeña bajo TUTORIAL.
- Letras nítidas: antes se dibujaban con `strokeText`/`fillText` y salían con antialias (≈17 % de píxeles con alfa parcial y ~200 colores por letra). Ahora `logoTexture` binariza la fuente pixel (tamaños múltiplos de 8) y saca contorno, aro y sombra por dilatación: 0 píxeles con alfa parcial y 11 colores. «BREAKER» pasa de 20 a 24 px (múltiplo de 8) con separación 3.

### Equilibrio: dificultad (auditoría 2, `docs/auditoria-equilibrio-2.md`)
- `HP_PER_TURN` 1,3 → 1,2 y `BOSS_HP` `20 + 8t` → `12 + 6t` (`src/config.js`): quita el muro del primer dios (turno 8) y suaviza la subida de vida. Mediana del turno final con el mismo bot y semillas: casual 26 → 33, expert 58 → 81. No se toca `HP_RAMP`, la velocidad de progreso ni los objetivos.
- Interno, sin aviso al jugador: factor de dificultad por partida, uniforme en [1 − `DIFFICULTY_SWING`, 1 + `DIFFICULTY_SWING`] (0,45; 0 lo apaga), que multiplica `HP_PER_TURN` (`GameScene.difficulty`). Se sortea en la partida nueva y se guarda como `diff` en la partida a medias (`src/core/run.js`, sin subir `RUN_VERSION`; falta → 1, acotado al rango): continuar o seguir tras perder no lo repite. Resultados en `docs/auditoria-equilibrio-3.md`.
- `tools/sim`: `CDP_PORT` (varios Chrome en paralelo), `resume` y `from`/`to` (trozo de las semillas) en el trabajo JSON y reintento si la página se recarga.

### Menús y botones (pulido antes de publicar)
- Menú principal: BORRAR PROGRESO pasa a Ajustes (rojo, con la misma confirmación de dos pasos). RANKINGS (Game Center) sale en el menú junto a ESTADÍSTICAS, solo en la app de iOS; fuera de iOS, ESTADÍSTICAS ocupa toda la fila y deja de salir en la pantalla de estadísticas. Columna de botones de 240 px: JUGAR/CONTINUAR (oro), NUEVA PARTIDA (suave, solo con partida guardada), rejilla 2×2 oscura, fila de ajustes y TUTORIAL abajo, centrado.
- Idioma por defecto: en una instalación nueva (sin guardado) se usa el del dispositivo (español si `navigator.language` empieza por `es`, si no inglés); con guardado se respeta la elección. Sin cambiar el formato del guardado. `deviceLang()` en `i18n.js`, aplicado en `BootScene.js`.
- Botones unificados: Colección y Misiones usan el estilo oscuro dorado (antes blanco); avisos de nueva partida y de borrar con panel oscuro; detalle de la Colección oscuro; alto mínimo 34 en filas de abajo, BACK/CLOSE de 150×34, `<`/`>` y filtros de 30; zona táctil mínima de 36 px (`MIN_HIT` en `ui.js`; `hit` para filas pegadas). SHOW GOLD queda marcado mientras está activo.
- Mayúsculas en español sin tilde de vocal (`capsText()` en `i18n.js`, aplicado en `text()` y `setLabel()`): a 8 px la fuente pixel dibuja «RéCORD» y «COLECCIóN» casi como minúsculas; la Ñ y los signos ¡ ¿ se quedan. Igual en todo el juego. «RANKINGS» en español pasa a «RANKING» y «NUEVA PARTIDA» a una sola línea.
- La entrada animada del logo (fundidos y caída de «GOD») solo ocurre la primera vez que se abre el menú; al volver de Misiones o cambiar de idioma ya está puesto (se acabó el parpadeo).
- Menú principal reordenado: se quita el recuadro de RÉCORD y COLECCIÓN x/600 (esos datos ya salen en Estadísticas y Colección). El botón de ACOMPAÑANTES pasa a ser un botón de 240 px bajo el título (orbe y retrato a la izquierda, con la «?» si no hay ninguno), y todos los grupos se reparten con huecos iguales. Los avisos de guardado nuevo/dañado van en una banda arriba, ajustada al ancho, y ya no tapan la fila de iconos. Se borra el texto huérfano «COLLECTION {0}/{1}» de `es.js`.
- «Capture beasts to show them here» ya no se pega al botón del título (silueta más pequeña y textos más arriba y por encima).

### Preparación de la 1.0 (iPhone, sin anuncios)
- Anuncios fuera del build: se quitan `src/core/ads.js` y sus tests, el botón MAX AL AZAR, la oferta de continuar, AD PRIVACY, la línea de la guía, `ADS_*`/`FAKE_ADS`/`CONTINUE_CHANCE` y el plugin `@capacitor-community/admob`; la derrota va directa a `gameOver()` (se sigue guardando como `defeated`). `run.js` y `MAX_AD_USES` no cambian. Copias y patch en `archive/anuncios/` (con `LEEME.md`; no se empaqueta).
- iOS: sin claves de AdMob en `Info.plist`, `Package.swift` y `Package.resolved` solo con Capacitor; Android sin meta-data ni `AD_ID`. `PrivacyInfo.xcprivacy` (UserDefaults, CA92.1, sin tracking), `ITSAppUsesNonExemptEncryption = false`, solo iPhone (`TARGETED_DEVICE_FAMILY = 1`, sin orientaciones de iPad), barra de estado clara (`UIStatusBarStyleLightContent`).
- Pantalla de carga propia: fondo `#0c1020` con el orbe dorado (`scripts/make-splash.mjs`), sin la «X» de Capacitor.
- Ajustes: botones PRIVACY y SUPPORT (solo si hay URL en `PRIVACY_URL`/`SUPPORT_URL` de `config.js`; abren con `window.open`) y CREDITS (Phaser y fuentes OFL).
- README: Game Center sin sandbox, anuncios aparcados y resumen «Publicar 1.0».

### Anuncios voluntarios con recompensa (solo en la app, ids de PRUEBA)
- Plugin `@capacitor-community/admob` 8.4.2 (versión exacta) y capa `src/core/ads.js` (misma forma que `gameServices.js`: en navegador no hace nada, nunca lanza; silencia el audio con `audio.hold()`/`release()` mientras se ve el anuncio). Ids en un solo sitio (`ADS_CONFIG` y `ADS_ENABLED` en `config.js`): solo los de prueba de Google, también el ID de app en `Info.plist` y `AndroidManifest.xml`/`strings.xml`.
- Consentimiento UMP la primera vez que se pulsa un botón de anuncio; botón PRIVACIDAD DE ANUNCIOS en Ajustes cuando el SDK lo pide. Sin ventana ATT.
- MAX aleatorio por anuncio: botón «RANDOM MAX n/3» (hasta 3 por partida, al apuntar; gris con aviso si no hay anuncio). Al ver el anuncio entero se sortea uno de 6 hechizos (sin Shadow Bounce), se enseña cuál ha tocado y sale solo en el siguiente lanzamiento (no usa los huecos). Si se cierra antes no hay premio ni baja el contador. Ese disparo no suma a `powersUsed` ni `maxBossKills`, y la partida deja de valer para «sin hechizos»; puntuación y clasificaciones sin cambios.
- Continuar al perder: el cartel dice «50 % de posibilidades» antes del anuncio; la tirada se hace después. Si sale bien desaparecen las 3 filas de abajo (sin puntos ni capturas); si no, aviso «NO HA FUNCIONADO» y derrota normal. Uno por partida. La derrota pasa por `onDefeat()` y `finishRun()` se hace ya dentro de `gameOver()`.
- Partida a medias (`run.js`): campo `ads: { max, pending, cont }` con valores por defecto, sin subir `RUN_VERSION` ni tocar `save.js`: salir al menú no reinicia el contador, el hechizo sorteado ni el continuar.
- Modo simulado solo con `?debug&fakeads` en el navegador (`__ads.fake = 'watch' | 'closed' | 'offline'`). Una línea nueva en el tutorial. Tests: `tests/ads.test.js` y casos nuevos en `tests/run.test.js`.
- Revisión de los anuncios: al perder, la partida se guarda como derrotada (`defeated: true`, con `cont`) en `onDefeat`/`showContinueOffer`; matar la app en la oferta, el anuncio o «IT DID NOT WORK» ya no permite repetir el turno ni otro continuar, y al volver se va directo a la derrota (sin `autoSave`). `sanitizeRun` conserva `defeated`. NEW GAME ya anotaba la partida abandonada, ahora también la derrotada. `ads.show()` espera al evento `Dismissed` (con límite de 120 s) antes de soltar el audio. `FAKE_ADS` solo en `npm run dev`. Los 2 hechizos de un MAX de anuncio no cuentan en «Spells cast in a game» (`runStats.adSpells`).
- Segunda revisión de los anuncios: la derrota se guarda (`defeated`) en el momento de detectarla, no 250 ms después; al ganar la tirada de continuar se guarda ya la partida sin las filas de abajo y sin `defeated` (`reviveRun` en `run.js`), así matar la app antes de `revive` no pierde el premio; al volver a una derrota guardada se espera a los anuncios 3 s como mucho (`withTimeout`), nada si el continuar ya está gastado, y sin segunda carga.

### Tutorial y guía
- La guía (TUTORIAL) se rehace en 10 páginas cortas con estilo oscuro y dorado, en orden de aprendizaje: apunta y lanza, rondas, bestias, orbes de captura, hechizos, combo y MAX, dioses, bestias doradas, trucos y progreso. Cada una lleva una figura animada hecha con los mismos bloques, orbes e iconos de la partida; los números salen de los datos del juego.
- Visor de hechizos: toca cada uno de los 7 para ver una mini animación de lo que hace, en NORMAL y en MAX.
- Navegación sin vuelta circular: `<` desactivado en la primera, `OK` en la última, puntos de página tocables, deslizar a los lados y teclado. Transición entre páginas sin cortar las animaciones de los botones.
- Se corrige el texto de «orbe extra +1» (vale el resto de la partida) y se añaden bestias (desde el turno 5), silueta/«!»/rareza, captura, doradas, limpiar el tablero, ataque vertical y velocidades x6/x8.
- Botón VOLVER A VER CONSEJOS en la última página (`resetTips()` en `save.js`, sin cambiar el formato del guardado).
- Consejos de la partida con el mismo estilo, un foco con flecha que señala el elemento del que hablan, como mucho 2 por turno, 2 consejos nuevos (orbe especial y hechizos llenos) y aviso al omitirlos. Textos en `src/data/guide.js`; dibujos en `src/gfx/guideArt.js`.
- «SKIP TIPS» pasa a «OMITIR TODOS» y Maremoto MAX dice «3 bloques». Test nuevo `tests/guide.test.js` (traducciones, longitudes y partido NORMAL/MAX de los hechizos).

### Correcciones de la revisión (bugs y visual)
- Una captura lograda se registra al romper el bloque (colección, partida guardada, puntos y Game Center), no al acabar la animación: ya no se pierde si se sale o iOS cierra la app en ese segundo.
- QUIT TO MENU solo aparece al apuntar; a mitad de lanzamiento la pausa solo ofrece RESUME (ya no se puede repetir el turno).
- Cerrar la app o pulsar atrás en Android a mitad de lanzamiento ya no duplica capturas, ni deja reintentar a un dios que escapó, ni deshace una derrota: la partida guardada se pone al día al resolver cada captura y la derrota se anota al detectarla.
- El medidor de oro vuelve a guardarse al capturar.
- Al continuar tras una captura hecha a mitad de lanzamiento, sus puntos ya cuentan en la puntuación.
- El modo solo lectura también protege la partida a medias (`godbreaker.run`): sin CONTINUE, y NEW GAME juega sin escribir nada. Game Center tampoco recibe datos en ese modo.
- Continuar una partida conserva los tableros limpios y las combinaciones.
- Un guardado de una versión más nueva se abre en solo lectura (no se escribe nada y se avisa de que hay que actualizar la app). La copia `.corrupt` de un guardado dañado también va a Preferences.
- La micropausa frena también el lanzador (×0,15): los orbes ya no se amontonan.
- El audio de iOS se reanuda tras una llamada o Siri (estado `interrupted`).
- Textos en mayúsculas en español con su tilde y la Ñ (la fuente pixel sí las tiene).
- Visual: el panel de orígenes nuevos ajusta el texto largo; los avisos van bajo la greca, en la fila vacía; MAGIA/ORO sin texto desbordado ni pegado; el cartel de fin de partida no tapa el HUD ni las barras y los bloques caídos no pasan sobre ellas; MENÚ y REINTENTAR responden al primer toque con el panel de orígenes abierto; Colección con márgenes laterales, contador sin tapar el sprite y marcos neutros en orígenes bloqueados.
- Temblor visual de los orbes (`ORB_TREMOR` en `config.js`, 0 lo apaga): solo mueve el dibujo y la estela ~1 px con ruido lento; la física no cambia.

### Clasificaciones (Game Center, solo app de iOS)
- Plugin local en Swift (`GameServicesPlugin.swift`) y capa `src/core/gameServices.js`: sesión silenciosa de Game Center al arrancar, envío al terminar la partida a las clasificaciones de puntuación, puntuación semanal y turno máximo, y de bestias distintas al capturar una nueva. Al iniciar sesión se suben los récords anteriores (solo a las clásicas, nunca a la semanal).
- Botón RANKINGS en ESTADÍSTICAS (solo en la app de iOS) que abre el panel de Game Center. En navegador y Android no hace nada.
- No se envía si el guardado se recuperó dañado ni si la puntuación supera 50.000 puntos por turno.
- Nuevo `App.entitlements` con la capacidad de Game Center.

### Sensación de impacto
- Cada bloque roto en el mismo lanzamiento suena un poco más agudo, subiendo por una escala pentatónica (hasta 2 octavas).
- Avisos de combo al romper 10, 25, 50, 100 y 200 bloques en un lanzamiento: «COMBO xN!» grande que entra de golpe, con chispas, sacudida, vibración y arpegio. Cada nivel tiene su color.
- Micropausa al romper una criatura (más larga cuanto más rara): las bolas van a cámara lenta un instante. Con muchos orbes no se acumula.
- El lanzador se aplasta y recupera al disparar cada orbe.
- La puntuación da un pequeño salto cada vez que sube.

### App móvil
- El juego ya se puede instalar como app en iPhone y Android con Capacitor (`npm run ios`, `npm run android`). Solo en vertical.
- En la app, el progreso se guarda también en el almacenamiento del sistema: no se pierde aunque iOS borre los datos de la vista web.
- En la app, la vibración usa el motor háptico del móvil (toques suaves, medios y fuertes), también en iPhone.

### Menú principal
- Música y sonido son botones con su símbolo (nota y altavoz): apagados se ven oscuros, con el icono atenuado y una raya roja. También en la pausa de la partida.
- Nuevo botón de ajustes (tuerca) con lo que se puede cambiar en la partida: vibración, cuadrícula y velocidad automática.
- La última fila reúne música, sonido, ajustes e idioma; donde estaban música y sonido va el nuevo botón ESTADÍSTICAS.
- Pantalla de estadísticas con dos pestañas: récords (puntuación más alta, turno más alto y sin hechizos, bloques destruidos y capturas en un solo lanzamiento, y en una partida: bloques y criaturas destruidos, capturas, dioses destruidos y capturados, hechizos lanzados, limpiezas y combinaciones) y totales (partidas, capturas, bestias distintas, capturas doradas (x/600), dioses distintos, dioses derrotados y con MAX, tableros limpiados, hechizos, ataques verticales, misiones, orígenes, títulos y acompañantes).

### Interfaz
- En el selector de acompañantes, cada retrato lleva una muestra de su orbe flotando en la esquina inferior derecha (en sombra si aún está bloqueado).
- Corregido: la interrogación del recuadro de acompañantes desaparecía al volver al menú principal desde otra pantalla.
- Las mascotas pasan a llamarse «acompañantes». Las bloqueadas se ven como una silueta negra y, mientras no tengas ninguno, su recuadro del menú principal muestra una interrogación.
- Los bocadillos se cierran al tocarlos y también al salir del menú en el que se abrieron.
- Botones más claros al pulsarlos y al marcarlos (hechizos, tipo de orbe…): el pulsado se hunde y se oscurece, y el marcado se aclara, gana un borde dorado grueso con esquinas brillantes y un aura que late.
- Las explicaciones salen en un bocadillo junto a la opción pulsada (encima, o debajo si no cabe), con un pico que la señala. Solo hay uno a la vez, así que ya no se superponen. Se usa en los selectores de título y de mascota, al marcar un hechizo y al recoger una misión.
- Los títulos de misión que no caben en una línea pasan a dos sin salirse del recuadro. Todas las barras de avance miden lo mismo, son finas y llevan el avance a su derecha en corto (3.5K/75K). Ya no se muestra «Recompensa: ???»: al completar la misión la barra se ensancha y la recompensa aparece escrita dentro, con su color (título en dorado, acompañante en violeta, origen con el color de su mitología). Las que faltan por recoger muestran «¡Recoger!» en una barra verde.
- Ratón con nariz rosa y delfín rediseñado: más robusto y arqueado, con aletas.

### Misiones de orígenes
- Nuevo camino, que alterna habilidad (turno en una partida) y constancia (capturas acumuladas): Celta (captura 50 bestias), Eslava (turno 50), Ibérica (200 bestias), Europea (turno 75), Japonesa (captura 30 dioses), Asia oriental (turno 100), Indomalaya (300 bestias distintas), Oriente Medio (turno 125), Americana (500 bestias), Africana (captura 100 dioses) y Oceánica (turno 150).
- Nuevo tipo de misión, «Captura N dioses»: cuenta todas las capturas de dioses, también las repetidas.

### Misiones especiales (antes «Progreso»)
- Cada mascota tiene su propio color (mono blanco marfil, dragón naranja brillante, conejo rosa, caballo carmesí, tortuga lima…) y el símbolo de su orbe va del color de sus ojos.
- Nuevas mascotas: Serpiente rúnica, por hacer 50 ataques verticales, y Dios ratón, por llegar al turno 100 en una partida sin lanzar hechizos (nuevas estadísticas: ataques verticales y récord de turno sin magia).
- Nueva mascota: Araña inmortal, por destruir 45 bloques en un lanzamiento (nueva estadística: récord de bloques en un tiro).
- Retratos nuevos de las 16 mascotas, como en una pantalla de selección de personaje: primer plano de perfil con la cabeza alta, en sombra con luz de contra, halo detrás de la cabeza y los ojos brillando. Cada una tiene su paleta, su color de ojos y su detalle propio: crin de fuego del caballo, astas espectrales del ciervo, corona de la ballena, cuernos y púas del dragón, diadema del mono, medallón del perro, la Osa Mayor en el pecho del oso, concha de galaxia de la tortuga…
- Puntos en una partida: 75.000 (Perro solar), 125.000 (Gato lunar) y 150.000 (Conejo estelar).
- Turno: 125 (Zorro celestial), 175 (Lobo de escarcha) y 205 (Elefante cósmico).
- Derrota dioses en un lanzamiento con un hechizo MAX: 20 (Mono divino), 40 (Búho sagrado) y 100 (Ciervo espectral).
- Limpia el tablero en una partida: 5 veces (Ballena imperial) y 10 veces (Delfín de cristal). En total: 100 veces (Tiburón fantasmal).
- Lanza 15 combinaciones distintas (2 hechizos diferentes a la vez) en una partida (Tortuga galáctica) y lanza 300 hechizos (Caballo ígneo).
- Captura 3 seres en un mismo lanzamiento (Osa Mayor).
- Captura 3 dioses seguidos con un orbe rúnico o divino (Dragón áureo). Un dios que escapa o se captura con el orbe común corta la racha, que se mantiene entre partidas.
- 16 mascotas, con nombres y colores nuevos.
- Nuevas estadísticas guardadas para estas misiones: dioses derrotados con MAX, racha de dioses y los récords de limpiezas y combinaciones por partida y de capturas en un mismo tiro.

### Misiones de captura
- Las recompensas de las misiones están ocultas («Recompensa: ???») hasta que las recoges: es sorpresa. Los orígenes se ven al abrirse.
- La pestaña «Progreso» pasa a llamarse «Especiales».
- Capturas: 50 (Cazador novato), 150 (Mercenario blasfemo), 350 (Domador de bestias), 600 (Terror mitológico) y 800 (El Coleccionista).
- Bestias distintas: 50 (Explorador), 125 (Erudito), 300 (Ocultista), 500 (Mitólogo) y la colección completa (Guardián de mitos).
- Dioses: 60 dioses distintos (Traidor sin templo) y los 119 (Destructor de dioses).
- Doradas: 200 (Duende), 400 (Tesorero) y las 600 (Millonario).
- Títulos renombrados: Dios dragón (Asia oriental) y Dueño de genios (Oriente Medio).
- Las doradas solo cuentan en sus misiones: no suman en las de capturas totales, ni en las de orígenes «Captura N bestias» y «Captura N dioses».
- Cada dorada es nueva: cuando un bloque sale dorado, la especie se elige entre las que aún no tienes en dorado (del mismo tipo y, si se puede, de la misma rareza). Una dorada capturada no vuelve a salir.
- Misiones por recoger: el premio va en la segunda línea y «¡Recoger!» junto a la barra, para que los títulos largos quepan en la fila.

### Equilibrio
- Chain Lightning: cada golpe salta a 2 bloques al azar (MAX: 4). Al golpear a un dios solo salta a 1.
- Nueva velocidad x8, que aparece en el botón a partir de 200 orbes. Si estaba elegida y faltan orbes, se juega a la mayor velocidad permitida.
- Desde el 4.º dios (turno 32), la vida de las filas nuevas crece poco a poco y cada vez algo más rápido: +4 % en el turno 50, +13 % en el 70 y +28 % en el 100. Los dioses no cambian.

### Equilibrio de hechizos
- Chain Lightning: cada golpe salta a 3 bloques al azar (antes 4); MAX: 5 (antes 6).
- Fireball: solo daña los bloques de los lados (arriba, abajo, izquierda y derecha), sin diagonales. MAX: el cuadrado de 3x3 con diagonales y una casilla más en vertical y horizontal.
- Shadow Bounce MAX: al gastar la vida extra se pierde el 20 % de los orbes (redondeando hacia arriba; siempre queda al menos 1).

### Velocidad
- Nueva velocidad x6, que solo aparece en el botón a partir de 100 orbes. Si estaba elegida y se tienen menos, se juega a x4.
- Con 100 orbes o más salen más juntos (a un 60 % de la separación normal), para que los turnos no se alarguen.

### Hechizos y barras
- Las barras de magia y oro suben con suavidad. Lo que acaba de llegar se marca en blanco hasta que el relleno lo alcanza, un brillo recorre la barra y la punta se ilumina. La barra da un pequeño salto con cada partícula, late cuando está casi llena y se vacía con rapidez tras llenarse.
- Hechizo nuevo: el hueco espera vacío hasta que la barra se llena. Entonces sale un orbe del color del elemento con su icono, vuela en arco hasta el hueco y, al llegar, el botón da un salto con una onda y una explosión de chispas, y aparece el nombre del hechizo. Con dos hechizos iguales aparece «¡MAX LISTO!».
- Dos hechizos iguales ya no se juntan solos: cada uno se puede lanzar por separado. El botón MAX aparece solo al marcar los dos.

### Efectos
- Las barras de magia y oro se llenan con partículas: al romper bloques, capturar o derrotar dioses salen chispas (azules o doradas) que dan una curva y vuelan hasta la punta de su barra, que sube según van llegando. Al llenarse, la barra destella en blanco antes de vaciarse.
- Los cambios de clima ya no se anuncian con un aviso (ni en el tutorial ni en la guía): son solo ambiente y no afectan al juego.
- Sistema de partículas propio (dos capas, una normal y otra con brillo aditivo, dibujadas de una vez por fotograma; tope de 700 partículas).
- Los bloques se rompen en trozos de su color que saltan y caen con gravedad, con chispas brillantes y un pequeño temblor.
- Todas las ráfagas de los hechizos (fuego que sube, agua, hielo, rayos, rocas…) usan partículas brillantes.
- Los orbes llevan un halo luminoso de tres capas y sueltan chispas al golpear un bloque.
- Captura: partículas doradas que se juntan en la criatura antes de que el orbe intente atraparla.

### Interfaz de la partida
- Menú superior con panel dorado (marco de oro, remaches y fondo oscuro) e iconos: corona para los puntos, reloj de arena para el turno y orbe para las capturas.
- Botones de abajo con el mismo estilo dorado: los hechizos muestran el icono de su elemento (llama, gota, hoja, rayo, copo, roca, luna), los orbes Rúnico y Divino su dibujo y cuántos quedan, y la bajada rápida va a juego. Al seleccionarlos, el borde se vuelve blanco.
- Medidores de magia y oro con marco, tapas doradas y reflejo de luz.

### Criaturas
- Generador de sprites mejorado para las 600 criaturas: se dibujan al triple de resolución (antes al doble), con más detalle, borde de luz arriba, sombra abajo y algo más de color.
- Animación de reposo para todas: respiran (se estiran un poco y flotan) y las que tienen cara parpadean de vez en cuando.
- Halo según la rareza alrededor del bloque: azul en las poco comunes y morado en las raras, que además sueltan motas de luz.
- Las bestias también pueden tener diseño a mano (src/gfx/beasts.js, 40x48 px como los dioses) con animación de reposo fotograma a fotograma en su bloque; las que lo tienen ya no usan el sprite generado.
- Diseños a mano (tanda 11 de bestias: las 8 africanas y las 6 oceánicas). Tokoloshe (junto a la cama sobre ladrillos), Kongamato (reptil volador sobre el río), Impundulu (ave del rayo), Abada (unicornio pequeño con cola de jabalí), Sasabonsam (alas de murciélago y dientes de hierro), Grootslang (elefante-serpiente en su cueva de diamantes), Mokele-mbembe (cuello larguísimo sobre el pantano), Ninki Nanka (cresta de espejo), Menehune (construye con piedras), Hakawai (cae en picado de noche), Patupaiarehe (toca la flauta entre la niebla), Bunyip (ruge desde la charca), Pouakai (el águila gigante) y Yowie (entre eucaliptos). Con esta tanda, las 481 bestias tienen diseño propio.
- Diseños a mano (tanda 10 de bestias: las 52 americanas). Algunas: Iara (sirena del Amazonas que canta), Boto (hombre de blanco junto a un delfín rosado que salta), Pincoya (baila en la playa con una perla), Millalobo (rey del mar con corona), Camahueto (ternero verde de cuerno dorado que rompe rocas), Alux (entre el maíz con su ofrenda), Pukwudgie (orejas largas, arco y flechas), Pombero (silba como los pájaros), Saci (una pierna, gorro rojo, pipa y remolino), Tlaloque (rompe su cántaro y llueve), Keelut y Qiqirn (perros sin pelo), Mahaha (sonrisa helada), Tupilaq (monstruo tallado en hueso), Qalupalik (bajo el hielo), Akhlut (lobo-orca), Nanurluk (oso polar gigante), Ijiraq (astas de caribú), Luz mala (sobre la pampa), La Llorona (grita junto al río), Silbón (sombrero y saco de huesos), Teju Jagua (lagarto de tres cabezas de perro), Boitatá (serpiente de fuego), Cherufe (gigante de lava), Mishipeshu (pantera con cuernos y púas), Ahuizotl (mano en la punta de la cola), Curupira (pies al revés), Caipora (con su pecarí), Madremonte (cubierta de hojas), Piasa (cara humana, astas y alas), Wakinyan y Thunderbird (entre rayos), Wendigo (cráneo de ciervo y ojos rojos), Mapinguari (boca en la barriga), Xiuhcoatl (serpiente de fuego azteca), Sachamama (con plantas creciendo encima) y Sasquatch.
- Diseños a mano (tanda 9 de bestias: las 25 de Oriente Medio). Algunas: Girtablilu (hombre-escorpión con arco y casco de cuernos), Karkadann (gran cuerno negro), Peri (alas de libélula), Genie (sale de su lámpara en una estela de humo), Huma (ave que nunca se posa), Chamrosh (perro con cabeza y alas de águila), Mushussu (dragón azul de Babilonia con cola de escorpión), Vishap (junto a su estela de piedra), Ugallu (demonio-león con puñal), Anzu (águila con cabeza de león y la Tablilla de los Destinos), Manticore (tres filas de dientes y cola que lanza púas), Tepegoz (cíclope junto a una oveja), Ghoul (entre tumbas), Div (cuernos larguísimos y una roca), Shahmaran (reina de las serpientes), Shadhavar (cuerno que toca música), Ifrit (melena de llamas y cuerpo de fuego), Azi Dahaka (tres cabezas), Bahamut (pez que carga al toro y la Tierra), Leviathan (escupe fuego sobre el mar), Behemoth (cola como un cedro), Ziz (los pies en el mar y la cabeza sobre las nubes), Roc (se lleva un elefante), Anqa y Simurgh (en su árbol).
- Diseños a mano (tanda 8 de bestias: las 25 indomalayas). Algunas: Diwata (corona de flores entre luciérnagas), Nuno sa punso (anciano barbudo sobre su hormiguero), Pontianak (fantasma junto al banano y una flor de frangipani), Manananggal (torso que vuela con alas de murciélago lejos de sus piernas), Aswang (lengua larguísima bajo la luna), Kinnara y Gandharva (músicos celestiales con notas que flotan), Apsara (baila sobre una nube con su pañuelo al viento), Makara (pez con trompa de elefante), Naga (coronado por cinco cobras), Vasuki (capucha de cobra y corona), Yaksha (guardián verde con maza), Vanara (guerrero mono con maza dorada), Vetala (cuelga cabeza abajo de una rama), Airavata (elefante blanco con cuatro colmillos), Barong (máscara dorada que mueve la mandíbula), Timingila (se traga una ballena), Tikbalang (cabeza de caballo con crin dorada), Kapre (fuma un puro entre los árboles), Ucchaisrava (caballo alado de varias cabezas), Sampati (alas en llamas ante el sol), Gandaberunda (dos cabezas y elefantes en las garras) y Rakshasa (demonio púrpura con espada).
- Diseños a mano (tanda 7 de bestias: las 36 asiáticas). Algunas: Huodou (perro negro que escupe fuego), Bulgae (perro de fuego que muerde el sol), Bifang (grulla de una pata con fuego en el pico), Sanzuwu (cuervo de tres patas ante el sol), Dokkaebi (duende azul de un cuerno con su garrote), Kui (buey de una sola pata entre rayos), Bingcan (gusano de seda de hielo junto a su capullo), Bixi (tortuga-dragón que carga una estela), Bulgasari (come hierro y está cubierta de agujas), Suanni (junto al incensario humeante), Chiwen (pez-dragón sobre el tejado), Kunpeng (el ave que surge del pez), los dragones largos Jiaolong, Druk (con su perla), Tianlong, Yinglong y Shenlong, Yeti, Snow Lion (melena turquesa ante las cumbres), Olgoikhorkhoi (gusano del Gobi que escupe ácido y da descargas), Jiangshi (vampiro saltarín con su talismán), Jade Rabbit (machaca el elixir en la luna), Luduan (con su pergamino), Fenghuang (cola de pavo real), Xiezhi (balanza de la justicia), Baize (ojos que se abren por el cuerpo), Pixiu (atrapa monedas de oro), Huli jing y Gumiho (nueve colas) y Qilin (escamas de jade y llamas). Ayudantes nuevos para dragones orientales y cabezas de zorro.
- Diseños a mano (tanda 6 de bestias: las 55 japonesas). Algunas: Kappa (plato de agua en la cabeza y un pepino), Amabie (pico, escamas y pelo hasta los pies), Kodama (giran la cabeza junto a su árbol), Tanuki (sombrero de paja, calabaza de sake y barrigón), Kamaitachi (comadreja con hoces en un remolino), Ittan-momen (tira de tela que ondea al volar), Yuki-onna (aliento helado entre copos), Tsurara-onna (bajo los carámbanos del alero), Onibi (calavera dentro de un fuego azul), Yurei (triángulo en la frente y un fuego fatuo), Funayurei (cucharón para hundir barcos), Nopperabo (cara lisa junto a su farol), Rokurokubi (cuello que serpentea hacia la lámpara), Bakeneko (gato que baila con toalla en la cabeza), Tsukumogami (paraguas de un ojo que salta sobre su geta), Zashikiwarashi (con su pelota temari), Satori (te lee el pensamiento), Nurikabe (muro con ojos), Wanyudo (rueda en llamas con cabeza de monje), Ushi-oni y Tsuchigumo (arañas con cara de ogro), Umibozu (gigante negro ante un barquito), Nue, Tengu y Karasu-tengu, Jorogumo, Gashadokuro (esqueleto gigante de ojos rojos), Bakekujira (ballena de huesos), Akkorokamui (pulpo rojo gigante), Jubokko (árbol que gotea sangre), Oni (maza de hierro y taparrabos de tigre) y Kitsune (nueve colas en abanico y fuegos de zorro). Ayudantes nuevos para kimonos, fuegos fatuos y patas de araña.
- Diseños a mano (tanda 5 de bestias: las 16 ibéricas y las 47 europeas). Algunas: Xana (se peina con un peine de oro junto a su ovillo), Duende (apaga la vela), Trasgo (cojo y con rabo), Meiga (queimada de llama azul), Odei (nubarrón con ojos, lluvia y rayos), Santa Compaña (procesión de almas con velas en la niebla), Sacamantecas (sombrero, cuchillo y saco), Tartalo (con su oveja), Ojáncanu (arranca un árbol), Cuélebre (guarda oro en su cueva), Herensuge (tres cabezas), Salamander (entre llamas), Tulikettu (zorro de fuego bajo la aurora), Wolpertinger (liebre con astas y alas), Gnome (junto a su seta), Gargoyle (en la cornisa), Will-o'-wisp (sobre la ciénaga), Etiäinen (con su doble), Homunculus (dentro de su matraz), Cockatrice, Tarasque (caparazón con púas), Melusine, Lorelei (en su roca del Rin), Iku-Turso, Krampus (lengua, cadenas y varas), Golem (palabra de vida que brilla), Bolla (duerme y solo a veces abre los ojos), Unicorn, Aspidochelone (tortuga-isla con una hoguera encima), Mandrake (grita al arrancarla), Borametz (el cordero vegetal en su tallo) y Dragon (sobre su oro).
- Diseños a mano (tanda 4 de bestias: las 10 egipcias, 26 celtas y 22 eslavas). Algunas: Ba (ave con cabeza humana), Serpopard (cuello de serpiente que se mece), Uraeus (cobra con capucha que escupe fuego), Medjed (la sábana con ojos que dispara rayos), Bennu (garza sobre la piedra benben), Ammit (junto a la balanza del corazón y la pluma), Merrow (gorro rojo), Selkie (con su piel de foca), Knocker (vela en el casco y martillo en la mina), Spriggan (con su sombra de gigante detrás), Banshee (grito), Leprechaun (olla de oro y moneda que salta), Green Man (rostro de hojas), Dullahan (alza su propia cabeza), Ddraig Goch (el dragón de Gales), Poludnitsa (hoz bajo el sol del mediodía), Ognjeni Vuk (lobo en llamas), Rusalka (sin pies sobre el agua), Gamayun, Alkonost y Sirin (aves con cabeza de mujer), Vodyanoy (cara de rana en el agua), Domovoi (junto a la estufa), Leshy (astas y barba de musgo), Smok (escupe fuego desde su cueva), Koschei (calavera coronada y el huevo con su muerte), Baba Yaga (vuela en su mortero), Zmey (tres cabezas) y el Pájaro de fuego. Ayudantes nuevos para aves con cabeza humana, peces y cabeza de cocodrilo.
- Diseños a mano (tanda 3 de bestias, las 70 nórdicas). Algunas: Tomte (gorro rojo y farol), Ratatosk (ardilla en el tronco de Yggdrasil con su mensaje), Heidrun (cabra que da hidromiel), Eikthyrnir (astas de las que gotean los ríos), Näcken (toca el violín medio sumergido), Andvari (su anillo y su oro), Yule Cat (ojos que brillan en la nieve), Grýla (cuernos y saco que se mueve), Mara (pesadilla de ojos rojos), Logi (el fuego hecho gigante), Arvak, Alsvid, Skinfaxi y Hrimfaxi (caballos del sol, del día y de la noche), Gullinbursti (cerdas de oro), Kári (nube con barba que sopla), Valquiria (casco alado, lanza y escudo), Sleipnir (ocho patas), Huginn y Muninn (cuervos de Odín), Lindworm, Sköll y Hati (lobos que persiguen al sol y a la luna), Hafgufa y Lyngbakr (ballenas-isla), Kraken (ocho brazos que se agitan), Jörmungandr (la serpiente que se muerde la cola), Draugr, Helhest (caballo de tres patas), Garm (cadena rota), Nidhogg (roe la raíz del árbol), Fenrir (rompe sus cadenas), Hrungnir (gigante de piedra), Fáfnir (sobre su tesoro), Thrym (con el martillo de Thor que robó), Thiazi y Hraesvelg (águilas gigantes), Hymir (su caldero), Bergelmir (en su tronco sobre el diluvio), Audumla (lame el hielo salado) e Ymir (el primer gigante). Ayudantes nuevos para dragones, espíritus, ballenas-isla y cabezas de cabra, lobo y gato.
- Diseños a mano (tanda 2 de bestias, poco comunes y raras griegas): Harpy (chilla), Siren (cola sobre una roca, espejo y canto), Hippocampus (crin de algas y cola de pez entre olas), Ichthyocentaur (tritón con tridente), Satyr (copa de vino que gotea), Silvanus (hoz y arbolillos), Centaur (tensa el arco), Ceryneian Hind (cuernos de oro), Griffin y Pegasus (alas que baten), Basilisk (corona y mirada que brilla), Nemean Lion (piel dorada que destella), Erymanthian (cerdas negras y resoplido), Cretan Bull (sale del mar), Diomedes Mare (dientes y ojos rojos), Khalkotauros (toro de bronce que escupe fuego), Cacus (gigante rojo que escupe fuego), Aethon y Phlegon (caballos del sol en llamas), Graeae (las tres se pasan el ojo), Argus (ojos por todo el cuerpo que parpadean por turnos), Python (enroscado en la roca de Delfos), Sphinx, Empusa (pelo de fuego y pierna de bronce), Lamia, Ker, Vrykolakas (sale de su tumba entre niebla), Ladon (tres cabezas y manzanas de oro), Campe, Echidna, Medusa (serpientes que se retuercen y una estatua de piedra), Scylla (tentáculos y cabezas de perro), Charybdis (remolino que gira con una boca dentada), Hydra (siete cabezas), Ketos (surge de las olas), Chimera (fuego, cabeza de cabra y cola de serpiente), Orthrus y Cerberus (dos y tres cabezas, entre llamas), Minotaur (hacha doble), Cyclops, Arges, Steropes y Brontes (un ojo; rayo, relámpago y martillo que retumba), Antaeus (piedras que suben desde la tierra), Geryon (tres cabezas, lanza y escudo), Briareus, Cottus y Gyges (tres cabezas y muchos brazos que se agitan), Talos (vena de icor que late), Lycanthrope (luna llena) y Phoenix (brasas que suben). Con esta tanda, las 83 bestias griegas tienen diseño propio.
- Diseños a mano (tanda 1 de bestias, comunes griegas): Lampad (antorcha), Potamid (cántaro que vierte agua), Crenaea (surtidor), Naiad (perla y ondas), Nereid (sobre una ola), Oceanid (burbujas), Napaea (flores que se mecen), Alseid (hojas que caen), Meliad (lanza de fresno), Dryad (piel de madera), Hamadryad (árbol en flor con cara), Aura (alas y estela de brisa), Sibyl (velo, pergamino y vapor del oráculo), Oneiros (niño dormido que flota), Kabeiros (martillo sobre el yunque con chispas), Dactyl (gorro rojo), Pyrausta (insecto de fuego), Hippalectryon (mitad caballo, mitad gallo), Stymphalian (dispara plumas de bronce), Aello (arpía de la tormenta), Zetes y Calais (alas de hielo y de viento), Chione (copos de nieve), Hyperborean (abrigo de piel y arco), Faun (siringa con notas), Amphisbaena (una cabeza en cada extremo), Cerastes (víbora cornuda en la arena), Catoblepas (cabeza que arrastra, ojo rojo), Crocotta (hiena manchada), Blemmyae (cara en el pecho), Cynocephalus (cabeza de perro y lanza) y Strix (ave nocturna de ojos rojos).

### Dioses
- Diseños a mano (tanda 5, resto de mitologías): Cailleach (bruja del invierno de cara azul, bastón helado y nieve), Fomoriano (gigante del mar de un solo ojo que parpadea), Simargl (perro alado de fuego), Nuberu (sombrero de ala ancha sobre una nube, rayos y lluvia), Basajaun (gigante peludo del bosque con bastón), Laume (arcoíris que cambia de color tras ella), Hiisi (demonio-árbol con cuernos de rama y ojos verdes), Yatagarasu (cuervo de tres patas ante el sol), Daidarabotchi (gigante que alza un monte nevado, con un lago en su huella), Zhulong (dragón rojo de cara humana con una vela en la boca; abre y cierra los ojos como el día y la noche), Garuda (hombre-águila alado con corona y una serpiente), Kamadhenu (vaca alada de cara humana con cola de pavo real), Shesha (serpiente de cinco cabezas), Pazuzu (cuatro alas, cabeza de león y cola de escorpión), Lamassu (toro alado con cabeza humana y barba rizada), Camazotz (dios murciélago con cuchillo de obsidiana), Amaru (serpiente-dragón andina alada), Inkanyamba (serpiente de las cascadas entre rayos) y Taniwha (guardián del agua con espirales koru). Con esta tanda, los 119 dioses tienen diseño propio. Ayudantes nuevos para alas en abanico y discos.
- Diseños a mano (tanda 4, panteón egipcio completo): Ra (halcón con disco solar y rayos), Osiris (piel verde, corona atef, cayado y mayal), Isis (alas de colores y trono), Horus (halcón con doble corona y ojo que brilla), Set (su animal y tormenta de arena), Thoth (ibis que escribe en un papiro), Maat (pluma de la verdad que se mece), Ptah (casquete azul y cetro), Sekhmet (leona que escupe fuego), Bastet (gata con sistro y gatito), Hathor (cuernos de vaca con disco y espejo), Amun (piel azul y plumas altas), Atón (disco solar con rayos acabados en manos), Neftis (alas y su jeroglífico), Sobek (cocodrilo y el Nilo), Jnum (carnero en su torno de alfarero), Jonsu (luna llena y creciente), Shu (pluma y aire que sopla), Tefnut (leona y gotas de rocío), Geb (tumbado como la tierra, con brotes y un ganso), Nut (arqueada como el cielo con el sol que la recorre), Bes (enano con plumas y lengua fuera), Taweret (hipopótamo protector), Apofis (la serpiente del caos), Atum (sol poniente), Jepri (escarabajo que empuja el sol), Montu (halcón guerrero), Neith (arco y flechas), Serket (escorpión en la cabeza), Uadyet (cobra erguida), Nejbet (buitre con alas) y Hapi (dios del Nilo). Ayudantes nuevos para cabezas de animal, collar usekh, nemes, disco solar, anj y cetro uas.
- Diseños a mano (tanda 3, panteón nórdico completo): Thor (Mjolnir con rayos), Loki (cuernos curvos, llama verde y serpiente), Frigg (rueca con nubes y llaves), Freyja (capa de halcón, Brisingamen que destella y gato), Freyr (jabalí dorado y espada que flota), Tyr (mano perdida y espada), Baldr (resplandor), Heimdall (Gjallarhorn que suena y Bifrost), Hel (mitad viva, mitad muerta), Njord (remo, mar y gaviota), Idun (manzanas doradas), Bragi (arpa y runas), Vidar (zapato gigante), Vali (arco), Ull y Skadi (esquís y nieve), Sif (pelo de oro que brilla), Forseti (hacha de oro y balanza), Hod (venda y flecha de muérdago), Aegir (caldero con espuma), Ran (red con oro), Mimir (la cabeza sobre su pozo), Sol y Mani (sol y luna), Nott y Dagr (sus caballos de noche y de día), Eir (manos sanadoras), Sigyn (cuenco que recoge el veneno), Jord (montañas), Magni (levanta el martillo), Modi (hacha y furia) y Gefjon (arado). Ayudantes nuevos para cascos, cuellos de piel y trenzas.
- Diseños a mano (tanda 2, resto del panteón griego): Rea (corona mural, la piedra envuelta y un león), Gea (pelo de hojas y brotes que crecen), Urano (bóveda estrellada y túnica de estrellas), Nix (velo de noche estrellado), Tártaro (un abismo con ojos rojos y cadenas que se balancean), Eros (alas, arco y flecha de corazón), Hécate (tres caras y dos antorchas), Helios (corona de rayos y látigo del carro), Selene (luna en la frente y velo que flota), Nike (alas, laurel y palma), Tánatos (alas negras, antorcha invertida y espada), Hipnos (ojos cerrados, alitas en la cabeza, amapola y «Z» que suben), Pan (cuernos, patas de cabra y siringa con notas), Océano (cola de serpiente marina y pinzas de cangrejo), Prometeo (antorcha con el fuego robado y cadena rota), Atlas (la esfera del cielo que gira), Tifón (alas y piernas de serpientes que se retuercen) y Bóreas (alas y ráfagas de viento helado). Con estos, los 34 dioses griegos tienen diseño propio.
- Diseños a mano (tanda 1, dioses olímpicos): Hera (abanico de pavo real que brilla), Poseidón (tridente y ola que va y viene), Hades (llamas azules y bidente), Atenea (casco con penacho, escudo de Gorgona y lechuza que parpadea), Apolo (disco solar con rayos y lira que suena), Artemisa (arco que se tensa, luna y carcaj), Ares (capa que ondea, armadura y ascuas), Afrodita (concha, paloma y corazones que suben), Hefesto (martillo que golpea el yunque con chispas), Hermes (pétaso y sandalias aladas que aletean, caduceo), Dioniso (hiedra, copa y racimo que se mece), Deméter (espigas que se mecen), Hestia (llama del hogar que titila), Perséfone (primavera e inframundo, granada) y Crono (hoz y reloj de arena que cae). Comparten una figura base común en src/gfx/gods.js para mantener el estilo de Zeus.
- Zeus, Anubis y Odín rediseñados a mano (40x48 px, src/gfx/gods.js) con animación de reposo: respiran; Zeus hace parpadear su rayo, Anubis brilla los ojos y mueve las orejas, la capa de Odín ondea y su cuervo aletea. Se usan en la partida, la colección y el menú (también en su versión gold).
- Todos los dioses tienen en su bloque un aura que late y motas de luz que suben.

### Escenario
- Tableros temáticos (src/gfx/stage.js), uno por cada mitología: el tablero toma el tema del último dios que baja. Griego (mármol y greca), nórdico (hielo, runas y escarcha), egipcio (arenisca, jeroglíficos, oro y lapislázuli), celta (piedra verde y nudos), eslavo (madera y bordado rojo), ibérico (terracota y azulejo), europeo (piedra gótica y símbolos alquímicos), japonés (tatami y torii rojo), Asia oriental (jade y nubes doradas), indomalayo (azafrán y lotos), Oriente Medio (mosaico turquesa, estrellas y cuneiforme), americano (piedra y grecas escalonadas), africano (ocre y kente) y oceánico (arena, olas y espirales koru). Las losas se ven sobre el color del clima (y del modo gold). El tema se guarda con la partida.

### Menú principal
- Bajo la criatura del menú principal ya solo sale su nombre, sin la mitología.
- «GOD» flota más cerca de «BREAKER» en la cabecera. «BREAKER» tiene las letras más separadas y es azul claro, como el orbe común, con borde negro.
- El avatar y el recuadro de información ocupan juntos el mismo ancho que los botones; el recuadro muestra solo el récord y la colección total.
- El avatar está a la izquierda del recuadro de información, y la cinta con el título queda centrada entre la bestia del escaparate y ese recuadro.

### Misiones, desbloqueos y perfil
- Las misiones de orígenes ya no desbloquean nada en mitad de la partida: el origen se abre al perder (o al empezar otra partida), y un aviso tras el cartel de derrota enseña los orígenes nuevos.
- El resto de misiones se completan solas, pero su recompensa (título o mascota) hay que recogerla pulsando la misión en el menú de misiones. Las pendientes salen en verde con «¡Pulsa para recoger!» y su premio, y un globo rojo en el botón MISIONES y en cada pestaña indica cuántas hay. Lo completado en guardados anteriores cuenta como ya recogido.
- Al empezar solo están abiertos los orígenes griego, nórdico y egipcio: solo salen sus bestias y dioses. El resto se desbloquea con la pestaña de misiones «ORIGINS» / «ORÍGENES»: turno 20 (Celta), 30 capturas (Eslava), turno 30 (Ibérica), 75 capturas (Europea), derrotar 5 dioses (Japonesa), turno 40 (Asia oriental), 150 capturas (Indomalaya), 80 bestias distintas (Oriente Medio), turno 55 (Americana), 300 capturas (Africana) y turno 70 (Oceánica).
- Misiones más difíciles: capturas 25/75/150/300/600, bestias distintas 20/40/80/150, 3 dioses capturados, 2 y 10 gold, puntos 10.000/40.000/100.000, turnos 30/50/75, dioses derrotados 3/10/30, tablero limpio 3/20 veces, 25/100 hechizos y 25 partidas.
- Las misiones de captura desbloquean títulos (Cazador, Rastreador, Domabestias, Coleccionista, Legendario, Ocultista, Matadioses, Señor de panteones, uno por cada mitología completa…). El título elegido se muestra en un botón del menú principal, sobre el recuadro de información; al tocarlo se elige otro.
- Las misiones de progreso desbloquean mascotas: mascotas celestiales, animales luminosos con detalles cósmicos al estilo de un espíritu guardián (Perro estelar, Gato lunar, Dragón cometa, Zorro aurora, Lobo de escarcha, Elefante cósmico, Mono solar, Búho nocturno, Ciervo cometa, Conejo lunar, Delfín de marea, Tortuga galáctica, Caballo solar y Osa Mayor). Cada retrato tiene cielo estrellado con nebulosa, halo luminoso y estrellas por el cuerpo. La mascota elegida cambia el orbe común: su paleta, más luz y un símbolo blanco dentro (huella, luna, estrella, ojo, ola o anillo) con destellos, además de la estela. En el menú principal, el título y la mascota son botones que abren su selector; a la izquierda de la mascota se ve el orbe a su tamaño real en la partida, y en la galería cada mascota muestra su orbe. Datos en src/data/profile.js; se guardan en save.profile.
- Cada misión muestra su recompensa. Las misiones ya cumplidas se marcan también al abrir el menú, la colección o las misiones, no solo al jugar.
- En la colección, los orígenes bloqueados salen apagados y, al elegirlos, dicen qué misión los abre.
- Las criaturas ya capturadas salen con el 60 % de la probabilidad de las que faltan (antes, la mitad).

### Cabecera
- Letras del título con relieve y doble contorno: «GOD» en oro con aro claro y «BREAKER» en azul lapislázuli con aro de oro. Mármol de la tablilla más cálido y laureles dorados a los lados de «GOD».

### Menú principal
- Fondo nuevo: ruinas flotantes. Cielo nocturno con estrellas y constelaciones, columnas rotas a los lados, trozos de mármol (algunos de oro) que flotan despacio y una isla de piedra abajo.
- Cabecera nueva: el título va tallado en una tablilla de mármol con borde de oro, remaches, grietas y una esquina rota (con el número de versión abajo), sobre un resplandor dorado con rayos.
- Logo agrietado: «GOD» y «BREAKER» se dibujan con grietas sobre las letras, y de vez en cuando se desprenden trocitos.
- Icono de la app nuevo: el orbe dorado agrietado con trocitos que saltan (scripts/make-icons.mjs).
- Botones con estilo épico: el principal (Jugar/Continuar) en oro y el resto oscuros con borde dorado; panel de récord a juego. Misiones ocupa su propia fila y la Guía pasa a llamarse «Tutorial», junto a Borrar progreso.

### Partida
- Opción «AUTO SPEED» / «VELOCIDAD AUTO» en la pausa para activar o desactivar la velocidad automática (x6) cuando ningún orbe puede golpear nada (se guarda en los ajustes).

### Pantalla
- iPhone (acceso directo): iOS a veces da a la página el alto de Safari con su barra inferior y abajo quedaba una franja vacía. Ahora el juego ocupa el alto real de la pantalla (src/main.js) y el lienzo queda fijo arriba del todo.
- iPhone (acceso directo): si iOS coloca la página bajo la barra de estado (más baja que la pantalla), ya no se reservan otra vez los 59 px de la isla. Esa doble reserva estrechaba el alto útil, así que el juego se ensanchaba (franjas a los lados del tablero) y sobraba espacio abajo.

### Avisos
- Los letreros de información de arriba (explicación de los hechizos y demás avisos) duran 1 segundo más (2,1 s) y se desvanecen poco a poco en lugar de desaparecer de golpe.

### Apuntado
- El punto de choque de la línea de apuntado también se marca en las paredes y el techo, no solo en los bloques.

### Equilibrio
- Barra de magia (100 = un hechizo): bloque normal +4, bestia +10, dios +40 (antes +6, +12 y +50; MAGIC_GAIN en config.js).
- Nuevas probabilidades de captura: Común 60 % (dioses 25 %), Rúnico 75 % (40 %), Divino 90 % (60 %). Las gold, siempre 100 %.
- Rareza de las bestias que salen: común 50 %, poco común 30 %, rara 20 % (RARITY_WEIGHTS en config.js).
- Cada fila nueva trae de 3 a 6 bloques y crece con la partida (ROW_BLOCKS_BY_TURN en config.js): turnos 1-5, 3 (60 %) o 4 (40 %); turnos 6-15, 3 (25 %), 4 (35 %), 5 (30 %) o 6 (10 %); desde el turno 16, 3 (15 %), 4 (30 %), 5 (35 %) o 6 (20 %).
- En un lanzamiento con hechizo, todo lo que suma al medidor gold (bloques de más, dioses, tablero limpio y capturas de ese lanzamiento) vale la mitad (SHINY_MAGIC_FACTOR).

### Fin de partida
- Efecto de derrota: destello rojo y temblor, el tablero se oscurece, los orbes desaparecen y los bloques se desmoronan y caen de abajo arriba soltando polvo.
- Música de derrota: pista lenta en la menor (Am - F - Dm - E) con coro, bajo largo, timbal suave y una melodía de trompa que desciende. Entra tras el sonido de derrota y suena hasta salir del cartel.
- Cartel de derrota más detallado: entra desde arriba con una franja roja «GAME OVER», la puntuación grande contando hacia arriba, récord o cinta «NEW BEST!», y las estadísticas de la partida (turno alcanzado, bloques rotos, bestias y dioses derrotados, hechizos lanzados, mejor lanzamiento y capturas). Debajo, las miniaturas de las últimas capturas de la partida (las gold con brillo). Las estadísticas se guardan también con la partida en curso.

### Orbes
- Estela más transparente.

### Hechizos y barras
- Con dos hechizos iguales guardados, los dos huecos se juntan en un solo botón ancho con el nombre del hechizo y «MAX» (p. ej. «BOLA DE FUEGO / MAX»), que activa los dos a la vez.
- Barra de magia bloqueada con los dos huecos llenos: se ve llena en gris con «FULL» / «LLENA». Barra gold bloqueada durante los turnos de oro: llena en dorado apagado con «ACTIVE» / «ACTIVO», y ya no suma nada hasta que terminan.

### Orbes
- Estela nueva: una línea fina y luminosa (halo del color del orbe y núcleo blanco, con mezcla aditiva) de unos 40 px que sigue el recorrido, también en los rebotes, y se estrecha y apaga hacia atrás. Sustituye a las copias del orbe que se veían antes.

### Modo gold
- Con el medidor gold lleno (probabilidad gold aumentada), el fondo del tablero se tiñe de un dorado cálido y suave sobre el color del clima, con destellos dorados que aparecen y se apagan poco a poco por el tablero. Al terminar, el fondo vuelve a su color.
- Cartel dorado a la izquierda del botón de velocidad con los turnos gold que quedan («GOLD 3» / «ORO 3»); sustituye al texto pequeño que había a la derecha del menú.

### Aparición de criaturas
- Las criaturas ya capturadas salen con la mitad de probabilidad que las que faltan (CAUGHT_WEIGHT = 0,5 en config.js), dentro de su rareza. A los dioses se les aplica lo mismo al elegir el siguiente, sin repetir hasta que salen todos.

### Tablero
- Sin bordes laterales: el ancho lógico pasa de 360 a 336 (= 7 casillas de 48), así que el tablero ocupa todo el ancho y la cuadrícula está formada por cuadrados exactos, también en las columnas de los lados. Las paredes de los rebotes son los bordes del tablero, que en el móvil y en el escritorio coinciden con los de la pantalla (en una pantalla más ancha de lo normal, el tablero queda centrado).

### Idioma
- En español, la huida de una criatura muestra «HA HUIDO!!».

### Criaturas vistas
- La primera vez que una criatura sale en una partida, su bloque la muestra como silueta negra; desde entonces cuenta como «vista» (se guarda en save.seen). Las gold se ven siempre doradas.
- Colección con tres estados: nunca vista (silueta negra), vista pero no capturada (transparente, con su nombre en la ficha: «Seen, not captured yet») y capturada (color normal). La vista gold no cambia.

### Partida
- Línea de apuntado con los puntos más juntos (cada 8 px). Ya no se corta en el primer bloque: marca el punto de choque y sigue por encima de los bloques, transparente, hasta la pared o el techo.

### Menú principal
- Botones de colores por sección: jugar/continuar en verde, nueva partida en verde claro, colección en azul, misiones en naranja y guía en morado.

### Idioma
- Opción de idioma en el menú principal: «LANGUAGE: ENGLISH» / «IDIOMA: ESPAÑOL». Se guarda en los ajustes y traduce todo el juego: menús, partida, avisos, tutorial, guía, colección, misiones, mitologías, rarezas, orbes, climas y hechizos (los nombres de las criaturas no cambian).
- Sistema de traducción en src/i18n.js (t()) con el diccionario en src/data/es.js: la clave es el texto inglés, con {0}, {1}… para los valores. Los textos fijos se traducen solos al dibujarse (text, botones y avisos); los títulos de misiones con números usan patrones.
- La fuente pixel no tiene vocales mayúsculas con tilde: en mayúsculas se escriben sin tilde (la Ñ, ¡ y ¿ sí se ven).

### Partida
- El botón de velocidad tiene el mismo alto y tamaño de letra que el de pausa, con su color de siempre.
- Bestias más grandes dentro de su bloque (con el número de vida algo más pequeño para que se vean) y dioses que ocupan todo su bloque de 3x2.

### Dioses
- Los dioses ocupan 6 casillas: 3 de ancho y 2 de alto (GOD_W / GOD_H en config.js). Los bloques tienen ahora ancho y alto (w / h) en lugar de un solo tamaño. Las partidas guardadas con dioses de 2x2 se cargan con el nuevo tamaño.

### Hechizos
- Fireball: daña todos los bloques de alrededor (8 casillas). MAX: hasta 2 casillas de distancia.
- Overgrowth: +50 % de orbes. MAX: el doble.
- Chain Lightning: cada golpe salta a 4 bloques al azar de todo el tablero. MAX: 6.
- Tidal Wave: orbes grandes que atraviesan los 2 primeros bloques. MAX: los 3 primeros, con el mismo tamaño de orbe (ya no atraviesa todo ni hace doble daño).
- Stone Rain: destruye los 2 bloques con más vida; a un dios le quita el 50 % de su vida total. MAX: 3 bloques, y el 80 % a un dios.
- Nuevo hechizo Shadow Bounce (elemento Darkness, DRK, morado): los orbes rebotan una vez en el suelo antes de volver.
- Shadow Bounce MAX: además del rebote, da una vida extra para el resto de la partida (no se acumula; se ve «+1 LIFE» arriba y se guarda con la partida). Si un turno fuera a hacerte perder, se gasta: ese turno las filas no bajan, no sale fila nueva (un dios que tocara se pospone) y el lanzador pasa a la columna más cercana sin bloque justo encima.
- La guía muestra los 7 hechizos con su efecto normal y MAX, y el dios de 3x2.

### Pantalla de juego
- El tablero ocupa todo el ancho: los rebotes laterales son los propios bordes de la pantalla (WALL_L / WALL_R en config.js). Los bloques siguen en su cuadrícula centrada; el fondo, el clima, la línea de peligro y los efectos llegan de borde a borde.
- Barra inferior a todo el ancho y con botones más alargados: 2 hechizos, orbes RUNIC y DIVINE, y la bajada rápida ▼ en la esquina inferior derecha (siempre visible; activa solo con los orbes en juego). Se quita el botón COMMON: sin orbe especial activado se lanza el común, y RUNIC y DIVINE se activan de uno en uno.
- Arriba quedan la velocidad y la pausa, que ahora es más grande y dorada.

### Capturas
- Cartel de captura nueva rehecho para que se lea: a tamaño real (antes se encogía y el texto quedaba borroso), con el sprite a la izquierda, el nombre en la fuente de lectura y el origen en una etiqueta. Con varias capturas a la vez, una fila por criatura (hasta 4 por cartel).

### Hechizos MAX
- Al lanzar dos hechizos iguales: destello del color del elemento, golpe de zoom, rayos girando tras el cartel, «MAX!» gigante, brillo que cruza la banda, ondas desde el lanzador, fuentes de partículas en las esquinas y un aura en los bordes del tablero durante todo el lanzamiento.
- Cada golpe MAX es más vistoso: Fireball con explosión doble y temblor, Tidal Wave con ola doble y salpicadura, Ice Lance con esquirlas en estrella, Chain Lightning con rayos el doble de gruesos y ondas, Stone Rain con rocas más grandes e impacto enorme, y Overgrowth con estallido de hojas y flores.

### Partida guardada
- Guardado automático de la partida en curso al empezar cada turno (localStorage `godbreaker.run`, aparte del guardado principal; ver src/core/run.js): bloques con su vida, bestias y dioses (también gold), orbes, hechizos, orbes especiales, medidores, clima, posición del lanzador, dioses pendientes y capturas de la partida.
- «QUIT TO MENU» ya no termina la partida: en el título aparece «CONTINUE» (y el turno de la partida guardada) para seguir desde el principio del turno en que se salió. También al cerrar la app.
- «NEW GAME» pide confirmación, da por terminada la partida guardada (cuenta para el récord) y empieza otra. Al perder o al borrar el progreso se borra la partida guardada.

### Orbes
- Los orbes son ligeramente ovalados en la dirección en la que van: se alargan más cuanto más rápido se mueven y se aplastan un poco al tocar una pared o un bloque. La estela sigue la misma forma.
- Mantener pulsada la pantalla mientras vuelan los orbes duplica la velocidad (también sobre la velocidad automática); al soltar vuelve a la normal. El botón de velocidad muestra la velocidad real.

### Orbes y rebotes
- Velocidad base más baja en todas las velocidades (BALL_SPEED 620 → 470 px/s) y algo más de separación entre orbes al lanzar (LAUNCH_DELAY 115 → 150 ms).
- Aceleración tras los rebotes: al rebotar el orbe sale al 55 % de su velocidad y acelera hasta la normal en unos 0,35 s (BOUNCE_SLOW / BOUNCE_RECOVER en config.js).
- Contacto visible en paredes y techo: el fotograma del rebote el orbe se dibuja tocando el muro, y se marca el punto de contacto con un destello (antes solo en los bloques). A alta velocidad ya se ve el choque.
- Esquinas de los bloques casi en ángulo recto en la física (CORNER_R 4 → 1): el golpe de esquina ocurre en la esquina real. Al dar en una esquina el orbe sale con un pequeño desvío aleatorio (casi siempre pequeño, como mucho 12°, CORNER_JITTER); se mantiene la rara salida en vertical del Ataque vertical.
- Orbes más grandes (radio 6 → 8) y del mismo tamaño con cualquier hechizo (los orbes extra de Overgrowth ya no laten); con Tidal Wave son aún más grandes (12, y 14 en MAX).
- Cuando ningún orbe en juego puede golpear un bloque, la velocidad automática pasa a x6 (antes x5).

### Capturas
- Huida más clara: si la captura falla, el orbe se rompe en trozos, la criatura da un salto de susto y se va corriendo a saltitos (con polvo) por un lado de la pantalla elegido al azar, con un «ESCAPED!» grande.
- El cartel de nueva captura aparece más pequeño en la esquina inferior izquierda del tablero, entrando y saliendo por la izquierda, y dura algo más.

### Tutorial y guía
- Consejos en la primera partida, la primera vez que pasa cada cosa: apuntar y lanzar, cada ronda, bestias, orbe extra, huida, hechizos, velocidad, dioses, bestias gold y peligro. Paran la partida hasta pulsar GOT IT; SKIP TIPS los desactiva. Se guardan en el guardado (tutorial), también al borrar el progreso.
- Fuente más legible en los textos de la guía y de los consejos: VT323 (pixel art de lectura); los títulos siguen con Press Start 2P.

### Bloques
- Nuevo diseño pixel art: sombra proyectada, borde con esquinas recortadas, bisel (luz arriba a la izquierda, sombra abajo a la derecha), textura de piedra tramada y brillo en la esquina.

### Pantalla
- iPhone (acceso directo): se reservan siempre como mínimo 59 px arriba y 34 abajo para la isla / muesca y la barra de inicio, también cuando la app se abre en modo pantalla completa; si al poco de arrancar iOS da una zona segura mayor, la página se recarga una vez para recolocarlo todo. El manifiesto pasa a display «standalone», el modo que mejor soporta iOS.

### Pantalla
- iPhone: la parte de arriba ya no queda tapada por la isla dinámica o la muesca. La zona segura se mide cuando la página ya está maquetada (el juego se carga desde src/app.js después del primer fotograma), y si iOS aún la da como 0 en el modo pantalla completa se usan 59 px arriba y 34 abajo.

### Orbes e impactos
- Estela tipo cometa: en lugar de una sola sombra, cuatro copias del orbe cada vez más pequeñas y transparentes siguen su recorrido (también en los rebotes), formando una cola continua y suave. Ajustable con GHOSTS en GameScene.js.
- Al rebotar en un bloque se marca el punto exacto de contacto con un pequeño destello en su borde.
- Los bloques ya no cambian de color ni de tamaño al recibir un golpe (antes destello blanco, tinte rojo en las bestias y encogimiento): ahora solo vibran un poco en horizontal. Al no encogerse, el orbe siempre se ve tocando el borde real del bloque.

### Vibración
- Vibración al golpear bloques (toque corto, como mucho cada 70 ms), al romperlos (toque más largo) y al derrotar a un dios o hacer un Ataque vertical (tres toques). En Android usa la API de vibración; en iPhone (iOS 18 o posterior) usa el toque háptico de un interruptor nativo oculto, porque Safari no tiene API de vibración. En iOS anteriores no vibra.
- Opción «VIBRATION ON/OFF» en la pausa; se guarda con los ajustes (activada por defecto).

### Pantalla
- En el móvil el juego cubre toda la pantalla, sin franjas en los laterales ni abajo: el lienzo tiene exactamente la proporción de la pantalla y se extiende también por la zona de la hora y la de la barra de inicio. Los fondos llegan hasta los bordes y el contenido se mantiene dentro de la zona segura (SAFE_TOP / SAFE_BOTTOM en config.js). En escritorio todo queda igual (360x640).
- Parámetro de prueba ?safe=59,34 para simular en el navegador la zona segura de un iPhone (arriba, abajo).

### Colección
- 19 seres divinos de otras mitologías pasan a ser dioses (legendarios): Cailleach y Fomorian (celtas), Simargl (eslavo), Nuberu y Basajaun (ibéricos), Laume e Hiisi (europeos), Yatagarasu y Daidarabotchi (japoneses), Zhulong (Asia oriental), Garuda, Kamadhenu y Shesha (hindúes), Pazuzu y Lamassu (Oriente Medio), Camazotz y Amaru (americanos), Inkanyamba (africano) y Taniwha (oceánico). Ahora hay 119 dioses y 481 seres. Bajan como jefes igual que el resto de dioses, y la colección muestra su panteón («Japanese god»…). Ninguna bestia cambia de número, así que el guardado sigue valiendo.
- Marco de color por rareza en la colección: verde común, azul poco común, morado rara y dorado los dioses.
- El selector de mitología pasa a ser una fila de botones (ALL y uno por cada mitología, con su color y abreviatura), en lugar de flechas y lista desplegable. Debajo se muestra la sección elegida y su progreso.
- Nuevo filtro «GODS» para ver solo los legendarios (dioses), combinable con la mitología, «CAUGHT» y la vista gold.

### Colección
- La colección se divide en secciones por mitología: un selector «< NORSE 7/103 >» bajo la cabecera recorre «ALL BEASTS» y los 14 orígenes, con las capturadas y el total de cada uno (en la vista gold, las capturadas en gold). Al tocar el nombre se abre una lista con todas las mitologías y su progreso para saltar a cualquiera. Las flechas arriba/abajo del teclado también cambian de sección. La sección y el filtro «CAUGHT ONLY» se recuerdan mientras el juego esté abierto.
- La cuadrícula aprovecha el alto disponible: 6 filas en pantallas 9:16 y hasta 8 en móviles alargados.

### Pantalla
- En móviles alargados (iPhone) el juego ocupa todo el alto, sin franjas negras: el alto lógico se adapta a la pantalla (de 640 a 800). En la partida el tablero no cambia de tamaño; el espacio extra hace más grandes el menú superior (marcador en grande y botones mayores) y el inferior (botones de hechizos y orbes más altos). En pantallas 9:16 o de escritorio todo queda igual que antes.

### Balance
- En el turno en que baja un dios no sale ningún otro bloque ni bestia (solo puede salir el orbe extra +1).
- Si la llegada de un dios (que hace bajar el tablero 2 filas) te haría perder, se pospone: ese turno el tablero baja solo 1 fila y aparece el aviso «A GOD WAITS FOR ROOM». El dios llega en el primer turno en que haya sitio.
- Probabilidad de gold: 3 % siempre (antes 1 %) y 11 % con la barra gold llena, durante 3 turnos (antes 3 %).
- Capturar bestias también llena la barra gold: +10 por bestia y +25 por dios. La guía lo menciona.

### Física
- La estela de luz de los orbes se sustituye por una sombra: una copia del orbe muy transparente (18 %) que le sigue a 14 px por su recorrido, incluidos los rebotes. Se mantiene el resplandor suave alrededor del orbe. Ajustable con GHOST_DIST y GHOST_ALPHA en GameScene.js.
- Esquinas de los bloques redondeadas en la física (CORNER_R = 4 px): el ángulo de salida depende del punto exacto del golpe y desaparece el desvío aleatorio en las esquinas. La línea de apuntado usa el mismo choque.
- Corregido el empuje tras el rebote con las esquinas redondeadas, que metía el orbe ~4 px dentro del bloque y podía contar varios golpes por rebote.
- El Ataque vertical sigue siendo posible: un golpe en la curva de una esquina puede dejar el orbe en vertical (2 %).
- Más separación entre orbes: ~70 px a x1 (antes ~59) y creciendo con la velocidad (~110 px a x4), para que la ráfaga no se vea tan cargada.

### Performance
- Tablero con muchos bloques y dioses mucho más ligero de dibujar (de 134 a 38 llamadas de dibujo por fotograma con 40 bloques y 2 dioses): el fondo de cada bloque es una imagen en lugar de una forma, el número de vida usa una fuente de mapa de bits generada al arrancar (sin rasterizar texto) y la marca «!» y las barras de vida de los dioses son imágenes. Antes cada bloque cortaba el lote de dibujo varias veces.
- Menos tirones en móvil durante los lanzamientos:
  - El marcador y el número de vida de los bloques ya no se redibujan en cada golpe (cada cambio de texto se rasteriza y se sube a la GPU): el marcador se actualiza como mucho cada 60 ms y cada bloque cada 80 ms, con el valor final siempre al acabar el turno.
  - Los destellos de golpe se apagan en un repaso por fotograma en lugar de crear dos temporizadores por golpe.
  - Física: la caja de cada bloque y el nivel de Maremoto se calculan una vez por fotograma (antes, en cada paso de cada orbe) y se descartan los bloques lejanos sin cálculos ni objetos nuevos.
  - Música de combate: se programa pulso a pulso en lugar del compás entero de golpe, y el ostinato, el bajo y los charles comparten filtros (unos 60 nodos de audio menos por compás). Suena igual.

### Added
- Publicación automática en GitHub Pages (`.github/workflows/deploy.yml`): en cada push a master se pasan los tests, se compila y se publica.
- Instalable en la pantalla de inicio del móvil: manifiesto web, icono propio (`scripts/make-icons.mjs`), pantalla completa en iPhone y márgenes para la muesca.
- Estela de luz en los orbes: halo del color del orbe y núcleo blanco, translúcidos, que se estrechan y se apagan, con brillo aditivo y un resplandor suave alrededor de cada orbe. Mide como mucho 48 px, menos que la separación entre orbes, para que una ráfaga no forme una línea continua.
- Orbes con más contraste: contorno casi negro y colores más saturados, para que se vean sólidos sobre el tablero.
- Colección: botón «CAUGHT ONLY» para ver solo las bestias capturadas (en la vista gold, solo las capturadas en gold). Se recuerda mientras el juego esté abierto.
- Música de combate épica durante la partida (generada con Web Audio): 112 BPM, tambores graves tipo taiko con redobles al final de cada frase, caja y charles, bajo, ostinato de cuerdas en semicorcheas, acordes de metales, coro y una melodía heroica que entra tras 4 compases; cada 16 compases hay un puente más intenso. Sigue los acordes del clima. En los menús suena la música ambiente de siempre.
- Logo nuevo en la pantalla de título: «GOD» en oro con degradado, contorno grueso y sombra, entre ramas de laurel; «BREAKER» en plata con líneas ornamentales; halo y rayos girando detrás, destellos sobre las letras y animación de entrada con sacudida y destello.
- Escaparate en la pantalla de título: una sola bestia flotando que va cambiando cada pocos segundos entre las capturadas, incluidas sus versiones gold (con aura y destellos dorados), con su nombre y origen. Sin capturas, muestra la silueta de un dios.

### Changed
- El juego pasa a llamarse **God Breaker** (título, pestaña del navegador y `package.json`). Las claves del guardado no cambian, así que el progreso se conserva.
- Todo el juego está en inglés: menús, guía, misiones, avisos, pantalla de error, climas, hechizos (Fireball, Tidal Wave, Overgrowth, Chain Lightning, Ice Lance, Stone Rain), orbes (Common, Runic, Divine), orígenes y los nombres del bestiario en su forma inglesa (Cerberus, Phoenix, Athena, Thoth…). La documentación sigue en español.
- La versión shiny pasa a ser la versión **gold**: los sprites se vuelven dorados (cada color pasa a la rampa de oro según su luminosidad) en lugar de cambiar de tono. Vale también para las imágenes del pack sin `imagenShiny`. El parámetro de prueba `?gold` funciona igual que `?shiny`.
- La Meiga gallega sustituye al Ventolín, cuyo nombre coincide en inglés con una marca registrada.

### Removed
- Subtítulo de la pantalla principal.

### Balance
- No aparecen bestias en los 4 primeros turnos (los dioses siguen apareciendo cada 8 turnos).
- Probabilidad de que un bloque sea una bestia: del 15 % al 11 %.
- Como mucho aparece una bestia por turno, y ninguna en el turno en que baja un dios.

### Added
- Premisa: eres un cazador humano encargado de vencer y capturar seres míticos y dioses, usando orbes como proyectiles.
- Bestiario mitológico (`src/data/bestiary.js`) con 600 bestias agrupadas por su procedencia:
  - 500 seres de la mitología y el folclore de 14 orígenes: grecorromana, nórdica, egipcia, celta y británica, eslava, ibérica, europea, japonesa, Asia oriental, India y Malasia, Oriente Medio, americana, africana y oceánica.
  - 100 legendarios, que son dioses: 34 griegos, 33 nórdicos y 33 egipcios. La colección muestra su panteón.
- Sprites nuevos para las 600 bestias, generados a partir de su representación tradicional (`src/gfx/beastArt.js`): Anubis con cabeza de chacal y cetro, Medusa con serpientes en el pelo, Cerbero con tres cabezas, Pegaso con alas, Odín tuerto con sombrero y lanza… Se dibujan al doble de resolución que antes, con contorno entre piezas, y la versión shiny cambia el tono de los colores.
- `tools/bestiario.html`: hoja con todos los sprites, filtrable por origen y nombre (`?n=Zeus,Anubis&k=5` para verlos grandes).
- Campos nuevos en `criaturas.json`: `origen`, `sprite` (descripción del dibujo) y `panteon` (`griega`, `nordica` o `egipcia`).

### Changed
- El catálogo por defecto y el pack incluido son ahora el bestiario, ordenado por origen (cada origen con sus seres y después sus dioses). Los id 1-600 pasan a ser bestias nuevas: las capturas de guardados anteriores se conservan, pero apuntan a la bestia que ahora tiene ese id.
- Los tipos de las bestias se sustituyen por su origen mitológico, que da el color del bloque. Las misiones por tipo pasan a ser por origen («Japonesa al completo»…).
- Los hechizos conservan su elemento (fuego, agua, naturaleza, rayo, hielo y tierra) con colores propios, independientes de las bestias.
- Los poderes pasan a ser hechizos elementales, con la misma función: Bola de fuego, Maremoto, Germinación, Cadena de rayos, Lanza de hielo y Lluvia de rocas. La barra de PODER pasa a llamarse MAGIA.
- Las bolas pasan a ser orbes (común, rúnico y divino), con un sprite nuevo de esfera de cristal en cian, violeta y dorado.
- Los textos de legendarios hablan de dioses: «¡Desciende un dios!», «¡DIOS DERROTADO!», misiones «Captura un dios», etc.

### Removed
- Sistema de debilidades por tipo: todos los golpes hacen el mismo daño. Desaparecen «¡MUY EFICAZ!» / «poco eficaz», el parpadeo naranja y gris y la página TIPOS de la guía.
- Generador de nombres inventados de `scripts/generate-pack.mjs`: ahora el script vuelca el bestiario.
- Sprites antiguos de «manchas» simétricas generadas al azar.

## [0.19.0] - 2026-11-06

### Added
- Sistema de packs de contenido en `public/pack/` (explicado en `public/pack/LEEME.md`):
  - `criaturas.json`: catálogo de criaturas (id, nombre, tipo, rareza, legendaria y PNG opcionales normal y shiny).
  - `bolas.json`: nombre e imagen PNG opcional de las bolas normal, super y ultra.
  - Las entradas con errores se ignoran y quedan anotadas en el registro de errores. Si falta el pack, se usa el contenido por defecto.
  - Las imágenes del pack se encajan al tamaño de los sprites. Si una criatura tiene imagen pero no `imagenShiny`, su shiny se obtiene cambiando los colores.
- Pack provisional de 1025 criaturas (64 legendarias, 8 por tipo) con nombres inventados y sin imágenes, y 3 bolas. Las 72 primeras son las actuales con el mismo id, así que los guardados siguen valiendo.
- `scripts/generate-pack.mjs` para regenerar el pack provisional (`node scripts/generate-pack.mjs 1025`).
- Colección: botones `<<` y `>>` para saltar de 10 en 10 páginas cuando hay muchas.

### Changed
- Las texturas de criaturas se crean bajo demanda en lugar de todas al arrancar, para que el inicio siga siendo rápido con más de 1000 criaturas.
- Las misiones se recalculan según el catálogo cargado. Se ocultan las imposibles, por ejemplo «50 distintas» con un catálogo menor.

## [0.18.1] - 2026-11-06

### Changed
- El color del parpadeo al golpear una criatura depende de la eficacia: naranja si es muy eficaz, gris si es poco eficaz y rojo si es normal.
- Bola super: fondo blanco y borde azul. Bola ultra: fondo amarillo y borde negro.
- Después de lanzar con una bola especial (super o ultra), la selección vuelve sola a la bola normal.

## [0.18.0] - 2026-11-06

### Added
- Bolas de lanzamiento con sprite propio por tipo, con estela y lanzador a juego:
  - Normal: anillo rojo y centro blanco.
  - Super: anillo azul y centro rojo.
  - Ultra: rayas diagonales amarillas y negras.
- Con un poder activo, o en las bolas añadidas por Enredadera, la bola se pinta del color del poder.
- Las criaturas parpadean en rojo al recibir un golpe.
- Derrota de legendario más espectacular:
  - Cámara lenta breve, destello blanco, sacudida fuerte y zoom.
  - Cadena de 6 explosiones alrededor y onda expansiva doble dorada y blanca.
  - Fuente de estrellas y monedas, y cartel «¡LEGENDARIO DERROTADO!» con su nombre.
  - «+300» grande y fanfarria.

## [0.17.0] - 2026-11-06

### Added
- Botón BORRAR PROGRESO en el menú principal, con confirmación. Borra capturas, misiones, récord y estadísticas y mantiene los ajustes (velocidad, música, sonido y cuadrícula).

### Changed
- Vuelve la fila vacía bajo la línea de derrota: el tablero llega otra vez hasta abajo, pero el disparo sigue saliendo desde la línea (`BOARD_FLOOR_Y`).
- Al derrotar a un legendario, también se tienen en cuenta los bloques que estaban en sus filas. Desde su fila hacia abajo, cada fila ocupada se coloca justo debajo de la anterior fila con bloques. Desaparecen las filas que quedan vacías (como la que ocupaba el legendario) y cada bloque conserva su columna.

## [0.16.0] - 2026-11-06

### Changed
- El disparo sale desde la línea de derrota (la línea roja), no desde abajo del todo. Las bolas vuelven a esa misma línea y el tablero termina en ella.
- Los botones de poderes y bolas suben justo debajo de los medidores, para que no quede un hueco entre ellos.

## [0.15.3] - 2026-11-06

### Changed
- Al derrotar a un legendario, todo lo que hay desde su fila hacia abajo sube en bloque y conserva su formación: cada bloque mantiene su columna y su distancia con los demás. Sube hasta quedar justo debajo de la primera fila con bloques que haya por encima, o hasta la fila de aparición.

## [0.15.2] - 2026-11-06

### Changed
- Al derrotar a un legendario suben todos los bloques y bolas extra desde su fila hacia abajo, en cualquier columna (antes, solo los que estaban bajo sus columnas). Cada uno sube hasta quedar justo debajo de otro bloque o hasta la fila de aparición.

## [0.15.1] - 2026-11-06

### Changed
- El escaparate de captura solo aparece la primera vez que se captura cada criatura. Las capturas repetidas se quedan con sus destellos y «+100».
- Las capturas nuevas que llegan casi a la vez (mismo lanzamiento) se muestran todas juntas en una sola tarjeta: «¡N NUEVAS CAPTURAS!», en cuadrícula de hasta 3 columnas y 6 criaturas por tarjeta. Si hay más, salen varias tarjetas seguidas.

## [0.15.0] - 2026-11-06

### Added
- Escaparate de captura. Al capturar, aparece en el centro del tablero una tarjeta con la criatura en grande, flotando y con aura de su color, rayos girando detrás, «¡CAPTURADO!» y el nombre y tipo.
  - Etiqueta «NUEVO» si es la primera vez. Versión dorada con destellos y «¡SHINY CAPTURADO!» para las shiny.
  - No pausa el juego. Las capturas seguidas se muestran en cola, y más rápido si se acumulan. Sustituye al mensaje de texto de captura.
- Al derrotar a un legendario, los bloques y bolas extra que estaban debajo de sus columnas suben hasta quedar justo debajo de otro bloque (o hasta la fila de aparición).

## [0.14.0] - 2026-11-06

### Added
- Barra de vida en los legendarios, bajo el sprite y encima del número. Es verde por encima del 50 %, amarilla hasta el 25 % y roja por debajo. Un rastro blanco se queda atrás un instante tras cada golpe para que se note el daño.

## [0.13.1] - 2026-11-06

### Changed
- Número de vida de los bloques al doble de tamaño (16 px, borde más grueso). Con 3 o más cifras se reduce lo justo para caber en el bloque. En los bloques con criatura, el sprite sube un poco para dejar sitio.

## [0.13.0] - 2026-11-06

### Changed
- Bola extra +1: como máximo una en pantalla. Tras recogerla deben pasar 2 tiradas antes de que pueda salir otra (`PICKUP_COOLDOWN`). Cuando está permitido, sale con un 50 % de probabilidad por fila (`PICKUP_CHANCE`).
- Legendarios: salen en orden aleatorio y no se repiten hasta que hayan salido los 8.
- El primer turno empieza con una sola fila de bloques.

## [0.12.0] - 2026-11-06

### Added
- Munición +1 automática en cada ronda (`BALLS_PER_TURN`), además de las bolas extra recogidas. Al acabar el turno sale «+N» sobre el lanzador.

### Changed
- La vida de los bloques es progresiva y la misma para todos los bloques nuevos de una ronda: turno x1,3 redondeado (`HP_PER_TURN`). Se quitan la variación aleatoria y los bloques pesados.
- Criaturas: +12 % de vida, +2 % más por cada nivel de rareza (común 12 %, poco común 14 %, rara 16 %). Constantes `CREATURE_HP_BONUS` y `CREATURE_HP_PER_RARITY`.
- Bola extra +1: del 60 % al 30 % de las filas (`PICKUP_CHANCE`), ajustado con simulaciones al ganar ahora +1 bola fija por ronda.
- La guía menciona la bola extra de cada ronda.

## [0.11.0] - 2026-11-06

### Added
- Celebración de pantalla limpia en el mismo instante en que cae el último bloque:
  - Destello, sacudida y pulso de zoom de cámara.
  - Tres ondas doradas y blancas, rayos de luz girando y lluvia de estrellas y confeti.
  - Cartel grande «¡PANTALLA LIMPIA!» que rebota, con «+500 BOLA ESPECIAL».
  - Fanfarria con destello sonoro.
- Ajustes de dificultad en `config.js`: `HP_PER_TURN`, `HEAVY_CHANCE`, `PICKUP_CHANCE`, `ROW_GROWTH_TURNS` y `BOSS_HP`.

### Changed
- Más difícil:
  - Vida de los bloques = turno x1,3 (±20 %), con un 25 % de bloques pesados de vida doble.
  - La bola extra +1 sale en el 60 % de las filas, no en todas.
  - Las filas se llenan antes: un bloque más cada 5 turnos (antes, 6).
  - Legendarios con más vida (20 + turno x8).
- Con un jugador automático sencillo, las partidas pasan de unos 16 a unos 12 turnos.

### Fixed
- «Reintentar» después de haber visto el aviso de legendario cerraba el juego con un error, porque reutilizaba el aviso de la partida anterior.

## [0.10.2] - 2026-11-06

### Added
- Las criaturas que aún no tienes en la colección llevan una pequeña exclamación roja que flota en la esquina de su bloque. Al capturar una, la exclamación desaparece del resto de bloques de esa criatura.

### Changed
- Onda expansiva más grande al destruir bloques: anillo del color del bloque de mayor alcance, segundo anillo blanco y una onda de relleno tenue. Los bloques vecinos se sacuden con la onda (con los legendarios, hasta 2 casillas).

## [0.10.1] - 2026-11-06

### Changed
- Torrente (agua): cada bola atraviesa como máximo 3 bloques (`WATER_PIERCE`). Al agotarse hace una pequeña salpicadura, pierde el color azul y vuelve a rebotar normal.
- Torrente MAX: atraviesa todos los bloques sin límite y conserva las bolas más grandes y el doble daño.

## [0.10.0] - 2026-11-06

### Added
- Ataque vertical: si una bola queda rebotando en vertical, a los 6 rebotes rompe la columna entera. Da los puntos de romper esos bloques más 200 de bonus y 50 por bloque, con haz de luz, sacudida, mensaje y sonido. Vale también contra legendarios.
- COMBO: al lanzar 2 poderes distintos aparece una banda partida con el color de cada tipo, «¡COMBO!», las siglas y los nombres.
- Poderes MAX: dos poderes iguales a la vez dan una versión mejorada, con banda dorada y «¡PODER MAX!».
  - Estallido MAX: daño completo (no la mitad) y alcance de 2 casillas.
  - Torrente MAX: bolas aún más grandes y doble daño.
  - Enredadera MAX: triple de bolas.
  - Arco voltaico MAX: salta a 4 bloques y llega más lejos.
  - Escarcha MAX: triple daño.
  - Derrumbe MAX: golpea a los 4 bloques con más vida.
- Indicador del poder activo junto al lanzador durante el turno (p. ej. «FUE+ELE» o «PLA MAX»).

### Changed
- Enredadera: solo las bolas añadidas son verdes. Salen con un destello verde, laten mientras vuelan y sueltan hojas al golpear. Las bolas normales mantienen su color (o el del otro poder o bola especial).
- Los nombres de los poderes en mayúsculas se muestran sin tilde, porque la fuente no tiene esos glifos.

## [0.9.0] - 2026-11-06

### Added
- 32 criaturas nuevas, 4 por tipo (id 41-72). Hay 72 en total: 64 normales y 8 legendarias.
- Las nuevas se añaden al final, así que los id y los guardados anteriores siguen siendo válidos.
- Colección paginada: 35 por página, 3 páginas, con < > o las flechas del teclado.
- Misión «50 bestias distintas».

### Changed
- Derrumbe (roca): las rocas caen sobre los 2 bloques con más vida y les quitan directamente el 50 % de su vida actual (30 % si es legendario), sin tener en cuenta el tipo. Constantes `ROCK_PCT` y `ROCK_BOSS_PCT`.
- Las misiones «Todas las de tipo X» piden ahora las 8 criaturas normales de cada tipo. Las que ya estaban completadas siguen completadas.

## [0.8.1] - 2026-11-06

### Changed
- Se quitan las dos recogidas animadas de bolas: la de pantalla limpia y la anticipada.
- En su lugar, cuando ya se han lanzado todas las bolas y ninguna puede golpear nada más, el resto del turno pasa a velocidad x5 y el botón muestra «x5». Ocurre con la pantalla limpia o cuando todas bajan por debajo del último bloque y de las bolas extra.
- Las bolas siguen su recorrido real, así que el siguiente lanzamiento sale de donde cae la última. La velocidad elegida por el jugador no cambia.

## [0.8.0] - 2026-11-06

### Added
- Recogida anticipada: una bola que va hacia abajo y ya está por debajo de todos los bloques y bolas extra se recoge sola. Vuela en curva hasta el punto exacto donde habría caído, con destello y nota.
- Ese punto cuenta como su caída, así que la última bola en desaparecer sigue marcando el siguiente lanzamiento.

### Changed
- Cuando llega un legendario, el tablero baja 2 filas y el legendario aparece arriba del todo, por encima de los bloques actuales. Ya no ocupa un hueco reservado entre ellos. El resto de turnos sigue bajando 1 fila.
- La guía explica que con el legendario se bajan 2 filas.

## [0.7.0] - 2026-11-06

### Added
- Recogida automática: si limpias la pantalla en mitad de un lanzamiento, las bolas que siguen en el aire vuelan en curva al lanzador, en cascada, con destellos y notas ascendentes.
- Efectos de poderes:
  - Al activar un poder: destello del tablero con el color del tipo, cartel con el nombre que cruza la pantalla, sacudida, sonido y partículas en el lanzador.
  - Estallido: explosión con anillo y brasas. Torrente: ondas y gotas. Enredadera: hojas y pétalos.
  - Arco voltaico: rayos con halo y chispas. Escarcha: el bloque se cubre de hielo y suelta cristales.
  - Derrumbe: rocas más grandes que giran, con polvo, escombros y estruendo.
- Colección: contador «Bestias atrapadas» (total, con repetidas) y número de capturas (xN) en cada bestia, también en la vista shiny.
- Misiones (35), en dos pestañas:
  - Captura: total, distintas, cada tipo, legendarios y shiny.
  - Progreso: puntos, turno alcanzado, legendarios derrotados, pantallas limpias, poderes usados y partidas.
  - Barra de avance en cada misión. Aviso «¡Misión cumplida!» con sonido durante la partida. Las recompensas quedan pendientes.
- Botón MISIONES en el menú principal.
- Nuevas estadísticas guardadas: `bossKills`, `clears`, `powersUsed` y `bestTurn`. Las misiones completadas se guardan en `missions`.

### Changed
- Más separación entre bolas al lanzar (`LAUNCH_DELAY` de 55 a 95 ms, unos 60 px), para que no parezcan una línea.
- Los porcentajes de shiny que muestran el marcador, los avisos y la guía salen de `config.js`, así que reflejan tus valores (1 % base y 3 % con el medidor lleno).

## [0.6.0] - 2026-11-06

### Added
- Velocidad x1.5. El botón recorre x1, x1.5, x2, x3 y x4.
- Pantalla GUIA en el menú principal: 7 páginas visuales (objetivo, bloques, captura, poderes, tipos, shiny y controles).
- Aviso de legendario 2 turnos antes: mensaje, sonido y franja roja parpadeante en la fila superior. Cambia a «¡LEGENDARIO EL PROXIMO TURNO!» el turno anterior.
- Aparición de shiny resaltada: haz de luz, aura dorada que late, borde dorado, destellos en las esquinas, mensaje y sonido.
- Opción CUADRICULA SI/NO en la pausa (`settings.grid`).

### Changed
- La cuadrícula del tablero está oculta por defecto.
- Derrumbe (roca) no elimina a un legendario: le quita el 50 % de su salud actual.
- El sprite de la bola se escala según `BALL_R`. Antes, con `BALL_R = 6`, la bola se veía más pequeña que su colisión.
- `WATER_BALL_R` pasa a ser `BALL_R + 2`, para que Torrente siga haciendo las bolas algo más grandes.

### Fixed
- Las velocidades guardadas fuera de x1/x2/x3 (por ejemplo x4) volvían a x1 al recargar.

## [0.5.0] - 2026-11-06

### Added
- Fondos de clima animados y suaves: noche despejada, lluvia, nieve, tormenta de arena, niebla y sol radiante. El clima cambia (con fundido) cada vez que derrotas a un legendario. Es solo visual.
- Estela leve en los proyectiles, del color de la bola o del poder.
- Reacción al impacto: el bloque se encoge un instante y la criatura se tambalea (los legendarios, menos).
- Destrucción más vistosa: destello, onda, fragmentos con gravedad y sacudida de cámara (fuerte con legendarios).
- Efectos de sonido generados con Web Audio para lanzar, golpear, romper, capturar, shiny, recompensas, poderes, pantalla limpia, legendarios, botones y fin de partida.
- Música ambiente generativa y suave. Su tono cambia con cada clima.
- Botones MUSICA y SONIDO en la pantalla de título y en la pausa. Se guardan en `settings.music` y `settings.sfx`.

## [0.4.0] - 2026-11-06

### Added
- Bolas de captura: normal, super y ultra. Se elige una para cada lanzamiento y se gasta al lanzar.
  - Normal: 40 % de captura (10 % en legendarios). Super: 70 % (30 %). Ultra: 90 % (50 %).
  - Se consigue una bola super (80 %) o ultra (20 %) al limpiar la pantalla o derrotar a un legendario.
- Medidor shiny. Se llena con lanzamientos muy efectivos (más de 3 bloques destruidos), legendarios derrotados y pantallas limpias. Al llenarse, la probabilidad de shiny sube al 10 % durante 3 turnos.
- Pantalla limpia: +500 puntos, bola especial y carga del medidor shiny.
- Hasta 2 poderes guardados. Se pueden usar los dos a la vez en el mismo lanzamiento.

### Changed
- El poder que se consigue al llenar la barra es aleatorio.
- Un lanzamiento con poder activo no carga la barra. Con los 2 huecos llenos, la barra no se rellena.
- La probabilidad de captura ya no depende de la rareza, sino de la bola. Las shiny se capturan siempre.
- Probabilidad base de shiny: del 1/256 al 2 %.
- La guía de apuntado llega en línea recta hasta el borde (o el primer bloque) sin mostrar el rebote. Se elimina `AIM_GUIDE_LENGTH`.
- El siguiente lanzamiento sale desde donde desaparece la última bola, no la primera.
- Los avisos largos pasan a varias líneas.
- Barra inferior rediseñada: medidores de poder y shiny, 2 huecos de poder y selector de bola.

## [0.3.0] - 2026-11-06

### Changed
- La posición y la dirección de lanzamiento quedan fijas durante todo el turno. Antes, la primera bola en volver movía el lanzador y el resto salía desde ahí.
- Un marcador semitransparente indica dónde se lanzará el siguiente turno.
- La fila de arriba del todo siempre queda vacía: los bloques nuevos aparecen en la segunda fila (`SPAWN_ROW`).
- La guía de apuntado es mucho más corta (70 px, `AIM_GUIDE_LENGTH`).
- Torrente (agua): además de atravesar, las bolas son algo más grandes (radio 6 en lugar de 4, `WATER_BALL_R`).

## [0.2.0] - 2026-11-06

### Added
- Rebote irregular al golpear justo en la esquina de un bloque (desvío aleatorio de hasta ±14°).
- En un golpe de esquina hay un 2 % de probabilidad de que la bola salga en vertical pura. Puede quedarse rebotando entre el techo y un bloque; el botón ▼ la recoge.
- Aviso «Pulsa ▼ para recoger las bolas» si un disparo dura más de 12 segundos.

### Changed
- El botón de velocidad cambia entre x1, x2 y x3. Está siempre visible, se mantiene entre turnos y partidas y se guarda en el guardado (`settings.speed`).
- Ya no se acelera solo a x2 tras 6 segundos de disparo.
- Menos criaturas: probabilidad de bloque con criatura del 30 % al 15 %.
- Legendario solo cada 10 turnos. Se elimina el parámetro de prueba `?boss`.
- Los bloques bajan siempre exactamente una fila por turno: el legendario ya no hace bajar dos filas, porque el turno anterior le deja libres sus dos columnas.
- Escarcha ya no impide que bajen los bloques; ahora las bolas hacen el doble de daño.

## [0.1.0] - 2026-11-06

### Added
- Prototipo jugable de rompebloques por turnos con Phaser 4 y resolución vertical pensada para móvil (360×640).
- Apuntado arrastrando con el dedo o el ratón, o con las flechas y espacio. Línea de trayectoria.
- Bloques normales, bloques con criatura y jefes legendarios de 2×2. Cada 10 turnos aparece un jefe.
- 40 criaturas originales (32 normales y 8 legendarias) de 8 tipos, con sprites pixel art generados por código.
- Captura al destruir un bloque con criatura, con una probabilidad que depende de su rareza. Versión shiny con probabilidad 1/256.
- Pantalla de colección con siluetas, ficha de cada criatura y vista shiny.
- Barra de energía y 6 tiros especiales por tipo, con tabla de eficacia (x2 / x0.5).
- Bolas extra (+1), acelerar (x2) y recoger las bolas.
- Guardado versionado con validación, migraciones y recuperación de datos corruptos.
- Control de errores: registro persistente (últimos 25) y pantalla de error con «Reiniciar» y «Copiar informe».
- Tests de guardado y de datos con Vitest.
