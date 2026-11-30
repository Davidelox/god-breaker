// Constantes del juego. Resolución lógica vertical pensada para móvil.
const params = new URLSearchParams(globalThis.location?.search ?? '');

// Tamaño lógico. La maqueta base es 360x640 (9:16). En el móvil el lienzo ocupa toda la pantalla,
// también la zona de la hora y la de la barra de inicio, sin franjas: se calcula un ancho (W) y un
// alto total (FULL_H) con la misma proporción que la pantalla. El contenido se coloca en la zona
// segura: H es el alto útil (sin SAFE_TOP arriba ni SAFE_BOTTOM abajo) y las escenas desplazan la
// cámara SAFE_TOP hacia abajo (ver fitCamera en gfx/ui.js). En escritorio todo queda en 360x640.
// El tablero mide siempre lo mismo: el alto extra se reparte entre el menú superior (HUD_EXTRA)
// y el inferior (BOTTOM_EXTRA) de la partida.
export const BASE_W = 336; // = COLS * CELL: el tablero ocupa todo el ancho y la cuadrícula son cuadrados exactos
export const BASE_H = 640;
/** Zona segura (muesca / isla y barra de inicio) en px de CSS, según env(safe-area-inset-*). */
export function measureSafeArea() {
  const doc = globalThis.document;
  if (!doc?.body) return { top: 0, bottom: 0 };
  const probe = doc.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
  doc.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const top = parseFloat(cs.paddingTop) || 0, bottom = parseFloat(cs.paddingBottom) || 0;
  probe.remove();
  return { top, bottom };
}

/** ¿Es un iPhone con el juego abierto desde el icono de la pantalla de inicio? */
export function iosHomeScreenApp() {
  const nav = globalThis.navigator;
  if (!/iPhone|iPod/.test(nav?.userAgent ?? '')) return false;
  const mm = (q) => !!globalThis.matchMedia?.(q).matches;
  return !!nav.standalone || mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)');
}

function screenInfo() {
  const desktop = { mobile: false };
  try {
    const doc = globalThis.document;
    if (!doc) return desktop;
    const el = doc.getElementById('game');
    const w = el?.clientWidth || globalThis.innerWidth, h = el?.clientHeight || globalThis.innerHeight;
    const touch = globalThis.matchMedia?.('(pointer: coarse)').matches;
    if (!w || !h || !touch || Math.min(w, h) > 600) return desktop;
    let { top, bottom } = measureSafeArea();
    // Reserva: en el iPhone abierto desde el icono (pantalla completa) el juego se dibuja también
    // bajo la isla / muesca. iOS no siempre da bien la zona segura al arrancar, así que se reserva
    // como mínimo lo que ocupan en los iPhone actuales: 59 px arriba y 34 abajo.
    // Solo si la página ocupa de verdad toda la pantalla: si iOS la coloca bajo la barra de estado
    // (la página es más baja que la pantalla), esa zona ya queda fuera y reservarla otra vez
    // estrechaba el alto útil, dejando franjas a los lados y espacio de sobra abajo.
    const screenH = Math.max(globalThis.screen?.width ?? 0, globalThis.screen?.height ?? 0) || h;
    const fullScreen = screenH - h < 30;
    if (iosHomeScreenApp() && h / w >= 2 && fullScreen) {
      top = Math.max(top, 59);
      bottom = Math.max(bottom, 34);
    }
    // Prueba: ?safe=59,34 simula la zona segura de un iPhone (arriba, abajo) en el navegador
    const sim = params.get('safe')?.split(',').map(Number);
    if (sim?.length === 2 && sim.every((v) => v >= 0)) [top, bottom] = sim;
    return { mobile: true, w, h, top, bottom };
  } catch {
    return desktop;
  }
}
const S = screenInfo();
// Unidades lógicas por px: que quepan 360 de ancho y 640 de alto útil
const K = S.mobile ? Math.max(BASE_W / S.w, BASE_H / Math.max(1, S.h - S.top - S.bottom)) : 1;
export const MOBILE = S.mobile;
export const SCALE_K = K; // unidades lógicas por px de CSS (para volver a medir la zona segura)
export const W = S.mobile ? Math.round(S.w * K) : BASE_W;
export const FULL_H = S.mobile ? Math.round(S.h * K) : BASE_H;
export const SAFE_TOP = S.mobile ? Math.round(S.top * K) : 0;
export const SAFE_BOTTOM = S.mobile ? Math.round(S.bottom * K) : 0;
export const H = FULL_H - SAFE_TOP - SAFE_BOTTOM;
export const EXTRA_H = H - BASE_H;
export const HUD_EXTRA = Math.round(EXTRA_H * 0.45);
export const BOTTOM_EXTRA = EXTRA_H - HUD_EXTRA;
export const FONT = '"Press Start 2P", monospace';
export const BODY_FONT = '"VT323", monospace'; // texto largo (guía, consejos): pixel art más legible

