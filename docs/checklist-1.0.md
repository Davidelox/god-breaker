# Checklist para publicar la 1.0 en la App Store (iOS)

_Auditoría del 2026-11-30 (Mac, Xcode 27.2). Estado del repo: v0.19.0 con mucho trabajo sin commit (anuncios, Game Center,
guía, correcciones). `npm test`: 105 tests, todos pasan. Requisitos de Apple y Google consultados el 2026-11-30 (fuentes al final)._

Decisión de partida (David): **1.0 sin anuncios, sin cuenta propia ni servidor y como «no comerciante»**. Con eso la
etiqueta de privacidad puede ser **«Datos no recopilados»** y no se publica dirección ni teléfono en la ficha.

Leyenda: **[B]** bloquea la subida o la revisión · **[I]** mala impresión o riesgo real de rechazo · **[R]** recomendable.
Quién: **Dev** = desarrollador (código y proyectos), **David** = cuentas, consolas, pruebas en el iPhone.

---

## Orden de trabajo y horas

| # | Paso | Quién | Horas |
|---|---|---|---|
| 0 | Commit del trabajo actual ("update repos") y rama `anuncios` desde ese commit | David / ayudante | 0,25 |
| 1 | Crear la app en App Store Connect (reserva el nombre), estado DSA «no comerciante» | David | 0,5-1 |
| 2 | Quitar anuncios del build (§1) | Dev | 2-3 |
| 3 | Info.plist, `PrivacyInfo.xcprivacy`, solo iPhone, pantalla de carga, enlace de privacidad, versión 1.0.0 (§2, §5) | Dev | 4-5 |
| 4 | Revisión del arquitecto de 2 y 3 (toca `ios/`, `android/`, `capacitor.config.json`) | Arquitecto | 0,5 |
| 5 | Páginas de privacidad y soporte (texto: Dev; publicar en GitHub Pages: David) | Dev + David | 1,5-2 |
| 6 | Game Center en App Store Connect: 4 clasificaciones (§3) | David | 1-2 |
| 7 | iPhone conectado, firma, Archive, subida y TestFlight interno (§4) | David | 2-3 |
| 8 | Pruebas en el iPhone real (§4.3) y corregir lo que salga | David + Dev | 3-5 + correcciones |
| 9 | Ficha: textos en/es, capturas, etiqueta de privacidad, edad, accesibilidad, notas para revisión (§2) | David (textos: Dev) | 4-6 |
| 10 | Enviar a revisión con las clasificaciones en la versión; publicación manual al aprobarse | David | 0,5 + 1-3 días de espera |

**Total: unas 20-28 h** (Dev 8-11 h, David 12-17 h) más la espera de revisión. Android, aparte (§6).

---

## 1. Quitar los anuncios del build de 1.0 [B]

**Estado comprobado**
- `package.json`: `@capacitor-community/admob` 8.4.2. `ios/App/CapApp-SPM/Package.swift` lo enlaza y `Package.resolved` trae
  `swift-package-manager-google-mobile-ads`, `swift-package-manager-google-user-messaging-platform` y `engine`
  (`@webview-native-ui`). `ios/App/App/capacitor.config.json` registra `AdMobPlugin`.
- `ios/App/App/Info.plist`: `GADApplicationIdentifier` (id de prueba) y `SKAdNetworkItems`.
- Android: `android/capacitor.settings.gradle:5-6` y `android/app/capacitor.build.gradle:12` incluyen el módulo;
  `AndroidManifest.xml` tiene el metadato `com.google.android.gms.ads.APPLICATION_ID`, `strings.xml` el `admob_app_id`.
  El permiso `AD_ID` lo añade el SDK de Google al fusionar el manifiesto.
- `src/config.js:170` `ADS_ENABLED = true`. Con `false` ya no se ve ningún botón ni oferta de continuar
  (`GameScene.js:650`, `:3130`, `TitleScene.js:183-203`) y la derrota va directa a `gameOver()`; `warmUp()` no hace nada.
- **Pero `ADS_ENABLED = false` no basta**: el SDK de Google seguiría dentro del binario con su `PrivacyInfo.xcprivacy`, que
  declara datos recopilados (el informe de privacidad del archivo lo mostraría) y es incompatible con «Datos no recopilados».
