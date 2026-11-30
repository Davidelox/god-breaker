# Cuenta de jugador y clasificaciones (leaderboards)

_Estudio del 2026-11-25. Estado del repo: v0.19.0, Capacitor 8.6, iOS con Swift Package Manager, sin servidor._

## Decisión

**Sin cuenta propia ni servidor.** La identidad del jugador la da la plataforma: **Game Center** en iOS
y, cuando exista la cuenta de Google Play, **Play Games Services v2** en Android. Las clasificaciones son
las nativas de cada una. La copia en la nube del progreso va por **iCloud (almacén clave-valor)** en iOS;
en Android ya la hace la copia de seguridad automática del sistema.

Todo se hace con un **plugin local propio** (Swift dentro de `ios/App/App/`, y más adelante Kotlin en
`android/`), no con un paquete de terceros: ninguno de los que hay tiene historial (ver «Plugins»).

Por qué:
- **Coste cero** y **sin mantenimiento de servidor**: Apple guarda las puntuaciones, los apodos, la
  moderación de nombres y los datos personales. David no es responsable de datos personales (RGPD) y la
  etiqueta de privacidad puede seguir siendo «Datos no recopilados».
- **Sin pantalla de inicio de sesión**: Game Center entra solo. No aplica la regla 4.8 (inicio de sesión
  de terceros) ni la 5.1.1(v) (borrado de cuenta en la app), porque la app no crea cuentas.
- **Visibilidad gratis**: en iOS 26 la app Juegos destaca los juegos con Game Center, avisa cuando un
  amigo supera tu marca y permite «desafíos» entre amigos montados sobre las clasificaciones.

Alternativa seria: backend propio en **Cloudflare Workers + D1** (gratis, no se pausa) con un único
ranking para iOS, Android y web, verificando la identidad con la firma de Game Center / Play Games.
Contrapartida: 25-40 h, mantenimiento, política de privacidad como responsable de datos y moderar apodos.

## 1. Cuenta

| Opción | Coste | Esfuerzo | Reglas App Store | Privacidad / RGPD | Veredicto |
|---|---|---|---|---|---|
| **Game Center** | 0 € | 3-4 h (dentro de la fase 1) | Sin requisitos extra; no mostrar el Player ID (4.5.5) ni usarlo para rastrear (4.5.3) | Datos de Apple; no se declaran en la etiqueta | **Sí (iOS)** |
| **Play Games v2** | 25 € una vez (Play Console) | 4-6 h + configuración | — | Datos de Google | **Sí (Android, fase 3)** |
| Sign in with Apple + backend | 0 € + servidor | 15-25 h | Obliga a borrar la cuenta desde la app y revocar el token | David pasa a ser responsable de datos | No por ahora |
| Email (Supabase/Firebase) | 0 € en el plan gratis | 20-30 h | Si se añade Google/Facebook, 4.8 exige otro inicio «equivalente» con privacidad (en la práctica, Sign in with Apple) | Responsable de datos, soporte de contraseñas | No |
| Anónima (Supabase/Firebase Auth) | 0 € | 15-20 h con backend | Sin login visible; si se crea cuenta, borrado en la app | Un id seudónimo sigue siendo dato personal | Solo si algún día hay backend |

- La regla 4.8 vigente ya no nombra «Sign in with Apple» como obligatorio: exige ofrecer, junto a un
  login social, otro que limite los datos a nombre y email, permita ocultar el email y no rastree para
  publicidad. Con Game Center no aplica.
- La App Store exige una **URL de política de privacidad** a todas las apps, haya o no cuenta. Con esta
  decisión basta un texto corto («no recogemos datos; Game Center e iCloud los gestiona Apple»)
  publicado gratis en GitHub Pages.
- Si el jugador no tiene sesión de Game Center, el juego sigue igual; el botón de clasificaciones le
  ofrece entrar.

## 2. Clasificaciones

### Qué clasificaciones (Game Center)

| Id (definitivo: no se puede borrar una vez publicada) | Tipo | Qué se envía | Cuándo |
|---|---|---|---|
| `gb.score.alltime` | Clásica, mejor puntuación | Puntuación de la partida | Al terminar partida |
| `gb.score.weekly` | **Recurrente semanal** | Puntuación de la partida | Al terminar partida (nunca el récord antiguo) |
| `gb.turn.alltime` | Clásica, mejor | Turno alcanzado | Al terminar partida |
| `gb.collection` | Clásica, mejor | Bestias distintas capturadas (0-600) | Al capturar una nueva y al iniciar sesión |

- La **semanal** es la que mantiene vivo el ranking para jugadores nuevos; la diaria se queda vacía con
  pocos jugadores. Nada de diaria hasta que haya un «reto diario» (fase 4).
