# Anuncios voluntarios con recompensa

_Estudio del 2026-11-25. Estado del repo: v0.19.0, Capacitor 8.6, iOS con Swift Package Manager (CapApp-SPM), Android sin cuenta de Google Play todavía. Fuentes al final, todas consultadas en esa fecha._

## Decisión

**AdMob con vídeos con recompensa (rewarded), con el plugin `@capacitor-community/admob` 8.x** (no hace falta
plugin propio). Solo en la app (iOS ya; Android cuando exista la cuenta de Play). En la web no hay anuncios.

- **Hechizo MAX por anuncio**: hasta 3 por partida, al apuntar; el jugador **elige el hechizo antes** de ver el
  anuncio y se lanza en el siguiente disparo. No da más puntos por bloque que un disparo normal (ver punto e) y
  **no cuenta para misiones ni estadísticas de hechizos/MAX**.
- **Continuar**: 1 por partida. **El 50 % se tira ANTES del anuncio**, gratis y a la vista («los dioses deciden»);
  solo si sale bien se ofrece «ver anuncio para continuar», que entonces funciona siempre. Misma probabilidad que
  pide David, pero ningún anuncio visto se queda sin premio.
- **Consentimiento**: UMP de Google (CMP certificado, obligatorio en la UE), pedido **la primera vez que el
  jugador pulsa un botón de anuncio**, no al abrir el juego. **Sin App Tracking Transparency** (sin seguimiento).
- Las partidas siguen en las **mismas clasificaciones** (decisión de David). `MAX_POINTS_PER_TURN` no hay que tocarlo.
- La etiqueta «Datos no recopilados» de `docs/cuenta-y-leaderboards.md` **deja de valer**: hay que declarar los datos
  del SDK de Google, publicar una política de privacidad real y, en la UE, probablemente declararse **comerciante (DSA)**
  con dirección, teléfono y email públicos en la App Store.

Alternativa seria: **Unity Ads / AppLovin MAX** (mediación, algo más de eCPM con volumen). Contrapartida: no hay plugin
de Capacitor mantenido de ese nivel y con pocos jugadores la mediación no aporta.

---

## a. Red y plugin

**AdMob** (Google): mejor relleno en España para apps pequeñas, CMP propio certificado (UMP) gratis, pago en euros por
SEPA. Umbral de pago **70 €** (support.google.com/admob/answer/2772208).

**`@capacitor-community/admob`** (comprobado en npm y GitHub el 2026-11-25):

| Dato | Valor |
|---|---|
| Última versión | 8.4.2 (2026-11-17), dependencia `@capacitor/core ^8.0.0` |
| Uso | 572.082 descargas/mes, 303 estrellas, MIT, último push 2026-11-17, no archivado |
| iOS | **Swift Package Manager** (`Package.swift`, iOS 15): Google Mobile Ads 13.11.0 y UMP 3.1 incluidos; `PrivacyInfo.xcprivacy` incluido |
| Android | `play-services-ads` + `user-messaging-platform`, minSdk 24 (el proyecto ya tiene 24) |
| API útil | `requestConsentInfo`, `showConsentForm`, `showPrivacyOptionsForm`, `initialize({ initializeForTesting, testingDevices, maxAdContentRating, tagForUnderAgeOfConsent })`, `prepareRewardVideoAd`, `showRewardVideoAd`, eventos `Rewarded`, `Dismissed`, `FailedToLoad`, `FailedToShow`; `setApplicationMuted` |

Encaja con el proyecto: `npx cap sync ios` lo añade solo a `ios/App/CapApp-SPM/Package.swift`, y los plugins de npm se
registran por `packageClassList`, también con nuestra subclase `BridgeViewController.swift` (no hay que tocarla).

Riesgo menor: desde 8.x depende de `@webview-native-ui/engine` (del mismo mantenedor, rdlabo, creado en 2026-10,
rango `[1.0.10, 2.0.0)`). Fijar la versión exacta del plugin en `package.json` (sin `^`) y actualizar a mano.

**Plugin propio: no.** El SDK de Google es grande, cambia de API cada año y el consentimiento UMP añade otra API; este
plugin es el estándar de facto y está mantenido. Alternativa: `@capgo/capacitor-admob` (menos uso; no evaluado a fondo).