- `src/data/guide.js:59`: la línea «In the app, an optional ad gives a MAX» sale siempre, haya anuncios o no.
- Partida a medias: el campo `ads: { max, pending, cont }` de `run.js` se queda como está (no cambia `RUN_VERSION` ni
  `SAVE_VERSION`); con los anuncios apagados nunca se rellena.

**Qué hacer** (Dev, un solo commit en `master`, después de crear la rama `anuncios` con todo el código actual)
1. `npm uninstall @capacitor-community/admob`.
2. `src/core/ads.js:9`: cambiar el import del paquete por `registerPlugin('AdMob')` de `@capacitor/core` y una constante
   local `RewardAdPluginEvents = { Dismissed: 'onRewardedVideoAdDismissed' }`. Así el módulo compila sin el paquete y,
   para reactivar, basta reinstalar el plugin (el resto de `ads.js` y de `GameScene.js` no se toca).
3. `src/config.js:170`: `ADS_ENABLED = false`.
4. `src/data/guide.js:59`: incluir la línea solo si `ADS_ENABLED` (o quitarla).
5. `ios/App/App/Info.plist`: borrar `GADApplicationIdentifier` y `SKAdNetworkItems`.
6. Android: borrar el `<meta-data ... APPLICATION_ID>` de `AndroidManifest.xml` y `admob_app_id` de `strings.xml`.
7. `npm run cap:sync`: regenera `Package.swift`, `capacitor.config.json` de iOS y Android y los `.gradle`. En Xcode:
   File → Packages → Reset Package Caches; borrar `ios/App/build` (está en `.gitignore`).
8. README (sección «Anuncios»: aparcados, código en la rama `anuncios`, cómo reactivarlos) y CHANGELOG.

**Pruebas que lo confirman**
- `npm test` y `npm run build` en verde.
- `grep -ri admob ios/App/CapApp-SPM/Package.swift ios/App/App/capacitor.config.json android/*.gradle android/app/*.gradle`
  sin resultados; `Package.resolved` solo con `capacitor-swift-pm`.
- Xcode → Product → Archive → Organizer → clic derecho en el archivo → **Generate Privacy Report**: ningún tipo de dato
  recopilado, solo los manifiestos de Capacitor, Cordova y el de la app.
- En el iPhone: sin botón RANDOM MAX, sin oferta de continuar al perder, sin PRIVACIDAD DE ANUNCIOS en Ajustes, sin la
  línea de anuncios en la guía. Perder lleva al fin de partida normal.
- Android (cuando toque): `./gradlew :app:processReleaseMainManifest` y buscar `AD_ID` y `gms.ads` en el manifiesto
  fusionado (`android/app/build/intermediates/merged_manifests/`): nada.

**Etiqueta de privacidad**: sin el SDK, la app no envía nada fuera del dispositivo (comprobado: no hay `fetch` remoto, solo
`src/data/pack.js:21` lee archivos locales; `errors.js` solo copia el registro al portapapeles si el jugador lo pide).
Game Center lo gestiona Apple y no se declara. Respuesta en App Store Connect: **«No, no recopilamos datos de esta app»**.

Esfuerzo: 2-3 h (Dev) + revisión del arquitecto (toca proyectos nativos).

---

## 2. Requisitos de la App Store

### 2.1 Política de privacidad (URL y enlace dentro del juego) [B]
- **Estado**: no existe. No hay ningún enlace externo en `src/`.
- La norma 5.1.1(i) exige la URL en App Store Connect **y un enlace accesible dentro de la app**. La URL es obligatoria
  para todas las apps.
- **Qué hacer**:
  - Dev: `privacy.html` y `support.html` en inglés y español. Contenido de privacidad: responsable (nombre de David y email
    de contacto), «no recogemos datos personales; el progreso se guarda solo en el dispositivo; sin anuncios, analíticas ni
    seguimiento; Game Center lo gestiona Apple con su política», menores, cambios de la política, fecha.
  - David: publicarlas con GitHub Pages en un **repo aparte** (p. ej. `godbreaker-site` o `Davidelox.github.io`). No usar
    `docs/` de este repo: publicaría las notas internas.
  - Dev: botón **PRIVACY / PRIVACIDAD** en Ajustes (`TitleScene.openSettings`, `src/scenes/TitleScene.js:179`) que haga
    `window.open(URL, '_blank')`; en iOS Capacitor lo abre en Safari (`WebViewDelegationHandler.swift:324`). Texto en `es.js`.
