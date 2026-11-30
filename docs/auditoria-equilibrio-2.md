# Auditoría de equilibrio 2: ajuste de dificultad y varianza (2026-11-30)

Encargo: aplicar solo ajustes de dificultad (recomendaciones 1 y 2 de `docs/auditoria-equilibrio.md`; la 5 solo si hacía falta) comprobando que la partida sigue teniendo **mucha varianza** entre partidas del mismo jugador (p. ej. perder en el 30, la siguiente llegar al 100, la siguiente perder en el 15).

## Método
- Simulador de `tools/sim` (bot dentro de `?debug`, física y reglas reales, sin dibujar). Perfil avanzado, velocidad máxima, **300 partidas por bot y celda, mismas semillas (77000-77299)** antes/después. Los cambios se simulan parcheando el JS en memoria; el repo solo cambia al final.
- Bots: naive, smart, casual, expert. El humano real estará entre smart y casual; el buen jugador cerca de expert.
- Referencia de «varianza»: razones respecto a la mediana m del propio bot (la secuencia 15/30/100 son 0,5·m / 1·m / 2·m con m≈30-50).
- Probabilidad de la secuencia: P(A)·P(A)·P(B)·P(C) con las frecuencias de las muestras (partidas independientes). «Abs» = (≤35, ≤35, ≥90, ≤20); «escalada» = (≤0,7m, ≤0,7m, ≥1,8m, ≤0,4m), el mismo patrón sobre una mediana de referencia de 50. Con 300 partidas un suceso de 1e-4 equivale a «ninguna o una vez»: es orden de magnitud, no medida fina.
- Una recarga espontánea de la página cortaba a veces los trabajos; el runner ahora reintenta y continúa (misma semilla, resultado idéntico).

## Resultados: antes y después (turno final)
| fase | bot | n | p10 | p25 | p50 | p75 | p90 | p99 | max | sd | p90/p10 | p10/p50 | p90/p50 | P(<=.5m) | P(>=2.5m) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| antes | naive | 300 | 9 | 9 | 9 | 10 | 11 | 14 | 15 | 1.1 | 1.22 | 1.00 | 1.22 | 0.0 % | 0.0 % |
| antes | smart | 300 | 13 | 14 | 14 | 18 | 22 | 30 | 39 | 3.7 | 1.69 | 0.93 | 1.57 | 0.0 % | 0.3 % |
| antes | casual | 300 | 17 | 20 | 26 | 33 | 43 | 57 | 60 | 10.5 | 2.53 | 0.65 | 1.65 | 5.3 % | 0.0 % |
| antes | expert | 300 | 27 | 41 | 58 | 81 | 101 | 133 | 164 | 27.8 | 3.74 | 0.47 | 1.74 | 13.0 % | 0.7 % |
| 1+2 | naive | 300 | 9 | 9 | 9 | 10 | 12 | 17 | 18 | 1.5 | 1.33 | 1.00 | 1.33 | 0.0 % | 0.0 % |
| 1+2 | smart | 300 | 14 | 14 | 17 | 21 | 25 | 30 | 33 | 4.4 | 1.79 | 0.82 | 1.47 | 0.0 % | 0.0 % |
| 1+2 | casual | 300 | 18 | 25 | 33 | 43 | 57 | 76 | 100 | 14.7 | 3.17 | 0.55 | 1.73 | 3.0 % | 0.7 % |
| 1+2 | expert | 300 | 41 | 59 | 81 | 99 | 122 | 169 | 185 | 31.6 | 2.98 | 0.51 | 1.51 | 10.0 % | 0.0 % |
| 1+2+rampa 24/0,010 | casual | 300 | 18 | 25 | 33 | 43 | 54 | 66 | 81 | 13.1 | 3.00 | 0.55 | 1.64 | 3.0 % | 0.0 % |
| 1+2+rampa 24/0,010 | expert | 150 | 37 | 49 | 67 | 90 | 101 | 139 | 142 | 26.0 | 2.73 | 0.55 | 1.51 | 7.3 % | 0.0 % |
| 1+2+rampa 28/0,009 | expert | 150 | 38 | 52 | 73 | 89 | 112 | 146 | 159 | 26.9 | 2.95 | 0.52 | 1.53 | 9.3 % | 0.0 % |
| 1+2+palanca ±30% | casual | 300 | 17 | 25 | 33 | 49 | 74 | 113 | 123 | 22.5 | 4.35 | 0.52 | 2.24 | 6.0 % | 5.7 % |
| 1+2+palanca ±30% | expert | 137 | 27 | 43 | 70 | 118 | 138 | 186 | 204 | 42.5 | 5.11 | 0.39 | 1.97 | 19.0 % | 1.5 % |
| 1+2+palanca ±45% | casual | 300 | 17 | 20 | 33 | 59 | 94 | 137 | 154 | 31.4 | 5.53 | 0.52 | 2.85 | 7.3 % | 13.3 % |