## b. Cumplimiento

### Consentimiento (UE)

- Desde el 16-1-2024 Google exige un **CMP certificado (TCF)** para servir anuncios en el EEE, Reino Unido y Suiza; sin él,
  solo «anuncios limitados» (poco relleno). UMP (mensaje «Regulaciones europeas» en AdMob → Privacidad y mensajes) está
  certificado. Configurar el mensaje en inglés y español, con la lista de socios publicitarios por defecto.
- **Cuándo**: la primera vez que el jugador pulsa un botón de anuncio: `requestConsentInfo()` → si hace falta,
  `showConsentForm()` → si `canRequestAds`, cargar y mostrar. En arranques posteriores, `requestConsentInfo()` en
  segundo plano (sin formulario) para precargar el anuncio. Quien nunca pulsa un anuncio nunca ve el formulario.
- **Botón «PRIVACIDAD DE ANUNCIOS»** en Ajustes (`TitleScene.openSettings`) cuando `privacyOptionsRequirementStatus`
  sea `REQUIRED` → `showPrivacyOptionsForm()`. Es obligatorio poder retirar el consentimiento.
- Si el jugador rechaza: se pueden pedir anuncios igual (no personalizados / limitados). Los botones siguen; si no
  carga ninguno, se ve «sin anuncios ahora».

### iOS

- **Sin ATT** (`requestTrackingAuthorization` no se llama y no se añade `NSUserTrackingUsageDescription`). Sin
  permiso, el IDFA es cero y el SDK no rastrea; se pierde algo de eCPM en iOS a cambio de no mostrar un aviso más y
  no declarar «Datos usados para rastrearte». La 5.1.2 prohíbe rastrear sin ATT; no lo haremos.
  Alternativa: pedir ATT tras el consentimiento UMP; más eCPM con quien acepte, otro aviso y otra declaración.
- `Info.plist`: `GADApplicationIdentifier` (id de la app en AdMob) y `SKAdNetworkItems` (la lista completa de la guía
  de Google). Revisión del arquitecto (proyecto nativo).
- **Etiqueta de privacidad** (App Store Connect): deja de ser «Datos no recopilados». Según la tabla de Google para el
  SDK 13.12: identificadores del dispositivo, datos de publicidad, otras interacciones con el producto, ubicación
  aproximada (por IP), registros de fallos y datos de rendimiento; finalidades «Publicidad de terceros» y
  «Analíticas». Sin ATT: **no** «usados para rastrearte». Antes de rellenarla, generar el informe de privacidad del
  archivo en Xcode (Organizer → Generate Privacy Report) y copiar lo que declare el manifiesto del SDK.
- **Normas de revisión** (actualizadas el 2026-10-16): 2.5.18 (anuncios acordes a la clasificación por edad y con
  información de por qué se ve el anuncio; AdMob lo incluye), 3.2.2(iii) (no inflar impresiones ni hacer una app
  pensada para mostrar anuncios). Los rewarded voluntarios no chocan con ninguna. En las notas de revisión: «Ads are
  optional rewarded videos, only shown after the player taps a button».
- **Clasificación por edad**: el cuestionario actual (13+/16+/18+ desde 2025) no pregunta por anuncios, pero los
  anuncios deben ser acordes: en AdMob, **contenido máximo «PG»** (`maxAdContentRating: ParentalGuidance`) y bloquear
  categorías sensibles (apuestas, citas, alcohol...). No entrar en la categoría Niños.

### Android (cuando haya cuenta de Play)

- `AndroidManifest.xml`: metadato `com.google.android.gms.ads.APPLICATION_ID`. El SDK añade el permiso `AD_ID`.
- Play Console: «Contiene anuncios» = sí; declaración del **ID de publicidad** (uso: publicidad); **Seguridad de los
  datos**: según la tabla de Google para el SDK (dirección IP / ubicación aproximada, interacciones con la app,
  diagnóstico, identificadores del dispositivo), recogidos, compartidos con Google, cifrados en tránsito, para
  publicidad, analíticas y prevención de fraude.
- **Público objetivo: 16 años o más.** Si incluye menores de 13, aplica la política de Familias (sin ID de publicidad,
  solo SDK certificados); en España la edad de consentimiento digital es 14.

