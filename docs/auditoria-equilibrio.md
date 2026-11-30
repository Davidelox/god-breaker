# Auditoría de equilibrio y curva de dificultad (versión 1.0)

Fecha: 2026-11-30. Código auditado: la rama `master` tal como estaba en el árbol de trabajo (v0.19.0 + cambios sin commitear). **No se ha tocado `src/`, `public/`, `ios/` ni `android/`.**

## 0. Método (qué es y qué no es este dato)

- Bot dentro de la página dev (`?debug`, sin `fakeads`; anuncios sin tocar). Chrome sin pantalla, puerto de depuración 9333. El bot llama a la API real de `GameScene` (`aimAngle`, `selectedSlots`, `selectedBall`, `fire()`), y avanza el juego a mano con `game.headlessStep` a 60 fps con un `Date.now` virtual (los tweens de Phaser usan `Date.now`). Física, timers, tweens, capturas, hechizos, misiones y guardado son los reales; solo se omite el dibujado. Una partida de 60 turnos tarda ~2 s.
- Los tiempos son de juego a 60 fps; el tiempo de apuntar de una persona (supuesto: 2,5 s por turno) se suma aparte donde se dice. A los 20 s de lanzamiento el bot pulsa RECOGER (la partida avisa a los 12 s).
- Cuatro bots (el nivel humano real no se puede medir; el humano medio estará **entre `smart` y `casual`**, el jugador bueno cerca de `expert`):

| Bot | Cómo apunta | Hechizos y orbes |
|---|---|---|
| `naive` | a uno de los 3 bloques más cercanos al azar, con ±5° | hechizo/orbe especial con 30 % por turno |
| `smart` («razonable» del encargo) | traza 71 ángulos y elige el que primero toca el bloque más bajo (+dioses, +bestias nuevas) | gasta los 2 huecos al llenarse o en peligro; runico/divino en dios o rara |
| `casual` | simula la trayectoria con rebotes de 14 ángulos al azar y elige el mejor, ±1,4° | igual que `smart` |
| `expert` | simula la trayectoria con rebotes de 61 ángulos (cota alta de habilidad) | igual que `smart` |

- Muestra: **4.764 partidas**: 1.260 de línea base (160 avanzadas a velocidad máxima, 60 avanzadas a x1, 480 de primeras sesiones, 420 de campañas largas, 140 del banco de hechizos) y 3.504 de las variantes de la sección 6. Perfil «avanzado» = guardado sembrado (4 orígenes extra abiertos, ~40 % de la colección, mejor turno 45). Perfil «nuevo» = guardado vacío con tutorial activo. Las «campañas» juegan N partidas seguidas con el mismo guardado y cobran las recompensas de misiones antes de cada una.
- 0 errores de consola, 0 excepciones, 0 partidas bloqueadas y 0 violaciones de invariantes (solapes de bloques, vida ≤ 0, filas o columnas fuera del tablero, orbes en vuelo en fase de apuntar, puntuación no finita, más de una bola extra en pantalla) en las 4.764 partidas.
- Las simulaciones de variantes parchean en memoria el JS que sirve Vite (CDP `Fetch`); el repo no cambia. Los scripts quedan en `tools/sim/` (ver su `README.md`); los resultados en bruto no se guardan en el repo.
- Ruido: con 40 partidas el error de la mediana es de ±3 turnos (casual) y con 24 de ±7 (expert). Las diferencias menores no son significativas.

---

## 1. Curva de dificultad

### 1.1 Distribución del turno final y la puntuación (perfil avanzado, 40 partidas por bot, velocidad máxima)

| Bot | turno p10 / p50 / p90 / máx | puntos p50 / p90 | capturas p50 |
|---|---|---|---|
| naive | 9 / 9 / 11 / 14 | 124 / 276 | 0 |
| smart | 13 / 14 / 22 / 25 | 468 / 2.054 | 1 |
| casual | 17 / 25 / 42 / 49 | 2.751 / 7.335 | 3 |
| expert | 27 / 61 / 97 / 114 | 17.731 / 41.635 | 13 |