- Doradas, dioses o «turno sin hechizos» no merecen clasificación propia: mejor como **logros** de Game
  Center enlazados a las misiones (fase 4).
- «Al terminar partida» son dos sitios: `GameScene.gameOver()` (`src/scenes/GameScene.js:2977`) y
  abandonar una partida guardada al empezar otra (`src/scenes/TitleScene.js:206`). Ambos llaman a
  `save.recordGame()`; el envío va justo al lado, no dentro de `save.js`.
- Al iniciar sesión se reenvían `bestScore`, `stats.bestTurn` y el nº de bestias a las **clásicas**
  (sube los récords de antes de tener Game Center y reintenta envíos que fallaron sin red). Nunca a la
  semanal: metería récords de otras semanas.

### Nativo frente a backend propio

| | Game Center + Play Games | Backend propio (Supabase / Firebase / Cloudflare) |
|---|---|---|
| Coste | 0 € (+25 € de Play Console) | 0 € en plan gratis con límites |
| Ranking | Separado por plataforma; nada en la web | Único para todas |
| Amigos, avisos, desafíos | Incluido | Hay que hacerlo |
| Apodos y moderación | Apple / Google | David |
| Trampas | Rango de puntuación (Apple), protección contra manipulación (Google) | Validación propia |
| Mantenimiento | Ninguno | Servidor, claves, cuotas, RGPD |

Límites gratuitos comprobados el 2026-11-25:
- **Supabase Free**: 500 MB de base de datos, 50.000 usuarios activos/mes, 500.000 llamadas a funciones,
  5 GB de tráfico, 2 proyectos; **se pausa tras 1 semana sin actividad**: mal para un juego con pocos
  jugadores. Pro desde 25 $/mes. (supabase.com/pricing)
- **Firebase Spark**: 50.000 usuarios activos/mes en Auth; Firestore 1 GiB, 50.000 lecturas, 20.000
  escrituras y 20.000 borrados al día; **Cloud Functions no está en el plan gratis**, así que no hay
  validación en servidor sin pasar a Blaze (tarjeta). (firebase.google.com/pricing)
- **Cloudflare D1 (plan gratis de Workers)**: 5 millones de filas leídas/día, 100.000 escritas/día,
  5 GB; no se pausa. (developers.cloudflare.com/d1/platform/pricing)

### Plugins de Capacitor (npm y GitHub, consultados el 2026-11-25)

| Paquete | Plataformas | Última versión | Descargas/mes | Estado |
|---|---|---|---|---|
| `@openforge/capacitor-game-connect` | iOS + Android | 5.0.2 (2023-12-04) | 1.391 | Requiere Capacitor 5: **no sirve** |
| `@idleflowgames/capacitor-play-games` | iOS + Android, SPM | 0.3.3 (2026-10-18) | 3.378 | **Repo de GitHub borrado**: abandonado |
| `@modbender/capacitor-play-games` | Android (la versión actual ya solo describe Android) | 0.5.1 (2026-11-21) | 884 | Fork del anterior, 0 estrellas |
| `capacitor-game-services` (DZK-Consulting) | iOS + Android, SPM | — | — | En GitHub (actividad 2026-11-23), **no publicado en npm**, 0 estrellas |
| `@bavrk/capacitor-game-center` | Solo iOS | 0.1.0 (2026-10-05) | 152 | Muy nuevo |
| `@byvik/capacitor-play-games` | Solo Android | 0.1.1 (2026-10-07) | 266 | Muy nuevo |
| `@osmanraifgunes/capacitor-game-connect` | iOS + Android | 8.1.0 (2026-02-23) | 249 | Fork de openforge, sin actividad desde febrero |
| `@capgo/capacitor-icloud-kv` (copia en iCloud) | iOS (+ copia de Android) | 8.1.5 (2026-11-13) | 986 | Creado el 2026-10-10 |

Conclusión: **no hay ningún plugin con historial** (todos con 0-1 estrellas y menos de 6 meses, o
abandonados). Lo que necesita el juego de GameKit e iCloud son 5-6 llamadas de API estables desde
iOS 14: un plugin local de ~150 líneas de Swift es menos riesgo que depender de un paquete que puede
desaparecer (como ya pasó con `@idleflowgames`). Su código (MIT) sirve de referencia.

Detalle del proyecto: `ios/App/App/SceneDelegate.swift` crea `CAPBridgeViewController()` por código, así
que el plugin local se registra con una subclase propia (`capacitorDidLoad()` →
`bridge?.registerPluginInstance(...)`) instanciada **ahí**, no en el storyboard.