- Esfuerzo: 1,5-2 h (Dev 1-1,5, David 0,5).

### 2.2 URL de soporte [B]
- Obligatoria en la ficha. La misma web: `support.html` con email de contacto y preguntas básicas (guardado, Game Center,
  cómo reiniciar el progreso). Incluido en 2.1.

### 2.3 `PrivacyInfo.xcprivacy` de la app [B]
- **Estado**: no existe en `ios/App/App/`. Capacitor y Cordova traen el suyo (vacío: no declaran APIs).
  `@capacitor/preferences` usa `UserDefaults` y **no trae manifiesto** (comprobado en `node_modules`); Capacitor indica que
  la app debe declararlo con el motivo **CA92.1**. Sin él, la subida recibe «ITMS-91053: Missing API declaration» y la
  revisión lo rechaza (obligatorio desde el 1-5-2024). Haptics y el plugin de Game Center no usan APIs de motivo obligatorio.
- **Qué hacer** (Dev): Xcode → File → New → File → App Privacy, target App, en `ios/App/App/PrivacyInfo.xcprivacy`
  (queda en la fase Resources del `project.pbxproj`) con: `NSPrivacyTracking` = false, `NSPrivacyTrackingDomains` vacío,
  `NSPrivacyCollectedDataTypes` vacío, `NSPrivacyAccessedAPITypes` = [`NSPrivacyAccessedAPICategoryUserDefaults` → `CA92.1`].
- Comprobar con el informe de privacidad del archivo (§1). Esfuerzo: 0,5 h.

### 2.4 `ITSAppUsesNonExemptEncryption` [B en la práctica]
- **Estado**: no está en `Info.plist`; cada build pediría la pregunta de exportación en App Store Connect y TestFlight.
- **Qué hacer** (Dev): `<key>ITSAppUsesNonExemptEncryption</key><false/>` (la app no cifra nada propio; solo HTTPS del
  sistema para Game Center). Esfuerzo: 5 min.

### 2.5 iPad: **recomendado solo iPhone** [B si se deja universal]
- **Estado**: `TARGETED_DEVICE_FAMILY = "1,2"` (`project.pbxproj:327` y `:349`): la app se declara también para iPad, solo en
  vertical y sin `UIRequiresFullScreen`.
- Universal obliga a capturas de iPad de 13" (2064 × 2752), a probar en iPad y choca con iPadOS 26+, que ignora
  `UIRequiresFullScreen` (TN3192) y empuja a admitir todas las orientaciones y el redimensionado de ventanas. Además, **una
  vez publicada para iPad no se puede quitar el iPad en una actualización**.
- **Qué hacer** (Dev): `TARGETED_DEVICE_FAMILY = 1` en Debug y Release. En iPad seguirá instalándose en modo iPhone; la
  revisión a veces lo prueba ahí: comprobarlo una vez en el simulador de iPad. Esfuerzo: 10 min + prueba.
- Alternativa: universal en la 1.0. Contrapartida: capturas de iPad y riesgo con la multitarea de iPadOS 26/27.

### 2.6 Pantalla de carga [I]
- **Estado**: es la de **Capacitor por defecto**: `Splash.imageset` es idéntico a la plantilla (fondo blanco con la «X» azul
  de Capacitor; md5 comprobado) y `LaunchScreen.storyboard` tiene fondo `systemBackgroundColor` (blanco). Al abrir el juego
  se ve un destello blanco con el logo de otra marca antes del fondo azul oscuro del juego.
- **Qué hacer** (Dev): generar `splash-2732x2732*.png` con fondo `#0c1020` y el orbe dorado centrado (ampliar
  `scripts/make-icons.mjs`) y poner el fondo del storyboard en ese color. iOS guarda en caché la pantalla de carga: para
  verla, borrar la app y reinstalar. Esfuerzo: 1-2 h.

### 2.7 Barra de estado [I]
- **Estado**: el juego ocupa toda la pantalla con fondo oscuro, pero `CAPBridgeViewController` usa `.default` si no hay
  `UIStatusBarStyle` en `Info.plist`: en iPhones en modo claro la hora y la batería salen **en negro sobre azul oscuro**.
