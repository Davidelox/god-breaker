# God Breaker

Rompebloques por turnos en pixel art. Eres un cazador humano encargado de vencer y capturar seres de la mitología y dioses griegos, nórdicos y egipcios, lanzando orbes. Completa el bestiario de 600 bestias (también sus versiones doradas, «gold»).
El juego está en inglés; la documentación del proyecto, en español.
Hecho con [Phaser 4](https://phaser.io) y Vite. Se juega en el navegador y se empaqueta como app de Android e iOS con [Capacitor](https://capacitorjs.com).

## Comandos

```bash
npm install      # instalar dependencias
npm run dev      # servidor de desarrollo (http://localhost:5173, también accesible desde el móvil en tu red)
npm test         # tests
npm run build    # versión final en dist/
```

## App móvil (Capacitor)

Los proyectos nativos están en `android/` e `ios/` y se suben al repo. Identificador de la app: `com.davidelox.godbreaker` (`capacitor.config.json`). Solo vertical.

```bash
npm run cap:sync   # compila el juego y lo copia a las dos apps
npm run ios        # compila, copia y abre el proyecto en Xcode (solo Mac)
npm run android    # compila, copia y abre el proyecto en Android Studio
```

- Después de cambiar el juego hay que volver a ejecutar `npm run cap:sync` (o `ios` / `android`): las apps llevan una copia de `dist/`.
- iOS solo se puede compilar en el Mac (Xcode). Android, en los dos equipos.
- Android necesita **Java 21** para compilar (Capacitor 8). Ni el 17 ni el 25 sirven: con el 25, Gradle 8.14 falla con «Unsupported class file major version 69».
  - Mac: `brew install openjdk@21` y en `~/.gradle/gradle.properties` la línea `org.gradle.java.home=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home`. Con eso `./gradlew assembleDebug` (dentro de `android/`) funciona tal cual.
  - Windows: instalar un JDK 21 y poner su ruta en `org.gradle.java.home` de `%USERPROFILE%\.gradle\gradle.properties`.
  - Android Studio: Settings → Build Tools → Gradle → Gradle JDK = el JDK 21.
- En la app, el guardado y la partida a medias se copian también en el almacenamiento nativo (`src/core/nativeStorage.js`), y la vibración usa el motor háptico del móvil.
- En Xcode, elige un simulador de iPhone y pulsa ▶. Para depurar la vista web: Safari del Mac → menú Desarrollo → el simulador o el iPhone.

### Clasificaciones de Game Center (iOS)

Solo en la app de iOS (en web y Android no hay). Código: `ios/App/App/GameServicesPlugin.swift` y `src/core/gameServices.js`.

En App Store Connect (app → Game Center) hay que crear 4 clasificaciones con estos ids exactos (no se pueden borrar una vez publicadas), formato entero, orden descendente, nombres en inglés y español, y añadirlas a la versión que se envíe:

| Id | Tipo | Rango de puntuación |
|---|---|---|
| `gb.score.alltime` | Clásica, mejor puntuación | 0 - 100.000.000 |
| `gb.score.weekly` | Recurrente semanal, mejor | 0 - 100.000.000 |
| `gb.turn.alltime` | Clásica, mejor | 0 - 10.000 |
| `gb.collection` | Clásica, mejor | 0 - 1.200 |

Los rangos son orientativos y holgados a propósito: estrecharlos después borra las puntuaciones que queden fuera. Ajusta el tope del cliente (`MAX_POINTS_PER_TURN`) con partidas reales.

Para probar: Apple ya no tiene sandbox de Game Center. Los builds de Xcode y de TestFlight usan el servidor real con la cuenta normal del jugador, y las clasificaciones funcionan en cuanto están añadidas a la versión en App Store Connect (antes de la revisión). Las 4 se añaden a la versión 1.0 (sección Game Center → Select Leaderboards) y se envían juntas con ella. Las puntuaciones de prueba las ven los amigos de esa cuenta: al terminar, «Remove leaderboard test data». Compila con tu equipo de firma en Xcode (la capacidad Game Center ya está en `App.entitlements`) y abre RANKINGS en el menú principal. El simulador no sirve para enviar puntuaciones reales. Pasos completos: `docs/checklist-1.0.md` §3.

### Anuncios (aparcados)

La 1.0 sale **sin anuncios**: el código (AdMob, MAX aleatorio y continuar al perder) está guardado en `archive/anuncios/` con un `LEEME.md` que explica cómo restaurarlo. `archive/` es solo documentación y copias: no se importa ni entra en ninguna app. Diseño: `docs/anuncios.md`.

### Publicar 1.0

Resumen de lo que falta para la App Store (solo iPhone, sin anuncios, sin cuenta ni servidor): páginas de privacidad y soporte (rellenar `PRIVACY_URL` y `SUPPORT_URL` en `src/config.js`: los botones de Ajustes solo salen si hay URL), Game Center en App Store Connect, firma, Archive, TestFlight, ficha y envío. Todo, con pasos, requisitos y fuentes: `docs/checklist-1.0.md`.

## Hoja de sprites

Con `npm run dev` en marcha, abre `http://localhost:5173/tools/bestiario.html` para ver los 600 sprites por origen.

## Parámetros de prueba (en la URL)

| Parámetro | Efecto |
|---|---|
| `?gold` (o `?shiny`) | Probabilidad de versión dorada del 25 % |
| `?debug` | Expone `window.__game` también en la versión final |
| `?safe=59,34` | En vista de móvil, simula la zona segura de un iPhone (px arriba, abajo) |

Ejemplo: `http://localhost:5173/?gold`

## Estructura

```
src/
  core/      errores, guardado versionado, números aleatorios
  data/      bestiario, elementos, hechizos, orbes, misiones y packs
  gfx/       sprites generados por código (beastArt.js: bestias) y componentes de interfaz
  scenes/    Boot, Title, Game, Collection
tests/       tests con Vitest
```

## Control de errores

- Los errores no capturados se guardan en `localStorage` (`beastbreaker.errorlog`, últimos 25) y muestran una pantalla con «Reiniciar» y «Copiar informe».
- El guardado (`beastbreaker.save`) tiene número de versión. Si está dañado se guarda una copia en `beastbreaker.save.corrupt` y se empieza de cero sin que el juego se cierre.
- Si cambias el formato del guardado, sube `SAVE_VERSION` y añade una migración en `src/core/save.js`.

## Versiones

- Se sigue [SemVer](https://semver.org/lang/es/). La versión de `package.json` aparece en la pantalla de título.
- Cada cambio se anota en `CHANGELOG.md`, en la sección *Unreleased*.
- Para publicar una versión: `npm version minor` (o `patch` / `major`), mueve *Unreleased* a la nueva versión y ejecuta `git push --follow-tags`.
- Para los commits se usa [Conventional Commits](https://www.conventionalcommits.org/es/) (`feat:`, `fix:`, `chore:`…).