## 3. Trampas

El juego corre en el cliente y Game Center acepta lo que la app le envía; con un móvil con jailbreak o
editando la copia de seguridad (UserDefaults) se puede subir cualquier número. Protección razonable, sin
pasarse:

1. **Rango de puntuación en App Store Connect** en cada clasificación: lo que quede fuera se descarta.
   Empezar con un rango **holgado** (p. ej. 10 veces el mejor valor real visto): estrecharlo después
   borra para siempre las puntuaciones que quedan fuera. Colección: 0-1200 (margen si crece el bestiario).
2. **Comprobación en el cliente** antes de enviar: no enviar si el guardado se recuperó dañado
   (`store.recovered`) ni si `puntuación > MAX_PUNTOS_POR_TURNO × turno` (constante calibrada con
   partidas reales).
3. **La semanal se reinicia sola**, lo que limita cuánto dura una trampa en lo más visible.
4. En Android, activar la **protección contra manipulación** de cada clasificación en Play Console
   (oculta puntuaciones sospechosas; según el blog de Android Developers está activa por defecto en las
   nuevas; fuente de 2014, confirmar en la consola).

**Repetición (replay) validada en servidor: no.** La física usa el tiempo real de cada fotograma
(`dt = min(delta, 50)` en `GameScene.update`, `src/scenes/GameScene.js:1261`) y el azar del juego usa
`Math.random` en una docena de sitios (aparición de bloques y criaturas, capturas, desvío en esquinas,
dorada…). Reproducir una partida exigiría paso fijo, azar con semilla y simular la escena sin Phaser en
un servidor: 40-80 h y riesgo en la física. No compensa en un juego de un jugador.

Un **reto diario con semilla** (mismo tablero para todos) sí es viable como función, no como antitrampas
(ver fase 4).

## 4. Copia en la nube y sincronización

- **Android**: `android:allowBackup="true"` ya está en `AndroidManifest.xml`, y la copia de Preferences
  (SharedPreferences) entra en la copia automática de Google: al cambiar de móvil se restaura. No es
  sincronización en vivo entre dos móviles (se copia ~1 vez al día), pero cubre lo importante. Sin trabajo.
- **iOS**: **almacén clave-valor de iCloud** (`NSUbiquitousKeyValueStore`): 1 MB en total y 1024 claves
  por app según la documentación de Apple. El guardado son unas decenas de KB (600 entradas de
  colección como mucho). Se sincroniza solo entre los dispositivos con el mismo Apple ID y avisa cuando
  llega un cambio. Se descarta Game Center «saved games» (depende de iCloud Drive y da más problemas) y
  CloudKit (más código para lo mismo).
- **Entre iOS y Android** no hay sincronización sin backend propio y cuenta. No se propone.

### Cómo encaja con el guardado versionado

Solo se sube a la nube `beastbreaker.save`. **La partida a medias (`godbreaker.run`) se queda en el
dispositivo**: no se puede fusionar y no aporta.

Cambio de formato (**`SAVE_VERSION` 1 → 2**, migración en `src/core/save.js`): nuevo campo
`meta: { updatedAt, resetAt }` (fechas ISO). `resetProgress()` pone `resetAt = ahora`.

Fusión (función pura `mergeSave(local, nube)`, después siempre `sanitize()`):

| Campo | Regla |
|---|---|
| Época | Si un lado tiene `resetAt` más reciente que el `updatedAt` del otro, el otro se descarta entero (si no, un reinicio de progreso «resucitaría» al sincronizar) |
| `bestScore`, `stats.best*`, `maxBossKills` | Máximo |
| Contadores (`games`, `captures`, `shinies`, `bossKills`, `clears`, `powersUsed`, `verticalAttacks`) | Máximo (sumar duplicaría tras cada sincronización; a cambio, lo jugado sin red en dos dispositivos a la vez cuenta solo una vez) |
| `godStreak` | Del más reciente (`updatedAt`) |
| `collection[id]` | `count` y `shinyCount` máximos, `firstAt` mínimo |
| `seen`, `tutorial.seen`, `missions`, `claimed` | Unión (fecha más antigua); `tutorial.off` con «o» |
| `bank` (orbes de recompensa, se gastan) | Del más reciente: unirlos duplicaría premios |
| `profile` | Del más reciente |
| `settings` | **No se sincronizan** (vibración, idioma… son de cada dispositivo) |

### Riesgos de conflicto y de pérdida