### Política de privacidad

Obligatoria y ahora con contenido real: responsable (David, email de contacto), qué recoge el SDK de Google y para qué,
base legal (consentimiento por UMP; anuncios limitados sin él), Game Center/iCloud gestionados por Apple, derechos RGPD
y cómo retirar el consentimiento (botón en Ajustes), enlace a la política de Google. Publicada en GitHub Pages en inglés
y español. La misma URL en App Store Connect, Play Console y AdMob.

### app-ads.txt

AdMob lo verifica en la raíz del dominio de la «web del desarrollador» de la ficha de la tienda. Con GitHub Pages solo
sirve un sitio de usuario (`https://<usuario>.github.io/app-ads.txt`, repo `<usuario>.github.io`), no un subdirectorio.
Sin él la app sirve con menos demanda. Además AdMob revisa la app («preparación») cuando se enlaza con la ficha publicada.

### IDs de prueba y riesgo de cuenta

- **Nunca anuncios reales en desarrollo.** IDs de demostración de Google (comprobados el 2026-11-25):

  | | iOS | Android |
  |---|---|---|
  | App (Info.plist / manifiesto en pruebas) | `ca-app-pub-3940256099942544~1458002511` | `ca-app-pub-3940256099942544~3347511713` |
  | Rewarded | `ca-app-pub-3940256099942544/1712485313` | `ca-app-pub-3940256099942544/5224354917` |

- En `src/core/ads.js`, IDs de prueba siempre que `import.meta.env.DEV` o el parámetro `?testads`; y en producción
  `initializeForTesting: true` con los ids de los dispositivos de David en `testingDevices` (se leen del log la primera vez).
- **Clics propios = tráfico no válido = suspensión de la cuenta de AdMob** (y es muy difícil recuperarla). David nunca
  toca un anuncio real en su móvil, ni lo pide a familiares/testers. TestFlight y la prueba cerrada de Play con
  dispositivos de prueba registrados o con los IDs de demostración.
- Probar el formulario UMP con `debugGeography: EEA` y `testDeviceIdentifiers` en `requestConsentInfo`.

### Comerciante (DSA) y fiscalidad: decisión de David antes de activar pagos

- **Apple, DSA**: en la UE, cada desarrollador debe declarar si es «comerciante»; Apple cita expresamente las apps con
  publicidad como factor. Si lo es, **su dirección (o apartado de correos con justificante), teléfono y email salen en
  la ficha de la App Store** de los 27 países. Si no lo declara, la app se retira de las tiendas de la UE.
- **Google Play**: las cuentas personales que monetizan pueden tener que mostrar la dirección completa (la ayuda de Google
  lo dice para quien monetiza en Play; con solo anuncios no está claro; comprobar al crear la cuenta).
- **Hacienda**: los ingresos de AdMob son una actividad económica (alta censal, IRPF; Google Irlanda paga sin IVA por
  inversión del sujeto pasivo, lo que exige estar dado de alta en el ROI/VIES) y puede plantearse el alta de autónomo.
  AdMob pide además datos fiscales de EE. UU. (formulario W-8BEN). **Con ingresos de decenas de euros al mes, el coste
  administrativo puede superar lo que se ingresa: consultar con un gestor antes de pasar a anuncios reales.** No es
  asesoramiento fiscal.

## c. Riesgo clave: continuar con 50 % después de ver el anuncio

**No está prohibido, pero no lo recomiendo.**

- **AdMob** permite recompensas aleatorias si, antes del anuncio, se informa de la probabilidad y de que se puede no
  recibir nada, y la probabilidad es mayor que 0. También exige «entregar la recompensa prometida»: aquí la
  recompensa sería «una tirada del 50 %», que sí se entrega.
- **Apple**: la 3.1.1 obliga a publicar las probabilidades de mecanismos aleatorios **de pago**; un anuncio no es un
  pago. Ninguna norma lo prohíbe. **Google Play**: igual (las probabilidades se exigen para compras).
- **El problema es la confianza**: la mitad de las veces el jugador ve 30 s de anuncio en el peor momento (acaba de
  perder) y no recibe nada. Eso se convierte en reseñas de 1 estrella («te hace ver anuncios para nada») y en que tras
  2 o 3 fallos el jugador deja de aceptar el anuncio: menos ingresos, no más. Además, en la UE el discurso de los
  «patrones oscuros» en juegos (DSA art. 25, consumo) va contra estas mecánicas.