(`1+2` = `HP_PER_TURN` 1,2 y `BOSS_HP` 12 + 6t. Columnas P(<=.5m) y P(>=2.5m): fracción de partidas con turno final ≤ 0,5·mediana y ≥ 2,5·mediana.)

## Probabilidad de la secuencia (cuatro partidas seguidas)

| fase | bot | abs: P(<=35) / P(>=90) / P(<=20) % | P(secuencia abs) | escalada: P(<=.7m) / P(>=1.8m) / P(<=.4m) % | P(secuencia esc) |
|---|---|---|---|---|---|
| antes | naive | 100.0 / 0.0 / 100.0 | 0.0e+0 | 0.0 / 0.0 / 0.0 | 0.0e+0 |
| antes | smart | 99.7 / 0.0 / 85.3 | 0.0e+0 | 0.0 / 2.3 / 0.0 | 0.0e+0 |
| antes | casual | 80.0 / 0.0 / 26.3 | 0.0e+0 | 19.3 / 7.0 / 1.7 | 4.4e-5 |
| antes | expert | 20.3 / 16.7 / 2.3 | 1.6e-4 | 23.7 / 9.0 / 3.0 | 1.5e-4 |
| 1+2 | naive | 100.0 / 0.0 / 100.0 | 0.0e+0 | 0.0 / 1.7 / 0.0 | 0.0e+0 |
| 1+2 | smart | 100.0 / 0.0 / 73.7 | 0.0e+0 | 0.0 / 0.7 / 0.0 | 0.0e+0 |
| 1+2 | casual | 62.0 / 0.3 / 14.7 | 1.9e-4 | 16.3 / 6.7 / 2.7 | 4.7e-5 |
| 1+2 | expert | 8.3 / 38.0 / 0.0 | 0.0e+0 | 20.7 / 2.3 / 6.7 | 6.6e-5 |
| 1+2+rampa 24/0,010 | casual | 60.0 / 0.0 / 14.7 | 0.0e+0 | 16.3 / 4.0 / 2.7 | 2.8e-5 |
| 1+2+rampa 24/0,010 | expert | 8.7 / 25.3 / 0.0 | 0.0e+0 | 22.7 / 4.7 / 1.3 | 3.2e-5 |
| 1+2+rampa 28/0,009 | expert | 8.0 / 23.3 / 0.0 | 0.0e+0 | 23.3 / 2.0 / 5.3 | 5.8e-5 |
| 1+2+palanca ±30% | casual | 61.7 / 3.3 / 21.3 | 2.7e-3 | 24.0 / 16.0 / 4.0 | 3.7e-4 |
| 1+2+palanca ±30% | expert | 19.0 / 37.2 / 0.7 | 9.8e-5 | 29.9 / 15.3 / 11.7 | 1.6e-3 |
| 1+2+palanca ±45% | casual | 54.0 / 12.0 / 25.7 | 9.0e-3 | 27.7 / 24.7 / 4.7 | 8.8e-4 |


## Conclusiones

