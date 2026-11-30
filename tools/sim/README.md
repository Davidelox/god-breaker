# Simulador de partidas (auditoría de equilibrio)

Herramientas de `docs/auditoria-equilibrio.md`. No tocan `src/`: el bot corre dentro de la página (`?debug`) y avanza el juego a mano con `game.headlessStep` (sin dibujar) y un `Date.now` virtual, así una partida de 60 turnos tarda ~2 s.

1. `npm run dev` (puerto 5173) y Chrome sin pantalla: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --remote-debugging-port=9333 --user-data-dir=/tmp/gbprof about:blank`
2. Un trabajo es un JSON: `{"name":"x","pol":"naive|smart|casual|expert|lab","games":40,"seed":10,"campaignLen":3,"speed":1,"maxTurn":150,"profile":{"kind":"fresh|advanced","tutorial":true},"patches":[{"file":"src/config.js","find":"...","replace":"..."}]}`.
   `patches` reescribe en vuelo el JS que sirve Vite (el repo no cambia): sirve para probar constantes.
3. `node run.mjs trabajo.json` escribe `<name>.out.json`; los `an*.mjs` leen `res/` y `resv/` y sacan las tablas del informe.

Extras: `CDP_PORT=9400 node run.mjs ...` usa otro puerto de depuración (varios Chrome en paralelo, un perfil de usuario distinto cada uno); `"resume":true` en el JSON continúa un trabajo cortado; el runner reintenta una partida si la página se recarga.