**Variante recomendada: tirada antes del anuncio.**

1. Al perder (si hay anuncio cargado y no se ha usado el continuar), aparece el cartel «¿Los dioses te dan otra
   oportunidad? 50 %» y una tirada animada (moneda/dado, 1-2 s), **gratis**.
2. Si sale mal: «Los dioses te ignoran» → fin de partida normal.
3. Si sale bien: «¡Los dioses te sonríen! Mira un anuncio para seguir» [VER ANUNCIO] [RENDIRSE]. El anuncio garantiza
   el continuar.
4. Una tirada por partida, la acepte o no.

Conserva la idea de David (la mitad de las derrotas se pueden salvar, con tensión) y cada anuncio visto paga siempre.
Se ven menos anuncios de continuar (solo la mitad de las derrotas), pero cada uno con aceptación mucho más alta.

Las demás variantes, en una línea: «anuncio que garantiza un continuar más débil» pierde el 50 % que quiere David;
«50 % tras el anuncio, avisando» cumple la norma pero tiene el problema de confianza descrito.

### Qué es «continuar»

Al perder, **las 3 filas de abajo** (bloques que ocupen alguna fila desde `ROWS - 4`: las 3 de juego más la de la derrota) desaparecen con un efecto divino,
**sin puntos, capturas, magia ni estadísticas**; esa vez no sale fila nueva; se vuelve a apuntar y se guarda la
partida. Un dios en esas filas también desaparece (sin captura). Es el equivalente de `useExtraLife`
(`src/scenes/GameScene.js:2834`) con más margen, porque las filas ya han bajado.

## d. Diseño

### Hechizo MAX por anuncio

- **Cuándo**: solo con la partida en estado `aim` y sin pausa (no a mitad de lanzamiento, no en la derrota), en
  cualquier turno. No requiere magia llena y **no ocupa los huecos**: los 2 hechizos guardados se quedan como están.
  Oculto durante el tutorial guiado (`src/scenes/tutorial.js`).
- **Qué hechizo**: **a elección**, entre 6 de los 7: todos salvo **Shadow Bounce** (su MAX da una vida extra, que es lo
  que ya ofrece el continuar; con él, 3 anuncios = 3 vidas). La elección se hace **antes** del anuncio, así la
  recompensa es concreta («Fireball MAX en tu próximo lanzamiento») como exige AdMob.
  Alternativa: incluir Shadow (más valor por anuncio; contrapartida: partidas mucho más largas en el mismo ranking).
- **Uso**: tras el anuncio, el MAX queda «cargado» (aura dorada en el lanzador, botón en estado activo) y sale en el
  **siguiente disparo, solo**: ese disparo no admite hechizos de los huecos (se desmarcan y se desactivan hasta disparar).
  Así `activeSpecials` sigue siendo `[sp, sp]` y no se rompe `powerLevel()` ni `shotMax` (con 3 o 4 entradas fallarían).
- **UI**: un botón pequeño en la fila de hechizos (`createSpecialBar`, `GameScene.js:368`) con icono de vídeo y
  «MAX 3/3» (restantes). Al pulsarlo, panel: los 6 hechizos con su descripción MAX, texto «Watch a short ad to cast
  this MAX spell on your next launch», [VER ANUNCIO] [CANCELAR]. A 0/3 el botón se oculta.
- **Sin anuncio cargado / sin conexión**: el botón se ve gris con «sin anuncio» y al tocarlo un aviso «No ads right
  now, try later». El contador no baja. En la web el botón no existe.
- **Cierra el anuncio antes de tiempo**: sin evento `Rewarded` no hay premio y el contador no baja; aviso «Ad closed
  early: no reward».
- **Mientras se ve**: silenciar el audio del juego (suspender el `AudioContext` en `src/audio/audio.js`) y reanudarlo
  en `Dismissed`; no hace falta pausar la física (en `aim` y en la derrota no se mueve nada).
- **Precarga**: un anuncio cargado en memoria cuando hay consentimiento (al empezar partida y tras cada uso). Mismo
  bloque de anuncio para los dos usos o dos (`max`, `continue`) para ver en los informes cuál rinde; recomiendo dos.