Todas las partidas de línea base sin tope (avanzadas + nuevas + campañas; n = 280 / 280 / 280 / 220): puntos p10 / p50 / p90: naive 82 / 124 / 320; smart 288 / 497 / 1.970; casual 1.197 / 3.715 / 9.154; expert 4.342 / 15.337 / 38.490 (máx 108.620). Puntos por turno (p50): 14, 36, 138, 289.

Turno final, histograma (todas las partidas del bot):

```
(% de las partidas por turno final; naive 280, smart 280, casual 280, expert 215 terminadas)
turno      <=9   10-14  15-19  20-24  25-29  30-49  50-79   80+
naive      58 %  40 %    2 %    -      -      -      -      -     (máx 17)
smart       -    54 %   28 %   15 %    3 %    1 %    -      -     (máx 32)
casual      1 %   7 %   21 %   10 %   27 %   31 %    4 %    -     (máx 61)
expert      -     -      2 %    -     12 %   28 %   35 %   22 %   (máx 154)
```

Partidas más largas: expert llega al 125 en 2 de 250 y al 154 como máximo; en toda la línea base ninguna pasa del turno 175.

### 1.2 En qué turno empieza a ser duro

**Riesgo de derrota por turno** (P(perder en un turno | vivo al empezar el tramo), todas las partidas):

```
tramo      naive   smart   casual  expert
1-7          0 %     0 %     0 %     0 %
8-15      12,4 %   8,4 %   1,2 %     0 %
16-23        -     11,3 %   4,5 %   0,3 %
24-31        -     12,5 %   5,6 %   1,5 %
32-39        -       -      4,4 %   2,6 %
40-47        -       -      9,1 %   1,7 %
48-63        -       -      6,3 %   2,1 %
64-79        -       -       -      2,4 %
80-99        -       -       -      3,3 %
```

La dureza no empieza en un turno fijo: **empieza cuando los orbes que tienes no bastan para la vida que baja**. Presión del tablero = vida total de los bloques / orbes, y daño por orbe que consigue cada bot (sin hechizos):

```
         naive/smart (t5-8)   casual (t9-12)   casual (t41-48)   expert (t9-12)   expert (t81-100)
HP/orbe        13,5               13,2             18,2              8,4              15,3
daño/orbe      1,9                3,9              3,5               4,6              4,7
```

Cada turno entran ~6·t puntos de vida (4-5 bloques × 1,3·t) y se gana 1 orbe (+~0,1-0,2 de bola extra). Para sostener el ritmo hace falta un daño de ~5-6 por orbe: solo `expert` lo logra (4,4-5,1); `casual` se queda en 3,2-4,0 y se hunde poco a poco; `smart` rinde 1,5-2,5 y cae pronto. Desde el turno 32 la rampa `HP_RAMP` empuja el HP/orbe de expert de 9-10 a 15 en el turno 80-100.

### 1.3 Picos injustos

- **Pico real: el primer dios (turno 8).** `BOSS_HP(8)` = 84 de vida frente a ~8 orbes, mientras el tablero baja 2 filas. Resultados:
  - naive: 202 dioses aparecidos, 3 derrotados (1 %); 163 de 280 partidas terminan justo en el turno 9 y el 79 % en el 9 o el 10. El último lanzamiento tuvo un dios en el tablero en el 71 % de las derrotas.
  - smart: 33 % de las partidas que llegan al turno 8 mata algún dios; el 94 % de sus derrotas ocurren con un dios en pantalla.
  - casual: 91 % de las partidas mata su primer dios; expert, 100 %. El dios cae a los 0-4 turnos de aparecer (expert: mediana 2).