- **Qué hacer** (Dev): `<key>UIStatusBarStyle</key><string>UIStatusBarStyleLightContent</string>` (Capacitor lo lee,
  `CAPBridgeViewController.swift:191`). Esfuerzo: 5 min.

### 2.8 Versión y número de build [B]
- **Estado**: `MARKETING_VERSION = 1.0`, `CURRENT_PROJECT_VERSION = 1` (bien). `package.json` dice `0.19.0` y es lo que muestra
  el menú (`src/version.js` vía `__APP_VERSION__`). El CHANGELOG tiene un `Unreleased` muy largo.
- **Qué hacer** (Dev): `package.json` → `1.0.0`; `CHANGELOG` → `[1.0.0]` con fecha (sin sacar la 0.20.0);
  `MARKETING_VERSION = 1.0.0`. Cada subida a TestFlight necesita un build mayor (1, 2, 3…): en Organizer → Distribute App
  dejar marcada la gestión automática del número de build. Android: `versionName "1.0.0"`, `versionCode` +1 por subida.
  Esfuerzo: 0,5 h.

### 2.9 Idiomas [R]
- **Estado**: `CFBundleDevelopmentRegion = en` y no hay `CFBundleLocalizations`: la ficha mostrará solo «Inglés» aunque el
  juego está en español.
- **Qué hacer** (Dev): `CFBundleLocalizations` = [`en`, `es`]. Ficha en inglés (principal) y español. Esfuerzo: 5 min.

### 2.10 Ficha de la App Store (David; textos los prepara el Dev)
| Campo | Requisito | Propuesta |
|---|---|---|
| Nombre | 30 caracteres, único en la tienda | «God Breaker». Reservarlo **ya** creando la app; si está cogido: «God Breaker: Myth Capture» |
| Subtítulo | 30 caracteres | EN «Break blocks, capture gods» · ES «Rompe bloques, captura dioses» |
| Descripción | Obligatoria, 4000 caracteres | Bucle de juego, 600 bestias + doradas, 100 dioses griegos, nórdicos y egipcios, hechizos, misiones, Game Center; «sin anuncios ni compras» |
| Palabras clave | Obligatorias, 100 bytes, separadas por comas | `brick breaker,balls,mythology,gods,monsters,collect,pixel,arcade,greek,norse,egypt,roguelike` (ajustar a 100 bytes; no repetir palabras del nombre) |
| Texto promocional | Opcional, 170 caracteres | — |
| URL de soporte | Obligatoria | `support.html` (§2.1) |
| URL de privacidad | Obligatoria | `privacy.html` (§2.1) |
| Copyright | Obligatorio | «2026 + nombre legal de David» |
| Categoría | — | Principal **Juegos → Arcade**; secundaria **Juegos → Casual** |
| Precio | — | Gratis, todos los países |
| Contacto de revisión | Obligatorio (nombre, email, teléfono con +34) | David |
| Notas para la revisión | 4000 bytes | «Single-player offline game. No account, no ads, no in-app purchases. Game Center leaderboards from the main menu (RANKINGS).» |
| Derechos de contenido | — | No contiene contenido de terceros (sprites generados por código; fuentes OFL; Phaser MIT) |

- **Capturas** [B]: 1-10 por tamaño, PNG/JPG **sin canal alfa**, que muestren el juego en marcha (2.3.3), no la portada.
  La página de Apple pide como mínimo **iPhone con Dynamic Island, pantalla mediana** (1206 × 2622 o 1179 × 2556) y acepta
  la grande (1320 × 2868) para reducir: **subir los dos juegos** (simulador iPhone 18 Pro y 18 Pro Max, Cmd+S) y así vale
  cualquiera de las dos lecturas. 4-6 capturas por idioma: partida con combo, captura de una bestia, un dios, colección,
  hechizo MAX, misiones.
- **Clasificación por edad** [B] (cuestionario nuevo: 4+, 9+, 13+, 16+, 18+): respuesta honesta probable «violencia de dibujos
  o fantasía: poco frecuente» → **9+**; sin compras, sin anuncios, sin chat, sin contenido generado por usuarios, sin web
  libre, sin azar de pago. Los nombres de Game Center son de Apple. Decide David.
- **Etiquetas de accesibilidad** [I]: rellenar la sección «Accesibilidad de la app» (aunque sea «ninguna función»). Un
  desarrollador informó (foro de Apple, mayo de 2026) de que su app no aparecía en la tienda hasta completarla.