### Equilibrio, misiones y estadísticas

El disparo con MAX de anuncio lleva una marca `this.shotAd = true` (se fija en `fire()`, `GameScene.js:1139`, junto a
`shotMax`; se borra en el siguiente `fire()`):

| Qué | Con MAX de anuncio | Dónde |
|---|---|---|
| `runStats.spells` | **Suma 2** (como un MAX): así la partida deja de ser «sin hechizos» y la misión `nomagic_100` / `bestNoMagicTurn` no se puede hacer con anuncios | `GameScene.js:1151`, `checkMissions` (`:2412`) |
| `stats.powersUsed` (misión `power_300`, estadística «Spells cast») | **No suma** | `GameScene.js:1150` |
| `stats.maxBossKills` (misiones `maxboss_20/40/100`) | **No suma**: `if (this.shotMax && !this.shotAd)` | `GameScene.js:1883` |
| `bestRunCombos` | Sin efecto (un MAX no es combinación) | |
| Barra de magia | No carga en ese disparo (ya pasa con cualquier hechizo: `addEnergy`, `:2215`) | |
| Medidor dorado | Suma la mitad (`shotMagic`, ya existente) | |
| Capturas | Normales: acelerar capturas es el valor del anuncio y no rompe la colección | |

## e. Clasificaciones y puntos de los MAX de anuncio

Las partidas cuentan en **las mismas clasificaciones**, con o sin anuncios, sin marca (decisión de David).

**¿Un MAX da hoy más puntos que un disparo normal? No por sí mismo.** No hay bonus ni multiplicador ligado a MAX.
Todos los puntos salen de:

- `damage()` (`GameScene.js:1727`): `addScore(Math.min(dmg, blk.hp))`: cada bloque da como mucho su vida, la quite un
  orbe, una llama, un rayo o una roca. Ice Lance MAX (×3) **no** da más puntos: se recorta a la vida que queda.
- Romper el bloque (`GameScene.js:1867`): 5 / 20 × rareza / 300 por dios, igual se rompa como se rompa.
- Capturas (`:2528`, 100 o 1000), tablero limpio (`:2763`, 500) y ataque vertical (`:1712`); ninguno mira `shotMax`.

`shotMax` solo se usa para `maxBossKills` (`:1883`), no para la puntuación. Por tanto un MAX solo **adelanta** puntos:
rompe más bloques en ese turno, hace más probable limpiar el tablero (+500) y capturar (+100/+1000), y alarga la partida.
Esos puntos son los mismos que el bloque daría roto más tarde.

**Recomendación**: no tocar el cálculo de puntos. La regla de David («los MAX de anuncio no dan puntos extra por ser
MAX») ya se cumple tal como está el código; la marca `shotAd` se usa solo para misiones y estadísticas (punto d). Con
el pequeño freno de equilibrio de quitar Shadow Bounce del menú de anuncios, la ventaja en el ranking es la de jugar
3 turnos más fuertes por partida.
Alternativa estricta: con `shotAd`, `addScore` no suma nada en ese disparo. Contrapartida: el MAX de anuncio se siente
como un castigo y las capturas terminan después del disparo (habría que comparar `shotId` en `recordCaptureNow`).

**`MAX_POINTS_PER_TURN` (`src/core/gameServices.js:17`) = 50.000 de media por turno**: no hace falta recalibrarlo.
Las misiones de puntuación (75.000-150.000 en 125-205 turnos) indican una media real de unos 600-750 puntos por turno,
unas 70 veces por debajo del tope; 3 MAX y un continuar no lo acercan (el continuar suma turnos, así que la media ni
cambia). El rango de App Store Connect (0-100.000.000) tampoco.
El riesgo real es de **justicia del ranking**: quien ve anuncios llega más lejos (sobre todo con el continuar). Es la
contrapartida aceptada por David.

## f. Guardado

**No cambia `beastbreaker.save` ni `SAVE_VERSION`.** El consentimiento lo guarda el SDK de Google (claves TCF propias).
No se guardan estadísticas de anuncios.

**Sí cambia la partida a medias (`godbreaker.run`, `src/core/run.js`)**: sin esto, salir al menú y pulsar CONTINUE
pondría el contador otra vez a 3/3.