- **No hay pico de «caer en el turno de bajada del dios»**: 0 derrotas en un turno de dios en 1.055 derrotas de la línea base (la lógica `bossPending` pospone al dios si bajar 2 filas te mataría). Las derrotas con turno%8 ∈ {0,1,7} son el 22-31 % (esperado 37 %), salvo naive (59 %, por el muro del turno 9).
- **Filas rápidas**: no hay saltos raros. Bloques por fila 3,4 → 4,25 → 4,6 (`ROW_BLOCKS_BY_TURN`); el 83-90 % de las derrotas son por bloques normales, el 6-14 % por una bestia y el 3-13 % por un dios.
- **Causa de derrota** (bloque que cruza la línea): naive 99 % normal; smart 83 % normal / 11 % dios / 6 % bestia; casual 88 / 3 / 10; expert 83 / 3 / 14.
- **Tablero casi vacío antes de los dioses grandes**: el HP del dios crece 8/turno (`20 + 8t`) frente a 1,3/turno de un bloque y +1 orbe/turno; en el turno 48 son 404 de vida contra ~55 orbes (7,3 por orbe) y expert los mata en 0-4 turnos, así que a partir de ahí no es un muro, solo un tapón. El problema es el turno 8-16.

---

## 2. Primera sesión de un jugador nuevo (guardado vacío, tutorial activo, velocidad x1)

40 sesiones de 3 partidas por bot (el tiempo incluye 2,5 s por turno apuntando y 5 s por cada consejo del tutorial):

| Bot | turno p50 (g1 / g2 / g3) | capturas en las 3 partidas, media (p10-p90) | especies nuevas | sesiones con 0 capturas | dioses capturados | duración de la sesión |
|---|---|---|---|---|---|---|
| naive | 9 / 9 / 9 | 0,7 (0-2) | 0,7 | **55 %** | 0,03 | 3,0 min |
| smart | 15 / 15 / 14 | 3,7 (1-7) | 3,7 | 8 % | 0,38 de 1,07 derrotados | 5,5 min |
| casual | 28 / 26 / 27 | 13,4 (8-21) | 13,1 | 0 % | 2,4 de 6,2 | 14,0 min |
| expert | 46 / 59 / 63 | 33 (21-47) | 30,3 | 0 % | 6,0 de 15,7 | 34,8 min |

Por partida (g1): naive 0,2 capturas, 83 % de las partidas sin ninguna; smart 1,3 (28 % sin ninguna); casual 4,4; expert 12,8. Tiempo de juego por partida: naive 23 s, smart 57 s, casual 3,5 min, expert 10 min.

Lectura: un jugador que apunte como `naive` (y los primeros intentos de un humano real se parecen) **pierde en menos de 30 s y la mitad de las veces no captura nada en tres partidas: riesgo claro de abandono**. Un jugador tipo `smart` captura ~1 bestia por partida, tarda ~1 min por partida y ve ya el muro del dios. Uno tipo `casual` engancha (4-5 capturas por partida, un dios derrotado cada partida). Un jugador tipo `expert` no se frustra pero la primera partida dura 10 min a x1.

Tutorial: ~11 consejos (cada uno pausa la partida) se disparan en la primera partida de los bots que llegan al turno 25-30 (`AIM & SHOOT` y `EACH ROUND` ya en el turno 2, `SPEED` en el 4, `A BEAST!` en el 5-9, `A GOD!` en el 8, `GOLD BEAST!`, `NEW SPELL`, `IT ESCAPED`, `SPECIAL ORB`, `DANGER!`). Ver la nota de la sección 5.

---

## 3. Economía

### 3.1 Aparición y ritmo (580 partidas de adv + campañas, 14.340 turnos)

