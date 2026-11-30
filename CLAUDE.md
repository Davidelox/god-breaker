# god-breaker (God Breaker)

## Sincronización entre equipos (Windows ↔ Mac)

Este proyecto se trabaja alternando entre un PC con Windows y un Mac, sincronizado por GitHub.
Repos sincronizados: **ito** (GitHub: `Davidelox/itoapp`), **god-breaker** (God Breaker) y **claude-skills** (skills globales de Claude Code).

- **"update repos"**: cuando el usuario diga exactamente esta frase, en los TRES repos (ito, god-breaker y claude-skills):
  `git add -A`, commit con un mensaje descriptivo en español de lo hecho, y `git push`.
  Si un repo no tiene cambios, decirlo y seguir con el otro. Nunca subir `.env`.
- **"Estado actual"**: en cada "update repos", ANTES del commit, actualizar la sección `## Estado actual` de este archivo
  en cada proyecto que haya tenido trabajo: en qué se está, qué falta y decisiones/preferencias nuevas del usuario.
  Pocas líneas, siempre sustituyendo lo obsoleto (no es un diario). Al empezar en cualquier equipo, leerla primero.
  - Windows: `E:\Claude Code\ito`, `E:\Claude Code\God Breaker` y `C:\Users\Saek\.claude\skills`
  - Mac: `~/Developer/Claude Code/ito`, `~/Developer/Claude Code/God Breaker` y `~/.claude/skills`
- **Pull automático**: un hook `SessionStart` (`.claude/settings.json`) hace `git pull --ff-only` del proyecto y de `~/.claude/skills` al abrir sesión.
  Si el pull falla (cambios locales sin subir o conflicto), avisar al usuario antes de tocar nada.
- **Detección de cambios del otro equipo**: un hook `UserPromptSubmit` (`.claude/hooks/check-remote.sh`) hace `git fetch` del proyecto y de `~/.claude/skills`
  antes de cada mensaje. Si hay commits nuevos en GitHub, avisar al usuario de que se van a bajar los cambios del otro equipo,
  hacer `git pull --ff-only` y solo entonces continuar con la petición. Si el pull falla, parar y preguntar.

## Orquestación (subagentes)

La sesión principal es **orquestadora**: clasifica cada petición, la pasa al subagente que toca (`.claude/agents/`),
y resume el resultado al usuario. No programa ni investiga a fondo ella misma. La orquestadora corre con **Sonnet**
(si una sesión arranca con otro modelo, cambiarlo a Sonnet o avisar a David).

| Petición | Subagente | Modelo |
|---|---|---|
| Respuestas sencillas y dudas, buscar dónde está algo, resúmenes (solo lectura) | `explorador` | Haiku |
| Updates (dependencias, docs, Estado actual, "update repos") y cambios pequeños de pocas líneas | `ayudante` | Sonnet |
| Desarrollar funcionalidades y aplicar planes, soluciones y correcciones del arquitecto | `desarrollador` | Sonnet |
| Arquitectura, diseño, soluciones a bugs difíciles y revisión | `arquitecto` | Opus |
| Solo si David lo pide explícitamente ("con el artesano", "con Fable") | `artesano` | Fable |

- **Flujo para funcionalidades**: `arquitecto` planifica → `desarrollador` implementa → `desarrollador` aplica las correcciones
  si hay revisión. Para cambios pequeños basta `ayudante`, sin revisión.
- **Revisión con el arquitecto (Opus) solo si el cambio toca** el guardado (`save.js`, `run.js`, `nativeStorage.js`) o su versión,
  los ids del bestiario, la física de los orbes, las probabilidades de captura o el equilibrio, los proyectos nativos
  (`ios/`, `android/`, `capacitor.config.json`) o el borrado de datos, o si David la pide. El resto (efectos, interfaz, textos,
  sprites, sonido) no se revisa: basta `npm test` y probarlo en el navegador o el simulador.
  Al encargarla, pasar el rango del diff (`git diff <base>`), no la lista de archivos.
- **Excepción**: lo que se resuelve en una línea sin abrir archivos (un saludo, una confirmación, una pregunta sobre lo que ya
  está en la conversación) lo contesta la orquestadora directamente; lanzar un subagente para eso cuesta más de lo que ahorra.
- En la duda entre dos agentes, elegir el más capaz. Si un agente dice que la tarea le supera, pasarla al siguiente.
- Al encargar, dar al subagente todo el contexto que necesita (empieza sin ver la conversación): objetivo, archivos y decisiones.
- Decir al usuario en una línea a qué agente se ha pasado cada tarea.
- Al encargar, pedir el informe corto (ver «Estilo de respuesta») y no reenviar al subagente lo que ya está en archivos: darle la ruta.
- Tras cada "update repos" comprobar que `CLAUDE.md` conserva todas sus secciones (`grep -n '^## ' CLAUDE.md`: Sincronización,
  Orquestación, Estilo de respuesta y Estado actual) y unas 70 líneas: una vez un update lo truncó al buscar el texto suelto.

## Estilo de respuesta (todas las sesiones y subagentes)

- Directo y corto. Sin repetir la pregunta, sin introducciones, sin «resumen final» que repita lo dicho.
- Respuesta a David: qué se ha hecho, resultado real (tests) y lo que falta o necesita su decisión. Nada más.
- No contar el proceso («primero he leído…, luego…»): solo el resultado.
- Una recomendación, no un catálogo de opciones. Preguntar solo si de verdad bloquea.
- Cambio mínimo que resuelve la tarea: sin abstracciones, opciones ni refactors que nadie ha pedido.
- Leer solo lo necesario: buscar con `grep`/`glob` antes de abrir archivos enteros; no releer lo que ya se ha leído.

## Estado actual
_Actualizado: 2026-12-01 (Mac)_

- **Último trabajo**: la app ya se instala por cable en el iPhone de David (equipo Apple ZZJ3GQ7KL8, firma automática, app creada en
  App Store Connect con Game Center activado; Rankings funcionan). Cabecera nítida (letras binarizadas, orbe como O con laureles).
  Carga de fuentes reforzada (`loadFonts` en main.js; fallo intermitente aún por confirmar). Dificultad oculta ±45 % (`DIFFICULTY_SWING`,
  factor `diff` en la partida, rampa final también × factor; casual cumple el criterio, expert estimado ~2,3 de p90/p50 sin medir).
  Misiones: serpiente 30 ataques verticales (id `vertical_50`), araña 35 bloques en un lanzamiento (id `bestshot_45`). `BOUNCE_SLOW` 0,8.
  Ataque vertical en pared: orbe con marca de esquina (≥95 % vertical) que llega a una pared tiene 75 % de pasar a vertical recta y
  ataca a los 4-5 rebotes (`src/core/wallVertical.js`), revisado por el arquitecto.
- **Pendiente**: que David pruebe en el iPhone (fuentes, ataques verticales, dificultad); TestFlight para su pareja (necesita su Apple ID
  como usuario de App Store Connect); crear en App Store Connect las 4 clasificaciones de Game Center; política de privacidad y soporte en
  GitHub Pages (PRIVACY_URL/SUPPORT_URL); ficha de tienda; versión 1.0.0; probar Android; sonido y gráficos; medir verticales con jugadores
  reales; medir el experto con 300 partidas (~1,5 h) si se quiere cerrar el 2,5.
- **Decisiones**: nada de herramientas de pago; Android necesita JDK 21; anuncios aparcados (código en archive/anuncios/);
  el 2 % de esquina sigue con 6 rebotes.
