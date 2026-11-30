import '@fontsource/press-start-2p';
import '@fontsource/vt323';
import { installErrorHandlers, logError, showFatal } from './core/errors.js';
import { setupNativeStorage } from './core/nativeStorage.js';

installErrorHandlers();

// iPhone abierto desde el icono: a veces iOS da a la página el alto que tendría en Safari (con su
// barra inferior) y abajo queda una franja vacía. Se fuerza el alto real de la pantalla.
function fillIosScreen() {
  const nav = navigator;
  const standalone = nav.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
  if (!/iPhone|iPod/.test(nav.userAgent) || !standalone) return;
  const screenH = Math.max(screen.width, screen.height); // alto en vertical (px de CSS)
  const el = document.getElementById('game');
  if (el && el.clientHeight < screenH - 8) el.style.height = `${screenH}px`;
}
try {
  fillIosScreen();
} catch (err) {
  logError('ios-height', err);
}

// El juego (y config.js, que mide la pantalla) se carga cuando la fuente pixel está lista, el
// guardado de la app nativa se ha restaurado (ver nativeStorage.js) y la
// página ya se ha maquetado: en el iPhone la zona segura (env(safe-area-inset-*)) puede valer 0
// en los primeros instantes y entonces la parte de arriba quedaría tapada por la isla.
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
// Se pide con un texto de muestra que cubre todos los trozos de la fuente (si no, solo baja el que
// contiene el espacio y las letras con tilde o los símbolos salen con la fuente de reserva).
const FONT_SAMPLE = ' AaÁáÑñ¡¿0123456789·•—–…“”‘’×÷→←↑↓★♥✓✕';
async function loadFonts() {
  const specs = ['8px "Press Start 2P"', '16px "VT323"'];
  const timeout = new Promise((resolve) => setTimeout(resolve, 4000)); // sin fuente se juega igual
  const load = async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      await Promise.all(specs.map((spec) => document.fonts.load(spec, FONT_SAMPLE).catch((err) => logError('font', err))));
      if (specs.every((spec) => document.fonts.check(spec, FONT_SAMPLE))) break;
    }
    await document.fonts.ready;
  };
  await Promise.race([load(), timeout]);
}
Promise.all([
  loadFonts(),
  nextFrame().then(nextFrame),
  setupNativeStorage().catch((err) => logError('native-storage', err))
])
  .then(() => import('./app.js'))
  .then((app) => app.boot())
  .catch((err) => showFatal(logError('boot', err)));