- Bloques por turno: 2,8 (naive) a 3,9 (expert) (la cifra de naive es baja porque en el turno de dios solo entra el dios). Bestias: 7,8 % de los bloques, 0,16-0,32 por turno (como mucho 1 por fila; desde el turno 5). Rarezas 50 / 29 / 21 % (esperado 50/30/20). Dioses: 1.475 aparecidos.
- **Bola extra +1**: salen 0,09-0,21 por turno y se recogen prácticamente todas (las que bajan hasta el fondo se recogen solas). Orbes totales ≈ turno × 1,2 (turno 60: 73 orbes; turno 80: 98).
- **Orbes especiales** (runico 80 % / divino 20 %, solo por limpiar el tablero o derrotar a un dios): por 100 turnos naive 0,25 · smart 2,4 · casual 9,4 · expert 15,4 (1.126 runicos y 278 divinos en total). Tableros limpiados por 100 turnos: 0,14 · 0,18 · 1,8 · 5,2. **Un jugador flojo casi no recibe orbes especiales, justo el que más los necesitaría contra los dioses.**
- **Magia y hechizos**: el primer hechizo llega en el turno 8-13 (p10 8, p50 10, p90 13) cuando el jugador mata bloques. Turnos por hechizo ganado: smart 24 · casual 10 · expert 6,9. Magia ganada por turno: 5,2 · 8,3 · 12,8 · 16,2 (con los huecos llenos se desperdicia 0-2 %). Un hechizo cada 100 de magia = ~25 bloques normales.
- **MAX** (dos huecos con el mismo hechizo, probabilidad 1/7 al llenarse el segundo): 87 de 2.258 lanzamientos con hechizo (3,9 %); expert, 0,35 por partida. Los 7 hechizos salen con la misma frecuencia (388-442 cada uno, uniforme).
- **Doradas**: salen en el 5,4 % de las bestias y el 4,3 % de los dioses (base 3 %, sube con el medidor gold). Se capturan siempre. Doradas capturadas por partida: naive 0,01 · smart 0,08 · casual 0,42 (una cada 2,4 partidas) · expert 1,29. `shiny_200`, `shiny_400` y `shiny_all` (600 doradas) exigen 200 / 400 / 600 especies doradas distintas: a ritmo `casual` serían 500 / 1.000 / 1.500 partidas.

### 3.2 Tasa de captura real frente a la teórica

| Caso | intentos | teórica | real |
|---|---|---|---|
| bestia, orbe común | 2.623 | 60,0 % | 61,2 % |
| bestia, orbe rúnico | 242 | 75,0 % | 70,7 % |
| bestia, orbe divino | 39 | 90,0 % | 76,9 % (muestra pequeña) |
| dios, orbe común | 609 | 25,0 % | 25,1 % |
| dios, orbe rúnico | 217 | 40,0 % | 38,2 % |
| dios, orbe divino | 115 | 60,0 % | 60,0 % |
| dorada (cualquiera) | 226 | 100 % | 100 % |

El generador de aleatorios cuadra con la teoría. **El 68 % de los dioses no dorados que se derrotan se escapan** (un dios solo se captura el 25 % de las veces con el orbe común, que es el único que tiene casi todo el mundo). El 36 % de las bestias nuevas se escapa también (827 de 2.323). La rareza de la bestia **no cambia la probabilidad de captura**, solo su vida (+2 % por nivel) y su puntuación.

### 3.3 Uso real y valor de cada hechizo

Banco de pruebas: bot `expert`, en cada turno un tratamiento al azar (ninguno / 7 hechizos nivel 1 / 7 MAX) con hechizos gratis, 140 partidas hasta el turno 60, 8.260 lanzamientos. «x daño» = daño por orbe base con hechizo ÷ sin hechizo en el mismo tramo de turnos. «Tablero limpiado» = el lanzamiento rompe todos los bloques.

