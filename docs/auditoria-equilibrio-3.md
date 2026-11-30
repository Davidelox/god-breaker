# Auditoría de equilibrio 3: dificultad variable oculta por partida (2026-11-30)

## Qué se ha implementado
- `DIFFICULTY_SWING = 0.45` (`src/config.js`; 0 lo apaga). Al empezar una partida nueva, `GameScene.init` sortea `f = 1 + 0,45·(2·Math.random() − 1)` (uniforme en [0,55; 1,45]) con `rollDifficulty()` (`src/core/run.js`, azar inyectable) y fija `hpPerTurn = HP_PER_TURN · f`. No cambia nada más (ni `BOSS_HP`, ni la rampa, ni capturas ni objetivos).
- La partida usa `Math.random`, que el simulador siembra: mismas semillas = mismas partidas. Con `DIFFICULTY_SWING = 0` no se gasta azar (la secuencia es idéntica a la de antes).
- Persistencia: `snapshot()` guarda `diff`; `sanitizeRun` lo lee con `sanitizeDifficulty` (falta o no numérico → 1; fuera de rango → acotado). `RUN_VERSION` y `SAVE_VERSION` sin tocar. Continuar (`resume`), la derrota guardada (`defeated`) y `reviveRun` conservan `f`; solo NEW GAME / RETRY (`scene.start/restart({})`, que borra la partida) sortean otro. No se escribe nada en el perfil ni en la interfaz.
- Tests (`tests/run.test.js`, bloque «dificultad oculta»): rango y azar inyectable, swing 0, guardar/cargar sin re-sortear, derrota y revive, valores manipulados (99, −5, texto, NaN, Infinity, null, objeto) y partida antigua = 1.
- Navegador (`?debug`, Browser pane): dos partidas nuevas dieron f = 1,292 y 1,401; con `resume` repetido y tras recargar la página sigue 1,401 (igual que en `godbreaker.run`). `npm test`: 94 de 94.

## Medidas (turno final; 300 partidas por bot, semillas 77000-77299, perfil avanzado, velocidad del bot por defecto, ±45 %)
| bot | n | min | p10 | p25 | p50 | p75 | p90 | p99 | max | sd | p90/p50 | p10/p50 | P(≤.5m) | P(≥2.5m) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| naive | 300 | 9 | 9 | 9 | 9 | 11 | 13 | 19 | 22 | 2,2 | 1,44 | 1,00 | 0,0 % | 0,0 % |
| smart | 300 | 10 | 13 | 14 | 18 | 23 | 30 | 62 | 63 | 8,3 | 1,67 | 0,72 | 0,0 % | 1,7 % |
| casual | 300 | 9 | 17 | 22 | 34 | 60 | 97 | 146 | 154 | 32,5 | **2,85** | **0,50** | 12,3 % | 15,3 % |
| expert | 300 | 13 | 29 | 49 | 85 | 123 | 147 | 186 | 197 | 44,3 | **1,73** | **0,34** | 21,0 % | 0,0 % |

Sin variación (`1+2` de `docs/auditoria-equilibrio-2.md`, mismas semillas): naive 9/9/9/10/12/17 (sd 1,5); smart p10 14, p50 17, p90 25, p99 30, sd 4,4; casual p10 18, p25 25, p50 33, p75 43, p90 57, p99 76, max 100, sd 14,7, p90/p50 1,73, p10/p50 0,55; expert p10 41, p25 59, p50 81, p75 99, p90 122, p99 169, max 185, sd 31,6, p90/p50 1,51, p10/p50 0,51. El ±45 % de casual de aquel documento (17/20/33/59/94/137/154, sd 31,4) se reproduce con el código real (17/22/34/60/97/146/154, sd 32,5).

Probabilidad de la secuencia (cuatro partidas seguidas, frecuencias de las muestras):

| bot | abs (≤35, ≤35, ≥90, ≤20): P(≤35) / P(≥90) / P(≤20) | P(abs) | escalada a la mediana propia (≤.7m, ≤.7m, ≥1.8m, ≤.4m) | P(esc) |
|---|---|---|---|---|
| casual | 53,0 / 13,7 / 24,3 % | 9,3e-3 (antes 1,9e-4) | 26,3 / 24,7 / 4,7 % | 8,0e-4 (antes 4,7e-5) |
| expert | 15,0 / 48,0 / 2,7 % | 2,9e-4 (antes 0) | 32,3 / 8,3 / 14,7 % | 1,3e-3 (antes 6,6e-5) |
| smart | 95,7 / 0,0 / 63,7 % | 0 | 5,7 / 7,7 / 0,0 % | 0 |
| naive | 100 / 0,0 / 99,7 % | 0 | 0 / 3,0 / 0 % | 0 |

