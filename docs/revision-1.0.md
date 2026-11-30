# Revisión técnica de la 1.0 (anuncios retirados, privacidad iOS, solo iPhone, carga, Ajustes)

_2026-11-30, arquitecto. Sobre el trabajo sin commit (`git diff HEAD` + archivos nuevos). `npm test`: 87/87 en verde._

## Hallazgos

1. **[Confirmado, bloquea la revisión] No hay enlace de privacidad dentro de la app.** `src/config.js:167-168`:
   `PRIVACY_URL = ''` y `SUPPORT_URL = ''`, así que en Ajustes solo sale CRÉDITOS (`TitleScene.js:199`). Con esto la
   norma 5.1.1(i) rechaza el envío. Corrección: poner las dos URL publicadas antes de archivar y luego `npm run build` + `npm run cap:sync`.
2. **[Confirmado, incorrecto] La versión que se ve es 0.19.0.** `package.json:4` = `0.19.0` → el menú y CRÉDITOS muestran
   «v0.19.0», mientras que `MARKETING_VERSION = 1.0` (`project.pbxproj:325/348`) y Android `versionName "1.0"`. Corrección
   (checklist §2.8): `package.json` 1.0.0, `MARKETING_VERSION = 1.0.0` y `versionName "1.0.0"`.

Nada más rompe, pierde datos ni bloquea. Nota menor: `android/app/build/` (ignorado por git) guarda cachés de la build con
AdMob. El manifiesto fusionado de release regenerado está limpio, pero conviene `./gradlew clean` antes del primer AAB.

## Qué se ha comprobado (sin problemas)

1. **Derrota y guardado.** La derrota en `endTurn` (`GameScene.js:2796-2801`) pone `turnSnap = null` y guarda `defeated: true`.
   `onDefeat` (`:3009`) espera a las capturas, vuelve a guardar y llama a `gameOver` → `finishRun` (una sola vez por `gameRecorded`).
   Al hacer CONTINUE con una partida `defeated`, `create()` (`:206`) deja `state = 'resolving'` sin `autoSave`, así que no
   aparece QUIT (solo sale en `aim`), no salen consejos (`checkTips` exige `aim`) y no se puede apuntar. Va a `onDefeat` y la
   partida se anota una sola vez. NEW GAME sobre una partida derrotada también la anota una sola vez (`TitleScene.js:225-227`).
   No quedan referencias a `adState`, `revive`, `showContinueOffer`, `refreshAdButton` ni a estados raros (solo
   aim/shooting/resolving/over). Las partidas de la versión con anuncios cargan bien: `sanitizeRun` sanea `ads`, `cont` y
   `adSpells`, y `restoreRun` ignora `ads` (solo se perdería un MAX pendiente, y solo en equipos de desarrollo).
   `reviveRun`, `sanitizeAds`, `MAX_AD_USES`, `AD_MAX_SPELLS` y `audio.hold/release` ya no se usan, pero no molestan.
2. **Rastro de anuncios.** Ninguna coincidencia de admob, GAD, google-mobile-ads, AD_ID, SKAdNetwork, fakeads, ads.js ni gms.ads
   en `src/`, `ios/`, `android/` (fuentes), `package*.json`, `dist/` ni `public/` de iOS y Android. `Package.swift` solo
   lleva Capacitor, Haptics y Preferences; `Package.resolved` solo `capacitor-swift-pm`; `capacitor.config.json` y
   `capacitor.plugins.json` sin AdMob; `node_modules/@capacitor-community` ya no existe. Build de producción en un directorio
   temporal, idéntica a `dist/`: sin textos de anuncios (solo la clave `adSpells` de las estadísticas). El manifiesto
   fusionado de release (`processReleaseMainManifest`) solo pide INTERNET, VIBRATE y el permiso del receptor propio.
3. **iOS.** `PrivacyInfo.xcprivacy` válido (`plutil`): sin tracking, sin datos recogidos, UserDefaults → CA92.1. Es lo
   correcto: Preferences usa UserDefaults y no trae manifiesto; Haptics y GameKit no usan APIs con motivo obligatorio;
   Capacitor y Cordova traen los suyos. En `project.pbxproj` los ids nuevos son únicos y está en la fase Resources.
   `xcodebuild -list` sin errores, y la build Release para el simulador compila y lleva `PrivacyInfo.xcprivacy`,
   `UIDeviceFamily = [1]`, `ITSAppUsesNonExemptEncryption = false` y `UIStatusBarStyleLightContent` (Capacitor lo lee
   con `UIViewControllerBasedStatusBarAppearance = true`). Solo admite vertical. `LaunchScreen.storyboard` usa #0c1020 y la
   imagen `Splash`, que existe; los 3 splash son 2732×2732 sin alfa, con el orbe centrado. `App.entitlements` lleva Game Center
   en Debug y Release. `GameServicesPlugin` se registra en `BridgeViewController` y `jsName` coincide con `registerPlugin('GameServices')`.
4. **Ajustes.** Los botones se activan con `pointerup`, que Phaser procesa dentro del evento `touchend` (cuenta como gesto del
   usuario). En iOS, `window.open(url, '_blank')` → `createWebViewWith` → `UIApplication.shared.open`, que abre Safari, así que no
   hace falta `@capacitor/browser`. En Android, sin ventanas múltiples, la navegación pasa por `Bridge.launchIntent` → abre el
   navegador. _Sospecha baja_: comprobarlo una vez en cada dispositivo cuando haya URL. Los créditos y las licencias (Phaser MIT;
   Press Start 2P y VT323 con OFL 1.1) son correctos.
5. **Android.** Sin cambios frente a HEAD salvo los iconos. Los `.gradle` y `capacitor.plugins.json` regenerados solo llevan
   Haptics y Preferences; `assets/public` coincide con `dist/`.
6. **Tests.** `ads.test.js` solo probaba `ads.js` (ya quitado) y la configuración de anuncios. La derrota guardada,
   `defeated`/`cont`, `reviveRun`, `sanitizeAds`, `adSpells` y el almacén de solo lectura siguen en `tests/run.test.js`
   (líneas 130-221). No se pierde cobertura de nada que siga existiendo.