| Hechizo | nivel 1: x daño / x bloques / limpia | MAX: x daño / x bloques / limpia |
|---|---|---|
| Chain Lightning (`arco`) | 1,31 / 1,65 / 48 % | **1,44 / 1,83 / 67 %** |
| Fireball (`estallido`) | 1,18 / 1,28 / 19 % | 1,31 / 1,50 / 32 % |
| Stone Rain (`derrumbe`) | 1,15 / 1,23 / 18 % | 1,27 / 1,54 / 28 % |
| Ice Lance (`escarcha`) | 1,17 / 1,27 / 23 % | 1,24 / 1,52 / 33 % |
| Shadow Bounce (`sombra`) | 1,21 / 1,46 / 33 % | 1,22 / 1,26 / 27 % (+ vida extra) |
| Overgrowth (`enredadera`) | 1,12 / 1,28 / 20 % | 1,18 / 1,36 / 23 % |
| **Tidal Wave (`torrente`)** | **0,95 / 0,96 / 8 %** | **0,93 / 0,89 / 7 %** |
| (sin hechizo) | 1,00 / 1,00 / 8 % | |

Con el tablero ya casi vacío (la IA es buena) los hechizos se «saturan»: Ice Lance duplica el daño por golpe pero solo mide 1,17. Estratificando por presión del tablero (HP/orbe > 10, el caso en el que importan) el orden se mantiene: MAX Chain Lightning 1,67 · MAX Stone Rain 1,60 · MAX Ice 1,51 · MAX Fireball 1,50 · MAX Overgrowth 1,42 · arco 1,41 · fireball 1,41 · ice 1,36 · sombra 1,34 · derrumbe 1,25 · MAX sombra 1,23 · **torrente 1,20 / MAX 1,23** (solo es útil cuando el tablero ya está agobiante). Contra dioses: todos x1,16-1,46 salvo torrente x0,91 / x0,89.

- **Tidal Wave es inútil o peor que no usar hechizo** salvo con el tablero muy agobiado (x0,83-1,08 por tramos de turno, x0,76-1,02 el MAX). Los orbes atraviesan los 2 (3) primeros bloques sin rebotar, así que no vuelven a bajar a golpear.
  - He probado tres cambios de constantes en el mismo banco de pruebas: atravesar 3 / MAX 5 → x1,00 / x0,90; atravesar 1 / MAX 2 → x0,87 / x0,91; radio del orbe 12 → 18 → x0,99 / x0,96. **Ninguno lo arregla**: es un problema de mecánica, no de números (ver recomendación 7).
- **Chain Lightning** es el mejor con diferencia (MAX limpia el tablero en el 67 % de los lanzamientos de un tablero medio), pero no es «roto»: el siguiente está a un 10 % (MAX) o un 8 % (nivel 1).
- No hay hechizo «roto» (el máximo estratificado es x1,67, MAX Chain Lightning con el tablero agobiado). Stone Rain es el más plano (x1,15 / x1,27) y lo bueno de su MAX es contra dioses (x1,46).
- Uso real por los bots (smart/casual/expert, 2.258 lanzamientos con hechizo): 76 % con un solo hechizo, 20 % con dos distintos, 3,9 % MAX. Cargas ganadas ≈ cargas gastadas (el bot gasta al llenarse), todas uniformes.

### 3.4 Misiones: cuánto tardan las primeras

Campañas largas de 30 partidas con guardado nuevo (velocidad máxima; mediana de la partida en la que se cumple y cuántas de las 4 campañas llegan):