- **DSA** [B para la UE]: Business → Agreements → Compliance → Digital Services Act → «This is not a trader account»
  (titular de la cuenta). No se publica nada. Hacerlo pronto: hay casos de verificación lenta.
- **Acuerdos**: solo el de la licencia del programa (app gratis); no hace falta el de apps de pago ni datos bancarios.
- **Vendedor**: en una cuenta individual la tienda muestra el **nombre legal de David** como vendedor (no se puede cambiar).

### 2.11 Normas de revisión que pueden afectar (versión del 16-10-2026)
- **1.1.1 (religión)**: los dioses son de panteones históricos (griego, nórdico, egipcio; `src/data/bestiary.js:542`), como
  en muchos juegos publicados: riesgo bajo. Hay figuras de religiones vivas entre las bestias (Yama, Naga, Garuda): no
  ponerlas en capturas ni en la descripción.
- **2.1 / 2.3**: nada provisional (la pantalla de Capacitor de §2.6 cuenta como tal), metadatos y capturas fieles al juego,
  sin mencionar Android ni la web.
- **4.2 (funcionalidad mínima)**: un juego completo en WebView con Game Center y vibración nativa no es «una web empaquetada»:
  riesgo bajo.
- **5.1.1**: enlace de privacidad dentro de la app (§2.1). **4.5.5**: no se muestra el Player ID de Game Center (comprobado).
- **Leyes de verificación de edad** (Utah desde el 6-5-2026, Louisiana desde el 1-7-2026): las herramientas de Apple
  (Declared Age Range) son para apps con contenido por edades o cuentas; con 9+ y sin cuenta no hay nada que programar.
  Contestar bien el cuestionario de edad es lo que cuenta.
- **SDK**: desde el 28-4-2026 las subidas deben hacerse con Xcode 26 o posterior; Xcode 27.2 ya instalado: OK.

---

## 3. Game Center en App Store Connect (David, 1-2 h)

**Estado comprobado**: `ios/App/App/App.entitlements` con `com.apple.developer.game-center` y `CODE_SIGN_ENTITLEMENTS` en
Debug y Release; plugin `GameServicesPlugin.swift` registrado en `BridgeViewController.swift`; ids en
`src/core/gameServices.js:10-13`. Falta `DEVELOPMENT_TEAM` (se rellena al elegir el equipo en Xcode).

**Pasos**
1. Xcode → target App → Signing & Capabilities: Team = la cuenta de pago, «Automatically manage signing». Debe salir la
   capacidad **Game Center** (ya está en el entitlements); Xcode registra el bundle id `com.davidelox.godbreaker` solo.
   Commit del `project.pbxproj` resultante (lleva `DEVELOPMENT_TEAM`).
2. App Store Connect → Apps → + → Nueva app: iOS, nombre, idioma principal **English (U.S.)**, bundle id, SKU `godbreaker-ios`.
3. En la app → **Game Center** → Leaderboards → + (cada una con nombre en inglés y español, formato Integer, orden «High to
   Low», envío «Best score»):

   | Reference ID (definitivo) | Tipo | Rango | Nombre EN / ES | Sufijo EN / ES |
   |---|---|---|---|---|
   | `gb.score.alltime` | Classic | 0 – 100.000.000 | High Score / Récord | points / puntos |
   | `gb.score.weekly` | Recurring, duración 1 semana, inicio el lunes siguiente | 0 – 100.000.000 | Weekly Score / Récord semanal | points / puntos |
   | `gb.turn.alltime` | Classic | 0 – 10.000 | Best Turn / Mejor turno | turns / turnos |
   | `gb.collection` | Classic | 0 – 1.200 | Beasts Captured / Bestias capturadas | beasts / bestias |

   Los ids no se pueden reutilizar ni borrar una vez publicados. Rangos holgados a propósito (estrecharlos borra puntuaciones).
4. En la **versión 1.0** → sección Game Center: activarla y **Select Leaderboards** → las 4. La primera vez van
   **en el mismo envío** que la versión; sin eso no aparecen en producción.
5. Prueba: Apple ya **no tiene entorno sandbox de Game Center**: los builds de Xcode y de TestFlight usan el servidor real con
   la cuenta normal del jugador, y las clasificaciones funcionan en cuanto están añadidas a la versión (antes de la revisión).
   Las puntuaciones de prueba son visibles para los amigos de esa cuenta. Al terminar, «Remove leaderboard test data» en
   App Store Connect. **Corregir el README** (sección Game Center), que habla de cuenta sandbox.