1. **El criterio (a) no se cumple ni antes ni después.** Casual: p10/p50 0,65 → 0,55 (objetivo ≤ 0,5, mejora) y p90/p50 1,65 → 1,73 (objetivo ≥ 2,5, lejos). Expert: p10/p50 0,47 → 0,51 y p90/p50 1,74 → 1,51. En ambos el techo de la cola (p90 y p99) está lejos de 2,5·mediana: la distribución es «una campana» estrecha por arriba (la rampa y el tablero que se llena cortan las rachas largas).
2. **Probabilidad de una secuencia tipo 15/30/100/15**: del orden de **1e-4 antes y 1e-4 o menos después** (casual 4e-5 → 5e-5; expert 1,5e-4 → 7e-5 escalada; en la absoluta casual 0 → 2e-4 y expert 2e-4 → 0). Es decir, un caso extremo, no una racha plausible. Esto no lo arreglan los ajustes pedidos.
3. **Efecto de aplicar 1 y 2**: no comprime la distribución en términos absolutos (desv. típica casual 10,5 → 14,7, expert 27,8 → 31,6; p99 casual 57 → 76, expert 133 → 169; máximo casual 60 → 100). Para casual (el más parecido a un humano) mejora todas las medidas de dispersión relativa (p90/p10 2,5 → 3,2). Para expert la dispersión **relativa** baja algo (p90/p10 3,7 → 3,0; p90/p50 1,74 → 1,51) porque sube el p10 (27 → 41: desaparece el muro del turno 8-14, que es justo lo que se quería quitar). Se aplica, con esta salvedad.
4. **Recomendación 5 (rampa) NO aplicada.** Sin ella el final de expert se abarata (mediana 58 → 81, p90 101 → 122). Con rampa 24/0,010: mediana 67, p90 101 (recupera el techo antiguo), pero comprime: casual p99 76 → 66, máx 100 → 81, p90/p10 3,2 → 3,0; expert p90/p10 3,0 → 2,7, máx 185 → 142. Con 28/0,009 (expert, n=150): mediana 73, p90 112, p90/p10 2,95. Como el requisito principal es no comprimir la varianza, y el final más fácil solo afecta al jugador experto (y se compensa vía palanca de abajo), no se aplica. Si David prefiere conservar el techo antiguo, 28/0,009 es la menos dañina.
5. **Palanca propuesta (no aplicada), la más pequeña que acerca el criterio**: dificultad variable por partida. En `GameScene` (`this.hpPerTurn = HP_PER_TURN`), multiplicar por un factor aleatorio por partida, p. ej. U(0,7; 1,3) (misma media): no cambia progreso ni objetivos, solo hace que unas partidas sean «de racha buena» y otras «de racha mala». Medido sobre 1+2:
   - ±30 % (casual, n=300): p90/p50 1,73 → 2,24, p90/p10 3,2 → 4,4, P(≥2,5·m) 0,7 % → 5,7 %, p99 76 → 113, máx 123; secuencia escalada 5e-5 → 4e-4 (x8). Expert (n=137): p90/p50 1,51 → 1,97, p10/p50 0,51 → 0,39, secuencia escalada 7e-5 → 1,6e-3 (x24).
   - ±45 % (casual, n=300): p90/p50 2,85 (cumple ≥ 2,5), P(≥2,5·m) 13 %, p10/p50 0,52, secuencia escalada 9e-4 (x19), absoluta 9e-3. Mediana sin cambio (33).
   Efecto secundario: es una mecánica nueva (el jugador no ve por qué hay partidas fáciles/difíciles) y mueve la mediana poco pero las colas mucho; hace falta decisión de David (idea alternativa más legible: dioses con vida variable o composición de filas más irregular; no probadas).
6. Ninguna medida cambia progreso: no se tocan `CREATURE_FROM_TURN`, capturas, `SPEED_UNLOCKS`, misiones ni Tidal Wave.

## Qué quedó aplicado
- `src/config.js`: `HP_PER_TURN` 1,3 → 1,2 y `BOSS_HP` `20 + 8t` → `12 + 6t`. `HP_RAMP_FROM_TURN`/`HP_RAMP` sin cambios (32 / 0,008). `npm test`: 89 de 89 en verde (ningún test fija estas constantes).