- naive: ninguna en 30 partidas (0,2 capturas por partida: `Capture 50 beasts` costaría ~250 partidas).
- smart: solo `shotcap_3` (1 de 4, partida 2). 28-44 capturas en 30 partidas (31 min de juego): `Capture 50 beasts` (abre Celta) llegaría hacia la partida 35-40.
- casual: `godstreak_3` g4 (1/4), `uniq_50` g12 (4/4), `cap_50` + `unlock_celta` + `unlock_eslava` (`Reach turn 50`) g13 (4/4), `shotcap_3` g19 (3/4), `uniq_125` g29 (2/4). Tras 30 partidas (~70-77 min de juego a velocidad máxima): 114-136 especies, 5 orígenes abiertos.
- expert: `clearrun_5` y `unlock_eslava` g4, `cap_50` + `uniq_50` + `unlock_celta` g5, `unlock_europea` (turno 75) g9, `uniq_125` g13, `cap_150` g17, `unlock_japonesa` g20, `unlock_iberica` g22, `cap_350` g27. Tras 30 partidas: 255-285 especies, 8 orígenes abiertos.
- Primera recompensa fuerte (primer origen nuevo): ~13 partidas para `casual` (13 × 4,1 min = 53 min a x1; 23 min a velocidad máxima), 5 para `expert` (hasta 60 min a x1).
- **Misiones que los bots no alcanzan**: `bestshot_45` (romper 45 bloques de un lanzamiento): el máximo visto en 8.260 lanzamientos con hechizos de todo tipo y 6.840 de partidas nuevas de expert es 19 (el tablero medio tiene 10-13 bloques); `score_125000` y `score_150000`: máximo 108.620, solo 2 partidas pasan 75.000; `turn_175` y `turn_205`: máximo turno 154 (expert) en toda la línea base; `shiny_all` (600 doradas) ver 3.1. Los bots no representan a un jugador que se lo proponga, pero no hay señal de que sean alcanzables.

### 3.5 Origen y tamaño del pool inicial

Bestias normales por origen: griega 83, nórdica 70, egipcia **10** (más 34 + 33 + 33 dioses) = **163 bestias** abiertas al empezar. Las raras son 50 (24 + 24 + 2). Hasta abrir un origen nuevo solo hay 163 bestias que capturar (27 % de las 600).

---

## 4. Duración de una partida en tiempo real

A) Tiempo de cada turno (bot `casual`/`expert`, perfil avanzado; juego a 60 fps, sin tiempo de apuntar):

```
tramo   orbes   x1 casual / x1 expert (p90)      velocidad máxima casual / expert (p90)
t1-10      6    4,8 s  / 5,8 s   (9-11 s)         1,5 s / 2,0 s   (3 s)
t11-20    18    7,8 s  / 8,2 s   (15-17 s)        2,4 s / 2,8 s   (4-5 s)
t21-30    30    9,5 s  / 10,7 s  (19 s)           3,2 s / 3,5 s   (5 s)
t31-40    42    9,6 s  / 11,7 s  (16-20 s)        3,8 s / 4,6 s   (6 s)
t41-60    55    12,6 s / 13,8 s  (20 s)           4,1 s / 5,3 s   (7 s)
t61-80    85    -      / 17,0 s  (20 s)           -     / 6,9 s   (9 s)
t81-100  107    -      / 16,0 s  (20 s)           -     / 4,5 s   (6 s)
```

Lo que más alarga el turno a x1 es la propia ráfaga: `LAUNCH_DELAY` = 150 ms por orbe, 85 orbes = 12,8 s solo en soltarlos. «Velocidad máxima» en estas partidas es x4 (x6 solo desde 100 orbes, x8 desde 200: **nunca se llegan a 200 orbes** en la línea base, máximo visto 189, y 100 orbes en el turno ~81, solo el 9-17 % de las partidas de expert).

B) Partida completa (suma de turnos + 220 ms de resolución; «+apuntar» supone 2,5 s por turno):

| Bot y velocidad | turnos p50 | juego p50 (min) | juego + apuntar p50 / p90 (min) | s por turno (juego / +apuntar) |
|---|---|---|---|---|
| naive x1 | 9 | 0,3 | 0,7 / 1,1 | 2,3 / 4,8 |
| smart x1 | 15 | 0,8 | 1,4 / 2,5 | 3,4 / 5,9 |
| casual x1 | 27 | 3,1 | 4,1 / 7,1 | 7,1 / 9,6 |
| casual x8 (máx. = x4) | 25 | 0,8 | 1,8 / 4,0 | 2,4 / 4,9 |
| expert x1 | 57 | 9,7 | 12,1 / 23,8 | 11,2 / 13,7 |
| expert x8 (máx. = x4-x6) | 61 | 4,2 | 6,8 / 12,0 | 4,3 / 6,8 |