1. **Guardado de una versión más nueva** (el más grave). Hoy, si `migrate()` encuentra una versión
   mayor que `SAVE_VERSION`, `SaveStore.load()` (`src/core/save.js:288`) lo trata como dañado,
   **empieza de cero y escribe encima**. Sin nube solo pasa al instalar una versión antigua; con nube
   pasará en cuanto un iPad sin actualizar reciba el guardado de un iPhone actualizado, y el guardado
   vacío podría subir a la nube. Corrección previa: con versión más nueva, no escribir nunca (ni en
   local ni en la nube) y avisar de que hay que actualizar la app.
2. **Subir tras una recuperación**: si `store.recovered` es true no se sube nada a la nube.
3. **Cambios que llegan en mitad de una partida**: la fusión se aplica al arrancar, al volver a la app y
   en el menú; si llega con `GameScene` activa, se aplaza hasta salir (la escena usa `this.save.data`).
4. **Primera sincronización**: antes de la primera fusión se guarda una copia local
   `beastbreaker.save.premerge` para poder deshacerla a mano.
5. Orden de arranque: Preferences → localStorage (como hoy, `setupNativeStorage`) → leer iCloud y
   fusionar → `SaveStore.load()` en `BootScene`. La lectura de iCloud es local (caché del sistema), no
   espera a la red.

## 5. Plan por fases

### Fase 1 — Clasificaciones de Game Center en iOS (~10 h). Sin cambios en el guardado.

1. **App Store Connect** (David, 1-2 h): activar Game Center en la app, crear las 4 clasificaciones de la
   tabla con nombre en inglés y español, rango de puntuación y formato entero. Añadirlas a la versión
   que se envíe a revisión (si no, no salen en producción; en TestFlight van con el entorno de pruebas).
2. **Proyecto iOS** (0,5 h): capacidad Game Center en Xcode → `ios/App/App/App.entitlements` (nuevo) y
   `CODE_SIGN_ENTITLEMENTS` en `ios/App/App.xcodeproj/project.pbxproj`. Revisión del arquitecto.
3. **Plugin local** (3-4 h): `ios/App/App/GameServicesPlugin.swift` con `signIn()` (silencioso; muestra
   la pantalla de Apple solo si lo pide el sistema), `submitScore({ ids, value })`,
   `showLeaderboards()`; subclase del controlador en `ios/App/App/BridgeViewController.swift` y usarla
   en `SceneDelegate.swift`.
4. **Envoltorio JS** (1-2 h): `src/core/gameServices.js` con `registerPlugin('GameServices')`; en el
   navegador no hace nada; errores a `logError`; comprobación anti-trampas del punto 3.2.
5. **Enganches** (2-3 h): `signIn()` + reenvío de récords a las clásicas al arrancar
   (`src/main.js` o `BootScene`); envío al terminar partida en `GameScene.js:2977` y `TitleScene.js:206`;
   `gb.collection` al capturar una bestia nueva (`recordCapture` devuelve `isNew`); botón «RANKINGS» en
   `StatsScene.js` (solo en la app). Textos nuevos en `src/i18n.js`.
6. **Pruebas** (1-2 h): tests de Vitest del envoltorio (no hace nada en web, no reenvía a la semanal,
   filtro de plausibilidad); prueba en iPhone con cuenta de pruebas y por TestFlight.
7. CHANGELOG y README (sección App móvil: cómo se configuran las clasificaciones).

### Fase 2 — Copia de iCloud y fusión del progreso en iOS (~12 h). Toca el guardado: revisión obligatoria.

1. `src/core/save.js` (3 h): `SAVE_VERSION = 2`, migración 1→2 (`meta` con `updatedAt` = ahora,
   `resetAt` = null), `sanitize` del nuevo campo, `write()` actualiza `updatedAt`, `resetProgress()`
   pone `resetAt`; **no sobrescribir un guardado de versión más nueva** (riesgo 1).
2. `src/core/mergeSave.js` (3 h): la fusión de la tabla, pura y con tests exhaustivos en
   `tests/` (reinicio en un lado, versión más nueva, banco, colección, contadores).
3. Plugin (2 h): añadir `kvGet`, `kvSet` y el evento de cambio al mismo `GameServicesPlugin.swift`;
   capacidad iCloud → Key-value storage en `App.entitlements`.
4. `src/core/nativeStorage.js` (3 h): tras restaurar Preferences, leer la nube, fusionar y escribir;
   subir `beastbreaker.save` a la nube en cada escritura (con espera de ~2 s para agrupar); aplicar
   cambios entrantes al volver a la app o en el menú (riesgo 3). Necesita `@capacitor/app` para el
   evento de volver.
5. Prueba (1 h): dos dispositivos o simulador + iPhone con el mismo Apple ID; reinicio de progreso en
   uno; versión antigua en el otro.