// Tablero
export const COLS = 7;
export const ROWS = 10; // si un bloque llega a la última fila, fin de la partida
export const CELL = 48;
export const BOARD_X = (W - COLS * CELL) / 2;
export const BOARD_TOP = 64 + HUD_EXTRA;
export const BOARD_BOTTOM = BOARD_TOP + ROWS * CELL;
export const BOARD_RIGHT = BOARD_X + COLS * CELL;
// Paredes de los rebotes: los bordes del tablero, que en pantallas normales son los de la pantalla
// (BASE_W = COLS * CELL). En pantallas más anchas el tablero queda centrado.
export const WALL_L = BOARD_X;
export const WALL_R = BOARD_RIGHT;
// El disparo sale desde la línea de derrota (arriba de la última fila). Las bolas vuelven a esa línea.
export const LAUNCH_Y = BOARD_TOP + (ROWS - 1) * CELL;
// Borde inferior visible del tablero: incluye la fila vacía bajo la línea de derrota.
export const BOARD_FLOOR_Y = BOARD_BOTTOM + 6;

// Bolas
export const BALL_R = 8; // radio del orbe (sprite de 8 px a escala 2: píxeles nítidos)
export const WATER_BALL_R = 12; // orbes más grandes con Maremoto (escala 3); MAX: 14
export const BALL_TEXTURE_R = 4; // radio del sprite 'ball' (8x8 px); se escala según el radio real
export const SPAWN_ROW = 1; // la fila 0 (arriba del todo) siempre queda vacía
export const ORB_TREMOR = 1; // px de temblor visual del orbe (solo dibujo, no la física); 0 lo apaga
export const BALL_SPEED = 470; // px/s a x1 (antes 620: se sentía demasiado rápido)
export const START_BALLS = 1;
export const LAUNCH_DELAY = 150; // ms entre orbes a x1: separación de ~70 px (crece con la velocidad, ver SPACING_GROWTH)
export const SPEEDS = [1, 1.5, 2, 3, 4, 6, 8]; // velocidades del botón de velocidad
// Velocidades que necesitan muchos orbes: [velocidad, orbes mínimos]
export const SPEED_UNLOCKS = [[6, 100], [8, 200]];
// A partir de BIG_VOLLEY orbes además salen más juntos
export const BIG_VOLLEY = 100;
export const BIG_VOLLEY_SPACING = 0.6; // separación entre orbes con BIG_VOLLEY o más (fracción de la normal)
// Rebotes: tras cada rebote el orbe sale más lento y acelera hasta su velocidad (BOUNCE_SLOW / BOUNCE_RECOVER).
export const BOUNCE_SLOW = 0.55; // velocidad justo después del rebote (fracción de la normal)
export const BOUNCE_RECOVER = 6; // rapidez de la aceleración de vuelta (1/s): ~0,35 s hasta la velocidad normal
// Golpe en la esquina de un bloque: desvío aleatorio del ángulo de salida, casi siempre pequeño.
export const CORNER_JITTER = (12 * Math.PI) / 180;
export const VERTICAL_LOCK_CHANCE = 0.02; // en un golpe de esquina, la bola sale en vertical pura