C) Lanzamientos largos: a x1, el 22 % (casual) y el 51 % (expert) de los lanzamientos duran más de 10 s, y el 10,7 % de los de expert (183 de 1.671) pasan de los 20 s (aquí se aplicó RECOGER). A velocidad máxima, el 0,5 % (casual) y el 1,8 % (expert) pasan de 10 s y el 0,1-0,3 % de 20 s (el p90 de las tablas a x1 llega al tope de 20 s por el RECOGER del bot). El aviso «Press ▼ to recall your orbs» (12 s) es necesario, pero a x1 salta a menudo en los mejores jugadores.

---

## 5. Bugs y estados raros

- **Ninguno reproducible.** 0 errores en consola, 0 excepciones, 0 partidas bloqueadas, 0 invariantes rotas (lista en la sección 0) en las 4.764 partidas. Puntuación, recuento de orbes y vida de bloques siempre finitos y coherentes. Las capturas que acaban cuando ya ha empezado el turno siguiente no dejan estados raros.
- **Cuidado al medir** (no es un bug del juego): `TweenManager` usa `Date.now`, no el reloj del juego. Cualquier test que acelere el tiempo debe sustituirlo.
- Observaciones de diseño, no de fallo:
  1. **Orbes largos a x1** (sección 4C): sin intervención la «bola atrapada» puede durar minutos si no se pulsa RECOGER (con `autoTurbo` solo se acelera cuando no queda nada que golpear).
  2. **`x8` (200 orbes) es inalcanzable** y `x6` solo lo ve el 9-17 % de las partidas largas de expert: dos velocidades que casi nadie usará.
  3. **Tutorial**: 11-12 ventanas que pausan la partida en la primera partida (4 en los 4 primeros turnos: `AIM & SHOOT` y `EACH ROUND` en el 2, `EXTRA ORB` en el 3, `SPEED` en el 4).
  4. **Rareza sin efecto en la captura** (3.2).
  5. **Egipcia tiene solo 10 bestias** normales (y 33 dioses): `type_egipcia` es muy fácil (expert la completa en la partida 30) mientras el origen aporta casi solo dioses.
  6. **`bestshot_45`** no se ve alcanzable (3.4).
- No probado: dibujado, sonido, navegación de menús, guardado nativo (iOS/Android), anuncios, Game Center, rendimiento visual de 100+ orbes. El simulador no dibuja.

---

## 6. Recomendaciones de ajuste (ordenadas por impacto, sin cambiar mecánicas)

Cada cambio se ha **simulado** parcheando el código en memoria con las mismas semillas que la línea base (120 partidas nuevas por bot y celda; 40 avanzadas de casual; 24 de expert). «1er dios» = % de partidas que llegan al turno 8 y matan a su primer dios.