### Fase 3 — Android con Play Games (~10 h + 2 semanas de prueba cerrada)

1. Cuenta de Google Play (25 €). Las cuentas personales nuevas deben pasar una **prueba cerrada con
   12 testers durante 14 días** antes de publicar (help de Play Console, consultado 2026-11-25).
2. Play Console: Play Games Services, credenciales OAuth con el SHA-1 de la clave de subida **y** de la
   de Play App Signing, las mismas 4 clasificaciones con protección contra manipulación.
3. Plugin local en Kotlin (`android/app/src/main/java/.../GameServicesPlugin.java|kt`, registrado en
   `MainActivity`) con la misma API que el de iOS; `games_app_id` en `strings.xml` y metadato en
   `AndroidManifest.xml`. Revisión del arquitecto.
4. La copia del progreso ya la cubre la copia automática de Android (sin trabajo).

### Fase 4 — Opcional, según haya jugadores

- **Logros de Game Center / Play Games desde las misiones** (4-6 h): cada misión de `src/data/missions.js`
  con su logro; se envían en `completeMissions()`. Dan presencia en la app Juegos.
- **Reto diario con semilla** (15-20 h): mismo tablero para todos cada día, con su clasificación
  recurrente diaria. Requiere dos generadores con semilla (`mulberry32` de `src/core/rng.js`): uno para
  el tablero de cada turno sembrado con `(semilla del día, turno)`, para que no dependa de lo que haga el
  jugador, y otro para capturas y rebotes; guardar su estado en la partida a medias (`RUN_VERSION` 2).
  Toca equilibrio y física: revisión obligatoria.

### Fase 5 — No ahora: ranking único con backend propio (25-40 h + mantenimiento)

Solo si David quiere un ranking común iOS/Android/web. Cloudflare Workers + D1, identidad verificada con
la firma de Game Center (`fetchItems(forIdentityVerificationSignature:)`) y el código de servidor de Play
Games, sin cuenta propia. Implica política de privacidad como responsable de datos y moderación de apodos.

## Qué tiene que decidir David

1. **Rankings por plataforma** (iOS y Android por separado, nada en la web) a cambio de coste y
   mantenimiento cero. Recomendado: sí.
2. **Las 4 clasificaciones** y sus ids (no se pueden borrar una vez publicadas, solo archivar).
3. **Fase 2 sí o no**: aceptar que lo jugado sin red en dos dispositivos a la vez se cuenta una vez y
   que los ajustes no viajan.
4. **Plugin propio** en vez de paquete de terceros (recomendado).
5. **Cuándo abrir la cuenta de Google Play** (25 € y 14 días de prueba cerrada con 12 testers).
6. **Dónde publicar la política de privacidad** (obligatoria igualmente; GitHub Pages, gratis).

## Fuentes (consultadas el 2026-11-25)

- Normas de revisión de la App Store (4.5.3, 4.5.5, 4.8, 5.1.1(v)): https://developer.apple.com/app-store/review/guidelines/
- Rango de puntuación y clasificaciones en App Store Connect: https://developer.apple.com/help/app-store-connect/reference/leaderboards/ y https://developer.apple.com/help/app-store-connect/configure-game-center/configure-leaderboards/
- Clasificaciones recurrentes (WWDC21): https://developer.apple.com/videos/play/wwdc2021/10067
- App Juegos de Apple (iOS 26): https://developer.apple.com/games-app/
- Datos recogidos solo por Apple no se declaran: https://developer.apple.com/support/app-privacy-on-the-app-store
- Límites de iCloud clave-valor: https://developer.apple.com/documentation/foundation/nsubiquitouskeyvaluestore
- Registro de plugins locales en iOS: https://capacitorjs.com/docs/next/ios/custom-code
- Supabase: https://supabase.com/pricing · Firebase: https://firebase.google.com/pricing · Cloudflare D1: https://developers.cloudflare.com/d1/platform/pricing/
- Prueba cerrada de Google Play: https://support.google.com/googleplay/android-developer/answer/14151465
- Protección contra manipulación en Play Games: https://android-developers.googleblog.com/2014/12/google-play-game-services-ends-year.html
- Plugins: registro de npm (`registry.npmjs.org`, `api.npmjs.org/downloads`) y API de GitHub de cada repo
  (github.com/openforge/capacitor-apple-game-center, github.com/modbender/capacitor-play-games,
  github.com/DZK-Consulting/capacitor-game-services, github.com/enso-works/capacitor-game-center,
  github.com/byVik/capacitor-plugins, github.com/osmanraifgunes/capacitor-game-connect,
  github.com/Cap-go/capacitor-icloud-kv).