- Campo nuevo `ads: { max: 0-3 usados, pending: id de hechizo | null, cont: bool }`, saneado en `sanitizeRun`
  (`src/core/run.js:27`): `max` entero entre 0 y 3, `pending` solo si `specialById(id)` existe y no es `sombra`, `cont`
  booleano. Lo añaden `snapshot()` (`GameScene.js:2921`) y `restoreRun()` (`:2966`).
- **Sin subir `RUN_VERSION`**: hoy `sanitizeRun` devuelve `null` (y `loadRun` **borra** la partida) si `v !== RUN_VERSION`;
  subirla haría perder la partida a medias de todos al actualizar. El campo es opcional y se lee con valores por
  defecto (0 / null / false), así que las partidas de la 0.19 siguen sirviendo.
- **Cuándo se escribe**: justo al recibir la recompensa del MAX (`max + 1`, `pending = id`, `autoSave()`; el estado es
  `aim`) y al disparar (`pending = null`, se guarda en el siguiente turno como siempre). Para el continuar, al **tirar**
  el 50 % se escribe `cont = true` en la partida guardada (leerla, cambiar el campo y `saveRun`), antes de mostrar
  nada: si se cierra la app en la derrota, al volver se repite el turno pero ya sin tirada. Tras continuar, `autoSave()`.
- El MAX ya pagado sobrevive a un cierre de la app (`pending`); el disparo con `shotAd` no se guarda (los guardados
  se hacen siempre al apuntar).
- Toca `run.js`: **necesita revisión del arquitecto** con tests en `tests/run.test.js` (partida sin `ads`, valores
  fuera de rango, `pending` inválido o `sombra`).

## g. Ingresos realistas y costes

**eCPM de rewarded** (lo que paga AdMob por cada 1000 anuncios vistos; no hay datos de España de 2026 fiables):
- España en el grupo «moderado» con Francia e Italia: 8-15 $ (cufinder.io, sin fecha).
- Media mundial de rewarded en AdMob: 8-18 $ (Playwire, 2026); EE. UU. 13-30 $ según la fuente (playio.co, 2026).
- iOS paga más que Android en Europa (Appodeal, 4.º trimestre de 2024). Sin ATT se pierde una parte en iOS.

Para una app nueva y pequeña en España, sin ATT: **4-10 € por 1000 anuncios** es una estimación prudente.

Anuncios por jugador activo al día: 1,5-3 (3 MAX + algún continuar por partida, pero voluntarios y no todos los usan).

| Jugadores activos al día | Ingresos al mes |
|---|---|
| 50 (sin promoción, lo habitual al principio) | 9-45 € |
| 500 | 90-450 € |
| 5.000 | 900-4.500 € |

(Jugadores × anuncios/día × 30 × eCPM / 1000.) Con 50 jugadores, el umbral de pago de 70 € se alcanza cada 2-8 meses.
Lo que mueve los ingresos es el número de jugadores, no el diseño de los anuncios.

**Costes**:
- Dinero: 0 € (AdMob y el plugin son gratis; Apple Developer ya pagado; Google Play 25 € una vez, ya previsto).
- Tamaño: el SDK de Google añade varios MB a cada app.
- Mantenimiento: ~1-2 h por trimestre (Google retira versiones viejas del SDK; actualizar plugin, revisar
  etiquetas de privacidad y Data Safety cuando cambie la tabla del SDK, app-ads.txt).
- Gestoría y obligaciones fiscales si se activan los pagos (ver «Comerciante y fiscalidad»).

## h. Plan por fases

### Fase 0: cuentas y decisiones (David, 2-4 h + espera)

1. Consulta con un gestor (alta censal, ROI, autónomo) y decidir el estado de comerciante DSA en App Store Connect.
2. Cuenta de AdMob (pago SEPA, datos fiscales W-8BEN). Añadir la app de iOS (sin enlazar a la tienda hasta publicarla);
   dos bloques rewarded (`max_spell`, `continue`) con recompensa «1». Mensaje GDPR de UMP (inglés y español).
   Contenido máximo PG y categorías sensibles bloqueadas.
3. Sitio de GitHub Pages de usuario con la política de privacidad (inglés y español) y `app-ads.txt`.