(Casual: la secuencia absoluta pasa de ~2e-4 a ~9e-3 y la escalada x17; expert escalada x20. Con 300 partidas, 1e-4 es solo orden de magnitud.)

## Criterio de David (p10 ≤ ~0,5·p50 y p90 ≥ ~2,5·p50)
- **Casual: se cumple** (0,50 y 2,85). Mediana casi igual (33 → 34).
- **Expert: p10 sí (0,34), p90 no (1,73 frente a 2,5)**. La mediana sube un poco (81 → 85) y el techo sube (p90 122 → 147, máx 185 → 197), pero p90/p50 se queda lejos. Causa: la cola alta del experto está limitada por la rampa cuadrática (`HP_RAMP·(t − 32)²`), que no depende de `f`: con f = 0,55 el experto llega a ~150-200 y no más. Para p90 ≥ 2,5·85 ≈ 212 hay que mover ese techo, no solo el factor.
- Ajuste mínimo propuesto, **sin aplicar y sin medir** (cada celda de 300 partidas del experto cuesta ~1,5 h): multiplicar también la rampa por `f` (`HP_RAMP·f`) en `baseHp`, para que las partidas fáciles lo sean también en el tramo largo; o, alternativa más simple, bajar `HP_RAMP` (0,008 → ~0,005). Cualquiera de las dos mueve el techo del experto sin tocar el de casual (que muere antes de que la rampa pese). Subir `DIFFICULTY_SWING` por encima de 0,45 no se ha medido; no ataca la causa (la rampa).

## Cola baja: partidas imposibles
- Turno final mínimo: naive 9, smart 10, casual 9 (1 partida), expert 13. Ninguna partida acaba antes del turno 9, y los turnos ≤ 8 son 0 % en todos los bots. Los finales ≤ 12 de casual son 11 partidas de 300 (3,7 %: t9 ×1, t10 ×6, t12 ×4); de smart 17 (t10 ×2, t11 ×3, t12 ×12).
- El naive muere en el turno 9-12 con y sin variación (muro del primer dios del turno 8): no lo causa el factor. Hace falta un suelo solo si se quiere evitar que un casual muera en el 9-10 con f alto: ~2,3 % de las partidas casual acaban en ≤ 10 (antes 0 % en el 1+2). Si David lo considera demasiado, suelo propuesto sin aplicar: usar f efectivo = mín(f, 1) hasta el primer dios (turno ≤ 8), es decir `hpPerTurn = HP_PER_TURN · (turn ≤ 8 ? mín(f, 1) : f)`; así el muro del turno 8 no se agrava por mala suerte, y el resto de la partida conserva la varianza. No se ha medido.

## Qué queda abierto
1. Decisión de David: aplicar o no la mejora para el experto (p90 ≥ 2,5·p50) y el suelo de arranque.
2. Las partidas «de racha mala» no se ven como tales: una derrota temprana con f alto será tan opaca como pedía el encargo, pero con mala suerte repetida el jugador sentirá la dificultad sin explicación.
3. `diff` solo vive en `godbreaker.run` (partida a medias); el perfil no lo guarda, así que no hay forma de analizar a posteriori el factor de partidas ya terminadas.

Archivos: `src/config.js`, `src/core/run.js`, `src/scenes/GameScene.js`, `tests/run.test.js`, `tools/sim/run.mjs` (`from`/`to` para partir las semillas entre varios Chrome), `CHANGELOG.md` (nota interna).

## Ataques verticales por partida (misión «30 ataques verticales»)
- 10 partidas casual y 10 smart (perfil avanzado, velocidad 1, semillas 77000-77009): verticales casual 0,0,0,0,0,1,0,0,0,0 (media 0,1; mediana 0; turnos 18-68) y smart 0 en todas (turnos 13-27): ~0,003 y 0 por turno.
- No sirve como medida humana: el ataque exige 6 rebotes con `vx === 0` exacto (tiro perfectamente vertical) y los bots nunca apuntan así; solo mide que no se dispara por azar (el 1 sale de un rebote vertical casual).
- Para estimarlo hace falta un bot que lance verticales a propósito (o telemetría de jugadores): con 30 ataques, la misión será de varias partidas/campaña si cada una da pocos, y de 1-2 si el jugador la busca.