6. Comprobar en el iPhone: banner «Bienvenido» de Game Center al abrir; terminar una partida → RANKINGS (menú principal)
   muestra la puntuación en récord, semanal y turno; capturar una bestia nueva sube `gb.collection`; sin sesión de Game
   Center el botón muestra el aviso rojo y el juego sigue igual.

---

## 4. TestFlight y pruebas en el iPhone

### 4.1 Preparar (David, 1 h)
1. Conectar el iPhone por cable, «Confiar», y activar **Modo de desarrollador** (Ajustes → Privacidad y seguridad); Xcode
   registra el dispositivo en la cuenta.
2. `npm run ios`, elegir el iPhone como destino y ▶ (build de depuración) para una primera prueba rápida.

### 4.2 Subir a TestFlight (David, 1-2 h la primera vez)
1. `npm run cap:sync` (siempre antes de archivar: la app lleva una copia de `dist/`).
2. Xcode: destino «Any iOS Device (arm64)» → Product → **Archive** (configuración Release).
3. Organizer → **Distribute App** → App Store Connect → Upload (firma automática, número de build automático).
4. Esperar el procesado (5-30 min). Con `ITSAppUsesNonExemptEncryption = NO` no pregunta por cifrado.
5. App Store Connect → TestFlight → Internal Testing → grupo con David (hasta 100 miembros del equipo, **sin revisión**,
   cada build dura 90 días). Instalar con la app TestFlight del iPhone.
6. Amigos sin acceso a App Store Connect: grupo externo con enlace público; el primer build pasa una revisión beta (~1 día).

### 4.3 Qué comprobar en el iPhone real antes de enviar
- **Instalación limpia**: pantalla de carga oscura (§2.6), tutorial, idioma, barra de estado legible (§2.7), nada tapado por
  la isla ni por la barra de inicio en menú, partida, colección, guía y pausa.
- **Rendimiento**: 60 fps estables con muchos orbes y x6/x8; sin calentamiento excesivo en 20 min; modo de bajo consumo.
- **Guardado**: jugar, cerrar desde el multitarea, reabrir → progreso y CONTINUE intactos. Matar la app a mitad de
  lanzamiento, durante una captura y al perder (casos de `docs/revision-bugs.md`). **Actualización**: instalar el build N,
  jugar, instalar el build N+1 por TestFlight → progreso intacto.
- **Segundo plano**: salir 10+ min y volver (si iOS mató la vista web, Capacitor recarga y el juego debe volver al menú con
  la partida guardada); llamada o Siri en mitad de partida → el audio vuelve.
- **Audio**: interruptor de silencio, volumen, auriculares Bluetooth; nada suena con la app en segundo plano.
- **Vibración**: los tres niveles, y apagada en Ajustes del juego.
- **Sin red** (modo avión): el juego entero funciona; Game Center no bloquea; al volver la red se suben los récords.
- **Game Center**: §3 paso 6.
- **Enlaces**: PRIVACIDAD abre Safari y se vuelve al juego.
- **Sin anuncios** en ningún sitio (§1).

---

## 5. Calidad mínima: proyectos nativos y código

| Punto | Estado comprobado | Acción |
|---|---|---|
| Permisos iOS | Sin claves `NS*UsageDescription` ni `UIBackgroundModes`: correcto, no se usan cámara, micro, ubicación… | Nada |
| ATS | Sin `NSAppTransportSecurity`: el juego carga de `capacitor://` y no pide nada por red | Nada |
| Esquema de URL | iOS sin `CFBundleURLTypes`; Android con `custom_url_scheme` de la plantilla sin `intent-filter` (sin efecto) | Nada |
| Textos por defecto | `CFBundleDisplayName`, `app_name` y `title_activity_main` = «God Breaker»; ya no queda «My App» | Nada |
| Pantalla de carga | Plantilla de Capacitor | §2.6 |
| Icono | 1024 × 1024 sin alfa (orbe dorado); Android regenerado | Nada |
| Barra de estado | Texto oscuro posible | §2.7 |
| Depuración | `capacitor.config.json` sin `server.url`; la inspección web de Capacitor solo está activa en Debug | Nada |
| Arranque en frío | `src/main.js:29-36` espera a restaurar Preferences antes de arrancar; un guardado de versión más nueva se abre en solo lectura | Probar §4.3 |
| Proceso web terminado | Capacitor recarga la vista web (`WebViewDelegationHandler.swift:164`) | Probar §4.3 |
| Segundo plano | `audio.js:174` suspende el audio al ocultarse; Phaser para el bucle | Probar §4.3 |
| Android: botón atrás | Sin `@capacitor/app`: atrás cierra la actividad (ver `docs/revision-bugs.md`) | Solo para Android (§6) |
| Tests | 105/105 en verde | Repetir tras §1 |