### Fase 1: base de anuncios (6-8 h)

1. `npm i -E @capacitor-community/admob` y `npm run cap:sync` (`package.json`, `ios/App/CapApp-SPM/Package.swift` lo
   reescribe Capacitor).
2. `ios/App/App/Info.plist`: `GADApplicationIdentifier` (de prueba hasta publicar) y `SKAdNetworkItems`.
   `android/app/src/main/AndroidManifest.xml`: metadato `APPLICATION_ID` (de prueba). **Revisión del arquitecto.**
3. `src/core/ads.js` (nuevo), con la forma de `src/core/gameServices.js`: no hace nada en web; nunca lanza; errores a
   `logError`. API: `available` (app nativa), `ready(kind)`, `ensureConsent()` (UMP perezoso), `preload(kind)`,
   `show(kind)` → `Promise<{ rewarded: boolean }>` (resuelve en `Dismissed`/`FailedToShow`, `rewarded` según el evento
   `Rewarded`), `showPrivacyOptions()`, `privacyRequired`. IDs de prueba con `import.meta.env.DEV` o `?testads`;
   `initializeForTesting` + `testingDevices` en producción. Silencia y reanuda el audio.
4. `src/audio/audio.js`: `suspend()` / `resume()` del `AudioContext`.
5. `src/scenes/TitleScene.js` (`openSettings`): botón «AD PRIVACY» si `ads.privacyRequired`.
6. `tests/ads.test.js`: no-op en web, `show` sin `Rewarded` → `rewarded: false`, error al mostrar no lanza.

### Fase 2: hechizo MAX por anuncio (6-8 h)

1. `src/scenes/GameScene.js`: botón «MAX n/3» en `createSpecialBar` y su estado en `refreshSpecials`; panel de elección
   (6 hechizos, sin `sombra`); `adMax` pendiente; en `fire()`, si hay `adMax`, `activeSpecials = [sp, sp]`, huecos
   intactos, `shotAd = true`; exclusiones de la tabla del punto d (`powersUsed`, `maxBossKills`); `runStats.spells += 2`.
2. `src/core/run.js` + `snapshot()`/`restoreRun()`: campo `ads` (punto f). `tests/run.test.js`. **Revisión del arquitecto.**
3. Textos en `src/i18n.js` / `src/data/es.js`; una línea en `src/data/guide.js` (tutorial de hechizos).

### Fase 3: continuar (5-7 h)

1. `GameScene.js:2794`: la derrota pasa por `onDefeat()` (espera capturas pendientes como `gameOver`); si
   `ads.available && ads.ready('continue') && !this.adsState.cont`, tirada (escribe `cont = true` en la partida guardada) y
   cartel; si no, `gameOver()` como hoy. `recordGame`, `submitGame`, `clearRun` y `checkMissions(true)` siguen solo en
   `gameOver()`.
2. `revive()`: quitar las 3 filas de abajo sin premios, estado `aim`, `autoSave()`.
3. Si el anuncio falla al mostrarse (`FailedToShow`) después de ganar la tirada: continuar igual (raro y evita frustración).
   Si el jugador lo cierra antes de tiempo: volver al cartel con [VER ANUNCIO] [RENDIRSE].
4. Textos en `src/i18n.js` / `src/data/es.js`.

### Fase 4: tiendas (3-4 h, David con ayuda)

1. App Store Connect: etiqueta de privacidad nueva, URL de la política, cuestionario de edad, nota de revisión.
2. Tras publicar: enlazar la app en AdMob, poner los IDs reales (app y bloques) en `Info.plist` y `ads.js`,
   comprobar `app-ads.txt`.
3. Android (con la fase 3 de Game Center): IDs reales, «Contiene anuncios», ID de publicidad, Data Safety, público 16+.

### Fase 5: pruebas (3-4 h)

Simulador e iPhone con anuncios de prueba: formulario UMP con geografía EEE forzada, rechazo de consentimiento, sin
conexión, cerrar el anuncio antes de tiempo, matar la app con el MAX pagado sin disparar y en el cartel de continuar,
salir al menú y volver (contador conservado), `npm test`.

