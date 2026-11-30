# Anuncios aparcados (AdMob, recompensa voluntaria)

Quitados del build de la 1.0 (decisión de David, 2026-11-30). Diseño y decisiones: `docs/anuncios.md`.
`archive/` es solo documentación y copias: Vite no lo importa, Capacitor solo copia `dist/` y los tests (`tests/`) no lo ven;
no entra en ninguna app. Las copias `.bak`/`.js` de aquí no se ejecutan.

## Qué hay
- `antes/`: copias de los archivos tal como estaban con anuncios (`src/core/ads.js`, `tests/ads.test.js.bak`, `src/config.js`,
  `GameScene.js`, `TitleScene.js`, `es.js`, `guide.js`, `package.json`/`package-lock.json` y los archivos nativos en `native/`).
  Son copias completas, no trozos: copia solo lo que toque.
- `quitar-anuncios.patch`: diff de antes -> después (rutas relativas a la raíz del repo). OJO: en `config.js`, `TitleScene.js`,
  `es.js` e `Info.plist` el patch mezcla también cambios de la 1.0 que no son de anuncios (Ajustes con enlaces y créditos,
  `ITSAppUsesNonExemptEncryption`, barra de estado, iPad). No lo apliques entero con `-R`: úsalo para ver qué volver a poner.

## Qué se quitó y qué se dejó
- Quitado: `src/core/ads.js`, `tests/ads.test.js`; en `GameScene.js` el botón MAX AL AZAR, los avisos de MAX, la oferta de
  continuar con anuncio (`showContinueOffer`, `revive`, `adFailText`) y `adState`/`shotAd`; en `TitleScene.js` AD PRIVACY;
  en `config.js` `ADS_ENABLED`, `ADS_CONFIG`, `CONTINUE_CHANCE`, `FAKE_ADS`; textos de `es.js`; la línea de la guía; el plugin
  `@capacitor-community/admob`; en iOS `GADApplicationIdentifier` y `SKAdNetworkItems`; en Android el meta-data y `admob_app_id`.
- Se dejó (no depende de los anuncios): `run.js` (`defeated`, `reviveRun`, campo `ads`, `adSpells`), `MAX_AD_USES` (config) y
  `AD_MAX_SPELLS` (specials.js), con sus tests. `onDefeat()` ahora guarda la derrota y va directo a `gameOver()`.

## Restaurar
1. `npm install --save-exact @capacitor-community/admob@8.4.2` y `npm run cap:sync` (regenera `Package.swift`, gradle y plugins).
2. Copiar `antes/src/core/ads.js` a `src/core/` y `antes/tests/ads.test.js.bak` a `tests/ads.test.js`.
3. Volver a poner en `config.js` el bloque `ADS_ENABLED`/`ADS_CONFIG`/`CONTINUE_CHANCE`/`FAKE_ADS` (de `antes/src/config.js`).
4. `GameScene.js`: reponer imports, `adState`, `adsChanged`/`warmUp`, `adBtn`, `refreshAdButton`, el bloque de `fire()` con
   `adSpell`, `ads` en `snapshot()` y `restoreRun()`, la sección «Anuncios voluntarios» y la rama de `onDefeat()` (ver `antes/`).
   `TitleScene.js`: el `import`, `more` y el botón AD PRIVACY. `es.js` y `guide.js`: las líneas quitadas.
5. Nativo: `GADApplicationIdentifier` y `SKAdNetworkItems` en `Info.plist`; meta-data en `AndroidManifest.xml` y `admob_app_id` en `strings.xml`.
6. Con anuncios, la etiqueta de privacidad y la de `PrivacyInfo.xcprivacy` cambian: revisar `docs/checklist-1.0.md` §1 y `docs/anuncios.md`.