| # | Constante (archivo) | Actual → propuesto | Efecto medido |
|---|---|---|---|
| 1 | `HP_PER_TURN` (`src/config.js:137`) | 1,3 → **1,2** (1,15 si se quiere más empuje) | casual (avanzado) turno p50 25 → 29 (1,2) / 36 (1,15); sesión nueva casual: 13,4 → 17,9 capturas en 3 partidas (1,2); expert 61 → 81 (1,2) / 73 (1,15) (n=24, ±7). Es la palanca más fuerte sobre todos los niveles; sube el techo de expert. |
| 2 | `BOSS_HP` (`src/config.js:161`) | `20 + 8t` → **`12 + 6t`** (t8: 84 → 60; t16: 148 → 108; t32: 276 → 204) | `smart`: mata su 1er dios 33 % → 48 %, sesiones con 0 capturas 8 % → 0 %, dioses capturados en 3 partidas 0,38 → 0,60; casual puntos p50 2.751 → 4.161; expert sin cambio (turno p50 61 → 58). Es el arreglo del muro del turno 8. No cambia el turno final de naive/smart: su techo es la puntería. |
| 3 | `CREATURE_FROM_TURN` (`src/config.js:124`) | 5 → **3** | naive 0,7 → 1,2 capturas en 3 partidas (0 capturas 55 % → 30 %); smart 3,7 → 5,0; casual 13,4 → 15,3. No cambia la supervivencia. |
| 4 | tasa `legendary` de `BALL_TYPES` (`src/data/balls.js:7-9`) | común 0,25 → **0,40**; rúnico 0,40 → **0,55**; divino 0,60 → **0,75** | dioses capturados en 3 partidas: casual 2,40 → 2,95, smart 0,38 → 0,45. Hoy el 68 % de los dioses derrotados se escapan. Efecto pequeño con orbes especiales casi inexistentes para el jugador flojo: es más una mejora de sensación. |
| 5 | `HP_RAMP_FROM_TURN` / `HP_RAMP` (`src/config.js:140-141`) | 32 → 24 / 0,008 → 0,010 (solo si se aplican 1 y 2) | contrarresta la bajada de 1 en turnos altos: con los cuatro cambios anteriores + este, expert turno p50 61 → 75 (p90 97 → 101), casual 25 → 34, sesión de smart 3,7 → 7,7 capturas, casual 13,4 → 22,1 y dioses 2,4 → 4,4. Sin él (solo 1-4) expert llega a 81 y el 17 % de las partidas alcanza el tope de 120 turnos. |
| 6 | `SPEED_UNLOCKS` (`src/config.js:108`) | `[[6,100],[8,200]]` → `[[6,60],[8,120]]` | No simulado (solo cambia tiempo): con 73 orbes (turno 60) un turno de expert a x4 son 5,3 s; x6 lo dejaría en ~3,5-4 s (estimación). Hoy x8 no se usa nunca (máximo 189 orbes). |
| 7 | Tidal Wave (`WATER_PIERCE` y `WATER_PIERCE_MAX` en `src/scenes/GameScene.js`, `WATER_BALL_R` en `config.js`) | no es un número | **Decisión de arquitectura**: tres combinaciones de constantes no lo arreglan (x0,87-1,00; el MAX x0,90-0,96). Probar que el orbe que atraviesa **no pierda el rebote** (p. ej. solo atraviesa si el bloque muere, o atravesar y además rebotar en el último) en lugar de seguir subiendo. Medir de nuevo con `tools/sim`. |

Cambios probados que **no** valen la pena: `MAGIC_GAIN` plain 4 → 6 y creature 10 → 14: smart 3,7 → 4,0, casual 13,4 → 13,4, expert sin efecto (el primer hechizo ya llega en el turno ~10). Nerf a Chain Lightning: no hace falta (1,31 / 1,44 es alto, no roto).

Aviso: ninguno de estos cambios modifica el guardado, pero todos tocan el equilibrio (el 4, además, las probabilidades de captura), así que según `CLAUDE.md` pasan por revisión del arquitecto antes de aplicarse.

### Orden recomendado
1. `BOSS_HP` 12 + 6t (quita el muro del turno 8-14 sin tocar a los buenos).
2. `HP_PER_TURN` 1,2 (+ rampa 24 / 0,010 si se quiere conservar el techo de los mejores).
3. `CREATURE_FROM_TURN` 3 (más capturas en el primer minuto).
4. Tasas de dioses 0,40 / 0,55 / 0,75.
5. Rediseño de Tidal Wave (arquitecto).
6. Desbloqueos de velocidad 60 / 120 orbes.

### Límites de este informe
- El «jugador razonable» del encargo (`smart`) es un bot sencillo; un humano real acierta peor las trayectorias con rebotes que `casual` y mejor que `smart`. Para el primer minuto de un nuevo jugador, lo que importa es la fila `smart`/`casual` de la sección 2, no `expert`.
- Las partidas `lab` regalan hechizos: miden su eficacia, no el coste de conseguirlos.
- Las doradas, la meta de 600 y las misiones muy altas dependen de muestras raras: tómense como orden de magnitud.