---

## 6. Android (resumen, más adelante)
- Cuenta de Google Play: **25 $ una vez**, verificación de identidad; cuenta personal → **prueba cerrada con 12 testers
  durante 14 días seguidos** antes de pedir producción.
- Firma: generar la **clave de subida** (keystore) y guardarla con su contraseña fuera del repo y con copia; activar Play App
  Signing. `versionCode` 1 y `versionName` 1.0.0; subir un **AAB** (`./gradlew bundleRelease`).
- `targetSdk 36`: cumple el requisito de apps nuevas (API 36 desde el 31-8-2026).
- Quitar AdMob (§1, ya incluido) y comprobar que el manifiesto fusionado no tiene `AD_ID`.
- Play Console: **Data Safety** «no se recopilan ni comparten datos», «sin anuncios», cuestionario de contenido (IARC),
  **público objetivo 13+** (con menores de 13 aplica la política de Familias), política de privacidad (misma URL), acceso
  a la app «sin restricciones».
- Código: `@capacitor/app` para el botón atrás (pausa en vez de cerrar); comprobar que el enlace de privacidad abre el
  navegador (si no, `@capacitor/browser`); Play Games Services v2 para las clasificaciones (fase 3 de
  `docs/cuenta-y-leaderboards.md`, ~10 h, revisión del arquitecto).
- Pantalla de carga de Android 12+ (tema `AppTheme.NoActionBarLaunch` con el icono) y `drawable*/splash.png` con el fondo oscuro.

---

## Decisiones de David
1. **Solo iPhone en la 1.0** (recomendado; el iPad no se puede quitar después) o universal.
2. **Email de contacto público** para soporte y privacidad (uno dedicado, no el personal) y dónde publicar las páginas.
3. **Nombre** si «God Breaker» está cogido, subtítulo e idioma principal (recomendado inglés + español).
4. **Respuestas de edad** (probable 9+).
5. **Publicar como 1.0.0** directamente, sin sacar la 0.20.0 (recomendado).
6. Publicación **manual** al aprobarse (recomendado, para revisar la ficha en vivo antes).

## Fuentes (consultadas el 2026-11-30)
- Normas de revisión (última actualización 16-10-2026): https://developer.apple.com/app-store/review/guidelines/
- Requisito de SDK (Xcode 26, desde el 28-4-2026): https://developer.apple.com/news/upcoming-requirements/
- Capturas: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications
- Campos de la ficha y límites: https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information
- Privacidad en App Store Connect (URL obligatoria): https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy
- Clasificación por edad: https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions
- DSA (no comerciante): https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements
- Etiquetas de accesibilidad: https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels y https://developer.apple.com/forums/thread/827270
- Verificación de edad (Utah, Louisiana): https://developer.apple.com/news/?id=f5zj08ey
- Manifiesto de privacidad en Capacitor (Preferences → CA92.1): https://capacitorjs.com/docs/ios/privacy-manifest
- ITMS-91053 (APIs sin declarar): https://developer.apple.com/forums/thread/750952
- `UIRequiresFullScreen` obsoleto en iPadOS 26 (TN3192): https://developer.apple.com/forums/thread/792735 y https://developer.apple.com/news/site-updates/
- Probar Game Center (sin sandbox; añadir a la versión): https://developer.apple.com/help/app-store-connect/configure-game-center/overview-of-testing-game-center
- TestFlight, probadores internos: https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers
- Google Play, prueba cerrada de 12 testers: https://support.google.com/googleplay/android-developer/answer/14151465
- Google Play, nivel de API objetivo: https://developer.android.com/google/play/requirements/target-sdk