// Contenido
export const CREATURE_CHANCE = 0.11; // probabilidad de que un bloque nuevo sea una bestia
// Las criaturas ya capturadas salen con este peso frente a 1 de las que faltan (el 60 % de su
// probabilidad): se completa antes la colección, pero sin que deje de salir lo ya capturado.
export const CAUGHT_WEIGHT = 0.6;
export const CREATURE_FROM_TURN = 5; // en los 4 primeros turnos no salen bestias (los dioses van aparte)
export const BOSS_EVERY = 8; // un dios cada 8 turnos
export const GOD_W = 3; // los dioses ocupan 3x2 casillas
export const GOD_H = 2;
export const SHINY_RATE = params.has('shiny') || params.has('gold') ? 0.25 : 0.03; // probabilidad base de la versión dorada (gold)
export const SHINY_BOOST_RATE = 0.11; // probabilidad de gold con el medidor gold lleno
export const SHINY_BOOST_TURNS = 3;
export const SHINY_METER_MAX = 100;
// Lo que suma al medidor shiny
export const SHINY_GAIN = { perKillOver3: 8, legendary: 35, clear: 40, capture: 10, captureGod: 25 };
export const MAX_POWERS = 2; // poderes que se pueden guardar

// Dificultad (ajustable)
export const HP_PER_TURN = 1.3; // vida de los bloques nuevos = turno x esto (todos iguales)
// Desde el 4.º dios (turno 32) la vida de las filas nuevas crece cada vez más rápido:
// + HP_RAMP x (turnos desde entonces)². Turno 50: +4 %; turno 70: +13 %; turno 100: +28 %.
export const HP_RAMP_FROM_TURN = 32;
export const HP_RAMP = 0.008;
export const CREATURE_HP_BONUS = 0.12; // criaturas: +12 % de vida...
export const CREATURE_HP_PER_RARITY = 0.02; // ...y +2 % por cada nivel de rareza por encima de común
export const BALLS_PER_TURN = 1; // munición que se gana automáticamente cada ronda
export const PICKUP_CHANCE = 0.5; // probabilidad de que salga una bola extra +1 cuando está permitido
export const PICKUP_COOLDOWN = 2; // tiradas que deben pasar tras recoger la bola extra antes de que salga otra
// Bloques por fila nueva según la fase de la partida: [cantidad, peso]. Crece con los turnos.
export const ROW_BLOCKS_BY_TURN = [
  { upTo: 5, weights: [[3, 60], [4, 40]] }, // turnos 1-5: media 3,4
  { upTo: 15, weights: [[3, 25], [4, 35], [5, 30], [6, 10]] }, // turnos 6-15: media 4,25
  { upTo: Infinity, weights: [[3, 15], [4, 30], [5, 35], [6, 20]] } // turno 16 en adelante: media 4,6
];
/** Pesos de bloques por fila para el turno t. */
export const rowBlocksFor = (t) => ROW_BLOCKS_BY_TURN.find((p) => t <= p.upTo).weights;
// Magia que da cada bloque roto (SPECIAL_COST = 100 para un hechizo)
export const MAGIC_GAIN = { plain: 4, creature: 10, boss: 40 };
// Rareza de las bestias que salen: [rareza, peso] (común 50 %, poco común 30 %, rara 20 %)
export const RARITY_WEIGHTS = [[1, 50], [2, 30], [3, 20]];
// En un lanzamiento con hechizo, lo que suma al medidor gold se reduce a la mitad
export const SHINY_MAGIC_FACTOR = 0.5;
export const BOSS_HP = (turn) => 20 + turn * 8;
export const RARITY_NAMES = { 1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Legendary' };

export const DEBUG = params.has('debug');

// Anuncios voluntarios con recompensa (solo en la app; ver docs/anuncios.md y README).
// UN SOLO SITIO para los ids: ahora solo los ids de PRUEBA de Google. El id de la APP va aparte, en
// ios/App/App/Info.plist (GADApplicationIdentifier) y android/app/src/main/res/values/strings.xml (admob_app_id).
// ADS_ENABLED = false apaga todo (los botones no se muestran). Al pasar a ids reales, poner testing: false.
export const ADS_ENABLED = true;
export const ADS_CONFIG = {
  testing: true,
  ios: { max: 'ca-app-pub-3940256099942544/1712485313', continue: 'ca-app-pub-3940256099942544/1712485313' },
  android: { max: 'ca-app-pub-3940256099942544/5224354917', continue: 'ca-app-pub-3940256099942544/5224354917' }
};
export const MAX_AD_USES = 3; // hechizos MAX por anuncio en cada partida
export const CONTINUE_CHANCE = 0.5; // probabilidad de continuar tras ver el anuncio
// Solo en desarrollo (npm run dev) con ?debug&fakeads en el navegador: simula los anuncios (ver core/ads.js). En la app no se activa nunca.
export const FAKE_ADS = import.meta.env.DEV && DEBUG && params.has('fakeads');