**Total: 25-35 h de desarrollo + trámites.** Orden: 0 → 1 → 2 → 3 → 4 → 5; la 2 y la 3 se pueden hacer en cualquier
orden. Revisión obligatoria del arquitecto: fase 1 paso 2 (nativo), fase 2 paso 2 (`run.js`) y fases 2-3 en
`GameScene.js` (equilibrio).

## Qué tiene que decidir David

1. **Comerciante DSA y fiscalidad**: publicar dirección/apartado, teléfono y email en la App Store de la UE, y hablar
   con un gestor antes de cobrar. Es lo que más puede frenar el proyecto.
2. **Continuar con tirada antes del anuncio** (recomendado) en lugar de 50 % después.
3. **Shadow Bounce fuera del menú de MAX por anuncio** (recomendado).
4. **Sin ATT** (recomendado): menos eCPM en iOS a cambio de no rastrear ni mostrar otro aviso.
5. **Qué hace el continuar**: quitar las 3 filas de abajo sin premios (propuesto).
6. Aceptar que la etiqueta de privacidad deja de ser «Datos no recopilados» y que la política de privacidad tiene
   contenido real.

## Fuentes (consultadas el 2026-11-25)

- Plugin: registro de npm (`registry.npmjs.org/@capacitor-community/admob`, `api.npmjs.org/downloads`), GitHub
  https://github.com/capacitor-community/admob (README, `Package.swift`, `android/build.gradle`), documentación
  https://docs.rdlabo.dev/projects/capacitor-admob
- Política de anuncios con recompensa de AdMob: https://support.google.com/admob/answer/7313578
- CMP certificado en EEE/RU/Suiza: https://support.google.com/admob/answer/13554116
- Datos del SDK para la etiqueta de Apple (SDK 13.12.0): https://developers.google.com/admob/ios/privacy/data-disclosure
- Datos del SDK para Data Safety de Play: https://developers.google.com/admob/android/privacy/play-data-disclosure
- IDs de prueba: https://developers.google.com/admob/ios/test-ads, https://developers.google.com/admob/android/test-ads,
  https://developers.google.com/admob/ios/quick-start, https://developers.google.com/admob/android/quick-start
- Umbral de pago: https://support.google.com/admob/answer/2772208 · SEPA: https://support.google.com/admob/answer/13783670
- Normas de revisión de Apple (2.5.18, 3.1.1, 3.2.2, 5.1.2; actualizadas el 2026-10-16): https://developer.apple.com/app-store/review/guidelines/
- Comerciante DSA en App Store Connect: https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements
- Dirección pública en Google Play: https://support.google.com/googleplay/android-developer/answer/13634081
- Clasificaciones por edad de Apple: https://developer.apple.com/news/?id=ks775ehf
- eCPM: https://cufinder.io/blog/wiki/marketing-metrics/effective-cost-per-mille/,
  https://www.playwire.com/blog/admob-ecpm-benchmarks-what-publishers-should-expect,
  https://blog.playio.co/rewarded-ad-benchmarks-2026, https://appodeal.com/the-mobile-ecpm-report-updated-q4-2024-view

---

## Decisiones de David (2026-11-25)

- **Continuar con 50 %:** la tirada se hace DESPUÉS de ver el anuncio (contra la recomendación del estudio). Condición: mostrar la probabilidad («50 % de posibilidades») ANTES de ver el anuncio, en el propio botón, y un mensaje claro si no sale bien.
- **Aceptadas** las recomendaciones 3 a 6: Shadow Bounce fuera del menú de MAX por anuncio; sin ATT en iOS; continuar quita las 3 filas de abajo sin premios; se acepta perder la etiqueta «Datos no recopilados».
- **MAX por anuncio:** hasta 3 por partida, en cualquier momento (al apuntar); aparte del anuncio de continuar. Mismas clasificaciones; sin puntos extra por ser MAX de anuncio.
- **Fiscalidad (decisión 1):** abierta. David no quiere hacerse autónomo; pendiente de aclarar con un gestor. Los anuncios REALES no se activan hasta resolverlo (en el código solo IDs de prueba de Google).
- **Hechizo MAX por anuncio ALEATORIO** (decisión posterior): el jugador no lo elige; se sortea entre los 6 (sin Shadow Bounce) al completar el anuncio y se le muestra cuál ha tocado.
